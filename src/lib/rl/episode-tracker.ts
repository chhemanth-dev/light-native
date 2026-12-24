/**
 * EpisodeTracker: Manages RL Episode History with Rolling Buffer
 * 
 * Maintains a rolling buffer of the last 1000 episodes for learning analysis,
 * statistics calculation, and cloud sync. Uses FIFO logic to discard oldest
 * episodes when buffer is full.
 * 
 * **Validates: Requirements 3.1, 3.2, 3.4**
 * 
 * @module lib/rl/episode-tracker
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Episode, EpisodeHistory, EpisodeFilters, EpisodeStatistics } from './types';

const STORAGE_KEY = '@light_rl_episode_history';
const MAX_EPISODES = 1000;
const BATCH_SAVE_INTERVAL = 10;

/**
 * EpisodeTracker class
 * 
 * Manages episode history with rolling buffer, querying, and statistics.
 */
export class EpisodeTracker {
  private history: EpisodeHistory;
  private initialized: boolean = false;
  private pendingEpisodes: Episode[] = [];
  private updateCount: number = 0;

  constructor() {
    this.history = {
      episodes: [],
      metadata: {
        totalEpisodes: 0,
        oldestTimestamp: 0,
        newestTimestamp: 0,
      },
    };
  }

  /**
   * Initialize the tracker by loading episode history from storage.
   * Must be called before using other methods.
   * 
   * **Validates: Requirement 3.4**
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as EpisodeHistory;
        
        // Validate and restore history
        if (parsed.episodes && Array.isArray(parsed.episodes)) {
          this.history = parsed;
          
          // Ensure we don't exceed max episodes
          if (this.history.episodes.length > MAX_EPISODES) {
            this.history.episodes = this.history.episodes.slice(-MAX_EPISODES);
          }
        }
      }
      this.initialized = true;
    } catch (error) {
      console.error('[EpisodeTracker] Failed to load episode history:', error);
      this.history = {
        episodes: [],
        metadata: {
          totalEpisodes: 0,
          oldestTimestamp: 0,
          newestTimestamp: 0,
        },
      };
      this.initialized = true;
    }
  }

  /**
   * Add a new episode to the history.
   * Maintains rolling buffer of MAX_EPISODES (1000) using FIFO logic.
   * 
   * **Validates: Requirements 3.1, 3.2**
   * 
   * @param episode - The episode record to add
   */
  async addEpisode(episode: Episode): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }

    // Add to episodes array
    this.history.episodes.push(episode);

    // Keep only last MAX_EPISODES (FIFO)
    if (this.history.episodes.length > MAX_EPISODES) {
      this.history.episodes = this.history.episodes.slice(-MAX_EPISODES);
    }

    // Update metadata
    this.history.metadata.totalEpisodes += 1;
    this.history.metadata.newestTimestamp = episode.timestamp;
    
    if (this.history.episodes.length > 0) {
      this.history.metadata.oldestTimestamp = this.history.episodes[0].timestamp;
    }

    // Add to pending queue for batched persistence
    this.pendingEpisodes.push(episode);
    this.updateCount += 1;

    // Save every BATCH_SAVE_INTERVAL episodes
    if (this.updateCount >= BATCH_SAVE_INTERVAL) {
      await this.saveToStorage();
    }
  }

  /**
   * Query episodes with optional filters.
   * 
   * **Validates: Requirement 3.5**
   * 
   * @param filters - Optional filters to apply
   * @returns Filtered array of episodes
   */
  async queryEpisodes(filters?: EpisodeFilters): Promise<Episode[]> {
    if (!this.initialized) {
      await this.initialize();
    }

    let results = [...this.history.episodes];

    if (!filters) {
      return results;
    }

    // Apply date range filter
    if (filters.startDate !== undefined) {
      results = results.filter(ep => ep.timestamp >= filters.startDate!);
    }
    if (filters.endDate !== undefined) {
      results = results.filter(ep => ep.timestamp <= filters.endDate!);
    }

    // Apply action type filter
    if (filters.actionType !== undefined) {
      results = results.filter(ep => ep.actionType === filters.actionType);
    }

    // Apply state key filter
    if (filters.stateKey !== undefined) {
      results = results.filter(ep => ep.stateKey === filters.stateKey);
    }

    // Apply success filter
    if (filters.successOnly !== undefined && filters.successOnly) {
      results = results.filter(ep => ep.success);
    }

    return results;
  }

  /**
   * Calculate statistics from episode history.
   * 
   * **Validates: Requirements 3.6, 3.7**
   * 
   * @returns Episode statistics object
   */
  async getStatistics(): Promise<EpisodeStatistics> {
    if (!this.initialized) {
      await this.initialize();
    }

    const episodes = this.history.episodes;
    const totalEpisodes = episodes.length;

    if (totalEpisodes === 0) {
      return {
        totalEpisodes: 0,
        successRate: 0,
        averageReward: 0,
        mostCommonState: 'none',
        mostCommonAction: 'none',
        episodesLast24h: 0,
      };
    }

    // Calculate success rate from last 100 episodes
    const last100 = episodes.slice(-100);
    const successCount = last100.filter(ep => ep.success).length;
    const successRate = last100.length > 0 ? (successCount / last100.length) * 100 : 0;

    // Calculate average reward
    const totalReward = episodes.reduce((sum, ep) => sum + ep.rewardValue, 0);
    const averageReward = totalReward / totalEpisodes;

    // Find most common state
    const stateCounts: Record<string, number> = {};
    episodes.forEach(ep => {
      stateCounts[ep.stateKey] = (stateCounts[ep.stateKey] || 0) + 1;
    });
    let mostCommonState = 'none';
    let maxStateCount = 0;
    Object.entries(stateCounts).forEach(([state, count]) => {
      if (count > maxStateCount) {
        mostCommonState = state;
        maxStateCount = count;
      }
    });

    // Find most common action
    const actionCounts: Record<string, number> = {};
    episodes.forEach(ep => {
      actionCounts[ep.actionType] = (actionCounts[ep.actionType] || 0) + 1;
    });
    let mostCommonAction = 'none';
    let maxActionCount = 0;
    Object.entries(actionCounts).forEach(([action, count]) => {
      if (count > maxActionCount) {
        mostCommonAction = action;
        maxActionCount = count;
      }
    });

    // Count episodes in last 24 hours
    const now = Date.now();
    const last24h = now - 24 * 60 * 60 * 1000;
    const episodesLast24h = episodes.filter(ep => ep.timestamp >= last24h).length;

    return {
      totalEpisodes,
      successRate: Math.round(successRate),
      averageReward: Math.round(averageReward * 100) / 100, // Round to 2 decimals
      mostCommonState,
      mostCommonAction,
      episodesLast24h,
    };
  }

  /**
   * Get all episodes (unfiltered).
   * Returns a copy to prevent external mutations.
   * 
   * @returns Array of all episodes
   */
  async getAllEpisodes(): Promise<Episode[]> {
    if (!this.initialized) {
      await this.initialize();
    }
    return [...this.history.episodes];
  }

  /**
   * Get episode history with metadata.
   * 
   * @returns Complete episode history object
   */
  async getHistory(): Promise<EpisodeHistory> {
    if (!this.initialized) {
      await this.initialize();
    }
    return {
      episodes: [...this.history.episodes],
      metadata: { ...this.history.metadata },
    };
  }

  /**
   * Save episode history to AsyncStorage.
   * Handles batched persistence.
   * 
   * **Validates: Requirement 3.4**
   */
  private async saveToStorage(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.history));
      this.pendingEpisodes = [];
      this.updateCount = 0;
    } catch (error) {
      console.error('[EpisodeTracker] Failed to save episode history:', error);
    }
  }

  /**
   * Force save to storage (bypassing batch interval).
   * Useful for ensuring persistence before app shutdown.
   */
  async forceSave(): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }
    await this.saveToStorage();
  }

  /**
   * Clear all episode history.
   * Used for testing or user-requested data deletion.
   */
  async clearHistory(): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }

    this.history = {
      episodes: [],
      metadata: {
        totalEpisodes: 0,
        oldestTimestamp: 0,
        newestTimestamp: 0,
      },
    };
    this.pendingEpisodes = [];
    this.updateCount = 0;

    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.error('[EpisodeTracker] Failed to clear episode history:', error);
    }
  }
}

// Export singleton instance
export const episodeTracker = new EpisodeTracker();
