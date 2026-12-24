/**
 * TypeScript Type Definitions for Q-Learning Reinforcement Learning System
 * 
 * This file defines the core data structures and interfaces for the RL agent,
 * state encoding, episode tracking, and reward calculation components.
 * 
 * @module rl/types
 */

// ============================================================================
// Q-Table Data Structures
// ============================================================================

/**
 * Represents a single entry in the Q-table mapping a (state, action) pair
 * to its expected cumulative reward (Q-value).
 * 
 * **Validates: Requirements 1.1, 1.12, 1.13**
 */
export interface QTableEntry {
  /** Encoded state identifier (format: "time_location_battery_device_lastAction") */
  stateKey: string;
  
  /** Action type identifier (e.g., "call", "music", "navigate") */
  actionType: string;
  
  /** Expected cumulative reward for this state-action pair. Range: [-10, 10] */
  qValue: number;
  
  /** Number of times this state-action pair has been observed */
  visitCount: number;
  
  /** Unix timestamp in milliseconds of last Q-value update */
  lastUpdated: number;
}

/**
 * In-memory Q-table structure using nested maps for O(1) lookup performance.
 * First level maps state keys to action maps.
 * Second level maps action types to Q-table entries.
 * 
 * **Validates: Requirements 1.1, 1.13**
 */
export interface QTable {
  /** Nested map structure: stateKey -> actionType -> QTableEntry */
  entries: Map<string, Map<string, QTableEntry>>;
  
  /** Metadata about the Q-table */
  metadata: {
    /** Total number of Q-value updates performed */
    totalUpdates: number;
    
    /** Unix timestamp in milliseconds when Q-table was created */
    createdAt: number;
    
    /** Unix timestamp in milliseconds of last modification */
    lastModified: number;
  };
}

/**
 * Serialized Q-table format for storage and cloud sync.
 * Flattens the nested map structure into an array for JSON serialization.
 * 
 * **Validates: Requirements 1.13, 1.14**
 */
export interface SerializedQTable {
  /** Array of all Q-table entries */
  entries: Array<{
    stateKey: string;
    actionType: string;
    qValue: number;
    visitCount: number;
    lastUpdated: number;
  }>;
  
  /** Metadata about the Q-table */
  metadata: {
    totalUpdates: number;
    createdAt: number;
    lastModified: number;
  };
}

// ============================================================================
// State Encoding Data Structures
// ============================================================================

/**
 * Discrete state components extracted from device context.
 * State key format: "{timeOfDay}_{location}_{batteryLevel}_{deviceState}_{lastAction}"
 * 
 * **Validates: Requirements 2.1-2.7**
 */
export interface StateComponents {
  /** Time of day category */
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
  
  /** Location category based on GPS coordinates */
  location: 'home' | 'work' | 'other' | 'unknown';
  
  /** Battery level category */
  batteryLevel: 'low' | 'medium' | 'high';
  
  /** Current device state */
  deviceState: 'locked' | 'unlocked' | 'in-call' | 'screen-off';
  
  /** Last action type executed within 5 minutes, or 'none' */
  lastAction: string;
}

/**
 * GPS coordinates for location categorization.
 */
export interface Coordinates {
  latitude: number;
  longitude: number;
}

/**
 * Device context data used for state encoding.
 * 
 * **Validates: Requirements 2.1-2.6**
 */
export interface DeviceContext {
  /** Current time */
  time: Date;
  
  /** Current GPS location (optional if permission denied) */
  location?: Coordinates;
  
  /** Battery level percentage (0-100) */
  batteryLevel: number;
  
  /** Whether device is currently locked */
  isLocked: boolean;
  
  /** Whether device is in an active call */
  isInCall: boolean;
  
  /** Whether device screen is off */
  isScreenOff: boolean;
  
  /** Whether device is currently charging */
  isCharging: boolean;
  
  /** Last action type executed (optional) */
  lastAction?: string;
  
  /** Timestamp of last action (optional) */
  lastActionTimestamp?: number;
}

// ============================================================================
// Episode Tracking Data Structures
// ============================================================================

/**
 * Represents a complete interaction episode from user input to action execution.
 * Episodes are stored in a rolling buffer (max 1000) for pattern analysis.
 * 
 * **Validates: Requirements 3.1-3.2**
 */
export interface Episode {
  /** Unique identifier (UUID) */
  id: string;
  
  /** Unix timestamp in milliseconds when episode started */
  timestamp: number;
  
