/**
 * ConflictResolver for Multi-Device Learning Data Merging
 * 
 * This module handles the intelligent merging of Q-tables, episode histories,
 * and feedback logs from multiple devices. It resolves conflicts by prioritizing
 * higher confidence data (visit counts) and validates data integrity.
 * 
 * **Validates: Requirements 5.1-5.10**
 * 
 * @module sync/conflict-resolver
 */

import {
  QTable,
  QTableEntry,
  Episode,
  FeedbackEntry,
  RewardStatistics,
  LearningData,
  MergeResult,
} from '../rl/types';

/**
 * ConflictResolver handles merging learning data from multiple devices.
 * 
 * Key responsibilities:
 * - Merge Q-tables by comparing visit counts
 * - Merge episode histories chronologically
 * - Deduplicate feedback logs
 * - Validate and discard corrupted data
 * - Recalculate statistics after merge
 * 
 * **Validates: Requirements 5.1-5.10**
 */
export class ConflictResolver {
  private static readonly MIN_Q_VALUE = -10;
  private static readonly MAX_Q_VALUE = 10;
  private static readonly MAX_EPISODES = 1000;
  
  /**
   * Merge Q-tables from local and remote sources.
   * 
   * Algorithm:
   * 1. Collect all unique (state, action) pairs
   * 2. For each pair, compare visit counts (higher = more confident)
   * 3. If visit counts equal, use higher Q-value
   * 4. Sum visit counts from both devices
   * 5. Track conflicts for logging
   * 
   * **Validates: Requirements 5.1-5.4**
   * 
   * @param local Local Q-table
   * @param remote Remote Q-table
   * @returns Merged Q-table with conflict information
   */
  mergeQTables(local: QTable, remote: QTable): {
    merged: QTable;
    conflicts: Array<{ type: string; resolution: string; details: any }>;
  } {
    const merged: QTable = {
      entries: new Map(),
      metadata: {
        totalUpdates: local.metadata.totalUpdates + remote.metadata.totalUpdates,
        createdAt: Math.min(local.metadata.createdAt, remote.metadata.createdAt),
        lastModified: Date.now(),
      },
    };
    
    const conflicts: Array<{ type: 'q-value' | 'episode-duplicate' | 'data-corruption'; resolution: string; details: any }> = [];
    
    // Collect all unique (state, action) pairs from both tables
    const allStateKeys = new Set([
      ...Array.from(local.entries.keys()),
      ...Array.from(remote.entries.keys()),
    ]);
    
    for (const stateKey of Array.from(allStateKeys)) {
      const localStateMap = local.entries.get(stateKey);
      const remoteStateMap = remote.entries.get(stateKey);
      
      if (!merged.entries.has(stateKey)) {
        merged.entries.set(stateKey, new Map());
      }
      const mergedStateMap = merged.entries.get(stateKey)!;
      
      // Get all action types for this state
      const allActionTypes = new Set([
        ...(localStateMap ? Array.from(localStateMap.keys()) : []),
        ...(remoteStateMap ? Array.from(remoteStateMap.keys()) : []),
      ]);
      
      for (const actionType of Array.from(allActionTypes)) {
        const localEntry = localStateMap?.get(actionType);
        const remoteEntry = remoteStateMap?.get(actionType);
        
        if (localEntry && remoteEntry) {
          // Both devices have this state-action pair - resolve conflict
          const mergedEntry = this.resolveQTableConflict(
            localEntry,
            remoteEntry,
            stateKey,
            actionType
          );
          
          mergedStateMap.set(actionType, mergedEntry.entry);
          
          if (mergedEntry.hadConflict) {
            conflicts.push(mergedEntry.conflict!);
          }
        } else if (localEntry) {
          // Only local has this entry
          mergedStateMap.set(actionType, { ...localEntry });
        } else if (remoteEntry) {
          // Only remote has this entry
          mergedStateMap.set(actionType, { ...remoteEntry });
        }
      }
    }
    
    return { merged, conflicts };
  }
  
