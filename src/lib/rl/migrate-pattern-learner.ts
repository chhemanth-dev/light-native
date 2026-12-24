/**
 * Pattern Learner Migration Utility
 * 
 * Migrates existing pattern learner data to Q-learning format.
 * Converts pattern confidence scores to Q-values and creates synthetic episodes.
 * 
 * **Validates: Requirements 16.1, 16.2, 16.3, 16.4**
 * 
 * @module lib/rl/migrate-pattern-learner
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  QTable,
  Episode,
  FeedbackEntry,
  StateComponents,
} from './types';
import { StorageKeys } from './types';

// ============================================================================
// Storage Keys
// ============================================================================

const STORAGE_KEYS = {
  LEGACY_PATTERNS: '@light_learned_patterns',
  MIGRATION_COMPLETE: '@rl_migration_complete',
  PATTERN_BACKUP: '@light_patterns_backup',
};

// ============================================================================
// Types
// ============================================================================

/**
 * Legacy pattern structure from old pattern learner
 */
interface LegacyPattern {
  context: string;
  action: string;
  confidence: number;      // Range: [0, 1]
  usageCount: number;
  lastUsed: number;        // Timestamp
  successRate?: number;    // Optional: [0, 1]
}

/**
 * Migration result
 */
export interface MigrationResult {
  success: boolean;
  patternsConverted: number;
  episodesCreated: number;
  qEntriesCreated: number;
  backupCreated: boolean;
  error?: string;
}

// ============================================================================
// Migration Functions
// ============================================================================

/**
 * Convert pattern confidence to Q-value
 * 
 * Formula: Q = confidence * 2 - 1
 * Maps confidence [0, 1] to Q-value [-1, 1]
 * 
 * **Validates: Requirement 16.2**
 * 
 * @param confidence - Pattern confidence score [0, 1]
 * @returns Q-value [-1, 1]
 */
export function confidenceToQValue(confidence: number): number {
  // Clamp confidence to [0, 1]
  const clampedConfidence = Math.max(0, Math.min(1, confidence));
  
  // Convert to Q-value range [-1, 1]
  return clampedConfidence * 2 - 1;
}

/**
 * Parse legacy context string to StateComponents
 * 
 * Example context strings:
 * - "device:phone,network:wifi,time:evening"
 * - "battery:low,location:home"
 * 
 * @param contextStr - Legacy context string
 * @returns Parsed StateComponents
 */
function parseLegacyContext(contextStr: string): StateComponents {
  const parts = contextStr.split(',');
  const context: Partial<StateComponents> = {
    deviceState: 'unlocked',
    batteryLevel: 'medium',
    timeOfDay: 'morning',
    location: 'unknown',
    lastAction: 'none',
  };

  parts.forEach(part => {
    const [key, value] = part.split(':').map(s => s.trim());
    
    if (key === 'device' && value) context.deviceState = value as any;
    if (key === 'battery' && value) context.batteryLevel = value as any;
    if (key === 'time' && value) context.timeOfDay = value as any;
    if (key === 'location' && value) context.location = value as any;
  });

  return context as StateComponents;
}

/**
 * Create synthetic episode from legacy pattern
 * 
 * **Validates: Requirement 16.3**
 * 
 * @param pattern - Legacy pattern
 * @returns Synthetic episode
 */
export function createSyntheticEpisode(pattern: LegacyPattern): Episode {
  const context = parseLegacyContext(pattern.context);
  
  // Determine reward from confidence and success rate
  let reward = 1.0;
  if (pattern.successRate !== undefined) {
    // Use success rate if available: success rate [0,1] ? reward [-1,1]
    reward = pattern.successRate * 2 - 1;
  } else {
    // Fall back to confidence
    reward = pattern.confidence;
  }

  return {
    id: `${pattern.context}-${pattern.action}-${pattern.lastUsed}`,
    timestamp: pattern.lastUsed,
    stateKey: pattern.context,
    actionType: pattern.action,
    rewardValue: reward,
    nextStateKey: pattern.context, // Same state since we don't have actual next state
    userInput: '[ANONYMIZED]', // Privacy: don't migrate actual user input
    success: reward > 0,
  };
}

/**
 * Create Q-table entry from legacy pattern
 * 
 * **Validates: Requirement 16.2, 16.4**
 * 
 * @param pattern - Legacy pattern
 * @returns [stateKey, actionKey, Q-value, visitCount]
 */
function createQTableEntry(pattern: LegacyPattern): [string, string, number, number] {
  const stateKey = pattern.context;
  const actionKey = pattern.action;
  const qValue = confidenceToQValue(pattern.confidence);
  const visitCount = pattern.usageCount;

  return [stateKey, actionKey, qValue, visitCount];
}

/**
 * Load legacy patterns from AsyncStorage
 * 
 * @returns Array of legacy patterns
 */
async function loadLegacyPatterns(): Promise<LegacyPattern[]> {
  try {
    const patternsJson = await AsyncStorage.getItem(STORAGE_KEYS.LEGACY_PATTERNS);
    if (!patternsJson) {
      console.log('No legacy patterns found');
      return [];
    }

    const patterns = JSON.parse(patternsJson);
    if (!Array.isArray(patterns)) {
      console.warn('Legacy patterns is not an array');
      return [];
    }

    return patterns;
  } catch (error) {
    console.error('Failed to load legacy patterns:', error);
    return [];
  }
}

/**
 * Backup legacy patterns before migration
 * 
 * **Validates: Requirement 16.5**
 * 
 * @returns True if backup succeeded
 */
