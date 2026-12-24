/**
 * App Initialization Hook
 * 
 * Handles app startup tasks including:
 * - Pattern learner migration (Task 21.2)
 * - Voice UI integration (Task 20.1)
 * - Database initialization
 * - Feature flags
 * 
 * **Validates: Requirements 16.1, 16.5, 16.6, 14.1**
 * 
 * @module lib/init-app
 */

import { Alert } from 'react-native';
import { migratePatternLearner, isMigrationComplete, type MigrationResult } from './rl/migrate-pattern-learner';
import { initializeVoiceUIIntegration } from './voice-ui/voice-ui-integration';
import { LightAssistant } from './assistant';

// Store cleanup function for Voice UI integration
let voiceUICleanup: (() => void) | null = null;

/**
 * Run app initialization tasks
 * 
 * Task 21.2: Integrate migration into app initialization
 * - Check @rl_migration_complete flag
 * - Run migration if needed
 * - Backup original pattern data
 * - Display migration confirmation to user
 * 
 * Task 21.4: Handle migration errors gracefully
 * - Log errors if migration fails
 * - Initialize empty Q-table on failure
 * - Don't block app launch
 * 
 * Task 20.1: Initialize Voice UI integration
 * - Connect VoiceUIManager to assistant state
 * - Subscribe to state change events
 * - Enable automatic UI updates
 * 
 * @param assistant - Optional LightAssistant instance for Voice UI integration
 * @returns Promise that resolves when initialization complete
 */
export async function initializeApp(assistant?: LightAssistant): Promise<void> {
  console.log('🚀 App initialization started');

  try {
    // Task 21.2: Check if migration needed
    const migrationComplete = await isMigrationComplete();
    
    if (!migrationComplete) {
      console.log('📦 Pattern learner migration needed');
      
      try {
        // Run migration
        const result: MigrationResult = await migratePatternLearner();
        
        if (result.success) {
          // Task 21.2: Display confirmation to user
          if (result.patternsConverted > 0) {
            console.log(`✅ Migration complete: ${result.patternsConverted} patterns converted`);
            
            // Show non-blocking confirmation
            setTimeout(() => {
              Alert.alert(
                'Learning Data Migrated',
                `Your assistant has been upgraded with a new learning system! ${result.patternsConverted} patterns converted successfully.`,
                [{ text: 'OK', style: 'default' }],
                { cancelable: true }
              );
            }, 2000); // Delay to avoid blocking splash screen
          } else {
            console.log('✅ Migration complete (no patterns found)');
          }
        } else {
          // Task 21.4: Handle migration errors gracefully
          console.error('⚠️ Migration failed:', result.error);
          console.log('📝 App will continue with empty Q-table');
          
          // Don't show error to user - just log it
          // App continues with empty Q-table
        }
      } catch (migrationError) {
        // Task 21.4: Don't block app launch on migration failure
        console.error('⚠️ Migration error (non-fatal):', migrationError);
        console.log('📝 App will continue with empty Q-table');
      }
    } else {
      console.log('✅ Migration already complete');
    }
    
    // Task 20.1: Initialize Voice UI integration
    if (assistant) {
      try {
        console.log('🎤 Initializing Voice UI integration...');
        voiceUICleanup = initializeVoiceUIIntegration(assistant);
        console.log('✅ Voice UI integration initialized');
      } catch (voiceUIError) {
        console.error('⚠️ Voice UI integration error (non-fatal):', voiceUIError);
      }
    } else {
      console.log('ℹ️ Voice UI integration skipped (no assistant instance provided)');
    }
    
    // Other initialization tasks can be added here
    
    console.log('✅ App initialization complete');
  } catch (error) {
    // Task 21.4: Don't block app launch
    console.error('⚠️ Initialization error (non-fatal):', error);
  }
}

/**
 * Initialize app in background (non-blocking)
 * 
 * This version runs initialization without blocking the UI.
 * Suitable for calling during splash screen or early app startup.
 * 
 * @param assistant - Optional LightAssistant instance for Voice UI integration
 */
export function initializeAppBackground(assistant?: LightAssistant): void {
  initializeApp(assistant).catch(error => {
    console.error('Background initialization error:', error);
  });
}

/**
 * Cleanup app resources
 * 
 * Call this when the app is being closed or reset.
 * Cleans up Voice UI integration subscriptions.
 */
export function cleanupApp(): void {
  if (voiceUICleanup) {
    console.log('🧹 Cleaning up Voice UI integration...');
    voiceUICleanup();
    voiceUICleanup = null;
  }
}

export default {
  initializeApp,
  initializeAppBackground,
  cleanupApp,
};
