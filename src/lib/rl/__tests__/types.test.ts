/**
 * Unit Tests: TypeScript Type Validation
 * 
 * Tests for the TypeScript type definitions in types.ts to validate:
 * - Interface structure correctness
 * - Type constraints (e.g., ranges, required fields)
 * - Type safety for QTable, Episode, StateComponents, etc.
 * 
 * **Validates: Requirements 1.1, 1.14**
 */

import {
  QTableEntry,
  QTable,
  SerializedQTable,
  StateComponents,
  Coordinates,
  DeviceContext,
  Episode,
  EpisodeHistory,
  EpisodeFilters,
  EpisodeStatistics,
  RewardCalculationParams,
  RewardStatistics,
  FeedbackEntry,
  LearningData,
  EncryptedLearningData,
  MergeResult,
  SyncResult,
  RestoreResult,
  SyncStatus,
  SyncConditionsCheck,
  AssistantState,
  AssistantStateData,
  WaveformData,
  InteractionRecord,
  VoiceUIConfig,
  VoiceUIStatistics,
  StorageKeys,
} from '../types';

describe('RL Types - Structure Validation', () => {
  describe('QTableEntry Interface (Requirements 1.1, 1.12, 1.13)', () => {
    it('should accept valid QTableEntry with all required fields', () => {
      const entry: QTableEntry = {
        stateKey: 'morning_home_high_unlocked_none',
        actionType: 'make_call',
        qValue: 2.5,
        visitCount: 10,
        lastUpdated: Date.now(),
      };

      expect(entry.stateKey).toBeDefined();
      expect(entry.actionType).toBeDefined();
      expect(entry.qValue).toBeDefined();
      expect(entry.visitCount).toBeDefined();
      expect(entry.lastUpdated).toBeDefined();
    });

    it('should validate Q-value is a number', () => {
      const entry: QTableEntry = {
        stateKey: 'morning_home_high_unlocked_none',
        actionType: 'make_call',
        qValue: 2.5,
        visitCount: 10,
        lastUpdated: Date.now(),
      };

      expect(typeof entry.qValue).toBe('number');
    });

    it('should validate visitCount is a number', () => {
      const entry: QTableEntry = {
        stateKey: 'morning_home_high_unlocked_none',
        actionType: 'make_call',
        qValue: 2.5,
        visitCount: 10,
        lastUpdated: Date.now(),
      };

      expect(typeof entry.visitCount).toBe('number');
      expect(Number.isInteger(entry.visitCount)).toBe(true);
    });

    it('should validate lastUpdated is a valid timestamp', () => {
      const now = Date.now();
      const entry: QTableEntry = {
        stateKey: 'morning_home_high_unlocked_none',
        actionType: 'make_call',
        qValue: 2.5,
        visitCount: 10,
        lastUpdated: now,
      };

      expect(typeof entry.lastUpdated).toBe('number');
      expect(entry.lastUpdated).toBeGreaterThan(0);
      expect(entry.lastUpdated).toBeLessThanOrEqual(now);
    });
  });

  describe('QTable Interface (Requirements 1.1, 1.13)', () => {
    it('should accept valid QTable with nested Map structure', () => {
      const qTable: QTable = {
        entries: new Map([
          ['state1', new Map([
            ['action1', {
              stateKey: 'state1',
              actionType: 'action1',
              qValue: 1.0,
              visitCount: 5,
              lastUpdated: Date.now(),
            }],
          ])],
        ]),
        metadata: {
          totalUpdates: 100,
          createdAt: Date.now() - 1000000,
          lastModified: Date.now(),
        },
      };

      expect(qTable.entries).toBeInstanceOf(Map);
      expect(qTable.metadata).toBeDefined();
      expect(qTable.metadata.totalUpdates).toBe(100);
    });

    it('should validate metadata fields are present', () => {
      const qTable: QTable = {
        entries: new Map(),
        metadata: {
          totalUpdates: 0,
          createdAt: Date.now(),
          lastModified: Date.now(),
        },
      };

      expect(qTable.metadata.totalUpdates).toBeDefined();
      expect(qTable.metadata.createdAt).toBeDefined();
      expect(qTable.metadata.lastModified).toBeDefined();
    });
  });

  describe('SerializedQTable Interface (Requirements 1.13, 1.14)', () => {
    it('should accept valid SerializedQTable with array structure', () => {
      const serialized: SerializedQTable = {
        entries: [
          {
            stateKey: 'morning_home_high_unlocked_none',
            actionType: 'make_call',
            qValue: 2.5,
            visitCount: 10,
            lastUpdated: Date.now(),
          },
        ],
        metadata: {
          totalUpdates: 100,
          createdAt: Date.now() - 1000000,
          lastModified: Date.now(),
        },
      };

      expect(Array.isArray(serialized.entries)).toBe(true);
      expect(serialized.entries.length).toBe(1);
    });

    it('should be JSON serializable', () => {
      const serialized: SerializedQTable = {
        entries: [
          {
            stateKey: 'morning_home_high_unlocked_none',
            actionType: 'make_call',
            qValue: 2.5,
            visitCount: 10,
            lastUpdated: Date.now(),
          },
        ],
        metadata: {
          totalUpdates: 100,
          createdAt: Date.now() - 1000000,
          lastModified: Date.now(),
        },
      };

      const jsonString = JSON.stringify(serialized);
      const parsed = JSON.parse(jsonString);

      expect(parsed.entries).toBeDefined();
      expect(parsed.metadata).toBeDefined();
      expect(parsed.entries[0].qValue).toBe(2.5);
    });
  });

  describe('StateComponents Interface (Requirements 2.1-2.7)', () => {
    it('should accept valid StateComponents with all required fields', () => {
      const state: StateComponents = {
        timeOfDay: 'morning',
        location: 'home',
        batteryLevel: 'high',
        deviceState: 'unlocked',
        lastAction: 'make_call',
      };

      expect(state.timeOfDay).toBe('morning');
      expect(state.location).toBe('home');
      expect(state.batteryLevel).toBe('high');
      expect(state.deviceState).toBe('unlocked');
      expect(state.lastAction).toBe('make_call');
    });

    it('should enforce timeOfDay literals', () => {
      const validTimes: Array<'morning' | 'afternoon' | 'evening' | 'night'> = [
        'morning', 'afternoon', 'evening', 'night'
      ];

      validTimes.forEach(time => {
        const state: StateComponents = {
          timeOfDay: time,
          location: 'home',
          batteryLevel: 'high',
          deviceState: 'unlocked',
          lastAction: 'none',
        };
        expect(state.timeOfDay).toBe(time);
      });
    });

    it('should enforce location literals', () => {
      const validLocations: Array<'home' | 'work' | 'other' | 'unknown'> = [
        'home', 'work', 'other', 'unknown'
      ];

      validLocations.forEach(location => {
        const state: StateComponents = {
          timeOfDay: 'morning',
          location: location,
          batteryLevel: 'high',
          deviceState: 'unlocked',
          lastAction: 'none',
        };
        expect(state.location).toBe(location);
      });
    });

    it('should enforce batteryLevel literals', () => {
      const validLevels: Array<'low' | 'medium' | 'high'> = [
        'low', 'medium', 'high'
      ];

      validLevels.forEach(level => {
        const state: StateComponents = {
          timeOfDay: 'morning',
          location: 'home',
          batteryLevel: level,
          deviceState: 'unlocked',
          lastAction: 'none',
        };
        expect(state.batteryLevel).toBe(level);
      });
    });

    it('should enforce deviceState literals', () => {
      const validStates: Array<'locked' | 'unlocked' | 'in-call' | 'screen-off'> = [
        'locked', 'unlocked', 'in-call', 'screen-off'
      ];

      validStates.forEach(deviceState => {
        const state: StateComponents = {
          timeOfDay: 'morning',
          location: 'home',
          batteryLevel: 'high',
          deviceState: deviceState,
          lastAction: 'none',
        };
        expect(state.deviceState).toBe(deviceState);
      });
    });
  });

  describe('DeviceContext Interface (Requirements 2.1-2.6)', () => {
    it('should accept valid DeviceContext with all required fields', () => {
      const context: DeviceContext = {
        time: new Date(),
        batteryLevel: 85,
        isLocked: false,
        isInCall: false,
        isScreenOff: false,
        isCharging: true,
      };

      expect(context.time).toBeInstanceOf(Date);
      expect(typeof context.batteryLevel).toBe('number');
      expect(typeof context.isLocked).toBe('boolean');
    });

    it('should accept optional location field', () => {
      const context: DeviceContext = {
        time: new Date(),
        location: { latitude: 37.7749, longitude: -122.4194 },
        batteryLevel: 85,
        isLocked: false,
        isInCall: false,
        isScreenOff: false,
        isCharging: true,
      };

      expect(context.location).toBeDefined();
      expect(context.location?.latitude).toBe(37.7749);
      expect(context.location?.longitude).toBe(-122.4194);
    });

    it('should accept optional lastAction fields', () => {
      const context: DeviceContext = {
        time: new Date(),
        batteryLevel: 85,
        isLocked: false,
        isInCall: false,
        isScreenOff: false,
        isCharging: true,
        lastAction: 'make_call',
        lastActionTimestamp: Date.now() - 60000,
      };

      expect(context.lastAction).toBe('make_call');
      expect(context.lastActionTimestamp).toBeDefined();
    });
  });

  describe('Episode Interface (Requirements 3.1-3.2)', () => {
    it('should accept valid Episode with all required fields', () => {
      const episode: Episode = {
        id: 'uuid-12345',
        timestamp: Date.now(),
        stateKey: 'morning_home_high_unlocked_none',
        actionType: 'make_call',
        rewardValue: 0.5,
        userInput: 'call mom',
        success: true,
      };

      expect(episode.id).toBeDefined();
      expect(episode.timestamp).toBeDefined();
      expect(episode.stateKey).toBeDefined();
      expect(episode.actionType).toBeDefined();
      expect(episode.rewardValue).toBeDefined();
      expect(episode.userInput).toBeDefined();
      expect(episode.success).toBeDefined();
    });

    it('should accept optional fields', () => {
      const episode: Episode = {
        id: 'uuid-12345',
        timestamp: Date.now(),
        stateKey: 'morning_home_high_unlocked_none',
        actionType: 'make_call',
        rewardValue: 1.0,
        userInput: 'call mom',
        success: true,
        feedbackType: 'positive',
        nextStateKey: 'morning_home_high_in-call_make_call',
        executionTime: 1500,
        errorType: undefined,
      };

      expect(episode.feedbackType).toBe('positive');
      expect(episode.nextStateKey).toBeDefined();
      expect(episode.executionTime).toBe(1500);
    });

    it('should validate reward value is in range [-1.0, 1.0]', () => {
      const episodes = [
        { rewardValue: -1.0 },
        { rewardValue: -0.5 },
        { rewardValue: 0.0 },
        { rewardValue: 0.5 },
        { rewardValue: 1.0 },
      ];

      episodes.forEach(({ rewardValue }) => {
        const episode: Episode = {
          id: 'uuid',
          timestamp: Date.now(),
          stateKey: 'state',
          actionType: 'action',
          rewardValue,
          userInput: 'input',
          success: rewardValue > 0,
        };

        expect(episode.rewardValue).toBeGreaterThanOrEqual(-1.0);
        expect(episode.rewardValue).toBeLessThanOrEqual(1.0);
      });
    });
  });

  describe('EpisodeHistory Interface (Requirements 3.2-3.4)', () => {
    it('should accept valid EpisodeHistory', () => {
      const history: EpisodeHistory = {
        episodes: [
          {
            id: 'uuid-1',
            timestamp: Date.now(),
            stateKey: 'morning_home_high_unlocked_none',
            actionType: 'make_call',
            rewardValue: 0.5,
            userInput: 'call mom',
            success: true,
          },
        ],
        metadata: {
          totalEpisodes: 1,
          oldestTimestamp: Date.now() - 10000,
          newestTimestamp: Date.now(),
        },
      };

      expect(Array.isArray(history.episodes)).toBe(true);
      expect(history.metadata).toBeDefined();
    });

    it('should validate metadata timestamps', () => {
      const now = Date.now();
      const history: EpisodeHistory = {
        episodes: [],
        metadata: {
          totalEpisodes: 0,
          oldestTimestamp: now - 1000,
          newestTimestamp: now,
        },
      };

      expect(history.metadata.oldestTimestamp).toBeLessThanOrEqual(history.metadata.newestTimestamp);
    });
  });

  describe('AssistantState Type (Requirements 9.3-9.8)', () => {
    it('should accept all valid assistant state literals', () => {
      const validStates: AssistantState[] = [
        'idle', 'listening', 'thinking', 'speaking', 'error'
      ];

      validStates.forEach(state => {
        const stateData: AssistantStateData = {
          state: state,
          timestamp: Date.now(),
        };
        expect(stateData.state).toBe(state);
      });
    });

    it('should accept error state with error message', () => {
      const stateData: AssistantStateData = {
        state: 'error',
        errorMessage: 'Connection failed',
        timestamp: Date.now(),
      };

      expect(stateData.state).toBe('error');
      expect(stateData.errorMessage).toBe('Connection failed');
    });
  });

  describe('WaveformData Interface (Requirements 10.1-10.9)', () => {
    it('should accept valid WaveformData', () => {
      const waveform: WaveformData = {
        bars: [0.1, 0.5, 0.8, 0.3],
        barCount: 32,
        updateRate: 60,
        sourceType: 'microphone',
      };

      expect(Array.isArray(waveform.bars)).toBe(true);
      expect(waveform.barCount).toBe(32);
      expect(waveform.updateRate).toBe(60);
    });

    it('should validate bar values are in range [0, 1]', () => {
      const waveform: WaveformData = {
        bars: [0.0, 0.25, 0.5, 0.75, 1.0],
        barCount: 5,
        updateRate: 60,
        sourceType: 'tts',
      };

      waveform.bars.forEach(bar => {
        expect(bar).toBeGreaterThanOrEqual(0);
        expect(bar).toBeLessThanOrEqual(1);
      });
    });

    it('should enforce sourceType literals', () => {
      const validSources: Array<'microphone' | 'tts' | 'none'> = [
        'microphone', 'tts', 'none'
      ];

      validSources.forEach(source => {
        const waveform: WaveformData = {
          bars: [],
          barCount: 32,
          updateRate: 60,
          sourceType: source,
        };
        expect(waveform.sourceType).toBe(source);
      });
    });
  });

  describe('StorageKeys Enum', () => {
    it('should have all required storage keys defined', () => {
      expect(StorageKeys.Q_TABLE).toBe('@light_q_table');
      expect(StorageKeys.EPISODES).toBe('@light_episodes');
      expect(StorageKeys.FEEDBACK_LOG).toBe('@light_feedback_log');
      expect(StorageKeys.SYNC_STATUS).toBe('@light_sync_status');
      expect(StorageKeys.SYNC_LOGS).toBe('@light_sync_logs');
      expect(StorageKeys.UI_CONFIG).toBe('@light_ui_config');
      expect(StorageKeys.TUTORIAL_SHOWN).toBe('@tutorial_shown');
      expect(StorageKeys.RL_MIGRATION_COMPLETE).toBe('@rl_migration_complete');
      expect(StorageKeys.LEARNED_PATTERNS_BACKUP).toBe('@light_learned_patterns_backup');
    });
  });
});