async function backupLegacyPatterns(): Promise<boolean> {
  try {
    const patternsJson = await AsyncStorage.getItem(STORAGE_KEYS.LEGACY_PATTERNS);
    if (!patternsJson) {
      return true; // No data to backup
    }

    // Create backup with timestamp
    const backup = {
      timestamp: Date.now(),
      data: patternsJson,
    };

    await AsyncStorage.setItem(STORAGE_KEYS.PATTERN_BACKUP, JSON.stringify(backup));
    console.log('✅ Legacy patterns backed up successfully');
    return true;
  } catch (error) {
    console.error('� Failed to backup legacy patterns:', error);
    return false;
  }
}

/**
 * Check if migration has already been completed
 * 
 * @returns True if migration already done
 */
export async function isMigrationComplete(): Promise<boolean> {
  try {
    const flag = await AsyncStorage.getItem(STORAGE_KEYS.MIGRATION_COMPLETE);
    return flag === 'true';
  } catch (error) {
    console.error('Failed to check migration status:', error);
    return false;
  }
}

/**
 * Mark migration as complete
 */
async function markMigrationComplete(): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.MIGRATION_COMPLETE, 'true');
}

/**
 * Migrate legacy pattern learner data to Q-learning format
 * 
 * **Main migration function**
 * 
 * **Validates: Requirements 16.1, 16.2, 16.3, 16.4, 16.5**
 * 
 * @returns Migration result
 */
export async function migratePatternLearner(): Promise<MigrationResult> {
  console.log('?? Starting pattern learner migration...');

  try {
    // Check if already migrated
    if (await isMigrationComplete()) {
      console.log('✅ Migration already completed');
      return {
        success: true,
        patternsConverted: 0,
        episodesCreated: 0,
        qEntriesCreated: 0,
        backupCreated: false,
      };
    }

    // Load legacy patterns
    const legacyPatterns = await loadLegacyPatterns();
    if (legacyPatterns.length === 0) {
      console.log('No legacy patterns to migrate');
      await markMigrationComplete();
      return {
        success: true,
        patternsConverted: 0,
        episodesCreated: 0,
        qEntriesCreated: 0,
        backupCreated: false,
      };
    }

    // Create backup
    const backupCreated = await backupLegacyPatterns();
    if (!backupCreated) {
      console.warn('?? Failed to create backup, proceeding anyway');
    }

    // Convert patterns to Q-table entries
    const qTable: QTable = {
      entries: new Map(),
      metadata: {
        totalUpdates: 0,
        createdAt: Date.now(),
        lastModified: Date.now(),
      },
    };
    const episodes: Episode[] = [];

    for (const pattern of legacyPatterns) {
      // Create Q-table entry
      const [stateKey, actionKey, qValue, visitCount] = createQTableEntry(pattern);
      
      if (!qTable.entries.has(stateKey)) {
        qTable.entries.set(stateKey, new Map());
      }
      qTable.entries.get(stateKey)!.set(actionKey, {
        stateKey: stateKey,
        actionType: actionKey,
        qValue: qValue,
        visitCount: visitCount,
        lastUpdated: pattern.lastUsed,
      });

      // Create synthetic episode
      const episode = createSyntheticEpisode(pattern);
      episodes.push(episode);
    }

    // Save migrated data
    // Convert Map to serializable format
      const serializedQTable = {
        entries: Array.from(qTable.entries.entries()).map(([stateKey, actionMap]) => ({
          stateKey,
          actions: Array.from(actionMap.entries()).map(([actionType, entry]) => ({...entry,
          })),
        })),
        metadata: qTable.metadata,
      };
      await AsyncStorage.setItem(StorageKeys.Q_TABLE, JSON.stringify(serializedQTable));
    await AsyncStorage.setItem(StorageKeys.EPISODES, JSON.stringify(episodes));

    // Mark migration as complete
    await markMigrationComplete();

    console.log(`✅ Migration complete: ${legacyPatterns.length} patterns converted`);
    
    return {
      success: true,
      patternsConverted: legacyPatterns.length,
      episodesCreated: episodes.length,
      qEntriesCreated: Array.from(qTable.entries.values()).reduce((sum, actionMap) => sum + actionMap.size, 0),
      backupCreated: backupCreated,
    };

  } catch (error) {
    console.error('� Migration failed:', error);
    return {
      success: false,
      patternsConverted: 0,
      episodesCreated: 0,
      qEntriesCreated: 0,
      backupCreated: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Restore from backup if migration fails
 * 
 * **Validates: Requirement 16.7**
 * 
 * @returns True if restore succeeded
 */
export async function restoreFromBackup(): Promise<boolean> {
  try {
    const backupJson = await AsyncStorage.getItem(STORAGE_KEYS.PATTERN_BACKUP);
    if (!backupJson) {
      console.log('No backup found to restore');
      return false;
    }

    const backup = JSON.parse(backupJson);
    await AsyncStorage.setItem(STORAGE_KEYS.LEGACY_PATTERNS, backup.data);
    
    // Clear migration flag to allow retry
    await AsyncStorage.removeItem(STORAGE_KEYS.MIGRATION_COMPLETE);
    
    console.log('✅ Restored from backup');
    return true;
  } catch (error) {
    console.error('� Failed to restore from backup:', error);
    return false;
  }
}

export default {
  migratePatternLearner,
  isMigrationComplete,
  confidenceToQValue,
  createSyntheticEpisode,
  restoreFromBackup,
};