  /** State key at interaction start */
  stateKey: string;
  
  /** Action type executed */
  actionType: string;
  
  /** Calculated reward value. Range: [-1.0, 1.0] */
  rewardValue: number;
  
  /** Anonymized user command text */
  userInput: string;
  
  /** Whether the task completed successfully */
  success: boolean;
  
  /** Optional explicit user feedback */
  feedbackType?: 'positive' | 'negative' | 'neutral';
  
  /** Optional state key after action execution (for Bellman update) */
  nextStateKey?: string;
  
  /** Optional execution time in milliseconds */
  executionTime?: number;
  
  /** Optional error type if task failed */
  errorType?: string;
}

/**
 * Rolling buffer of episodes with metadata.
 * Maximum 1000 episodes maintained in FIFO order.
 * 
 * **Validates: Requirements 3.2-3.4**
 */
export interface EpisodeHistory {
  /** Array of episode records (max 1000) */
  episodes: Episode[];
  
  /** Metadata about the episode history */
  metadata: {
    /** All-time total count of episodes (including removed) */
    totalEpisodes: number;
    
    /** Unix timestamp of oldest episode in current buffer */
    oldestTimestamp: number;
    
    /** Unix timestamp of newest episode in current buffer */
    newestTimestamp: number;
  };
}

/**
 * Filters for querying episodes.
 * 
 * **Validates: Requirement 3.5**
 */
export interface EpisodeFilters {
  /** Filter by start date (Unix timestamp) */
  startDate?: number;
  
  /** Filter by end date (Unix timestamp) */
  endDate?: number;
  
  /** Filter by action type */
  actionType?: string;
  
  /** Filter by state key */
  stateKey?: string;
  
  /** Filter to only successful episodes */
  successOnly?: boolean;
}

/**
 * Statistical summary of episode history.
 * 
 * **Validates: Requirement 3.6-3.7**
 */
export interface EpisodeStatistics {
  /** Total number of episodes */
  totalEpisodes: number;
  
  /** Success rate percentage (0-100) */
  successRate: number;
  
  /** Average reward across all episodes */
  averageReward: number;
  
  /** Most frequently observed state key */
  mostCommonState: string;
  
  /** Most frequently executed action type */
  mostCommonAction: string;
  
  /** Number of episodes in last 24 hours */
  episodesLast24h: number;
}

// ============================================================================
// Reward Calculation Data Structures
// ============================================================================

/**
 * Parameters for reward calculation.
 * 
 * **Validates: Requirements 1.6-1.10**
 */
export interface RewardCalculationParams {
  /** Whether the task completed successfully */
  taskSuccess: boolean;
  
  /** Optional explicit user feedback */
  userFeedback?: 'positive' | 'negative' | 'neutral';
  
  /** Optional execution time in milliseconds (for future penalties) */
  executionTime?: number;
  
  /** Optional error type (for different penalty levels) */
  errorType?: string;
}

/**
 * Aggregated reward statistics across action types.
 * 
 * **Validates: Requirements 4.8**
 */
export interface RewardStatistics {
  /** Total cumulative rewards */
  totalRewards: number;
  
  /** Average reward per episode */
  averageReward: number;
  
  /** Overall success rate percentage (0-100) */
  successRate: number;
  
  /** Reward statistics broken down by action type */
  rewardsByActionType: Map<string, {
    /** Number of episodes for this action type */
    count: number;
    
    /** Average reward for this action type */
    avgReward: number;
    
    /** Success rate for this action type (0-100) */
    successRate: number;
  }>;
  
  /** Unix timestamp when statistics were last calculated */
  lastCalculated: number;
}

/**
 * User feedback log entry for cloud sync.
 * 
 * **Validates: Requirements 4.7**
 */
export interface FeedbackEntry {
  /** Unix timestamp when feedback was given */
  timestamp: number;
  
  /** Anonymized user input text */
  userInput: string;
  
  /** Type of feedback */
  feedbackType: 'positive' | 'negative';
  
  /** Action type that was executed */
  actionType: string;
}

// ============================================================================
// Cloud Sync Data Structures
// ============================================================================

/**
 * Complete learning data package before encryption.
 * This structure is serialized, compressed, and encrypted for cloud upload.
 * 
 * **Validates: Requirements 4.5-4.8**
 */
export interface LearningData {
  /** Data schema version for compatibility */
  version: string;
  
  /** Unique device identifier */
  deviceId: string;
  