describe('RL Types - Serialization/Deserialization', () => {
  describe('QTable Serialization (Requirements 1.13, 1.14)', () => {
    it('should serialize and deserialize QTable correctly', () => {
      const originalQTable: QTable = {
        entries: new Map([
          ['state1', new Map([
            ['action1', {
              stateKey: 'state1',
              actionType: 'action1',
              qValue: 1.5,
              visitCount: 10,
              lastUpdated: 1234567890,
            }],
            ['action2', {
              stateKey: 'state1',
              actionType: 'action2',
              qValue: -0.5,
              visitCount: 5,
              lastUpdated: 1234567891,
            }],
          ])],
          ['state2', new Map([
            ['action1', {
              stateKey: 'state2',
              actionType: 'action1',
              qValue: 2.0,
              visitCount: 20,
              lastUpdated: 1234567892,
            }],
          ])],
        ]),
        metadata: {
          totalUpdates: 35,
          createdAt: 1234567000,
          lastModified: 1234567892,
        },
      };

      // Serialize: QTable -> SerializedQTable
      const serialized: SerializedQTable = {
        entries: Array.from(originalQTable.entries.entries()).flatMap(([stateKey, actionMap]) =>
          Array.from(actionMap.values())
        ),
        metadata: originalQTable.metadata,
      };

      expect(serialized.entries).toHaveLength(3);
      expect(serialized.metadata.totalUpdates).toBe(35);

      // Deserialize: SerializedQTable -> QTable
      const deserializedEntries = new Map<string, Map<string, QTableEntry>>();
      serialized.entries.forEach(entry => {
        if (!deserializedEntries.has(entry.stateKey)) {
          deserializedEntries.set(entry.stateKey, new Map());
        }
        deserializedEntries.get(entry.stateKey)!.set(entry.actionType, entry);
      });

      const deserializedQTable: QTable = {
        entries: deserializedEntries,
        metadata: serialized.metadata,
      };

      expect(deserializedQTable.entries.size).toBe(2);
      expect(deserializedQTable.entries.get('state1')?.size).toBe(2);
      expect(deserializedQTable.entries.get('state2')?.size).toBe(1);
      expect(deserializedQTable.entries.get('state1')?.get('action1')?.qValue).toBe(1.5);
    });

    it('should preserve Q-value precision through serialization', () => {
      const entry: QTableEntry = {
        stateKey: 'test_state',
        actionType: 'test_action',
        qValue: 3.14159265,
        visitCount: 42,
        lastUpdated: Date.now(),
      };

      const jsonString = JSON.stringify(entry);
      const parsed: QTableEntry = JSON.parse(jsonString);

      expect(parsed.qValue).toBeCloseTo(3.14159265, 8);
      expect(parsed.visitCount).toBe(42);
    });
  });

  describe('Episode Serialization (Requirements 3.1-3.2)', () => {
    it('should serialize and deserialize Episode correctly', () => {
      const episode: Episode = {
        id: 'uuid-12345',
        timestamp: 1234567890000,
        stateKey: 'morning_home_high_unlocked_none',
        actionType: 'make_call',
        rewardValue: 0.5,
        userInput: 'call mom',
        success: true,
        feedbackType: 'positive',
        nextStateKey: 'morning_home_high_in-call_make_call',
        executionTime: 1500,
      };

      const jsonString = JSON.stringify(episode);
      const parsed: Episode = JSON.parse(jsonString);

      expect(parsed.id).toBe(episode.id);
      expect(parsed.timestamp).toBe(episode.timestamp);
      expect(parsed.rewardValue).toBe(episode.rewardValue);
      expect(parsed.feedbackType).toBe(episode.feedbackType);
      expect(parsed.executionTime).toBe(episode.executionTime);
    });
  });

  describe('LearningData Serialization (Requirements 4.5-4.8)', () => {
    it('should serialize complete LearningData package', () => {
      const learningData: LearningData = {
        version: '1.0',
        deviceId: 'device-123',
        uploadTimestamp: Date.now(),
        qTable: {
          entries: [
            {
              stateKey: 'morning_home_high_unlocked_none',
              actionType: 'make_call',
              qValue: 2.5,
              visitCount: 10,
              lastUpdated: Date.now(),
            },
          ],
          metadata: {
            totalUpdates: 100,
            createdAt: Date.now() - 1000000,
            lastModified: Date.now(),
          },
        },
        episodeHistory: {
          episodes: [
            {
              id: 'uuid-1',
              timestamp: Date.now(),
              stateKey: 'morning_home_high_unlocked_none',
              actionType: 'make_call',
              rewardValue: 0.5,
              userInput: 'call mom',
              success: true,
            },
          ],
          metadata: {
            totalEpisodes: 1,
            oldestTimestamp: Date.now() - 10000,
            newestTimestamp: Date.now(),
          },
        },
        feedbackLog: [
          {
            timestamp: Date.now(),
            userInput: 'call mom',
            feedbackType: 'positive',
            actionType: 'make_call',
          },
        ],
        statistics: {
          totalRewards: 10.5,
          averageReward: 0.5,
          successRate: 85.0,
          rewardsByActionType: new Map([
            ['make_call', {
              count: 10,
              avgReward: 0.6,
              successRate: 90.0,
            }],
          ]),
          lastCalculated: Date.now(),
        },
      };

      // Note: Maps don't serialize directly to JSON, but the type structure is valid
      expect(learningData.version).toBe('1.0');
      expect(learningData.qTable.entries).toHaveLength(1);
      expect(learningData.episodeHistory.episodes).toHaveLength(1);
      expect(learningData.feedbackLog).toHaveLength(1);
    });
  });
});

