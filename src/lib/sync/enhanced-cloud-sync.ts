/**
 * Enhanced Cloud Sync
 * 
 * Extends the existing LightCloudSync class to add:
 * - AES-256-GCM encryption for RL learning data
 * - Multi-device conflict resolution
 * - Scheduled automatic sync with WiFi/battery constraints
 * 
 * This orchestrator brings together:
 * - EncryptionService: Encrypts Q-tables and episode history
 * - ConflictResolver: Merges data from multiple devices
 * - SyncScheduler: Handles automatic sync scheduling
 * 
 * Requirements: 4.9
 */

import { LightCloudSync } from '../light-cloud-sync';
import { EncryptionService } from './encryption-service';
import { ConflictResolver } from './conflict-resolver';
import { SyncScheduler } from './sync-scheduler';
import type {
  SyncResult,
  RestoreResult,
  SyncStatus,
  SyncConditionsCheck,
  LearningData,
  EncryptedLearningData,
  QTable,
  Episode,
  FeedbackEntry,  RewardStatistics} from '../rl/types';

/**
 * EnhancedCloudSync
 * 
 * Extends the base cloud sync with encrypted RL data synchronization.
 * Maintains backward compatibility with existing pattern/knowledge sync
 * while adding new capabilities for Q-learning data.
 */
export class EnhancedCloudSync extends LightCloudSync {
  private encryptionService: EncryptionService;
  private conflictResolver: ConflictResolver;
  private syncScheduler: SyncScheduler;
  private initialized = false;
  private enhancedToken: string | null = null;
  private enhancedGistId: string | null = null;
constructor() {
    super();
    this.encryptionService = new EncryptionService();
    this.conflictResolver = new ConflictResolver();
    this.syncScheduler = new SyncScheduler({
      checkIntervalMs: 60 * 60 * 1000, // Check every hour
      syncIntervalMs: 24 * 60 * 60 * 1000, // Sync every 24 hours
    });
  }

/**
   * Initialize enhanced cloud sync with GitHub token
   * 
   * Sets up:
   * - Base cloud sync (patterns, knowledge, demonstrations)
   * - Encryption service with derived key
   * - Conflict resolver for multi-device merging
   * - Sync scheduler with automatic sync
   * 
   * @param githubToken - GitHub personal access token for Gist API
   * @throws Error if initialization fails
   * 
   * Requirements: 4.9
   */
  async initializeWithToken(githubToken: string): Promise<void> {
    if (this.initialized) {
      console.log('âš ï¸ EnhancedCloudSync already initialized');
      return;
    }

    try {
      console.log('ðŸ”§ Initializing EnhancedCloudSync...');

      // Initialize base cloud sync for existing functionality
      await super.initialize();
      await super.enable(githubToken);

      // Store token for RL data encryption
      this.enhancedToken = githubToken;

      // Load gist ID if exists
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
      this.enhancedGistId = await AsyncStorage.getItem('@light_sync_gist_id');

      // Encryption service is ready to use (no initialization needed)
      console.log('ðŸ” EncryptionService ready');

      // Conflict resolver is stateless (no initialization needed)
      console.log('ðŸ”€ ConflictResolver ready');

      // Start sync scheduler for automatic syncs
      // Note: We'll set up the actual sync callback in a future task
      console.log('â° SyncScheduler ready');

      this.initialized = true;
      console.log('âœ… EnhancedCloudSync initialized successfully');
    } catch (error) {
      console.error('âŒ EnhancedCloudSync initialization failed:', error);
      throw error;
    }
  }

  /**
   * Check if enhanced sync is initialized
   */
  isInitialized(): boolean {
    return this.initialized;
  }

  /**
   * Get encryption service instance
   * @internal Used by other sync components
   */
  getEncryptionService(): EncryptionService {
    return this.encryptionService;
  }

  /**
   * Get conflict resolver instance
   * @internal Used by other sync components
   */
  getConflictResolver(): ConflictResolver {
    return this.conflictResolver;
  }

  /**
   * Get sync scheduler instance
   * @internal Used by other sync components
   */
  getSyncScheduler(): SyncScheduler {
    return this.syncScheduler;
  }

