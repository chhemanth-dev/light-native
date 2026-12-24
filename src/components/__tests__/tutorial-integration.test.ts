/**
 * Tutorial Integration Tests
 * 
 * Tests for tutorial trigger functionality in the app.
 * 
 * **Validates: Requirements 17.1, 17.3, 17.4**
 * 
 * @module components/__tests__/tutorial-integration
 */

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
  removeItem: jest.fn(() => Promise.resolve()),
  clear: jest.fn(() => Promise.resolve()),
}));

import AsyncStorage from '@react-native-async-storage/async-storage';
import { hasTutorialBeenShown, resetTutorial } from '../TutorialOverlay';

describe('Tutorial Integration', () => {
  beforeEach(async () => {
    // Clear all mocks before each test
    jest.clearAllMocks();
    
    // Reset AsyncStorage mock to default behavior
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
  });

  describe('hasTutorialBeenShown', () => {
    it('should return false when tutorial has not been shown', async () => {
      const result = await hasTutorialBeenShown();
      expect(result).toBe(false);
    });

    it('should return true when tutorial has been completed', async () => {
      // Mock tutorial completion
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify({
        completed: true,
        completedAt: Date.now(),
      }));

      const result = await hasTutorialBeenShown();
      expect(result).toBe(true);
    });

    it('should return false for corrupted data', async () => {
      // Mock corrupted data
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue('invalid-json');

      const result = await hasTutorialBeenShown();
      expect(result).toBe(false);
    });

    it('should use custom storage key when provided', async () => {
      const customKey = '@custom_tutorial_key';
      
      // Mock completed tutorial
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify({
        completed: true,
        completedAt: Date.now(),
      }));

      const result = await hasTutorialBeenShown(customKey);
      expect(result).toBe(true);
      expect(AsyncStorage.getItem).toHaveBeenCalledWith(customKey);
    });
  });

  describe('resetTutorial', () => {
    it('should clear tutorial completion status', async () => {
      // Reset tutorial
      await resetTutorial();

      // Verify removeItem was called
      expect(AsyncStorage.removeItem).toHaveBeenCalledWith('@tutorial_shown');
    });

    it('should use custom storage key when provided', async () => {
      const customKey = '@custom_tutorial_key';
      
      // Reset tutorial with custom key
      await resetTutorial(customKey);

      // Verify removeItem was called with custom key
      expect(AsyncStorage.removeItem).toHaveBeenCalledWith(customKey);
    });

    it('should handle errors gracefully', async () => {
      // Mock removeItem to throw error
      (AsyncStorage.removeItem as jest.Mock).mockRejectedValue(new Error('Storage error'));

      // Should not throw
      await expect(resetTutorial()).resolves.not.toThrow();
    });
  });

  describe('Tutorial trigger on first launch', () => {
    it('should trigger tutorial when flag not set', async () => {
      // Mock no tutorial shown
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
      
      // This simulates the check in _layout.tsx
      const tutorialShown = await hasTutorialBeenShown();
      
      // Should show tutorial on first launch
      expect(tutorialShown).toBe(false);
    });

    it('should not trigger tutorial on subsequent launches', async () => {
      // Mock completed tutorial
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify({
        completed: true,
        completedAt: Date.now(),
      }));

      const tutorialShown = await hasTutorialBeenShown();
      
      // Should not show tutorial again
      expect(tutorialShown).toBe(true);
    });
  });

  describe('Tutorial replay from settings', () => {
    it('should allow replay after reset', async () => {
      // Reset tutorial (simulates user clicking replay in settings)
      await resetTutorial();

      // Verify removeItem was called
      expect(AsyncStorage.removeItem).toHaveBeenCalledWith('@tutorial_shown');
      
      // After reset, tutorial should be available again
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
      const tutorialShown = await hasTutorialBeenShown();
      expect(tutorialShown).toBe(false);
    });
  });
});