  /** Unix timestamp when data was packaged */
  uploadTimestamp: number;
  
  /** Q-table data */
  qTable: {
    /** Flattened Q-table entries */
    entries: Array<{
      stateKey: string;
      actionType: string;
      qValue: number;
      visitCount: number;
      lastUpdated: number;
    }>;
    
    /** Q-table metadata */
    metadata: {
      totalUpdates: number;
      createdAt: number;
      lastModified: number;
    };
  };
  
  /** Episode history data */
  episodeHistory: {
    /** Most recent 1000 episodes */
    episodes: Episode[];
    
    /** Episode history metadata */
    metadata: {
      totalEpisodes: number;
      oldestTimestamp: number;
      newestTimestamp: number;
    };
  };
  
  /** User feedback log */
  feedbackLog: FeedbackEntry[];
  
  /** Aggregated reward statistics */
  statistics: RewardStatistics;
}

/**
 * Encrypted learning data package for cloud storage.
 * This is the format uploaded to GitHub Gist.
 * 
 * **Validates: Requirements 4.1-4.4, 4.10**
 */
export interface EncryptedLearningData {
  /** Encryption schema version */
  version: string;
  
  /** Encryption algorithm used */
  algorithm: 'AES-256-GCM';
  
  /** Compression algorithm used */
  compressionAlgorithm: 'gzip';
  
  /** Device ID (plaintext for conflict detection) */
  deviceId: string;
  
  /** Upload timestamp (plaintext for conflict detection) */
  uploadTimestamp: number;
  
  /** Base64-encoded encrypted+compressed JSON data */
  encryptedData: string;
  
  /** Base64-encoded initialization vector */
  iv: string;
  
  /** Base64-encoded authentication tag */
  authTag: string;
  
  /** SHA-256 checksum of plaintext data (hex-encoded) */
  checksum: string;
}

/**
 * Result of merging Q-tables from multiple devices.
 * 
 * **Validates: Requirements 5.1-5.9**
 */
export interface MergeResult {
  /** Merged Q-table */
  mergedQTable: QTable;
  
  /** Merged episode history */
  mergedEpisodes: Episode[];
  
  /** Merged feedback log */
  mergedFeedback: FeedbackEntry[];
  
  /** Recalculated reward statistics */
  mergedStatistics: RewardStatistics;
  
  /** List of conflicts detected and resolved */
  conflicts: Array<{
    /** Type of conflict */
    type: 'q-value' | 'episode-duplicate' | 'data-corruption';
    
    /** How the conflict was resolved */
    resolution: string;
    
    /** Additional conflict details */
    details: any;
  }>;
  
  /** Information about source devices processed */
  sourcesProcessed: Array<{
    deviceId: string;
    timestamp: number;
    entriesCount: number;
  }>;
}

/**
 * Result of a sync operation.
 * 
 * **Validates: Requirements 6.6-6.7**
 */
export interface SyncResult {
  /** Whether sync succeeded */
  success: boolean;
  
  /** Unix timestamp of sync attempt */
  timestamp: number;
  
  /** Data size in bytes (if successful) */
  dataSizeBytes?: number;
  
  /** Duration in milliseconds */
  durationMs?: number;
  
  /** Error message (if failed) */
  errorMessage?: string;
  
  /** Number of Q-table entries synced */
  entriesCount?: number;
  
  /** Whether conflicts were resolved during this sync */
  hadConflicts?: boolean;
}

/**
 * Result of data restoration from cloud.
 * 
 * **Validates: Requirements 7.1-7.9**
 */
export interface RestoreResult {
  /** Whether restoration succeeded */
  success: boolean;
  
  /** Number of Q-table entries restored */
  qTableEntriesRestored: number;
  
  /** Number of episodes restored */
  episodesRestored: number;
  
  /** Number of feedback entries restored */
  feedbackEntriesRestored: number;
  
  /** Unix timestamp of restored data */
  dataTimestamp: number;
  
  /** Error message (if failed) */
  errorMessage?: string;
}

/**
 * Current sync status information.
 * 
 * **Validates: Requirements 6.1-6.3**
 */
export interface SyncStatus {
  /** Whether sync conditions are currently met */
  conditionsMet: boolean;
  
  /** Whether sync is currently in progress */
  syncing: boolean;
  
  /** Unix timestamp of last successful sync */
  lastSuccessfulSync?: number;
  
  /** Unix timestamp of last sync attempt (success or failure) */
  lastAttempt?: number;
  
