/**
 * Unit tests for EpisodeTracker
 * 
 * Tests episode history management, querying, and statistics.
 * 
 * **Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5**
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { EpisodeTracker } from '../episode-tracker';
import type { Episode, EpisodeFilters } from '../types';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

describe('EpisodeTracker', () => {
  let tracker: EpisodeTracker;

  beforeEach(() => {
    jest.clearAllMocks();
    tracker = new EpisodeTracker();
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);
    (AsyncStorage.removeItem as jest.Mock).mockResolvedValue(undefined);
  });

  describe('initialize', () => {
    it('should initialize with empty history when no stored data', async () => {
      await tracker.initialize();
      const episodes = await tracker.getAllEpisodes();
      expect(episodes).toEqual([]);
    });

    it('should load episode history from storage on initialize', async () => {
      const storedHistory = {
        episodes: [
          {
            id: '1',
            timestamp: Date.now(),
            stateKey: 'morning_home_high_unlocked_none',
            actionType: 'send_message',
            rewardValue: 1.0,
            userInput: 'send message',
            success: true,
          },
        ],
        metadata: {
          totalEpisodes: 1,
          oldestTimestamp: Date.now(),
          newestTimestamp: Date.now(),
        },
      };
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(storedHistory));

      await tracker.initialize();
      const episodes = await tracker.getAllEpisodes();
      expect(episodes.length).toBe(1);
      expect(episodes[0].id).toBe('1');
    });

    it('should truncate to 1000 episodes when loading from storage', async () => {
      const storedHistory = {
        episodes: Array.from({ length: 1050 }, (_, i) => ({
          id: String(i),
          timestamp: Date.now() + i,
          stateKey: 'test_state',
          actionType: 'test_action',
          rewardValue: 0.5,
          userInput: 'test',
          success: true,
        })),
        metadata: {
          totalEpisodes: 1050,
          oldestTimestamp: Date.now(),
          newestTimestamp: Date.now() + 1049,
        },
      };
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(storedHistory));

      await tracker.initialize();
      const episodes = await tracker.getAllEpisodes();
      expect(episodes.length).toBe(1000);
      expect(episodes[0].id).toBe('50'); // First 50 removed
    });

    it('should handle storage errors gracefully', async () => {
      (AsyncStorage.getItem as jest.Mock).mockRejectedValue(new Error('Storage error'));

      await tracker.initialize();
      const episodes = await tracker.getAllEpisodes();
      expect(episodes).toEqual([]);
    });

    it('should not re-initialize if already initialized', async () => {
      await tracker.initialize();
      await tracker.initialize();
      expect(AsyncStorage.getItem).toHaveBeenCalledTimes(1);
    });
  });

  describe('addEpisode', () => {
    it('should add episode to history', async () => {
      const episode: Episode = {
        id: '1',
        timestamp: Date.now(),
        stateKey: 'morning_home_high_unlocked_none',
        actionType: 'send_message',
        rewardValue: 1.0,
        userInput: 'send message to John',
        success: true,
      };

      await tracker.addEpisode(episode);
      const episodes = await tracker.getAllEpisodes();
      expect(episodes).toContainEqual(episode);
    });

    it('should maintain rolling buffer of 1000 episodes (FIFO)', async () => {
      // Add 1050 episodes
      for (let i = 0; i < 1050; i++) {
        await tracker.addEpisode({
          id: String(i),
          timestamp: Date.now() + i,
          stateKey: 'test_state',
          actionType: 'test_action',
          rewardValue: 0.5,
          userInput: `command ${i}`,
          success: true,
        });
      }

      const episodes = await tracker.getAllEpisodes();
      expect(episodes.length).toBe(1000);
      expect(episodes[0].id).toBe('50'); // First 50 removed (FIFO)
      expect(episodes[999].id).toBe('1049'); // Last one kept
    });

    it('should update metadata correctly', async () => {
      const timestamp1 = Date.now();
      const timestamp2 = timestamp1 + 1000;

      await tracker.addEpisode({
        id: '1',
        timestamp: timestamp1,
        stateKey: 'test',
        actionType: 'test',
        rewardValue: 0.5,
        userInput: 'test',
        success: true,
      });

      await tracker.addEpisode({
        id: '2',
        timestamp: timestamp2,
        stateKey: 'test',
        actionType: 'test',
        rewardValue: 0.5,
        userInput: 'test',
        success: true,
      });

      const history = await tracker.getHistory();
      expect(history.metadata.totalEpisodes).toBe(2);
      expect(history.metadata.oldestTimestamp).toBe(timestamp1);
      expect(history.metadata.newestTimestamp).toBe(timestamp2);
    });

    it('should batch persist every 10 episodes', async () => {
      // Add 9 episodes - should not trigger save
      for (let i = 0; i < 9; i++) {
        await tracker.addEpisode({
          id: String(i),
          timestamp: Date.now(),
          stateKey: 'test',
          actionType: 'test',
          rewardValue: 0.5,
          userInput: 'test',
          success: true,
        });
      }
      expect(AsyncStorage.setItem).not.toHaveBeenCalled();

      // 10th episode should trigger save
      await tracker.addEpisode({
        id: '10',
        timestamp: Date.now(),
        stateKey: 'test',
        actionType: 'test',
        rewardValue: 0.5,
        userInput: 'test',
        success: true,
      });
      expect(AsyncStorage.setItem).toHaveBeenCalledTimes(1);
    });

    it('should handle storage errors gracefully', async () => {
      (AsyncStorage.setItem as jest.Mock).mockRejectedValue(new Error('Storage error'));

      // Add 10 episodes to trigger save
      for (let i = 0; i < 10; i++) {
        await expect(
          tracker.addEpisode({
            id: String(i),
            timestamp: Date.now(),
            stateKey: 'test',
            actionType: 'test',
            rewardValue: 0.5,
            userInput: 'test',
            success: true,
          })
        ).resolves.not.toThrow();
      }
    });
  });

  describe('queryEpisodes', () => {
    beforeEach(async () => {
      // Add sample episodes
      const now = Date.now();
      await tracker.addEpisode({
        id: '1',
        timestamp: now - 1000,
        stateKey: 'morning_home_high_unlocked_none',
        actionType: 'send_message',
        rewardValue: 1.0,
        userInput: 'send message',
        success: true,
      });
      await tracker.addEpisode({
        id: '2',
        timestamp: now,
        stateKey: 'afternoon_work_medium_unlocked_send_message',
        actionType: 'make_call',
        rewardValue: -0.5,
        userInput: 'call John',
        success: false,
      });
      await tracker.addEpisode({
        id: '3',
        timestamp: now + 1000,
        stateKey: 'evening_home_low_locked_make_call',
        actionType: 'send_message',
        rewardValue: 0.5,
        userInput: 'text Sarah',
        success: true,
      });
    });

    it('should return all episodes when no filters', async () => {
      const results = await tracker.queryEpisodes();
      expect(results.length).toBe(3);
    });

    it('should filter by date range', async () => {
      const now = Date.now();
      const filters: EpisodeFilters = {
        startDate: now - 500,
        endDate: now + 1500,
      };
      const results = await tracker.queryEpisodes(filters);
      expect(results.length).toBe(2);
      expect(results.some(ep => ep.id === '1')).toBe(false);
    });

    it('should filter by action type', async () => {
      const filters: EpisodeFilters = {
        actionType: 'send_message',
      };
      const results = await tracker.queryEpisodes(filters);
      expect(results.length).toBe(2);
      expect(results.every(ep => ep.actionType === 'send_message')).toBe(true);
    });

    it('should filter by state key', async () => {
      const filters: EpisodeFilters = {
        stateKey: 'morning_home_high_unlocked_none',
      };
      const results = await tracker.queryEpisodes(filters);
      expect(results.length).toBe(1);
      expect(results[0].id).toBe('1');
    });

    it('should filter by success only', async () => {
      const filters: EpisodeFilters = {
        successOnly: true,
      };
      const results = await tracker.queryEpisodes(filters);
      expect(results.length).toBe(2);
      expect(results.every(ep => ep.success)).toBe(true);
    });

    it('should combine multiple filters', async () => {
      const filters: EpisodeFilters = {
        actionType: 'send_message',
        successOnly: true,
      };
      const results = await tracker.queryEpisodes(filters);
      expect(results.length).toBe(2);
      expect(results.every(ep => ep.actionType === 'send_message' && ep.success)).toBe(true);
    });
  });

  describe('getStatistics', () => {
    it('should return zero statistics when no episodes', async () => {
      const stats = await tracker.getStatistics();
      expect(stats).toEqual({
        totalEpisodes: 0,
        successRate: 0,
        averageReward: 0,
        mostCommonState: 'none',
        mostCommonAction: 'none',
        episodesLast24h: 0,
      });
    });

    it('should calculate success rate from last 100 episodes', async () => {
      // Add 10 episodes: 7 successful, 3 failed
      for (let i = 0; i < 7; i++) {
        await tracker.addEpisode({
          id: `success-${i}`,
          timestamp: Date.now(),
          stateKey: 'test',
          actionType: 'test',
          rewardValue: 0.5,
          userInput: 'test',
          success: true,
        });
      }
      for (let i = 0; i < 3; i++) {
        await tracker.addEpisode({
          id: `fail-${i}`,
          timestamp: Date.now(),
          stateKey: 'test',
          actionType: 'test',
          rewardValue: -0.5,
          userInput: 'test',
          success: false,
        });
      }

      const stats = await tracker.getStatistics();
      expect(stats.successRate).toBe(70); // 7/10 = 70%
    });

    it('should calculate average reward', async () => {
      await tracker.addEpisode({
        id: '1',
        timestamp: Date.now(),
        stateKey: 'test',
        actionType: 'test',
        rewardValue: 1.0,
        userInput: 'test',
        success: true,
      });
      await tracker.addEpisode({
        id: '2',
        timestamp: Date.now(),
        stateKey: 'test',
        actionType: 'test',
        rewardValue: 0.5,
        userInput: 'test',
        success: true,
      });
      await tracker.addEpisode({
        id: '3',
        timestamp: Date.now(),
        stateKey: 'test',
        actionType: 'test',
        rewardValue: -0.5,
        userInput: 'test',
        success: false,
      });

      const stats = await tracker.getStatistics();
      expect(stats.averageReward).toBeCloseTo(0.33, 1); // (1.0 + 0.5 - 0.5) / 3 = 0.33
    });

    it('should identify most common state', async () => {
      await tracker.addEpisode({
        id: '1',
        timestamp: Date.now(),
        stateKey: 'state_a',
        actionType: 'test',
        rewardValue: 0.5,
        userInput: 'test',
        success: true,
      });
      await tracker.addEpisode({
        id: '2',
        timestamp: Date.now(),
        stateKey: 'state_b',
        actionType: 'test',
        rewardValue: 0.5,
        userInput: 'test',
        success: true,
      });
      await tracker.addEpisode({
        id: '3',
        timestamp: Date.now(),
        stateKey: 'state_a',
        actionType: 'test',
        rewardValue: 0.5,
        userInput: 'test',
        success: true,
      });

      const stats = await tracker.getStatistics();
      expect(stats.mostCommonState).toBe('state_a');
    });

    it('should identify most common action', async () => {
      await tracker.addEpisode({
        id: '1',
        timestamp: Date.now(),
        stateKey: 'test',
        actionType: 'send_message',
        rewardValue: 0.5,
        userInput: 'test',
        success: true,
      });
      await tracker.addEpisode({
        id: '2',
        timestamp: Date.now(),
        stateKey: 'test',
        actionType: 'make_call',
        rewardValue: 0.5,
        userInput: 'test',
        success: true,
      });
      await tracker.addEpisode({
        id: '3',
        timestamp: Date.now(),
        stateKey: 'test',
        actionType: 'send_message',
        rewardValue: 0.5,
        userInput: 'test',
        success: true,
      });

      const stats = await tracker.getStatistics();
      expect(stats.mostCommonAction).toBe('send_message');
    });

    it('should count episodes in last 24 hours', async () => {
      const now = Date.now();
      const yesterday = now - 25 * 60 * 60 * 1000; // 25 hours ago

      await tracker.addEpisode({
        id: '1',
        timestamp: yesterday,
        stateKey: 'test',
        actionType: 'test',
        rewardValue: 0.5,
        userInput: 'test',
        success: true,
      });
      await tracker.addEpisode({
        id: '2',
        timestamp: now,
        stateKey: 'test',
        actionType: 'test',
        rewardValue: 0.5,
        userInput: 'test',
        success: true,
      });

      const stats = await tracker.getStatistics();
      expect(stats.episodesLast24h).toBe(1);
    });
  });

  describe('clearHistory', () => {
    it('should clear all episodes', async () => {
      await tracker.addEpisode({
        id: '1',
        timestamp: Date.now(),
        stateKey: 'test',
        actionType: 'test',
        rewardValue: 0.5,
        userInput: 'test',
        success: true,
      });

      await tracker.clearHistory();
      const episodes = await tracker.getAllEpisodes();
      expect(episodes).toEqual([]);
    });

    it('should remove history from storage', async () => {
      await tracker.clearHistory();
      expect(AsyncStorage.removeItem).toHaveBeenCalledWith('@light_rl_episode_history');
    });

    it('should reset metadata', async () => {
      await tracker.addEpisode({
        id: '1',
        timestamp: Date.now(),
        stateKey: 'test',
        actionType: 'test',
        rewardValue: 0.5,
        userInput: 'test',
        success: true,
      });

      await tracker.clearHistory();
      const history = await tracker.getHistory();
      expect(history.metadata.totalEpisodes).toBe(0);
      expect(history.metadata.oldestTimestamp).toBe(0);
      expect(history.metadata.newestTimestamp).toBe(0);
    });
  });
});
