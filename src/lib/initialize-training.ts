/**
 * Initialize Training Data
 * Load and process training data on first app launch
 * 
 * CRITICAL FIX: Deferred training data loading to prevent app crashes
 * The 9.87MB training JSON file is loaded ONLY when needed, not at startup
 */

import { patternLearner, TrainingExample } from './light-pattern-learner';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TRAINING_INITIALIZED_KEY = '@light_training_initialized';

// LAZY LOAD: Training data is loaded on-demand, not at startup
let trainingData: any[] | null = null;
let trainingDataPromise: Promise<any[]> | null = null;

/**
 * Async training data loader - loads the 9.87MB JSON file in background
 * This prevents blocking the main thread during app startup
 */
async function loadTrainingDataAsync(): Promise<any[]> {
  // If already loaded, return cached data
  if (trainingData !== null) {
    return trainingData;
  }

  // If loading in progress, return existing promise
  if (trainingDataPromise !== null) {
    return trainingDataPromise;
  }

  // Start loading in background
  trainingDataPromise = new Promise((resolve) => {
    // Use setTimeout to defer the synchronous require() to next tick
    // This prevents blocking the main thread during app initialization
    setTimeout(() => {
      try {
        console.log('[Training] 📥 Loading training data file (9.87MB)...');
        const data = require('../data/light_training_ultimate.json');
        trainingData = data;
        console.log(`[Training] ✅ Loaded ${data.length} training examples`);
        resolve(data);
      } catch (error) {
        console.error('[Training] ❌ Failed to load training data:', error);
        trainingData = []; // Empty array fallback
        resolve([]);
      }
    }, 100); // Small delay to let app finish initial render
  });

  return trainingDataPromise;
}

/**
 * Initialize training data on first launch
 * This runs in background and never blocks the app startup
 */
export async function initializeTraining(): Promise<void> {
  try {
    // Check if already initialized
    const initialized = await AsyncStorage.getItem(TRAINING_INITIALIZED_KEY);
    
    if (initialized === 'true') {
      console.log('[Training] ✅ Training data already initialized');
      return;
    }

    console.log('[Training] 🚀 First launch - initializing training data in background...');
    
    // Load training data asynchronously (won't block startup)
    const data = await loadTrainingDataAsync();
    
    if (data.length === 0) {
      console.warn('[Training] ⚠️ No training data loaded - AI will have limited knowledge');
      return;
    }

    console.log(`[Training] 📚 Processing ${data.length} training examples...`);

    // Process in batches to avoid blocking UI
    const batchSize = 100;
    let processed = 0;

    for (let i = 0; i < data.length; i += batchSize) {
      const batch = data.slice(i, i + batchSize);
      await patternLearner.learnFromExamples(batch);
      processed += batch.length;
      
      if (processed % 1000 === 0) {
        console.log(`[Training] 📊 Processed ${processed}/${data.length} examples (${Math.round(processed / data.length * 100)}%)`);
      }
      
      // Allow UI to breathe between batches
      await new Promise(resolve => setTimeout(resolve, 10));
    }

    // Mark as initialized
    await AsyncStorage.setItem(TRAINING_INITIALIZED_KEY, 'true');
    
    console.log('[Training] ✅ Training initialization complete!');
    console.log(`[Training] 🎓 Light AI is now trained with ${data.length} examples`);
  } catch (error) {
    console.error('[Training] ❌ Failed to initialize training:', error);
    // Don't throw - app should still work, just with less knowledge
  }
}

/**
 * Reset training (for testing or updates)
 */
export async function resetTraining(): Promise<void> {
  await AsyncStorage.removeItem(TRAINING_INITIALIZED_KEY);
  await patternLearner.clearPatterns();
  trainingData = null;
  trainingDataPromise = null;
  console.log('[Training] 🗑️ Training data reset');
}

/**
 * Get training status
 */
export async function getTrainingStatus(): Promise<{
  initialized: boolean;
  examplesCount: number;
  patternsCount: number;
}> {
  const initialized = await AsyncStorage.getItem(TRAINING_INITIALIZED_KEY);
  const patterns = patternLearner.getAllPatterns();
  
  // Don't load training data just to check count - it's expensive
  // Just return 0 if not loaded yet
  const examplesCount = trainingData?.length || 0;
  
  return {
    initialized: initialized === 'true',
    examplesCount,
    patternsCount: patterns.length,
  };
}