  /** Number of consecutive failures */
  consecutiveFailures: number;
  
  /** Whether sync is queued for next available opportunity */
  queuedForSync: boolean;
}

/**
 * Detailed sync conditions check.
 * 
 * **Validates: Requirements 6.1-6.2**
 */
export interface SyncConditionsCheck {
  /** Whether WiFi is connected */
  wifiConnected: boolean;
  
  /** Whether device is charging */
  deviceCharging: boolean;
  
  /** Current battery level percentage */
  batteryLevel: number;
  
  /** Whether all conditions are met */
  allConditionsMet: boolean;
  
  /** Human-readable reason if conditions not met */
  reason?: string;
}

// ============================================================================
// Voice UI Data Structures
// ============================================================================

/**
 * Assistant state enumeration.
 * Extended from existing assistant state types.
 * 
 * **Validates: Requirements 9.3-9.8**
 */
export type AssistantState = 
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'error';

/**
 * Assistant state data with metadata.
 */
export interface AssistantStateData {
  /** Current state */
  state: AssistantState;
  
  /** Error message (if state is 'error') */
  errorMessage?: string;
  
  /** Current user input being processed */
  currentInput?: string;
  
  /** Unix timestamp of state change */
  timestamp: number;
}

/**
 * Waveform visualization data.
 * 
 * **Validates: Requirements 10.1-10.9**
 */
export interface WaveformData {
  /** Array of bar amplitude values in range [0, 1] */
  bars: number[];
  
  /** Number of bars (24 for small screens, 32 for larger) */
  barCount: number;
  
  /** Update rate in frames per second (60 or 30 based on battery) */
  updateRate: number;
  
  /** Source of audio data */
  sourceType: 'microphone' | 'tts' | 'none';
}

/**
 * Interaction record for display in full-screen UI.
 * 
 * **Validates: Requirements 12.3-12.4**
 */
export interface InteractionRecord {
  /** Unique identifier */
  id: string;
  
  /** Unix timestamp of interaction */
  timestamp: number;
  
  /** User's input text */
  userInput: string;
  
  /** Action that was taken */
  actionTaken: string;
  
  /** Whether the action succeeded */
  success: boolean;
  
  /** Optional response text from assistant */
  responseText?: string;
  
  /** Duration of interaction in milliseconds */
  duration: number;
}

/**
 * Voice UI configuration options.
 * 
 * **Validates: Requirements 9.4-9.8, 13.10**
 */
export interface VoiceUIConfig {
  /** Theme colors for different states */
  theme: {
    idle: { bg: string; fg: string; };
    listening: { bg: string; fg: string; };
    thinking: { bg: string; fg: string; };
    speaking: { bg: string; fg: string; };
    error: { bg: string; fg: string; };
  };
  
  /** Animation settings */
  animation: {
    /** Transition duration in milliseconds */
    transitionDuration: number;
    
    /** Waveform update rate in FPS */
    waveformFPS: number;
    
    /** Whether reduced motion mode is enabled */
    reducedMotion: boolean;
  };
  
  /** Accessibility settings */
  accessibility: {
    /** High contrast mode */
    highContrast: boolean;
    
    /** Color blind mode */
    colorBlindMode: boolean;
    
    /** Screen reader enabled */
    screenReaderEnabled: boolean;
  };
}

/**
 * Voice UI statistics for display.
 * 
 * **Validates: Requirement 12.8**
 */
export interface VoiceUIStatistics {
  /** Total commands today */
  commandsToday: number;
  
  /** Success rate percentage */
  successRate: number;
  
  /** Most frequently used action type */
  mostUsedAction: string;
  
  /** Average response time in milliseconds */
  avgResponseTime: number;
}

// ============================================================================
// Storage Keys Enumeration
// ============================================================================

/**
 * AsyncStorage keys for persistent data storage.
 * 
 * **Validates: Requirements 1.13, 3.4, 4.9**
 */
export enum StorageKeys {
  Q_TABLE = '@light_q_table',
  EPISODES = '@light_episodes',
  FEEDBACK_LOG = '@light_feedback_log',
  SYNC_STATUS = '@light_sync_status',
  SYNC_LOGS = '@light_sync_logs',
  UI_CONFIG = '@light_ui_config',
  TUTORIAL_SHOWN = '@tutorial_shown',
  RL_MIGRATION_COMPLETE = '@rl_migration_complete',
  LEARNED_PATTERNS_BACKUP = '@light_learned_patterns_backup'
}
