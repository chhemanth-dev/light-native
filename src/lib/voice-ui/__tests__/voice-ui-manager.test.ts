/**
 * Unit tests for VoiceUIManager
 * 
 * Tests interaction history management and statistics calculation.
 * 
 * **Validates: Requirements 12.3, 12.4, 12.8**
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { VoiceUIManager } from '../voice-ui-manager';
import type { InteractionRecord } from '../../rl/types';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

describe('VoiceUIManager', () => {
  let manager: VoiceUIManager;

  beforeEach(() => {
    jest.clearAllMocks();
    manager = new VoiceUIManager();
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);
    (AsyncStorage.removeItem as jest.Mock).mockResolvedValue(undefined);
  });

  describe('initialize', () => {
    it('should initialize with empty interactions when no stored data', async () => {
      await manager.initialize();
      const interactions = await manager.getInteractions();
      expect(interactions).toEqual([]);
    });

    it('should load interactions from storage on initialize', async () => {
      const storedInteractions: InteractionRecord[] = [
        {
          id: '1',
          timestamp: Date.now(),
          userInput: 'test command',
          actionTaken: 'test_action',
          success: true,
          duration: 100,
        },
      ];
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(
        JSON.stringify(storedInteractions)
      );

      await manager.initialize();
      const interactions = await manager.getInteractions();
      expect(interactions).toEqual(storedInteractions);
    });

    it('should only keep last 20 interactions when loading from storage', async () => {
      const storedInteractions: InteractionRecord[] = Array.from(
        { length: 25 },
        (_, i) => ({
          id: String(i),
          timestamp: Date.now() + i,
          userInput: `command ${i}`,
          actionTaken: 'test_action',
          success: true,
          duration: 100,
        })
      );
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(
        JSON.stringify(storedInteractions)
      );

      await manager.initialize();
      const interactions = await manager.getInteractions();
      expect(interactions.length).toBe(20);
      expect(interactions[0].id).toBe('5'); // Should have first 5 removed
    });

    it('should handle storage errors gracefully', async () => {
      (AsyncStorage.getItem as jest.Mock).mockRejectedValue(
        new Error('Storage error')
      );

      await manager.initialize();
      const interactions = await manager.getInteractions();
      expect(interactions).toEqual([]);
    });

    it('should not re-initialize if already initialized', async () => {
      await manager.initialize();
      await manager.initialize();
      expect(AsyncStorage.getItem).toHaveBeenCalledTimes(1);
    });
  });

  describe('addInteraction', () => {
    it('should add interaction to history', async () => {
      const interaction: InteractionRecord = {
        id: '1',
        timestamp: Date.now(),
        userInput: 'test command',
        actionTaken: 'test_action',
        success: true,
        duration: 100,
      };

      await manager.addInteraction(interaction);
      const interactions = await manager.getInteractions();
      // Privacy: userInput is anonymized to actionTaken
      const expected1 = { ...interaction, userInput: interaction.actionTaken };
      expect(interactions).toEqual([expected1]);
    });

    it('should maintain rolling buffer of 20 interactions', async () => {
      // Add 25 interactions
      for (let i = 0; i < 25; i++) {
        await manager.addInteraction({
          id: String(i),
          timestamp: Date.now() + i,
          userInput: `command ${i}`,
          actionTaken: 'test_action',
          success: true,
          duration: 100,
        });
      }

      const interactions = await manager.getInteractions();
      expect(interactions.length).toBe(20);
      expect(interactions[0].id).toBe('5'); // First 5 removed
      expect(interactions[19].id).toBe('24'); // Last one kept
    });

    it('should persist interactions to storage', async () => {
      const interaction: InteractionRecord = {
        id: '1',
        timestamp: Date.now(),
        userInput: 'test command',
        actionTaken: 'test_action',
        success: true,
        duration: 100,
      };

      await manager.addInteraction(interaction);
      // Privacy: userInput is anonymized to actionTaken
      const expected2 = { ...interaction, userInput: interaction.actionTaken };
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        '@light_voice_ui_interactions',
        JSON.stringify([expected2])
      );
    });

    it('should handle storage errors gracefully', async () => {
      (AsyncStorage.setItem as jest.Mock).mockRejectedValue(
        new Error('Storage error')
      );

      const interaction: InteractionRecord = {
        id: '1',
        timestamp: Date.now(),
        userInput: 'test command',
        actionTaken: 'test_action',
        success: true,
        duration: 100,
      };

      await expect(manager.addInteraction(interaction)).resolves.not.toThrow();
    });
  });

  describe('getInteractions', () => {
    it('should return all interactions in chronological order', async () => {
      const interactions: InteractionRecord[] = [
        {
          id: '1',
          timestamp: 1000,
          userInput: 'first',
          actionTaken: 'action1',
          success: true,
          duration: 100,
        },
        {
          id: '2',
          timestamp: 2000,
          userInput: 'second',
          actionTaken: 'action2',
          success: false,
          duration: 200,
        },
      ];

      await manager.addInteraction(interactions[0]);
      await manager.addInteraction(interactions[1]);

      const result = await manager.getInteractions();
      // Privacy: userInput is anonymized to actionTaken
      const expected3 = interactions.map(i => ({ ...i, userInput: i.actionTaken }));
      expect(result).toEqual(expected3);
    });

    it('should return a copy to prevent external mutations', async () => {
      const interaction: InteractionRecord = {
        id: '1',
        timestamp: Date.now(),
        userInput: 'test',
        actionTaken: 'action',
        success: true,
        duration: 100,
      };

      await manager.addInteraction(interaction);
      const result = await manager.getInteractions();
      result.push({
        id: '2',
        timestamp: Date.now(),
        userInput: 'mutation',
        actionTaken: 'action',
        success: true,
        duration: 100,
      });

      const original = await manager.getInteractions();
      expect(original.length).toBe(1);
    });
  });

  describe('getStatistics', () => {
    it('should calculate statistics correctly with no interactions', async () => {
      const stats = await manager.getStatistics();
      expect(stats).toEqual({
        commandsToday: 0,
        successRate: 0,
        mostUsedAction: 'none',
        avgResponseTime: 0,
      });
    });

    it('should count commands from today only', async () => {
      const now = Date.now();
      const yesterday = now - 24 * 60 * 60 * 1000;

      await manager.addInteraction({
        id: '1',
        timestamp: yesterday,
        userInput: 'yesterday',
        actionTaken: 'action',
        success: true,
        duration: 100,
      });

      await manager.addInteraction({
        id: '2',
        timestamp: now,
        userInput: 'today',
        actionTaken: 'action',
        success: true,
        duration: 100,
      });

      const stats = await manager.getStatistics();
      expect(stats.commandsToday).toBe(1);
    });

    it('should calculate success rate correctly', async () => {
      await manager.addInteraction({
        id: '1',
        timestamp: Date.now(),
        userInput: 'success1',
        actionTaken: 'action',
        success: true,
        duration: 100,
      });

      await manager.addInteraction({
        id: '2',
        timestamp: Date.now(),
        userInput: 'failure',
        actionTaken: 'action',
        success: false,
        duration: 100,
      });

      await manager.addInteraction({
        id: '3',
        timestamp: Date.now(),
        userInput: 'success2',
        actionTaken: 'action',
        success: true,
        duration: 100,
      });

      const stats = await manager.getStatistics();
      expect(stats.successRate).toBe(67); // 2/3 = 66.67%, rounded to 67
    });

    it('should identify most used action', async () => {
      await manager.addInteraction({
        id: '1',
        timestamp: Date.now(),
        userInput: 'cmd1',
        actionTaken: 'action_a',
        success: true,
        duration: 100,
      });

      await manager.addInteraction({
        id: '2',
        timestamp: Date.now(),
        userInput: 'cmd2',
        actionTaken: 'action_b',
        success: true,
        duration: 100,
      });

      await manager.addInteraction({
        id: '3',
        timestamp: Date.now(),
        userInput: 'cmd3',
        actionTaken: 'action_a',
        success: true,
        duration: 100,
      });

      const stats = await manager.getStatistics();
      expect(stats.mostUsedAction).toBe('action_a');
    });

    it('should calculate average response time', async () => {
      await manager.addInteraction({
        id: '1',
        timestamp: Date.now(),
        userInput: 'cmd1',
        actionTaken: 'action',
        success: true,
        duration: 100,
      });

      await manager.addInteraction({
        id: '2',
        timestamp: Date.now(),
        userInput: 'cmd2',
        actionTaken: 'action',
        success: true,
        duration: 200,
      });

      await manager.addInteraction({
        id: '3',
        timestamp: Date.now(),
        userInput: 'cmd3',
        actionTaken: 'action',
        success: true,
        duration: 300,
      });

      const stats = await manager.getStatistics();
      expect(stats.avgResponseTime).toBe(200); // (100 + 200 + 300) / 3 = 200
    });
  });

  describe('clearHistory', () => {
    it('should clear all interactions', async () => {
      await manager.addInteraction({
        id: '1',
        timestamp: Date.now(),
        userInput: 'test',
        actionTaken: 'action',
        success: true,
        duration: 100,
      });

      await manager.clearHistory();
      const interactions = await manager.getInteractions();
      expect(interactions).toEqual([]);
    });

    it('should remove interactions from storage', async () => {
      await manager.clearHistory();
      expect(AsyncStorage.removeItem).toHaveBeenCalledWith(
        '@light_voice_ui_interactions'
      );
    });

    it('should handle storage errors gracefully', async () => {
      (AsyncStorage.removeItem as jest.Mock).mockRejectedValue(
        new Error('Storage error')
      );

      await expect(manager.clearHistory()).resolves.not.toThrow();
    });
  });
});
