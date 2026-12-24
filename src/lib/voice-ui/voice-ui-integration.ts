/**
 * Voice UI Integration: Connects VoiceUIManager to Assistant State Manager
 * 
 * This module bridges the existing assistant state management (assistant.ts)
 * with the Voice UI system by subscribing to assistant events and updating
 * the VoiceUIManager accordingly.
 * 
 * Also integrates with wake word detection to trigger Voice UI listening state.
 * 
 * **Validates: Requirements 14.1, 14.2**
 * 
 * @module lib/voice-ui/voice-ui-integration
 */

import { voiceUIManager } from './voice-ui-manager';
import { audioStreamBridge } from './audio-stream-bridge';
import { startWakeWord, stopWakeWord } from '../wakeword';
import type { LightAssistant } from '../assistant';
import type { AssistantState } from '../rl/types';

/**
 * Initialize Voice UI integration with the assistant.
 * 
 * This function should be called after the assistant is initialized
 * to connect the Voice UI system to assistant state changes and wake word detection.
 * 
 * **Validates: Requirements 14.1, 14.2**
 * 
 * @param assistant - LightAssistant instance to subscribe to
 * @returns Cleanup function to unsubscribe from events
 */
export function initializeVoiceUIIntegration(assistant: LightAssistant): () => void {
  console.log('[VoiceUIIntegration] Initializing Voice UI integration with assistant...');
  
  // Initialize the VoiceUIManager
  voiceUIManager.initialize().catch((error) => {
    console.error('[VoiceUIIntegration] Failed to initialize VoiceUIManager:', error);
  });
  
  // Initialize the AudioStreamBridge
  audioStreamBridge.initialize().catch((error) => {
    console.error('[VoiceUIIntegration] Failed to initialize AudioStreamBridge:', error);
  });
  
  // Start wake word detection and integrate with Voice UI
  // **Validates: Requirement 14.2**
  startWakeWord(
    // onWake callback - fires when wake word is detected
    () => {
      handleWakeWordDetected();
    },
    // onTranscript callback - fires with partial transcripts (optional for debugging)
    (transcript: string) => {
      console.log('[VoiceUIIntegration] Wake word transcript:', transcript);
    }
  );
  
  console.log('[VoiceUIIntegration] Wake word detection started for Voice UI');
  
  // Subscribe to assistant events
  const unsubscribe = assistant.on((event) => {
    switch (event.type) {
      case 'state_change':
        handleStateChange(event.state);
        break;
      
      case 'error':
        handleError(event.message);
        break;
      
      case 'transcript':
        // User input detected - could be used for interaction tracking
        console.log('[VoiceUIIntegration] Transcript received:', event.text);
        break;
      
      case 'response':
        // Assistant response - could be used for interaction tracking
        console.log('[VoiceUIIntegration] Response sent:', event.text);
        break;
      
      default:
        // Unknown event type
        break;
    }
  });
  
  console.log('[VoiceUIIntegration] ✅ Voice UI integration initialized');
  
  // Return cleanup function
  return () => {
    console.log('[VoiceUIIntegration] Cleaning up Voice UI integration...');
    unsubscribe();
    stopWakeWord();
    audioStreamBridge.cleanup().catch((error) => {
      console.error('[VoiceUIIntegration] Error during audio cleanup:', error);
    });
  };
}

/**
 * Handle wake word detection events.
 * Transitions Voice UI to listening state when wake word is detected.
 * 
 * **Validates: Requirement 14.2**
 */
function handleWakeWordDetected(): void {
  console.log('[VoiceUIIntegration] ✅ Wake word detected! Transitioning Voice UI to listening state...');
  
  // Transition Voice UI to listening state
  voiceUIManager.updateState('listening');
  
  // Start microphone capture for waveform visualization
  audioStreamBridge.startMicrophoneCapture().catch((error) => {
    console.error('[VoiceUIIntegration] Failed to start microphone capture after wake word:', error);
  });
  
  console.log('[VoiceUIIntegration] Voice UI transitioned to listening state');
}

/**
 * Handle assistant state changes.
 * Maps assistant state to Voice UI state and updates VoiceUIManager.
 * Also manages audio stream connections for waveform visualization.
 * 
 * **Validates: Requirements 10.2, 10.3, 14.3, 14.4**
 * 
 * @param state - New assistant state
 */
function handleStateChange(state: AssistantState): void {
  console.log('[VoiceUIIntegration] State changed to:', state);
  
  // Update VoiceUIManager state
  voiceUIManager.updateState(state);
  
  // Manage audio streams based on state
  switch (state) {
    case 'listening':
      // Start capturing microphone input for waveform
      audioStreamBridge.startMicrophoneCapture().catch((error) => {
        console.error('[VoiceUIIntegration] Failed to start microphone capture:', error);
      });
      // Stop TTS monitoring if it was running
      audioStreamBridge.stopTTSMonitoring();
      break;
    
    case 'speaking':
      // Start monitoring TTS output for waveform
      audioStreamBridge.startTTSMonitoring();
      // Stop microphone capture if it was running
      audioStreamBridge.stopMicrophoneCapture().catch((error) => {
        console.error('[VoiceUIIntegration] Failed to stop microphone capture:', error);
      });
      break;
    
    case 'idle':
    case 'thinking':
    case 'error':
      // Stop all audio monitoring
      audioStreamBridge.stopMicrophoneCapture().catch((error) => {
        console.error('[VoiceUIIntegration] Failed to stop microphone capture:', error);
      });
      audioStreamBridge.stopTTSMonitoring();
      // Reset waveform to idle state
      voiceUIManager.resetWaveform();
      break;
  }
}

/**
 * Handle assistant errors.
 * Updates Voice UI to error state with error message.
 * 
 * @param errorMessage - Error message to display
 */
function handleError(errorMessage: string): void {
  console.error('[VoiceUIIntegration] Error occurred:', errorMessage);
  
  // Update VoiceUIManager to error state
  voiceUIManager.updateState('error', errorMessage);
  
  // Reset waveform on error
  voiceUIManager.resetWaveform();
}

/**
 * Update waveform visualization from audio data.
 * This should be called by audio capture or TTS systems.
 * 
 * **Validates: Requirement 14.3**
 * 
 * @param audioData - Float32Array of audio samples
 * @param sourceType - Type of audio source ('microphone' | 'tts')
 */
export function updateVoiceUIWaveform(
  audioData: Float32Array,
  sourceType: 'microphone' | 'tts'
): void {
  voiceUIManager.updateWaveform(audioData, sourceType);
}

/**
 * Track a voice interaction for history.
 * This should be called after an interaction completes.
 * 
 * **Validates: Requirements 14.4, 14.5, 14.6**
 * 
 * @param params - Interaction parameters
 */
export async function trackVoiceInteraction(params: {
  userInput: string;
  actionTaken: string;
  success: boolean;
  responseText?: string;
  duration: number;
}): Promise<void> {
  const interaction = {
    id: generateInteractionId(),
    timestamp: Date.now(),
    userInput: params.userInput,
    actionTaken: params.actionTaken,
    success: params.success,
    responseText: params.responseText,
    duration: params.duration,
  };
  
  await voiceUIManager.addInteraction(interaction);
  
  console.log('[VoiceUIIntegration] Interaction tracked:', interaction.id);
}

/**
 * Generate a unique interaction ID.
 * 
 * @returns Unique interaction ID
 */
function generateInteractionId(): string {
  return `interaction_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

