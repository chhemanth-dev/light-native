/**
 * VoiceUIManager: Manages Voice UI Interaction History and Statistics
 * 
 * Provides storage and retrieval of voice interaction records for the full-screen
 * voice interface, including statistics calculation for display.
 * 
 * Also manages assistant state subscription and waveform data updates for
 * the Voice UI components.
 * 
 * **Validates: Requirements 12.3, 12.4, 12.8, 14.1**
 * 
 * @module lib/voice-ui/voice-ui-manager
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { 
  InteractionRecord, 
  VoiceUIStatistics, 
  AssistantState, 
  WaveformData 
} from '../rl/types';

const STORAGE_KEY = '@light_voice_ui_interactions';
const MAX_INTERACTIONS = 20;

/**
 * Event handler type for state change subscribers
 */
type StateChangeHandler = (state: AssistantState, errorMessage?: string) => void;

/**
 * Event handler type for waveform data subscribers
 */
type WaveformDataHandler = (waveformData: WaveformData) => void;

/**
 * VoiceUIManager class
 * 
 * Manages a rolling buffer of the last 20 voice interactions for display
 * in the full-screen interface and calculates real-time statistics.
 * 
 * Also manages state change subscriptions and waveform data for Voice UI components.
 */
export class VoiceUIManager {
  private interactions: InteractionRecord[] = [];
  private initialized: boolean = false;
  
  // State management
  private currentState: AssistantState = 'idle';
  private currentErrorMessage?: string;
  private stateChangeHandlers: StateChangeHandler[] = [];
  
  // Waveform management
  private currentWaveformData: WaveformData = {
    bars: [],
    barCount: 32,
    updateRate: 60,
    sourceType: 'none',
  };
  private waveformDataHandlers: WaveformDataHandler[] = [];