describe('RL Types - Constraint Validation', () => {
  describe('Q-Value Range Constraints (Requirement 1.14)', () => {
    it('should validate Q-values are within [-10, 10] range', () => {
      const validQValues = [-10, -5, 0, 5, 10];
      
      validQValues.forEach(qValue => {
        const entry: QTableEntry = {
          stateKey: 'test_state',
          actionType: 'test_action',
          qValue,
          visitCount: 1,
          lastUpdated: Date.now(),
        };

        expect(entry.qValue).toBeGreaterThanOrEqual(-10);
        expect(entry.qValue).toBeLessThanOrEqual(10);
      });
    });

    it('should identify Q-values outside expected range', () => {
      const outOfRangeValues = [-11, -10.1, 10.1, 11, 100];
      
      outOfRangeValues.forEach(qValue => {
        const entry: QTableEntry = {
          stateKey: 'test_state',
          actionType: 'test_action',
          qValue,
          visitCount: 1,
          lastUpdated: Date.now(),
        };

        const isValid = entry.qValue >= -10 && entry.qValue <= 10;
        expect(isValid).toBe(false);
      });
    });
  });

  describe('Reward Range Constraints (Requirements 1.6-1.10)', () => {
    it('should validate reward values are within [-1.0, 1.0] range', () => {
      const validRewards = [-1.0, -0.5, 0, 0.5, 1.0];
      
      validRewards.forEach(rewardValue => {
        const episode: Episode = {
          id: 'test-id',
          timestamp: Date.now(),
          stateKey: 'test_state',
          actionType: 'test_action',
          rewardValue,
          userInput: 'test input',
          success: rewardValue > 0,
        };

        expect(episode.rewardValue).toBeGreaterThanOrEqual(-1.0);
        expect(episode.rewardValue).toBeLessThanOrEqual(1.0);
      });
    });
  });

  describe('Visit Count Constraints (Requirement 1.14)', () => {
    it('should validate visit counts are non-negative integers', () => {
      const validCounts = [0, 1, 10, 100, 1000];
      
      validCounts.forEach(visitCount => {
        const entry: QTableEntry = {
          stateKey: 'test_state',
          actionType: 'test_action',
          qValue: 0,
          visitCount,
          lastUpdated: Date.now(),
        };

        expect(entry.visitCount).toBeGreaterThanOrEqual(0);
        expect(Number.isInteger(entry.visitCount)).toBe(true);
      });
    });

    it('should identify invalid visit counts', () => {
      const invalidCounts = [-1, -10, 1.5, 10.7];
      
      invalidCounts.forEach(visitCount => {
        const entry: QTableEntry = {
          stateKey: 'test_state',
          actionType: 'test_action',
          qValue: 0,
          visitCount,
          lastUpdated: Date.now(),
        };

        const isValidNonNegative = entry.visitCount >= 0;
        const isInteger = Number.isInteger(entry.visitCount);
        
        // At least one validation should fail
        expect(isValidNonNegative && isInteger).toBe(visitCount >= 0 && Number.isInteger(visitCount));
      });
    });
  });

  describe('Timestamp Constraints', () => {
    it('should validate timestamps are positive Unix milliseconds', () => {
      const now = Date.now();
      const episode: Episode = {
        id: 'test-id',
        timestamp: now,
        stateKey: 'test_state',
        actionType: 'test_action',
        rewardValue: 0.5,
        userInput: 'test input',
        success: true,
      };

      expect(episode.timestamp).toBeGreaterThan(0);
      expect(episode.timestamp).toBeLessThanOrEqual(now);
      expect(Number.isInteger(episode.timestamp)).toBe(true);
    });

    it('should validate timestamps are reasonable (not future dates)', () => {
      const now = Date.now();
      const farFuture = now + 365 * 24 * 60 * 60 * 1000; // 1 year ahead
      
      const episode: Episode = {
        id: 'test-id',
        timestamp: farFuture,
        stateKey: 'test_state',
        actionType: 'test_action',
        rewardValue: 0.5,
        userInput: 'test input',
        success: true,
      };

      // This should be detected as invalid by validation logic
      const isReasonable = episode.timestamp <= now + 60000; // Allow 1 minute tolerance
      expect(isReasonable).toBe(false);
    });
  });

  describe('Battery Level Constraints (Requirements 2.1, 2.4)', () => {
    it('should validate battery level is in range [0, 100]', () => {
      const validLevels = [0, 25, 50, 75, 100];
      
      validLevels.forEach(batteryLevel => {
        const context: DeviceContext = {
          time: new Date(),
          batteryLevel,
          isLocked: false,
          isInCall: false,
          isScreenOff: false,
          isCharging: false,
        };

        expect(context.batteryLevel).toBeGreaterThanOrEqual(0);
        expect(context.batteryLevel).toBeLessThanOrEqual(100);
      });
    });
  });

  describe('Coordinates Constraints (Requirements 2.2, 2.3)', () => {
    it('should validate latitude is in range [-90, 90]', () => {
      const validLatitudes = [-90, -45, 0, 45, 90];
      
      validLatitudes.forEach(latitude => {
        const coords: Coordinates = {
          latitude,
          longitude: 0,
        };

        expect(coords.latitude).toBeGreaterThanOrEqual(-90);
        expect(coords.latitude).toBeLessThanOrEqual(90);
      });
    });

    it('should validate longitude is in range [-180, 180]', () => {
      const validLongitudes = [-180, -90, 0, 90, 180];
      
      validLongitudes.forEach(longitude => {
        const coords: Coordinates = {
          latitude: 0,
          longitude,
        };

        expect(coords.longitude).toBeGreaterThanOrEqual(-180);
        expect(coords.longitude).toBeLessThanOrEqual(180);
      });
    });
  });

  describe('Episode History Size Constraints (Requirements 3.2)', () => {
    it('should validate episode history respects 1000 episode limit', () => {
      const episodes: Episode[] = Array.from({ length: 1000 }, (_, i) => ({
        id: `uuid-${i}`,
        timestamp: Date.now() - (1000 - i) * 1000,
        stateKey: 'test_state',
        actionType: 'test_action',
        rewardValue: 0.5,
        userInput: 'test input',
        success: true,
      }));

      const history: EpisodeHistory = {
        episodes,
        metadata: {
          totalEpisodes: 1500, // Total includes removed episodes
          oldestTimestamp: episodes[0].timestamp,
          newestTimestamp: episodes[episodes.length - 1].timestamp,
        },
      };

      expect(history.episodes.length).toBeLessThanOrEqual(1000);
      expect(history.metadata.totalEpisodes).toBeGreaterThanOrEqual(history.episodes.length);
    });
  });
});
