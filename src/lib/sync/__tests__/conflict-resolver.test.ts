/**
 * Unit Tests for ConflictResolver
 * 
 * Tests multi-device Q-table merging, episode deduplication,
 * feedback log merging, data validation, and statistics recalculation.
 * 
 * @module sync/__tests__/conflict-resolver
 */

import { ConflictResolver } from '../conflict-resolver';
import {
  QTable,
  QTableEntry,
  Episode,
  FeedbackEntry,
  LearningData,
  RewardStatistics,
} from '../../rl/types';

describe('ConflictResolver', () => {
  let resolver: ConflictResolver;
  
  beforeEach(() => {
    resolver = new ConflictResolver();
  });
  
  // ============================================================================
  // Q-Table Merging Tests
  // ============================================================================
  
  describe('mergeQTables', () => {
    it('should merge Q-tables with higher visit count taking precedence', () => {
      // Requirement 5.2: Use Q-value with higher visit count
      const local: QTable = {
        entries: new Map([
          ['state1', new Map([
            ['action1', {
              stateKey: 'state1',
              actionType: 'action1',
              qValue: 0.5,
              visitCount: 10,
              lastUpdated: 1000,
            }],
          ])],
        ]),
        metadata: {
          totalUpdates: 10,
          createdAt: 1000,
          lastModified: 2000,
        },
      };
      
      const remote: QTable = {
        entries: new Map([
          ['state1', new Map([
            ['action1', {
              stateKey: 'state1',
              actionType: 'action1',
              qValue: 0.8,
              visitCount: 20, // Higher visit count
              lastUpdated: 1500,
            }],
          ])],
        ]),
        metadata: {
          totalUpdates: 20,
          createdAt: 1200,
          lastModified: 2500,
        },
      };
      
      const result = resolver.mergeQTables(local, remote);
      
      const mergedEntry = result.merged.entries.get('state1')!.get('action1')!;
      expect(mergedEntry.qValue).toBe(0.8); // Remote Q-value used (higher visit count)
      expect(mergedEntry.visitCount).toBe(30); // Sum of visit counts
      expect(result.conflicts.length).toBe(1); // Conflict detected
      expect(result.conflicts[0].type).toBe('q-value');
    });
    
    it('should use higher Q-value when visit counts are equal', () => {
      // Requirement 5.3: Use higher Q-value when visit counts equal
      const local: QTable = {
        entries: new Map([
          ['state1', new Map([
            ['action1', {
              stateKey: 'state1',
              actionType: 'action1',
              qValue: 0.6,
              visitCount: 15,
              lastUpdated: 1000,
            }],
          ])],
        ]),
        metadata: {
          totalUpdates: 15,
          createdAt: 1000,
          lastModified: 2000,
        },
      };
      
      const remote: QTable = {
        entries: new Map([
          ['state1', new Map([
            ['action1', {
              stateKey: 'state1',
              actionType: 'action1',
              qValue: 0.9, // Higher Q-value
              visitCount: 15, // Equal visit count
              lastUpdated: 1500,
            }],
          ])],
        ]),
        metadata: {
          totalUpdates: 15,
          createdAt: 1200,
          lastModified: 2500,
        },
      };
      
      const result = resolver.mergeQTables(local, remote);
      
      const mergedEntry = result.merged.entries.get('state1')!.get('action1')!;
      expect(mergedEntry.qValue).toBe(0.9); // Higher Q-value selected
      expect(mergedEntry.visitCount).toBe(30); // Sum of visit counts
    });
    
    it('should sum visit counts from both devices', () => {
      // Requirement 5.4: Sum visit counts
      const local: QTable = {
        entries: new Map([
          ['state1', new Map([
            ['action1', {
              stateKey: 'state1',
              actionType: 'action1',
              qValue: 0.5,
              visitCount: 25,
              lastUpdated: 1000,
            }],
          ])],
        ]),
        metadata: {
          totalUpdates: 25,
          createdAt: 1000,
          lastModified: 2000,
        },
      };
      
      const remote: QTable = {
        entries: new Map([
          ['state1', new Map([
            ['action1', {
              stateKey: 'state1',
              actionType: 'action1',
              qValue: 0.5,
              visitCount: 35,
              lastUpdated: 1500,
            }],
          ])],
        ]),
        metadata: {
          totalUpdates: 35,
          createdAt: 1200,
          lastModified: 2500,
        },
      };
      
      const result = resolver.mergeQTables(local, remote);
      
      const mergedEntry = result.merged.entries.get('state1')!.get('action1')!;
      expect(mergedEntry.visitCount).toBe(60); // 25 + 35
    });
    
    it('should merge entries unique to each device', () => {
      // Requirement 5.1: Collect all unique (state, action) pairs
      const local: QTable = {
        entries: new Map([
          ['state1', new Map([
            ['action1', {
              stateKey: 'state1',
              actionType: 'action1',
              qValue: 0.5,
              visitCount: 10,
              lastUpdated: 1000,
            }],
          ])],
        ]),
        metadata: {
          totalUpdates: 10,
          createdAt: 1000,
          lastModified: 2000,
        },
      };
      
      const remote: QTable = {
        entries: new Map([
          ['state2', new Map([
            ['action2', {
              stateKey: 'state2',
              actionType: 'action2',
              qValue: 0.8,
              visitCount: 20,
              lastUpdated: 1500,
            }],
          ])],
        ]),
        metadata: {
          totalUpdates: 20,
          createdAt: 1200,
          lastModified: 2500,
        },
      };
      
      const result = resolver.mergeQTables(local, remote);
      
      expect(result.merged.entries.size).toBe(2);
      expect(result.merged.entries.has('state1')).toBe(true);
      expect(result.merged.entries.has('state2')).toBe(true);
      expect(result.conflicts.length).toBe(0); // No conflicts for unique entries
    });
    
    it('should handle multiple state-action pairs with conflicts', () => {
      const local: QTable = {
        entries: new Map([
          ['state1', new Map([
            ['action1', { stateKey: 'state1', actionType: 'action1', qValue: 0.5, visitCount: 10, lastUpdated: 1000 }],
            ['action2', { stateKey: 'state1', actionType: 'action2', qValue: 0.3, visitCount: 5, lastUpdated: 1000 }],
          ])],
          ['state2', new Map([
            ['action1', { stateKey: 'state2', actionType: 'action1', qValue: 0.7, visitCount: 15, lastUpdated: 1000 }],
          ])],
        ]),
        metadata: { totalUpdates: 30, createdAt: 1000, lastModified: 2000 },
      };
      
      const remote: QTable = {
        entries: new Map([
          ['state1', new Map([
            ['action1', { stateKey: 'state1', actionType: 'action1', qValue: 0.8, visitCount: 20, lastUpdated: 1500 }],
            ['action2', { stateKey: 'state1', actionType: 'action2', qValue: 0.6, visitCount: 8, lastUpdated: 1500 }],
          ])],
          ['state3', new Map([
            ['action3', { stateKey: 'state3', actionType: 'action3', qValue: 0.9, visitCount: 25, lastUpdated: 1500 }],
          ])],
        ]),
        metadata: { totalUpdates: 53, createdAt: 1200, lastModified: 2500 },
      };
      
      const result = resolver.mergeQTables(local, remote);
      
      // Check merged structure
      expect(result.merged.entries.size).toBe(3); // state1, state2, state3
      expect(result.merged.entries.get('state1')!.size).toBe(2); // action1, action2
      
      // Check conflict tracking
      expect(result.conflicts.length).toBeGreaterThan(0);
      
      // Verify visit count sums
      expect(result.merged.entries.get('state1')!.get('action1')!.visitCount).toBe(30); // 10 + 20
      expect(result.merged.entries.get('state1')!.get('action2')!.visitCount).toBe(13); // 5 + 8
    });
  });
  
  // ============================================================================
  // Episode Merging Tests
  // ============================================================================
  
  describe('mergeEpisodes', () => {
    it('should merge episodes chronologically', () => {
      // Requirement 5.5: Sort chronologically
      const local: Episode[] = [
        {
          id: 'ep1',
          timestamp: 3000,
          stateKey: 'state1',
          actionType: 'action1',
          rewardValue: 0.5,
          userInput: 'test 1',
          success: true,
        },
        {
          id: 'ep2',
          timestamp: 1000,
          stateKey: 'state2',
          actionType: 'action2',
          rewardValue: 0.3,
          userInput: 'test 2',
          success: true,
        },
      ];
      
      const remote: Episode[] = [
        {
          id: 'ep3',
          timestamp: 2000,
          stateKey: 'state3',
          actionType: 'action3',
          rewardValue: 0.7,
          userInput: 'test 3',
          success: true,
        },
      ];
      
      const merged = resolver.mergeEpisodes(local, remote);
      
      // Should be sorted newest first
      expect(merged[0].timestamp).toBe(3000);
      expect(merged[1].timestamp).toBe(2000);
      expect(merged[2].timestamp).toBe(1000);
    });
    
    it('should remove duplicate episodes based on timestamp and userInput', () => {
      // Requirement 5.5: Remove duplicates
      const local: Episode[] = [
        {
          id: 'ep1',
          timestamp: 1000,
          stateKey: 'state1',
          actionType: 'action1',
          rewardValue: 0.5,
          userInput: 'duplicate test',
          success: true,
        },
      ];
      
      const remote: Episode[] = [
        {
          id: 'ep2', // Different ID but same timestamp and userInput
          timestamp: 1000,
          stateKey: 'state1',
          actionType: 'action1',
          rewardValue: 0.5,
          userInput: 'duplicate test',
          success: true,
        },
        {
          id: 'ep3',
          timestamp: 2000,
          stateKey: 'state2',
          actionType: 'action2',
          rewardValue: 0.7,
          userInput: 'unique test',
          success: true,
        },
      ];
      
      const merged = resolver.mergeEpisodes(local, remote);
      
      expect(merged.length).toBe(2); // Duplicate removed
      expect(merged.some(ep => ep.userInput === 'unique test')).toBe(true);
    });
    
    it('should truncate to newest 1000 episodes', () => {
      // Requirement 5.5: Truncate to 1000
      const local: Episode[] = [];
      const remote: Episode[] = [];
      
      // Create 600 local episodes
      for (let i = 0; i < 600; i++) {
        local.push({
          id: `local-ep${i}`,
          timestamp: 1000 + i,
          stateKey: 'state1',
          actionType: 'action1',
          rewardValue: 0.5,
          userInput: `test ${i}`,
          success: true,
        });
      }
      
      // Create 600 remote episodes
      for (let i = 0; i < 600; i++) {
        remote.push({
          id: `remote-ep${i}`,
          timestamp: 2000 + i,
          stateKey: 'state2',
          actionType: 'action2',
          rewardValue: 0.5,
          userInput: `remote test ${i}`,
          success: true,
        });
      }
      
      const merged = resolver.mergeEpisodes(local, remote);
      
      expect(merged.length).toBe(1000); // Truncated to 1000
      // Should keep newest episodes (from remote, as they have higher timestamps)
      expect(merged[0].timestamp).toBeGreaterThanOrEqual(2000);
    });
  });
  
  // ============================================================================
  // Feedback Log Merging Tests
  // ============================================================================
  
  describe('mergeFeedbackLogs', () => {
    it('should merge feedback logs and remove duplicates', () => {
      // Requirement 5.6: Union and deduplicate
      const local: FeedbackEntry[] = [
        {
          timestamp: 1000,
          userInput: 'test command',
          feedbackType: 'positive',
          actionType: 'action1',
        },
      ];
      
      const remote: FeedbackEntry[] = [
        {
          timestamp: 1000,
          userInput: 'test command', // Duplicate
          feedbackType: 'positive',
          actionType: 'action1',
        },
        {
          timestamp: 2000,
          userInput: 'unique command',
          feedbackType: 'negative',
          actionType: 'action2',
        },
      ];
      
      const merged = resolver.mergeFeedbackLogs(local, remote);
      
      expect(merged.length).toBe(2); // One duplicate removed
      expect(merged.some(entry => entry.userInput === 'unique command')).toBe(true);
    });
    
    it('should sort feedback logs by timestamp', () => {
      const local: FeedbackEntry[] = [
        {
          timestamp: 3000,
          userInput: 'latest',
          feedbackType: 'positive',
          actionType: 'action1',
        },
      ];
      
      const remote: FeedbackEntry[] = [
        {
          timestamp: 1000,
          userInput: 'oldest',
          feedbackType: 'negative',
          actionType: 'action2',
        },
        {
          timestamp: 2000,
          userInput: 'middle',
          feedbackType: 'positive',
          actionType: 'action3',
        },
      ];
      
      const merged = resolver.mergeFeedbackLogs(local, remote);
      
      // Should be sorted newest first
      expect(merged[0].timestamp).toBe(3000);
      expect(merged[1].timestamp).toBe(2000);
      expect(merged[2].timestamp).toBe(1000);
    });
  });
  
  // ============================================================================
  // Data Validation Tests
  // ============================================================================
  
  describe('validateAndClean', () => {
    it('should discard Q-table entries with Q-values out of range', () => {
      // Requirement 5.8: Validate Q-values in range [-10, 10]
      const data: LearningData = {
        version: '1.0.0',
        deviceId: 'test-device',
        uploadTimestamp: Date.now(),
        qTable: {
          entries: [
            { stateKey: 'state1', actionType: 'action1', qValue: 15, visitCount: 10, lastUpdated: 1000 }, // Invalid
            { stateKey: 'state2', actionType: 'action2', qValue: 5, visitCount: 10, lastUpdated: 1000 }, // Valid
            { stateKey: 'state3', actionType: 'action3', qValue: -15, visitCount: 10, lastUpdated: 1000 }, // Invalid
          ],
          metadata: { totalUpdates: 30, createdAt: 1000, lastModified: 2000 },
        },
        episodeHistory: {
          episodes: [],
          metadata: { totalEpisodes: 0, oldestTimestamp: 0, newestTimestamp: 0 },
        },
        feedbackLog: [],
        statistics: {
          totalRewards: 0,
          averageReward: 0,
          successRate: 0,
          rewardsByActionType: new Map(),
          lastCalculated: Date.now(),
        },
      };
      
      const result = resolver.validateAndClean(data);
      
      expect(result.cleaned.qTable.entries.length).toBe(1); // Only valid entry
      expect(result.corruptedCount).toBe(2);
      expect(result.errors.length).toBeGreaterThan(0);
    });
    
    it('should discard Q-table entries with negative visit counts', () => {
      // Requirement 5.8: Validate visit counts non-negative
      const data: LearningData = {
        version: '1.0.0',
        deviceId: 'test-device',
        uploadTimestamp: Date.now(),
        qTable: {
          entries: [
            { stateKey: 'state1', actionType: 'action1', qValue: 5, visitCount: -5, lastUpdated: 1000 }, // Invalid
            { stateKey: 'state2', actionType: 'action2', qValue: 5, visitCount: 10, lastUpdated: 1000 }, // Valid
          ],
          metadata: { totalUpdates: 15, createdAt: 1000, lastModified: 2000 },
        },
        episodeHistory: {
          episodes: [],
          metadata: { totalEpisodes: 0, oldestTimestamp: 0, newestTimestamp: 0 },
        },
        feedbackLog: [],
        statistics: {
          totalRewards: 0,
          averageReward: 0,
          successRate: 0,
          rewardsByActionType: new Map(),
          lastCalculated: Date.now(),
        },
      };
      
      const result = resolver.validateAndClean(data);
      
      expect(result.cleaned.qTable.entries.length).toBe(1);
      expect(result.corruptedCount).toBe(1);
    });
    
    it('should discard episodes with invalid timestamps', () => {
      // Requirement 5.8: Validate timestamps
      const data: LearningData = {
        version: '1.0.0',
        deviceId: 'test-device',
        uploadTimestamp: Date.now(),
        qTable: {
          entries: [],
          metadata: { totalUpdates: 0, createdAt: 1000, lastModified: 2000 },
        },
        episodeHistory: {
          episodes: [
            {
              id: 'ep1',
              timestamp: -1000, // Invalid (negative)
              stateKey: 'state1',
              actionType: 'action1',
              rewardValue: 0.5,
              userInput: 'test',
              success: true,
            },
            {
              id: 'ep2',
              timestamp: Date.now(), // Valid
              stateKey: 'state2',
              actionType: 'action2',
              rewardValue: 0.5,
              userInput: 'test',
              success: true,
            },
          ],
          metadata: { totalEpisodes: 2, oldestTimestamp: 0, newestTimestamp: Date.now() },
        },
        feedbackLog: [],
        statistics: {
          totalRewards: 0,
          averageReward: 0,
          successRate: 0,
          rewardsByActionType: new Map(),
          lastCalculated: Date.now(),
        },
      };
      
      const result = resolver.validateAndClean(data);
      
      expect(result.cleaned.episodeHistory.episodes.length).toBe(1);
      expect(result.corruptedCount).toBe(1);
    });
    
    it('should discard feedback entries with invalid feedback types', () => {
      const data: LearningData = {
        version: '1.0.0',
        deviceId: 'test-device',
        uploadTimestamp: Date.now(),
        qTable: {
          entries: [],
          metadata: { totalUpdates: 0, createdAt: 1000, lastModified: 2000 },
        },
        episodeHistory: {
          episodes: [],
          metadata: { totalEpisodes: 0, oldestTimestamp: 0, newestTimestamp: 0 },
        },
        feedbackLog: [
          {
            timestamp: Date.now(),
            userInput: 'test',
            feedbackType: 'invalid' as any, // Invalid type
            actionType: 'action1',
          },
          {
            timestamp: Date.now(),
            userInput: 'test',
            feedbackType: 'positive', // Valid
            actionType: 'action1',
          },
        ],
        statistics: {
          totalRewards: 0,
          averageReward: 0,
          successRate: 0,
          rewardsByActionType: new Map(),
          lastCalculated: Date.now(),
        },
      };
      
      const result = resolver.validateAndClean(data);
      
      expect(result.cleaned.feedbackLog.length).toBe(1);
      expect(result.corruptedCount).toBe(1);
    });
  });
  
  // ============================================================================
  // Statistics Recalculation Tests
  // ============================================================================
  
  describe('recalculateStatistics', () => {
    it('should calculate correct overall statistics', () => {
      // Requirement 5.7: Recalculate reward statistics
      const episodes: Episode[] = [
        {
          id: 'ep1',
          timestamp: 1000,
          stateKey: 'state1',
          actionType: 'action1',
          rewardValue: 0.5,
          userInput: 'test 1',
          success: true,
        },
        {
          id: 'ep2',
          timestamp: 2000,
          stateKey: 'state2',
          actionType: 'action2',
          rewardValue: 0.3,
          userInput: 'test 2',
          success: true,
        },
        {
          id: 'ep3',
          timestamp: 3000,
          stateKey: 'state3',
          actionType: 'action1',
          rewardValue: -0.2,
          userInput: 'test 3',
          success: false,
        },
      ];
      
      const stats = resolver.recalculateStatistics(episodes);
      
      expect(stats.totalRewards).toBeCloseTo(0.6, 2);
      expect(stats.averageReward).toBeCloseTo(0.2, 2);
      expect(stats.successRate).toBeCloseTo(66.67, 2); // 2/3 * 100
    });
    
    it('should calculate correct statistics by action type', () => {
      // Requirement 5.7: Update average rewards per action type
      const episodes: Episode[] = [
        {
          id: 'ep1',
          timestamp: 1000,
          stateKey: 'state1',
          actionType: 'action1',
          rewardValue: 0.5,
          userInput: 'test 1',
          success: true,
        },
        {
          id: 'ep2',
          timestamp: 2000,
          stateKey: 'state2',
          actionType: 'action1',
          rewardValue: 0.7,
          userInput: 'test 2',
          success: true,
        },
        {
          id: 'ep3',
          timestamp: 3000,
          stateKey: 'state3',
          actionType: 'action2',
          rewardValue: -0.5,
          userInput: 'test 3',
          success: false,
        },
      ];
      
      const stats = resolver.recalculateStatistics(episodes);
      
      const action1Stats = stats.rewardsByActionType.get('action1')!;
      expect(action1Stats.count).toBe(2);
      expect(action1Stats.avgReward).toBeCloseTo(0.6, 2);
      expect(action1Stats.successRate).toBe(100);
      
      const action2Stats = stats.rewardsByActionType.get('action2')!;
      expect(action2Stats.count).toBe(1);
      expect(action2Stats.avgReward).toBe(-0.5);
      expect(action2Stats.successRate).toBe(0);
    });
    
    it('should handle empty episodes array', () => {
      const stats = resolver.recalculateStatistics([]);
      
      expect(stats.totalRewards).toBe(0);
      expect(stats.averageReward).toBe(0);
      expect(stats.successRate).toBe(0);
      expect(stats.rewardsByActionType.size).toBe(0);
    });
  });
  
  // ============================================================================
  // Complete Merge Tests
  // ============================================================================
  
  describe('mergeAll', () => {
    it('should perform complete merge from multiple devices', () => {
      // Requirement 5.10: Complete merge within 10 seconds
      const localData: LearningData = {
        version: '1.0.0',
        deviceId: 'device-1',
        uploadTimestamp: Date.now(),
        qTable: {
          entries: [
            { stateKey: 'state1', actionType: 'action1', qValue: 0.5, visitCount: 10, lastUpdated: 1000 },
          ],
          metadata: { totalUpdates: 10, createdAt: 1000, lastModified: 2000 },
        },
        episodeHistory: {
          episodes: [
            {
              id: 'ep1',
              timestamp: 1000,
              stateKey: 'state1',
              actionType: 'action1',
              rewardValue: 0.5,
              userInput: 'test 1',
              success: true,
            },
          ],
          metadata: { totalEpisodes: 1, oldestTimestamp: 1000, newestTimestamp: 1000 },
        },
        feedbackLog: [
          {
            timestamp: 1000,
            userInput: 'test 1',
            feedbackType: 'positive',
            actionType: 'action1',
          },
        ],
        statistics: {
          totalRewards: 0.5,
          averageReward: 0.5,
          successRate: 100,
          rewardsByActionType: new Map(),
          lastCalculated: Date.now(),
        },
      };
      
      const remoteData: LearningData = {
        version: '1.0.0',
        deviceId: 'device-2',
        uploadTimestamp: Date.now(),
        qTable: {
          entries: [
            { stateKey: 'state1', actionType: 'action1', qValue: 0.8, visitCount: 20, lastUpdated: 1500 },
          ],
          metadata: { totalUpdates: 20, createdAt: 1200, lastModified: 2500 },
        },
        episodeHistory: {
          episodes: [
            {
              id: 'ep2',
              timestamp: 2000,
              stateKey: 'state1',
              actionType: 'action1',
              rewardValue: 0.8,
              userInput: 'test 2',
              success: true,
            },
          ],
          metadata: { totalEpisodes: 1, oldestTimestamp: 2000, newestTimestamp: 2000 },
        },
        feedbackLog: [
          {
            timestamp: 2000,
            userInput: 'test 2',
            feedbackType: 'positive',
            actionType: 'action1',
          },
        ],
        statistics: {
          totalRewards: 0.8,
          averageReward: 0.8,
          successRate: 100,
          rewardsByActionType: new Map(),
          lastCalculated: Date.now(),
        },
      };
      
      const result = resolver.mergeAll(localData, [remoteData]);
      
      // Check Q-table merge
      expect(result.mergedQTable.entries.size).toBe(1);
      const mergedEntry = result.mergedQTable.entries.get('state1')!.get('action1')!;
      expect(mergedEntry.qValue).toBe(0.8); // Remote has higher visit count
      expect(mergedEntry.visitCount).toBe(30); // Sum of visit counts
      
      // Check episodes merge
      expect(result.mergedEpisodes.length).toBe(2);
      
      // Check feedback merge
      expect(result.mergedFeedback.length).toBe(2);
      
      // Check statistics recalculation
      expect(result.mergedStatistics.totalRewards).toBeCloseTo(1.3, 2);
      expect(result.mergedStatistics.successRate).toBe(100);
      
      // Check sources processed
      expect(result.sourcesProcessed.length).toBe(2); // Local + remote
    });
    
    it('should handle corrupted data during merge', () => {
      const localData: LearningData = {
        version: '1.0.0',
        deviceId: 'device-1',
        uploadTimestamp: Date.now(),
        qTable: {
          entries: [
            { stateKey: 'state1', actionType: 'action1', qValue: 15, visitCount: 10, lastUpdated: 1000 }, // Invalid Q-value
          ],
          metadata: { totalUpdates: 10, createdAt: 1000, lastModified: 2000 },
        },
        episodeHistory: {
          episodes: [],
          metadata: { totalEpisodes: 0, oldestTimestamp: 0, newestTimestamp: 0 },
        },
        feedbackLog: [],
        statistics: {
          totalRewards: 0,
          averageReward: 0,
          successRate: 0,
          rewardsByActionType: new Map(),
          lastCalculated: Date.now(),
        },
      };
      
      const result = resolver.mergeAll(localData, []);
      
      // Should have corruption conflict
      const corruptionConflict = result.conflicts.find(c => c.type === 'data-corruption');
      expect(corruptionConflict).toBeDefined();
      
      // Corrupted entry should be discarded
      expect(result.mergedQTable.entries.size).toBe(0);
    });
  });
  
  // ============================================================================
  // Performance Tests
  // ============================================================================
  
  describe('Performance', () => {
    it('should merge 10K entries from 3 devices within 10 seconds', () => {
      // Requirement 5.10: Performance requirement
      const startTime = Date.now();
      
      // Create large datasets
      const createLargeDataset = (deviceId: string, offset: number): LearningData => {
        const entries = [];
        for (let i = 0; i < 3334; i++) { // ~3.3K entries per device ≈ 10K total
          entries.push({
            stateKey: `state${i + offset}`,
            actionType: `action${i % 10}`,
            qValue: Math.random() * 2 - 1,
            visitCount: Math.floor(Math.random() * 100),
            lastUpdated: Date.now() - Math.random() * 86400000,
          });
        }
        
        return {
          version: '1.0.0',
          deviceId,
          uploadTimestamp: Date.now(),
          qTable: {
            entries,
            metadata: { totalUpdates: entries.length, createdAt: 1000, lastModified: Date.now() },
          },
          episodeHistory: {
            episodes: [],
            metadata: { totalEpisodes: 0, oldestTimestamp: 0, newestTimestamp: 0 },
          },
          feedbackLog: [],
          statistics: {
            totalRewards: 0,
            averageReward: 0,
            successRate: 0,
            rewardsByActionType: new Map(),
            lastCalculated: Date.now(),
          },
        };
      };
      
      const local = createLargeDataset('device-1', 0);
      const remote1 = createLargeDataset('device-2', 3334);
      const remote2 = createLargeDataset('device-3', 6668);
      
      const result = resolver.mergeAll(local, [remote1, remote2]);
      
      const duration = Date.now() - startTime;
      
      console.log(`Merge completed in ${duration}ms`);
      expect(duration).toBeLessThan(10000); // Should be under 10 seconds
      expect(result.mergedQTable.entries.size).toBeGreaterThan(0);
    });
  });
});
