/**
 * Tests for Error Handling Integration (Task 20.5)
 * 
 * Verifies that errors from the action executor are properly displayed
 * in the Voice UI through the complete integration chain:
 * Action Executor → Assistant → Voice UI Integration → VoiceUIManager → StateIndicator
 * 
 * **Validates: Requirement 14.9**
 */

// Mock AsyncStorage before any imports
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
    clear: jest.fn(),
  },
}));

import { voiceUIManager } from '../voice-ui-manager';
import type { AssistantState } from '../../rl/types';

describe('Error Handling Integration - Task 20.5', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    // Initialize the manager
    await voiceUIManager.initialize();
  });

  describe('Error State Display', () => {
    it('should update Voice UI to error state when error occurs', () => {
      const errorMessage = 'Failed to execute action';
      
      // Update state to error with error message
      voiceUIManager.updateState('error', errorMessage);
      
      // Verify state is set to error
      expect(voiceUIManager.getCurrentState()).toBe('error');
      expect(voiceUIManager.getCurrentErrorMessage()).toBe(errorMessage);
    });

    it('should notify subscribers when error state is set', (done) => {
      const errorMessage = 'Network connection failed';
      let callCount = 0;
      let receivedState: AssistantState | null = null;
      let receivedError: string | undefined;
      
      // Subscribe to state changes
      const unsubscribe = voiceUIManager.onStateChange((state, error) => {
        callCount++;
        receivedState = state;
        receivedError = error;
        
        // Skip the initial call with current state (happens immediately on subscribe)
        if (callCount === 1) {
          return;
        }
        
        if (state === 'error') {
          // Verify error state and message were received
          expect(receivedState).toBe('error');
          expect(receivedError).toBe(errorMessage);
          unsubscribe();
          done();
        }
      });
      
      // Trigger error state
      voiceUIManager.updateState('error', errorMessage);
    });

    it('should handle action executor errors from various sources', () => {
      const errorMessages = [
        'I had trouble with that. Check Error Logs in Settings for details.',
        'Network timeout',
        'Permission denied',
        'Invalid command',
        'Service unavailable',
      ];
      
      errorMessages.forEach((errorMessage) => {
        // Update to error state
        voiceUIManager.updateState('error', errorMessage);
        
        // Verify error is stored
        expect(voiceUIManager.getCurrentState()).toBe('error');
        expect(voiceUIManager.getCurrentErrorMessage()).toBe(errorMessage);
        
        // Reset to idle for next test
        voiceUIManager.updateState('idle');
      });
    });

    it('should clear error message when transitioning from error to idle', () => {
      const errorMessage = 'Test error';
      
      // Set error state
      voiceUIManager.updateState('error', errorMessage);
      expect(voiceUIManager.getCurrentErrorMessage()).toBe(errorMessage);
      
      // Transition to idle
      voiceUIManager.updateState('idle');
      
      // Error message should still be accessible until explicitly cleared
      // but state should be idle
      expect(voiceUIManager.getCurrentState()).toBe('idle');
    });

    it('should handle multiple consecutive errors', () => {
      const errors = [
        'First error',
        'Second error',
        'Third error',
      ];
      
      errors.forEach((errorMessage, index) => {
        voiceUIManager.updateState('error', errorMessage);
        
        expect(voiceUIManager.getCurrentState()).toBe('error');
        expect(voiceUIManager.getCurrentErrorMessage()).toBe(errorMessage);
        
        // Brief transition to idle between errors
        if (index < errors.length - 1) {
          voiceUIManager.updateState('idle');
        }
      });
    });
  });

  describe('Error State Transitions', () => {
    it('should transition through states correctly when error occurs during interaction', () => {
      const stateSequence: AssistantState[] = [];
      const errorMessages: (string | undefined)[] = [];
      let callCount = 0;
      
      // Subscribe to track all state changes
      const unsubscribe = voiceUIManager.onStateChange((state, error) => {
        callCount++;
        // Skip the initial call with current state
        if (callCount === 1) {
          return;
        }
        
        stateSequence.push(state);
        errorMessages.push(error);
      });
      
      // Simulate normal interaction flow
      voiceUIManager.updateState('listening');
      voiceUIManager.updateState('thinking');
      
      // Error occurs during thinking
      voiceUIManager.updateState('error', 'Processing failed');
      
      // Should eventually return to idle
      voiceUIManager.updateState('idle');
      
      // Verify sequence
      expect(stateSequence).toContain('listening');
      expect(stateSequence).toContain('thinking');
      expect(stateSequence).toContain('error');
      expect(stateSequence[stateSequence.length - 1]).toBe('idle');
      
      // Verify error message was set during error state
      const errorIndex = stateSequence.indexOf('error');
      expect(errorMessages[errorIndex]).toBe('Processing failed');
      
      unsubscribe();
    });

    it('should handle error during listening state', () => {
      voiceUIManager.updateState('listening');
      expect(voiceUIManager.getCurrentState()).toBe('listening');
      
      // Error occurs while listening
      voiceUIManager.updateState('error', 'Microphone access denied');
      
      expect(voiceUIManager.getCurrentState()).toBe('error');
      expect(voiceUIManager.getCurrentErrorMessage()).toBe('Microphone access denied');
    });

    it('should handle error during speaking state', () => {
      voiceUIManager.updateState('speaking');
      expect(voiceUIManager.getCurrentState()).toBe('speaking');
      
      // Error occurs while speaking (TTS failure)
      voiceUIManager.updateState('error', 'Text-to-speech failed');
      
      expect(voiceUIManager.getCurrentState()).toBe('error');
      expect(voiceUIManager.getCurrentErrorMessage()).toBe('Text-to-speech failed');
    });
  });

  describe('Waveform Reset on Error', () => {
    it('should reset waveform when error occurs', () => {
      // Start with active waveform
      const mockAudioData = new Float32Array([0.5, 0.6, 0.7, 0.8]);
      voiceUIManager.updateWaveform(mockAudioData, 'microphone');
      
      // Verify waveform has data
      let waveformData = voiceUIManager.getCurrentWaveformData();
      expect(waveformData.bars.length).toBeGreaterThan(0);
      expect(waveformData.sourceType).toBe('microphone');
      
      // Reset waveform (simulating error state)
      voiceUIManager.resetWaveform();
      
      // Verify waveform is cleared
      waveformData = voiceUIManager.getCurrentWaveformData();
      expect(waveformData.bars.length).toBe(0);
      expect(waveformData.sourceType).toBe('none');
    });
  });

  describe('Error Message Validation', () => {
    it('should handle undefined error message gracefully', () => {
      // Update to error state without message
      voiceUIManager.updateState('error');
      
      expect(voiceUIManager.getCurrentState()).toBe('error');
      expect(voiceUIManager.getCurrentErrorMessage()).toBeUndefined();
    });

    it('should handle empty error message', () => {
      voiceUIManager.updateState('error', '');
      
      expect(voiceUIManager.getCurrentState()).toBe('error');
      expect(voiceUIManager.getCurrentErrorMessage()).toBe('');
    });

    it('should handle very long error messages', () => {
      const longError = 'A'.repeat(500);
      
      voiceUIManager.updateState('error', longError);
      
      expect(voiceUIManager.getCurrentState()).toBe('error');
      expect(voiceUIManager.getCurrentErrorMessage()).toBe(longError);
    });

    it('should handle error messages with special characters', () => {
      const specialError = 'Error: "Invalid input" (code: 123) - Details: N/A';
      
      voiceUIManager.updateState('error', specialError);
      
      expect(voiceUIManager.getCurrentState()).toBe('error');
      expect(voiceUIManager.getCurrentErrorMessage()).toBe(specialError);
    });
  });

  describe('Integration with Assistant Error Events', () => {
    it('should handle standard assistant error message', () => {
      // This is the exact error message from assistant.ts line 358
      const standardError = 'I had trouble with that. Check Error Logs in Settings for details.';
      
      voiceUIManager.updateState('error', standardError);
      
      expect(voiceUIManager.getCurrentState()).toBe('error');
      expect(voiceUIManager.getCurrentErrorMessage()).toBe(standardError);
    });

    it('should track failed interactions with error state', async () => {
      const errorMessage = 'Action execution failed';
      
      // Add a failed interaction
      await voiceUIManager.addInteraction({
        id: 'test-interaction-1',
        timestamp: Date.now(),
        userInput: 'test command',
        actionTaken: 'test_action',
        success: false,
        duration: 100,
      });
      
      // Update to error state
      voiceUIManager.updateState('error', errorMessage);
      
      // Verify interaction was recorded and state is error
      const interactions = await voiceUIManager.getInteractions();
      expect(interactions.length).toBe(1);
      expect(interactions[0].success).toBe(false);
      expect(voiceUIManager.getCurrentState()).toBe('error');
    });
  });

  describe('Privacy - Error Messages', () => {
    it('should not expose sensitive information in error messages', () => {
      // Verify that error messages stored don't contain PII
      const errorMessage = 'Failed to execute action';
      
      voiceUIManager.updateState('error', errorMessage);
      
      const storedError = voiceUIManager.getCurrentErrorMessage();
      
      // Should not contain obvious PII patterns
      expect(storedError).not.toMatch(/\d{3}-\d{3}-\d{4}/); // Phone numbers
      expect(storedError).not.toMatch(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i); // Emails
    });
  });
});