  /**
   * Manual sync: Collect, encrypt, and upload learning data
   * 
   * **Task 12.2: Implement manual sync flow**
   * 
   * Flow:
   * 1. Collect learning data from RLAgent, EpisodeTracker, RewardCalculator
   * 2. Anonymize PII in episode history
   * 3. Serialize to JSON
   * 4. Compress and encrypt using EncryptionService
   * 5. Upload to GitHub Gist as "light-learning-data.json.enc"
   * 6. Log sync attempt with timestamp, size, duration
   * 
   * Requirements: 4.1, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 6.5, 6.7
   * 
   * @returns SyncResult with success status and details
   */
  async syncNow(): Promise<SyncResult> {
    const startTime = Date.now();
    
    try {
      if (!this.initialized) {
        throw new Error('EnhancedCloudSync not initialized. Call initialize() first.');
      }

      if (!this.enhancedToken) {
        throw new Error('GitHub token not configured');
      }

      console.log('ðŸ”„ Starting manual sync...');

      // Step 1: Collect learning data
      const { rlAgent } = await import('../rl/q-learning-agent');
      const { episodeTracker } = await import('../rl/episode-tracker');
      const { rewardCalculator } = await import('../rl/reward-calculator');

      const qTableData = rlAgent.exportQTable();
      const episodeHistory = await episodeTracker.getHistory();
      const feedbackLog = await rewardCalculator.exportFeedbackLog();
      const statistics = rlAgent.getStatistics();
      const episodeStats = await episodeTracker.getStatistics();

      // Calculate reward statistics for export
      const rewardStats: RewardStatistics = {
        totalRewards: statistics.averageQValue * statistics.totalEntries,
        averageReward: statistics.averageQValue,
        successRate: episodeStats.successRate,
        rewardsByActionType: new Map<string, any>(),
        lastCalculated: Date.now(),
      };

      // Step 2: Anonymize PII in episodes
      const anonymizedEpisodes = episodeHistory.episodes.map(ep => ({
        ...ep,
        userInput: '[ANONYMIZED]', // Privacy: strip user input
      }));

      // Step 3: Build LearningData package
      const deviceId = await this.getDeviceId();
      const learningData: LearningData = {
        version: '1.0.0',
        deviceId,
        uploadTimestamp: Date.now(),
        qTable: {
          entries: qTableData.entries,
          metadata: qTableData.metadata,
        },
        episodeHistory: {
          episodes: anonymizedEpisodes,
          metadata: episodeHistory.metadata,
        },
        feedbackLog,
        statistics: {
          totalRewards: rewardStats.totalRewards,
          averageReward: rewardStats.averageReward,
          successRate: rewardStats.successRate,
          rewardsByActionType: rewardStats.rewardsByActionType,
          lastCalculated: Date.now(),
        },
      };

      // Step 4: Serialize, compress, and encrypt
      const plaintext = JSON.stringify(learningData);
      const plaintextSize = plaintext.length;
      console.log(`ðŸ“¦ Serialized data size: ${(plaintextSize / 1024).toFixed(2)} KB`);

      const encryptionResult = await this.encryptionService.encrypt(plaintext, this.enhancedToken);
      
      // Convert EncryptionResult to EncryptedLearningData format
      const encryptedData: EncryptedLearningData = {
        version: learningData.version,
        algorithm: 'AES-256-GCM',
        compressionAlgorithm: 'gzip',
        deviceId: learningData.deviceId,
        uploadTimestamp: learningData.uploadTimestamp,
        encryptedData: encryptionResult.encryptedData,
        iv: encryptionResult.iv,
        authTag: encryptionResult.authTag,
        checksum: encryptionResult.checksum,
      };
      
      const encryptedSize = encryptedData.encryptedData.length;
      console.log(`ðŸ” Encrypted data size: ${(encryptedSize / 1024).toFixed(2)} KB`);

      // Step 5: Upload to GitHub Gist
      await this.uploadLearningDataToGist(encryptedData);

      // Step 6: Log sync attempt
      const duration = Date.now() - startTime;
      const syncResult: SyncResult = {
        success: true,
        timestamp: Date.now(),
        dataSizeBytes: encryptedSize,
        durationMs: duration,
        entriesCount: qTableData.entries.length,
        hadConflicts: false,
      };

      await this.logSyncAttempt(syncResult);
      
      console.log(`âœ… Sync completed in ${duration}ms`);
      console.log(`ðŸ“Š Synced ${qTableData.entries.length} Q-table entries`);

      return syncResult;

    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown sync error';
      
      console.error('âŒ Sync failed:', errorMessage);

      const syncResult: SyncResult = {
        success: false,
        timestamp: Date.now(),
        durationMs: duration,
        errorMessage,
      };

      await this.logSyncAttempt(syncResult);
      return syncResult;
    }
  }