  /**
   * Resolve conflict for a single Q-table entry.
   * 
   * **Validates: Requirements 5.2, 5.3, 5.4**
   * 
   * @param local Local entry
   * @param remote Remote entry
   * @param stateKey State key for logging
   * @param actionType Action type for logging
   * @returns Resolved entry with conflict information
   */
  private resolveQTableConflict(
    local: QTableEntry,
    remote: QTableEntry,
    stateKey: string,
    actionType: string
  ): {
    entry: QTableEntry;
    hadConflict: boolean;
    conflict?: { type: string; resolution: string; details: any };
  } {
    let selectedQValue: number;
    let resolution: string;
    let hadConflict = false;
    
    // Compare visit counts (higher visit count = more confident Q-value)
    if (local.visitCount > remote.visitCount) {
      selectedQValue = local.qValue;
      resolution = `Used local Q-value (visitCount: ${local.visitCount} > ${remote.visitCount})`;
      hadConflict = true;
    } else if (remote.visitCount > local.visitCount) {
      selectedQValue = remote.qValue;
      resolution = `Used remote Q-value (visitCount: ${remote.visitCount} > ${local.visitCount})`;
      hadConflict = true;
    } else {
      // Equal visit counts - use higher Q-value
      if (local.qValue >= remote.qValue) {
        selectedQValue = local.qValue;
        resolution = `Equal visitCount, used higher local Q-value (${local.qValue} >= ${remote.qValue})`;
      } else {
        selectedQValue = remote.qValue;
        resolution = `Equal visitCount, used higher remote Q-value (${remote.qValue} > ${local.qValue})`;
      }
      hadConflict = Math.abs(local.qValue - remote.qValue) > 0.01;
    }
    
    const mergedEntry: QTableEntry = {
      stateKey,
      actionType,
      qValue: selectedQValue,
      visitCount: local.visitCount + remote.visitCount, // Sum visit counts
      lastUpdated: Math.max(local.lastUpdated, remote.lastUpdated),
    };
    
    const conflict = hadConflict ? {
      type: 'q-value' as const,
      resolution,
      details: {
        stateKey,
        actionType,
        local: { qValue: local.qValue, visitCount: local.visitCount },
        remote: { qValue: remote.qValue, visitCount: remote.visitCount },
        merged: { qValue: mergedEntry.qValue, visitCount: mergedEntry.visitCount },
      },
    } : undefined;
    
    return { entry: mergedEntry, hadConflict, conflict };
  }
  
  /**
   * Merge episode histories from local and remote sources.
   * 
   * Algorithm:
   * 1. Combine episodes from both sources
   * 2. Sort chronologically by timestamp
   * 3. Remove duplicates (same timestamp + userInput)
   * 4. Truncate to newest 1000 episodes
   * 
   * **Validates: Requirement 5.5**
   * 
   * @param local Local episodes
   * @param remote Remote episodes
   * @returns Merged episodes (newest 1000)
   */
  mergeEpisodes(local: Episode[], remote: Episode[]): Episode[] {
    // Combine episodes from both sources
    const combined = [...local, ...remote];
    
    // Sort chronologically by timestamp (newest first for easier truncation)
    combined.sort((a, b) => b.timestamp - a.timestamp);
    
    // Remove duplicates based on timestamp and userInput hash
    const seen = new Set<string>();
    const deduplicated: Episode[] = [];
    
    for (const episode of combined) {
      const key = this.generateEpisodeKey(episode);
      if (!seen.has(key)) {
        seen.add(key);
        deduplicated.push(episode);
      }
    }
    
    // Truncate to newest 1000 episodes
    return deduplicated.slice(0, ConflictResolver.MAX_EPISODES);
  }
  
  /**
   * Generate a unique key for episode deduplication.
   * 
   * @param episode Episode to generate key for
   * @returns Unique key string
   */
  private generateEpisodeKey(episode: Episode): string {
    return `${episode.timestamp}_${this.hashString(episode.userInput)}`;
  }
  
