/**
 * VoiceBottomBar - New Badge Tests
 * 
 * Tests for the "New" badge feature (Requirement 17.5)
 * 
 * **Validates: Requirements 17.5**
 * 
 * @module components/voice-ui/__tests__/VoiceBottomBar-new-badge
 */

import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import VoiceBottomBar from '../VoiceBottomBar';
import { STORAGE_KEYS, NEW_BADGE } from '../constants';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

// Mock @expo/vector-icons
jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

// Mock react-native-safe-area-context
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: 0, top: 0, left: 0, right: 0 }),
}));

// Mock WaveformVisualizer
jest.mock('../WaveformVisualizer', () => 'WaveformVisualizer');

// Mock StateIndicator
jest.mock('../StateIndicator', () => 'StateIndicator');

describe('VoiceBottomBar - New Badge Feature', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  /**
   * Test: Badge should appear on first use
   * Requirement: 17.5
   */
  it('should show "New" badge on first use and store timestamp', async () => {
    // Mock first time usage (no stored timestamp)
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);

    const { getByText, getByLabelText } = render(
      <VoiceBottomBar
        state="idle"
        onTap={() => {}}
        onSwipeUp={() => {}}
      />
    );

    // Wait for async storage check to complete
    await waitFor(() => {
      expect(AsyncStorage.getItem).toHaveBeenCalledWith(
        STORAGE_KEYS.newBadgeFirstShown
      );
    });

    // Verify timestamp was stored
    await waitFor(() => {
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        STORAGE_KEYS.newBadgeFirstShown,
        expect.any(String)
      );
    });

    // Verify badge is visible
    await waitFor(() => {
      const badge = getByText('NEW');
      expect(badge).toBeTruthy();
    });

    // Verify accessibility
    await waitFor(() => {
      const badge = getByLabelText('New feature');
      expect(badge).toBeTruthy();
    });
  });

  /**
   * Test: Badge should still appear within 7-day window
   * Requirement: 17.5
   */
  it('should show "New" badge within 7-day window', async () => {
    // Mock timestamp from 3 days ago
    const threeDaysAgo = Date.now() - (3 * 24 * 60 * 60 * 1000);
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(threeDaysAgo.toString());

    const { getByText } = render(
      <VoiceBottomBar
        state="idle"
        onTap={() => {}}
        onSwipeUp={() => {}}
      />
    );

    // Wait for badge to appear
    await waitFor(() => {
      const badge = getByText('NEW');
      expect(badge).toBeTruthy();
    });

    // Should not store new timestamp (already exists)
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
  });

  /**
   * Test: Badge should not appear after 7 days
   * Requirement: 17.5 - "Remove badge after 7 days"
   */
  it('should NOT show "New" badge after 7 days', async () => {
    // Mock timestamp from 8 days ago (beyond 7-day window)
    const eightDaysAgo = Date.now() - (8 * 24 * 60 * 60 * 1000);
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(eightDaysAgo.toString());

    const { queryByText } = render(
      <VoiceBottomBar
        state="idle"
        onTap={() => {}}
        onSwipeUp={() => {}}
      />
    );

    // Wait for async storage check to complete
    await waitFor(() => {
      expect(AsyncStorage.getItem).toHaveBeenCalledWith(
        STORAGE_KEYS.newBadgeFirstShown
      );
    });

    // Verify badge is NOT visible
    await waitFor(() => {
      const badge = queryByText('NEW');
      expect(badge).toBeNull();
    });
  });

  /**
   * Test: Badge should not appear on error
   * Requirement: 17.5 - Graceful error handling
   */
  it('should NOT show badge if AsyncStorage fails', async () => {
    // Mock AsyncStorage error
    (AsyncStorage.getItem as jest.Mock).mockRejectedValue(
      new Error('Storage error')
    );

    const { queryByText } = render(
      <VoiceBottomBar
        state="idle"
        onTap={() => {}}
        onSwipeUp={() => {}}
      />
    );

    // Wait for error handling
    await waitFor(() => {
      expect(AsyncStorage.getItem).toHaveBeenCalled();
    });

    // Badge should not be visible on error
    const badge = queryByText('NEW');
    expect(badge).toBeNull();
  });

  /**
   * Test: Badge should disappear exactly at 7-day boundary
   * Requirement: 17.5
   */
  it('should hide badge exactly at 7-day boundary', async () => {
    // Mock timestamp exactly 7 days ago
    const exactlySevenDays = Date.now() - NEW_BADGE.displayDuration;
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(exactlySevenDays.toString());

    const { queryByText } = render(
      <VoiceBottomBar
        state="idle"
        onTap={() => {}}
        onSwipeUp={() => {}}
      />
    );

    // Badge should still be visible at exactly 7 days
    await waitFor(() => {
      const badge = queryByText('NEW');
      // At exactly the boundary, it should NOT be visible (elapsed >= displayDuration)
      expect(badge).toBeNull();
    });
  });

  /**
   * Test: Badge visibility should be independent of assistant state
   * Requirement: 17.5
   */
  it('should show badge regardless of assistant state', async () => {
    // Mock first time usage
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);

    const states: Array<'idle' | 'listening' | 'thinking' | 'speaking' | 'error'> = [
      'idle',
      'listening',
      'thinking',
      'speaking',
      'error',
    ];

    for (const state of states) {
      const { getByText, unmount } = render(
        <VoiceBottomBar
          state={state}
          onTap={() => {}}
          onSwipeUp={() => {}}
        />
      );

      // Badge should be visible in all states
      await waitFor(() => {
        const badge = getByText('NEW');
        expect(badge).toBeTruthy();
      });

      unmount();
      jest.clearAllMocks();
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
      (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);
    }
  });
});