  /**
   * Restore learning data from cloud
   * 
   * **Task 12.3: Implement data download and restore**
   * 
   * Flow:
   * 1. Download encrypted data from GitHub Gist
   * 2. Decrypt and decompress using EncryptionService
   * 3. Validate integrity with authentication tag and checksum
   * 4. Apply to local Q-table using ConflictResolver
   * 5. Restore episodes and feedback log
   * 6. Recalculate statistics
   * 7. Display confirmation to user
   * 
   * Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 7.9, 7.10
   * 
   * @returns RestoreResult with restoration details
   */
  async restoreLearningData(): Promise<RestoreResult> {
    try {
      if (!this.initialized) {
        throw new Error('EnhancedCloudSync not initialized. Call initialize() first.');
      }

      if (!this.enhancedToken) {
        throw new Error('GitHub token not configured');
      }

      console.log('ðŸ“¥ Starting data restore...');

      // Step 1: Download encrypted data from Gist
      const encryptedData = await this.downloadLearningDataFromGist();

      if (!encryptedData) {
        throw new Error('No learning data found in cloud');
      }

      // Step 2: Decrypt and decompress
      const decryptionInput = {
        encryptedData: encryptedData.encryptedData,
        iv: encryptedData.iv,
        authTag: encryptedData.authTag,
        checksum: encryptedData.checksum,
        salt: '', // Will be derived from token in decrypt method
      };
      const plaintext = await this.encryptionService.decrypt(decryptionInput, this.enhancedToken);
      const learningData: LearningData = JSON.parse(plaintext);

      console.log(`ðŸ“¦ Decrypted data from device: ${learningData.deviceId}`);
      console.log(`ðŸ“… Data timestamp: ${new Date(learningData.uploadTimestamp).toLocaleString()}`);

      // Step 3: Integrity validation (already done in decrypt via auth tag)
      // Additional validation
      if (!learningData.qTable || !learningData.episodeHistory) {
        throw new Error('Invalid learning data structure');
      }

      // Step 4: Get local data and merge using ConflictResolver
      const { rlAgent } = await import('../rl/q-learning-agent');
      const { episodeTracker } = await import('../rl/episode-tracker');
      const { rewardCalculator } = await import('../rl/reward-calculator');

      const localQTable = rlAgent.exportQTable();
      const localEpisodes = await episodeTracker.getAllEpisodes();
      const localFeedback = await rewardCalculator.getFeedbackLog();

      // Convert learning data to QTable format
      const cloudQTable = {
        entries: new Map<string, Map<string, any>>(),
        metadata: learningData.qTable.metadata,
      };

      learningData.qTable.entries.forEach(entry => {
        if (!cloudQTable.entries.has(entry.stateKey)) {
          cloudQTable.entries.set(entry.stateKey, new Map());
        }
        cloudQTable.entries.get(entry.stateKey)!.set(entry.actionType, {
          stateKey: entry.stateKey,
          actionType: entry.actionType,
          qValue: entry.qValue,
          visitCount: entry.visitCount,
          lastUpdated: entry.lastUpdated,
        });
      });

      // Convert local QTable to same format
      const localQTableMap = {
        entries: new Map<string, Map<string, any>>(),
        metadata: localQTable.metadata,
      };

      localQTable.entries.forEach(entry => {
        if (!localQTableMap.entries.has(entry.stateKey)) {
          localQTableMap.entries.set(entry.stateKey, new Map());
        }
        localQTableMap.entries.get(entry.stateKey)!.set(entry.actionType, {
          stateKey: entry.stateKey,
          actionType: entry.actionType,
          qValue: entry.qValue,
          visitCount: entry.visitCount,
          lastUpdated: entry.lastUpdated,
        });
      });

      // Merge using ConflictResolver
      const mergeResult = await this.conflictResolver.mergeQTables(
        localQTableMap,
        cloudQTable
      );

      const mergedEpisodes = await this.conflictResolver.mergeEpisodes(
        localEpisodes,
        learningData.episodeHistory.episodes
      );

      const mergedFeedback = await this.conflictResolver.mergeFeedbackLogs(
        localFeedback,
        learningData.feedbackLog
      );

      console.log(`ðŸ”€ Merge completed with ${mergeResult.conflicts.length} conflicts resolved`);

      // Step 5: Apply merged data to local storage
      // Convert merged QTable back to serialized format
      const mergedEntries: Array<any> = [];
      mergeResult.merged.entries.forEach((actionMap, stateKey) => {
        actionMap.forEach(entry => {
          mergedEntries.push(entry);
        });
      });

      const mergedSerializedQTable = {
        entries: mergedEntries,
        metadata: mergeResult.merged.metadata,
      };

      rlAgent.importQTable(mergedSerializedQTable);
      await rlAgent.saveQTable();

      // Restore episodes (clear and re-add)
      await episodeTracker.clearHistory();
      for (const episode of mergedEpisodes) {
        await episodeTracker.addEpisode(episode);
      }
      await episodeTracker.forceSave();

      // Clear and restore feedback log
      await rewardCalculator.clearFeedbackLog();
      for (const feedback of mergedFeedback) {
        await rewardCalculator.addFeedback(feedback);
      }

      // Step 6: Recalculate statistics (happens automatically in getStatistics)
      const stats = await episodeTracker.getStatistics();

      console.log(`âœ… Restored ${mergedEntries.length} Q-table entries`);
      console.log(`âœ… Restored ${mergedEpisodes.length} episodes`);
      console.log(`âœ… Restored ${mergedFeedback.length} feedback entries`);
      console.log(`ðŸ“Š Success rate: ${stats.successRate}%`);

      // Step 7: Return result for user confirmation
      return {
        success: true,
        qTableEntriesRestored: mergedEntries.length,
        episodesRestored: mergedEpisodes.length,
        feedbackEntriesRestored: mergedFeedback.length,
        dataTimestamp: learningData.uploadTimestamp,
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown restore error';
      console.error('âŒ Restore failed:', errorMessage);

      return {
        success: false,
        qTableEntriesRestored: 0,
        episodesRestored: 0,
        feedbackEntriesRestored: 0,
        dataTimestamp: 0,
        errorMessage,
      };
    }
  }

  /**
   * Attempt automatic sync with condition checking
   * 
   * **Task 12.4: Implement automatic sync integration**
   * 
   * Flow:
   * 1. Check conditions with SyncScheduler
   * 2. Proceed with sync if conditions met
   * 3. Queue for later if conditions not met
   * 
   * Requirements: 6.1, 6.2, 6.3
   * 
   * @returns SyncResult
   */
  async attemptAutoSync(): Promise<SyncResult> {
    try {
      console.log('â° Attempting automatic sync...');

      // Check if sync conditions are met
      const conditions = await this.checkSyncConditions();

      if (!conditions.allConditionsMet) {
        console.log('âš ï¸ Sync conditions not met:', conditions.reason || 'Unknown');
        
        // Queue sync for later
        this.syncScheduler.queueSync();

        return {
          success: false,
          timestamp: Date.now(),
          errorMessage: `Sync deferred: ${conditions.reason || 'conditions not met'}`,
        };
      }

      // Conditions met - proceed with sync
      console.log('âœ… All sync conditions met, proceeding...');
      return await this.syncNow();

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Auto sync error';
      console.error('âŒ Auto sync failed:', errorMessage);

      return {
        success: false,
        timestamp: Date.now(),
        errorMessage,
      };
    }
  }

  /**
   * Check if sync conditions are met
   * 
   * Requirements: 6.1, 6.2
   * 
   * @returns SyncConditionsCheck with detailed condition status
   */
  async checkSyncConditions(): Promise<SyncConditionsCheck> {
    const conditions = await this.syncScheduler.areSyncConditionsMet();
    
    // Map scheduler conditions to SyncConditionsCheck interface
    return {
      wifiConnected: conditions.wifi,
      deviceCharging: conditions.charging,
      batteryLevel: 50, // Default value - would need actual battery level from scheduler
      allConditionsMet: conditions.met,
      reason: conditions.reasons?.join(', '),
    };
  }

  /**
   * Get sync status
   * 
   * **Task 12.5: Add sync status and logging**
   * 
   * Requirements: 6.7
   * 
   * @returns SyncStatus with current sync state
   */
  async getSyncStatus(): Promise<SyncStatus> {
    try {
      const logs = await this.getSyncLogs();
      const lastLog = logs.length > 0 ? logs[logs.length - 1] : null;

      const conditions = await this.checkSyncConditions();
      
      // Count consecutive failures
      let consecutiveFailures = 0;
      for (let i = logs.length - 1; i >= 0; i--) {
        if (!logs[i].success) {
          consecutiveFailures++;
        } else {
          break;
        }
      }

      return {
        conditionsMet: conditions.allConditionsMet,
        syncing: false, // Would track active sync operations
        lastSuccessfulSync: logs.find(l => l.success)?.timestamp,
        lastAttempt: lastLog?.timestamp,
        consecutiveFailures,
        queuedForSync: this.syncScheduler.hasQueuedSync(),
      };

    } catch (error) {
      console.error('Failed to get sync status:', error);
      return {
        conditionsMet: false,
        syncing: false,
        consecutiveFailures: 0,
        queuedForSync: false,
      };
    }
  }

  /**
   * Get sync logs
   * 
   * **Task 12.5: Add sync status and logging**
   * 
   * Requirements: 6.7
   * 
   * @returns Array of sync results
   */
  async getSyncLogs(): Promise<SyncResult[]> {
    try {
      const { StorageKeys } = await import('../rl/types');
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
      
      const logsJson = await AsyncStorage.getItem(StorageKeys.SYNC_LOGS);
      if (!logsJson) {
        return [];
      }

      const logs = JSON.parse(logsJson);
      return Array.isArray(logs) ? logs : [];

    } catch (error) {
      console.error('Failed to load sync logs:', error);
      return [];
    }
  }

  /**
   * Log sync attempt to persistent storage
   * 
   * **Task 12.5: Add sync status and logging**
   * 
   * Requirements: 6.7
   * 
   * @param result - Sync result to log
   */
  private async logSyncAttempt(result: SyncResult): Promise<void> {
    try {
      const { StorageKeys } = await import('../rl/types');
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;

      const logs = await this.getSyncLogs();
      logs.push(result);

      // Keep only last 50 logs
      const trimmedLogs = logs.slice(-50);

      await AsyncStorage.setItem(StorageKeys.SYNC_LOGS, JSON.stringify(trimmedLogs));

    } catch (error) {
      console.error('Failed to log sync attempt:', error);
    }
  }

  /**
   * Upload learning data to GitHub Gist
   * 
   * **Task 12.6: Add error handling for sync failures**
   * 
   * @param encryptedData - Encrypted learning data package
   */
  private async uploadLearningDataToGist(encryptedData: EncryptedLearningData): Promise<void> {
    const MAX_RETRIES = 3;
    const RETRY_DELAY = 2000; // 2 seconds

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        console.log(`ðŸ“¤ Upload attempt ${attempt}/${MAX_RETRIES}...`);

        if (!this.enhancedToken) {
          throw new Error('GitHub token not available');
        }

        const content = JSON.stringify(encryptedData, null, 2);

        // Check if we have an existing gist
        if (this.enhancedGistId) {
          // Update existing gist with new learning data file
          const response = await fetch(`https://api.github.com/gists/${this.enhancedGistId}`, {
            method: 'PATCH',
            headers: {
              'Authorization': `token ${this.enhancedToken}`,
              'Accept': 'application/vnd.github.v3+json',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              files: {
                'light-learning-data.json.enc': {
                  content,
                },
              },
            }),
          });

          if (!response.ok) {
            if (response.status === 404) {
              // Gist not found - create new one
              console.log('ðŸ“ Gist not found, creating new one...');
              this.enhancedGistId = null;
              throw new Error('Gist not found');
            } else if (response.status === 401) {
              throw new Error('GitHub authentication failed - check token');
            } else {
              throw new Error(`GitHub API error: ${response.status}`);
            }
          }

          console.log('âœ… Updated existing gist');
          return;

        } else {
          // Create new gist
          const response = await fetch('https://api.github.com/gists', {
            method: 'POST',
            headers: {
              'Authorization': `token ${this.enhancedToken}`,
              'Accept': 'application/vnd.github.v3+json',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              description: 'Light AI - RL Learning Data (Encrypted)',
              public: false,
              files: {
                'light-learning-data.json.enc': {
                  content,
                },
              },
            }),
          });

          if (!response.ok) {
            if (response.status === 401) {
              throw new Error('GitHub authentication failed - check token');
            } else {
              throw new Error(`Failed to create gist: ${response.status}`);
            }
          }

          const gist = await response.json();
          this.enhancedGistId = gist.id;

          // Save gist ID for future updates
          const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
          await AsyncStorage.setItem('@light_sync_gist_id', this.enhancedGistId);

          console.log(`âœ… Created new gist: ${this.enhancedGistId}`);
          return;
        }

      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error(`âŒ Upload attempt ${attempt} failed:`, errorMessage);