  /**
   * Simple hash function for strings.
   * 
   * @param str String to hash
   * @returns Hash value
   */
  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return hash;
  }
  
  /**
   * Merge feedback logs from local and remote sources.
   * 
   * Algorithm:
   * 1. Union of all unique entries
   * 2. Deduplicate by timestamp + userInput
   * 
   * **Validates: Requirement 5.6**
   * 
   * @param local Local feedback log
   * @param remote Remote feedback log
   * @returns Merged feedback log
   */
  mergeFeedbackLogs(local: FeedbackEntry[], remote: FeedbackEntry[]): FeedbackEntry[] {
    // Combine feedback from both sources
    const combined = [...local, ...remote];
    
    // Sort by timestamp (newest first)
    combined.sort((a, b) => b.timestamp - a.timestamp);
    
    // Remove duplicates based on timestamp and userInput hash
    const seen = new Set<string>();
    const deduplicated: FeedbackEntry[] = [];
    
    for (const entry of combined) {
      const key = this.generateFeedbackKey(entry);
      if (!seen.has(key)) {
        seen.add(key);
        deduplicated.push(entry);
      }
    }
    
    return deduplicated;
  }
  
  /**
   * Generate a unique key for feedback entry deduplication.
   * 
   * @param entry Feedback entry to generate key for
   * @returns Unique key string
   */
  private generateFeedbackKey(entry: FeedbackEntry): string {
    return `${entry.timestamp}_${this.hashString(entry.userInput)}`;
  }
  
  /**
   * Validate and clean learning data, discarding corrupted entries.
   * 
   * Validation rules:
   * - Q-values must be in range [-10, 10]
   * - Visit counts must be non-negative
   * - Timestamps must be valid Unix milliseconds (> 0, < 2^53)
   * 
   * **Validates: Requirement 5.8**
   * 
   * @param data Learning data to validate
   * @returns Validated and cleaned data with corruption report
   */
  validateAndClean(data: LearningData): {
    cleaned: LearningData;
    corruptedCount: number;
    errors: string[];
  } {
    const errors: string[] = [];
    let corruptedCount = 0;
    
    // Validate Q-table entries
    const cleanedQTableEntries = data.qTable.entries.filter((entry) => {
      const issues: string[] = [];
      
      // Check Q-value range
      if (entry.qValue < ConflictResolver.MIN_Q_VALUE || entry.qValue > ConflictResolver.MAX_Q_VALUE) {
        issues.push(`Q-value ${entry.qValue} out of range [-10, 10]`);
      }
      
      // Check visit count
      if (entry.visitCount < 0 || !Number.isInteger(entry.visitCount)) {
        issues.push(`Invalid visit count: ${entry.visitCount}`);
      }
      
      // Check timestamp
      if (!this.isValidTimestamp(entry.lastUpdated)) {
        issues.push(`Invalid timestamp: ${entry.lastUpdated}`);
      }
      
      // Check for required fields
      if (!entry.stateKey || !entry.actionType) {
        issues.push('Missing required fields (stateKey or actionType)');
      }
      
      if (issues.length > 0) {
        corruptedCount++;
        errors.push(`Q-table entry [${entry.stateKey}, ${entry.actionType}]: ${issues.join(', ')}`);
        return false;
      }
      
      return true;
    });
    
    // Validate episodes
    const cleanedEpisodes = data.episodeHistory.episodes.filter((episode) => {
      const issues: string[] = [];
      
      // Check timestamp
      if (!this.isValidTimestamp(episode.timestamp)) {
        issues.push(`Invalid timestamp: ${episode.timestamp}`);
      }
      
      // Check reward value
      if (episode.rewardValue < -1.0 || episode.rewardValue > 1.0) {
        issues.push(`Reward value ${episode.rewardValue} out of range [-1, 1]`);
      }
      
      // Check required fields
      if (!episode.id || !episode.stateKey || !episode.actionType) {
        issues.push('Missing required fields');
      }
      
      if (issues.length > 0) {
        corruptedCount++;
        errors.push(`Episode ${episode.id}: ${issues.join(', ')}`);
        return false;
      }
      
      return true;
    });
    
    // Validate feedback log
    const cleanedFeedback = data.feedbackLog.filter((entry) => {
      const issues: string[] = [];
      
      // Check timestamp
      if (!this.isValidTimestamp(entry.timestamp)) {
        issues.push(`Invalid timestamp: ${entry.timestamp}`);
      }
      
      // Check required fields
      if (!entry.userInput || !entry.actionType) {
        issues.push('Missing required fields');
      }
      
      // Check feedback type
      if (entry.feedbackType !== 'positive' && entry.feedbackType !== 'negative') {
        issues.push(`Invalid feedback type: ${entry.feedbackType}`);
      }
      
      if (issues.length > 0) {
        corruptedCount++;
        errors.push(`Feedback entry at ${entry.timestamp}: ${issues.join(', ')}`);
        return false;
      }
      
      return true;
    });
    
    const cleaned: LearningData = {
      ...data,
      qTable: {
        ...data.qTable,
        entries: cleanedQTableEntries,
      },
      episodeHistory: {
        episodes: cleanedEpisodes,
        metadata: {
          ...data.episodeHistory.metadata,
          totalEpisodes: cleanedEpisodes.length,
        },
      },
      feedbackLog: cleanedFeedback,
    };
    
    return { cleaned, corruptedCount, errors };
  }
  
  /**
   * Check if a timestamp is valid Unix milliseconds.
   * 
   * @param timestamp Timestamp to validate
   * @returns True if valid
   */
  private isValidTimestamp(timestamp: number): boolean {
    // Must be positive and less than Number.MAX_SAFE_INTEGER
    // Also must be reasonable (after year 1970, before year 3000)
    const minTimestamp = 0; // Jan 1, 1970 (Unix epoch)
    const maxTimestamp = 32503680000000; // Jan 1, 3000
    
    return (
      timestamp >= minTimestamp &&
      timestamp <= maxTimestamp &&
      Number.isSafeInteger(timestamp)
    );
  }
  
  /**
   * Recalculate reward statistics after merging data.
   * 
   * **Validates: Requirement 5.7**
   * 
   * @param episodes Merged episodes
   * @param qTable Merged Q-table (optional, for additional metrics)
   * @returns Recalculated statistics
   */
  recalculateStatistics(episodes: Episode[], qTable?: QTable): RewardStatistics {
    if (episodes.length === 0) {
      return {
        totalRewards: 0,
        averageReward: 0,
        successRate: 0,
        rewardsByActionType: new Map(),
        lastCalculated: Date.now(),
      };
    }
    
    // Calculate overall statistics
    const totalRewards = episodes.reduce((sum, ep) => sum + ep.rewardValue, 0);
    const averageReward = totalRewards / episodes.length;
    const successCount = episodes.filter(ep => ep.success).length;
    const successRate = (successCount / episodes.length) * 100;
    
    // Calculate statistics by action type
    const actionTypeMap = new Map<string, {
      rewards: number[];
      successes: number;
      count: number;
    }>();
    
    for (const episode of episodes) {
      if (!actionTypeMap.has(episode.actionType)) {
        actionTypeMap.set(episode.actionType, {
          rewards: [],
          successes: 0,
          count: 0,
        });
      }
      
      const stats = actionTypeMap.get(episode.actionType)!;
      stats.rewards.push(episode.rewardValue);
      stats.count++;
      if (episode.success) {
        stats.successes++;
      }
    }
    
    // Convert to final format
    const rewardsByActionType = new Map<string, {
      count: number;
      avgReward: number;
      successRate: number;
    }>();
    
    for (const [actionType, stats] of Array.from(actionTypeMap.entries())) {
      const avgReward = stats.rewards.reduce((a, b) => a + b, 0) / stats.rewards.length;
      const successRate = (stats.successes / stats.count) * 100;
      
      rewardsByActionType.set(actionType, {
        count: stats.count,
        avgReward,
        successRate,
      });
    }
    
    return {
      totalRewards,
      averageReward,
      successRate,
      rewardsByActionType,
      lastCalculated: Date.now(),
    };
  }
  
  /**
   * Perform a complete merge of learning data from multiple devices.
   * 
   * This is the main entry point that orchestrates all merge operations:
   * 1. Validate and clean data
   * 2. Merge Q-tables
   * 3. Merge episodes
   * 4. Merge feedback logs
   * 5. Recalculate statistics
   * 
   * **Validates: Requirements 5.1-5.10**
   * 
   * @param localData Local learning data
   * @param remoteSources Array of remote learning data from different devices
   * @returns Complete merge result with all conflicts tracked
   */
  mergeAll(localData: LearningData, remoteSources: LearningData[]): MergeResult {
    const startTime = Date.now();
    
    // Track all sources
    const sourcesProcessed = remoteSources.map(source => ({
      deviceId: source.deviceId,
      timestamp: source.uploadTimestamp,
      entriesCount: source.qTable.entries.length,
    }));
    
    // Add local source
    sourcesProcessed.unshift({
      deviceId: localData.deviceId,
      timestamp: localData.uploadTimestamp,
      entriesCount: localData.qTable.entries.length,
    });
    
    // Validate and clean all data sources
    const cleanedLocal = this.validateAndClean(localData);
    const cleanedRemotes = remoteSources.map(source => this.validateAndClean(source));
    
    const allConflicts: Array<{ type: 'q-value' | 'episode-duplicate' | 'data-corruption'; resolution: string; details: any }> = [];
    
    // Report any corrupted data
    if (cleanedLocal.corruptedCount > 0) {
      console.warn(`Found ${cleanedLocal.corruptedCount} corrupted entries in local data:`, cleanedLocal.errors);
      allConflicts.push({
        type: 'data-corruption',
        resolution: `Discarded ${cleanedLocal.corruptedCount} corrupted local entries`,
        details: { source: 'local', errors: cleanedLocal.errors },
      });
    }
    
    for (let i = 0; i < cleanedRemotes.length; i++) {
      const cleaned = cleanedRemotes[i];
      if (cleaned.corruptedCount > 0) {
        console.warn(`Found ${cleaned.corruptedCount} corrupted entries in remote data ${i}:`, cleaned.errors);
        allConflicts.push({
          type: 'data-corruption',
          resolution: `Discarded ${cleaned.corruptedCount} corrupted remote entries from device ${remoteSources[i].deviceId}`,
          details: { source: `remote-${i}`, deviceId: remoteSources[i].deviceId, errors: cleaned.errors },
        });
      }
    }
    
    // Convert cleaned data to Q-table format
    const localQTable = this.deserializeQTable(cleanedLocal.cleaned.qTable);
    
    // Merge Q-tables from all sources
    let mergedQTable = localQTable;
    for (let i = 0; i < cleanedRemotes.length; i++) {
      const remoteQTable = this.deserializeQTable(cleanedRemotes[i].cleaned.qTable);
      const mergeResult = this.mergeQTables(mergedQTable, remoteQTable);
      mergedQTable = mergeResult.merged;
      allConflicts.push(...mergeResult.conflicts);
    }
    
    // Merge episodes from all sources
    let mergedEpisodes = cleanedLocal.cleaned.episodeHistory.episodes;
    for (const cleaned of cleanedRemotes) {
      mergedEpisodes = this.mergeEpisodes(mergedEpisodes, cleaned.cleaned.episodeHistory.episodes);
    }
    
    // Merge feedback logs from all sources
    let mergedFeedback = cleanedLocal.cleaned.feedbackLog;
    for (const cleaned of cleanedRemotes) {
      mergedFeedback = this.mergeFeedbackLogs(mergedFeedback, cleaned.cleaned.feedbackLog);
    }
    
    // Recalculate statistics
    const mergedStatistics = this.recalculateStatistics(mergedEpisodes, mergedQTable);
    
    const duration = Date.now() - startTime;
    console.log(`Merge completed in ${duration}ms. Processed ${sourcesProcessed.length} sources, resolved ${allConflicts.length} conflicts.`);
    
    return {
      mergedQTable,
      mergedEpisodes,
      mergedFeedback,
      mergedStatistics,
      conflicts: allConflicts,
      sourcesProcessed,
    };
  }
  
  /**
   * Convert serialized Q-table to in-memory Map structure.
   * 
   * @param serialized Serialized Q-table
   * @returns In-memory Q-table
   */
  private deserializeQTable(serialized: LearningData['qTable']): QTable {
    const entries = new Map<string, Map<string, QTableEntry>>();
    
    for (const entry of serialized.entries) {
      if (!entries.has(entry.stateKey)) {
        entries.set(entry.stateKey, new Map());
      }
      entries.get(entry.stateKey)!.set(entry.actionType, entry);
    }
    
    return {
      entries,
      metadata: serialized.metadata,
    };
  }
}

// Export singleton instance
export const conflictResolver = new ConflictResolver();