  /**
   * Initialize the manager by loading interactions from storage.
   * Must be called before using other methods.
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          this.interactions = parsed.slice(-MAX_INTERACTIONS);
        }
      }
      this.initialized = true;
    } catch (error) {
      console.error('[VoiceUIManager] Failed to load interactions:', error);
      this.interactions = [];
      this.initialized = true;
    }
  }

  /**
   * Add a new interaction record to the history.
   * Maintains a rolling buffer of MAX_INTERACTIONS (20) most recent entries.
   * 
   * **Validates: Requirement 12.3**
   * 
   * @param interaction - The interaction record to add
   */
  async addInteraction(interaction: InteractionRecord): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }

    // Add to the end of the array
    // Privacy: Anonymize user input before storage
    const anonymizedInteraction = {
      ...interaction,
      userInput: interaction.actionTaken, // Only show action type, not actual input
    };
    this.interactions.push(anonymizedInteraction);

    // Keep only the last MAX_INTERACTIONS
    if (this.interactions.length > MAX_INTERACTIONS) {
      this.interactions = this.interactions.slice(-MAX_INTERACTIONS);
    }

    // Persist to storage
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.interactions));
    } catch (error) {
      console.error('[VoiceUIManager] Failed to save interactions:', error);
    }
  }

  /**
   * Get all interaction records in chronological order (oldest first).
   * 
   * **Validates: Requirement 12.3, 12.4**
   * 
   * @returns Array of interaction records (up to 20)
   */
  async getInteractions(): Promise<InteractionRecord[]> {
    if (!this.initialized) {
      await this.initialize();
    }

    // Return a copy to prevent external mutations
    return [...this.interactions];
  }

  /**
   * Calculate statistics for display in the full-screen interface.
   * 
   * **Validates: Requirement 12.8**
   * 
   * Statistics include:
   * - Total commands today (since midnight)
   * - Success rate percentage (successful / total * 100)
   * - Most used action type
   * - Average response time
   * 
   * @returns Voice UI statistics object
   */
  async getStatistics(): Promise<VoiceUIStatistics> {
    if (!this.initialized) {
      await this.initialize();
    }

    // Calculate start of today (midnight)
    const now = Date.now();
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayStartTimestamp = todayStart.getTime();

    // Count total commands today
    const commandsToday = this.interactions.filter(
      (interaction) => interaction.timestamp >= todayStartTimestamp
    ).length;

    // Calculate success rate
    const totalInteractions = this.interactions.length;
    const successfulInteractions = this.interactions.filter(
      (interaction) => interaction.success
    ).length;
    const successRate =
      totalInteractions > 0
        ? (successfulInteractions / totalInteractions) * 100
        : 0;

    // Find most used action
    const actionCounts: Record<string, number> = {};
    this.interactions.forEach((interaction) => {
      const action = interaction.actionTaken;
      actionCounts[action] = (actionCounts[action] || 0) + 1;
    });

    let mostUsedAction = 'none';
    let maxCount = 0;
    Object.entries(actionCounts).forEach(([action, count]) => {
      if (count > maxCount) {
        mostUsedAction = action;
        maxCount = count;
      }
    });

    // Calculate average response time
    const totalDuration = this.interactions.reduce(
      (sum, interaction) => sum + interaction.duration,
      0
    );
    const avgResponseTime =
      totalInteractions > 0 ? totalDuration / totalInteractions : 0;

    return {
      commandsToday,
      successRate: Math.round(successRate), // Round to integer percentage
      mostUsedAction,
      avgResponseTime: Math.round(avgResponseTime), // Round to integer milliseconds
    };
  }

  /**
   * Clear all interaction history.
   * Used when user taps "Clear History" in full-screen interface.
   * 
   * @returns Promise that resolves when history is cleared
   */
  async clearHistory(): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }

    this.interactions = [];

    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.error('[VoiceUIManager] Failed to clear interactions:', error);
    }
  }

  // ============================================================================
  // State Management Methods
  // ============================================================================

  /**
   * Subscribe to assistant state changes.
   * Voice UI components should call this to receive state updates.
   * 
   * **Validates: Requirement 14.1**
   * 
   * @param handler - Callback function to receive state changes
   * @returns Unsubscribe function to remove the handler
   */
  onStateChange(handler: StateChangeHandler): () => void {
    this.stateChangeHandlers.push(handler);
    
    // Immediately call handler with current state
    handler(this.currentState, this.currentErrorMessage);
    
    // Return unsubscribe function
    return () => {
      const index = this.stateChangeHandlers.indexOf(handler);
      if (index !== -1) {
        this.stateChangeHandlers.splice(index, 1);
      }
    };
  }

  /**
   * Update the current assistant state.
   * This should be called by the assistant state manager when state changes.
   * 
   * **Validates: Requirement 14.1**
   * 
   * @param state - New assistant state
   * @param errorMessage - Optional error message (when state is 'error')
   */
  updateState(state: AssistantState, errorMessage?: string): void {
    this.currentState = state;
    this.currentErrorMessage = errorMessage;
    
    // Notify all subscribed handlers
    this.stateChangeHandlers.forEach((handler) => {
      try {
        handler(state, errorMessage);
      } catch (error) {
        console.error('[VoiceUIManager] Error in state change handler:', error);
      }
    });
    
    // Log state change
    console.log(`[VoiceUIManager] State changed to: ${state}`, errorMessage ? `Error: ${errorMessage}` : '');
  }

  /**
   * Get the current assistant state.
   * 
   * @returns Current assistant state
   */
  getCurrentState(): AssistantState {
    return this.currentState;
  }

  /**
   * Get the current error message (if any).
   * 
   * @returns Current error message or undefined
   */
  getCurrentErrorMessage(): string | undefined {
    return this.currentErrorMessage;
  }

  // ============================================================================
  // Waveform Data Management Methods
  // ============================================================================

  /**
   * Subscribe to waveform data updates.
   * WaveformVisualizer components should call this to receive waveform updates.
   * 
   * **Validates: Requirement 14.3**
   * 
   * @param handler - Callback function to receive waveform data updates
   * @returns Unsubscribe function to remove the handler
   */
  onWaveformDataChange(handler: WaveformDataHandler): () => void {
    this.waveformDataHandlers.push(handler);
    
    // Immediately call handler with current waveform data
    handler(this.currentWaveformData);
    
    // Return unsubscribe function
    return () => {
      const index = this.waveformDataHandlers.indexOf(handler);
      if (index !== -1) {
        this.waveformDataHandlers.splice(index, 1);
      }
    };
  }

  /**
   * Update waveform data from audio streams.
   * This should be called by audio capture/TTS systems to update waveform visualization.
   * 
   * **Validates: Requirement 14.3**
   * 
   * @param audioData - Float32Array of audio samples from microphone or TTS
   * @param sourceType - Type of audio source ('microphone' | 'tts')
   */
  updateWaveform(audioData: Float32Array, sourceType: 'microphone' | 'tts'): void {
    // Calculate amplitude bars from audio samples
    const bars = this.calculateWaveformBars(audioData);
    
    // Update waveform data
    this.currentWaveformData = {
      bars,
      barCount: bars.length,
      updateRate: this.currentWaveformData.updateRate,
      sourceType,
    };
    
    // Notify all subscribed handlers
    this.waveformDataHandlers.forEach((handler) => {
      try {
        handler(this.currentWaveformData);
      } catch (error) {
        console.error('[VoiceUIManager] Error in waveform data handler:', error);
      }
    });
  }

  /**
   * Calculate waveform bars from audio samples using RMS amplitude algorithm.
   * 
   * Algorithm from design.md: Waveform Visualization Algorithm
   * Maps audio buffer to bar heights using RMS amplitude calculation.
   * 
   * @param audioBuffer - Float32Array of audio samples
   * @returns Array of bar amplitudes in range [0, 1]
   */
  private calculateWaveformBars(audioBuffer: Float32Array): number[] {
    const barCount = this.currentWaveformData.barCount;
    const samplesPerBar = Math.floor(audioBuffer.length / barCount);
    const bars: number[] = [];
    
    for (let i = 0; i < barCount; i++) {
      const startIdx = i * samplesPerBar;
      const endIdx = Math.min((i + 1) * samplesPerBar, audioBuffer.length);
      
      // Calculate RMS amplitude for this bar's samples
      let sumSquares = 0;
      for (let j = startIdx; j < endIdx; j++) {
        sumSquares += audioBuffer[j] * audioBuffer[j];
      }
      const rms = Math.sqrt(sumSquares / (endIdx - startIdx));
      
      // Normalize to [0, 1] range (amplify quiet signals)
      const normalizedAmplitude = Math.min(rms * 5, 1.0);
      
      bars.push(normalizedAmplitude);
    }
    
    return bars;
  }

  /**
   * Reset waveform to idle state (no audio).
   * Called when transitioning to idle or thinking state.
   */
  resetWaveform(): void {
    this.currentWaveformData = {
      bars: [],
      barCount: this.currentWaveformData.barCount,
      updateRate: this.currentWaveformData.updateRate,
      sourceType: 'none',
    };
    
    // Notify handlers
    this.waveformDataHandlers.forEach((handler) => {
      try {
        handler(this.currentWaveformData);
      } catch (error) {
        console.error('[VoiceUIManager] Error in waveform data handler:', error);
      }
    });
  }

  /**
   * Get current waveform data.
   * 
   * @returns Current waveform data
   */
  getCurrentWaveformData(): WaveformData {
    return this.currentWaveformData;
  }

  /**
   * Check if the full-screen interface can be expanded.
   * Prevents expansion during active interactions.
   * 
   * **Validates: Requirement 12.10**
   * 
   * @returns True if interface can be expanded, false otherwise
   */
  canExpand(): boolean {
    // Cannot expand during active voice interactions
    return this.currentState === 'idle' || this.currentState === 'error';
  }
}

// Export singleton instance
export const voiceUIManager = new VoiceUIManager();