        if (attempt < MAX_RETRIES) {
          // Retry with delay (exponential backoff)
          const delay = RETRY_DELAY * Math.pow(2, attempt - 1);
          console.log(`â³ Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        } else {
          throw new Error(`Upload failed after ${MAX_RETRIES} attempts: ${errorMessage}`);
        }
      }
    }
  }

  /**
   * Download learning data from GitHub Gist
   * 
   * **Task 12.6: Add error handling for sync failures**
   * 
   * @returns Encrypted learning data or null if not found
   */
  private async downloadLearningDataFromGist(): Promise<EncryptedLearningData | null> {
    const MAX_RETRIES = 3;
    const RETRY_DELAY = 2000;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        console.log(`ðŸ“¥ Download attempt ${attempt}/${MAX_RETRIES}...`);

        if (!this.enhancedToken || !this.enhancedGistId) {
          throw new Error('GitHub token or gist ID not available');
        }

        const response = await fetch(`https://api.github.com/gists/${this.enhancedGistId}`, {
          headers: {
            'Authorization': `token ${this.enhancedToken}`,
            'Accept': 'application/vnd.github.v3+json',
          },
        });

        if (!response.ok) {
          if (response.status === 404) {
            throw new Error('Gist not found - no cloud backup available');
          } else if (response.status === 401) {
            throw new Error('GitHub authentication failed - check token');
          } else {
            throw new Error(`GitHub API error: ${response.status}`);
          }
        }

        const gist = await response.json();
        const file = gist.files['light-learning-data.json.enc'];

        if (!file) {
          console.log('âš ï¸ No learning data file found in gist');
          return null;
        }

        const encryptedData: EncryptedLearningData = JSON.parse(file.content);
        
        console.log('âœ… Downloaded learning data from cloud');
        return encryptedData;

      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error(`âŒ Download attempt ${attempt} failed:`, errorMessage);

        if (attempt < MAX_RETRIES) {
          const delay = RETRY_DELAY * Math.pow(2, attempt - 1);
          console.log(`â³ Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        } else {
          throw new Error(`Download failed after ${MAX_RETRIES} attempts: ${errorMessage}`);
        }
      }
    }

    return null;
  }

  /**
   * Get device ID for conflict resolution
   */
  private async getDeviceId(): Promise<string> {
    const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
    let deviceId = await AsyncStorage.getItem('@device_id');
    
    if (!deviceId) {
      deviceId = `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await AsyncStorage.setItem('@device_id', deviceId);
    }
    
    return deviceId;
  }
}

// Export singleton instance
export const enhancedCloudSync = new EnhancedCloudSync();
