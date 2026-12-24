/**
 * Tests for Voice UI Integration
 * 
 * Tests the integration between wake word detection, assistant state,
 * and Voice UI Manager.
 * 
 * **Validates: Requirements 14.1, 14.2**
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
import { audioStreamBridge } from '../audio-stream-bridge';
import { initializeVoiceUIIntegration } from '../voice-ui-integration';
import type { LightAssistant } from '../../assistant';
import type { AssistantEvent, AssistantState } from '../../assistant';

// Mock dependencies
jest.mock('../voice-ui-manager');
jest.mock('../audio-stream-bridge');
jest.mock('../../wakeword', () => ({
  startWakeWord: jest.fn((onWake: () => void, onTranscript?: (text: string) => void) => {
    // Store callbacks for testing
    (global as any).__wakeWordCallbacks = { onWake, onTranscript };
  }),
  stopWakeWord: jest.fn(),
}));

// Import mocked wakeword after mock setup
import { startWakeWord, stopWakeWord } from '../../wakeword';

describe('Voice UI Integration', () => {
  let mockAssistant: Partial<LightAssistant>;
  let eventHandlers: ((event: AssistantEvent) => void)[];
  
  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    eventHandlers = [];
    
    // Create mock assistant
    mockAssistant = {
      on: jest.fn((handler: (event: AssistantEvent) => void) => {
        eventHandlers.push(handler);
        return () => {
          const index = eventHandlers.indexOf(handler);
          if (index !== -1) {
            eventHandlers.splice(index, 1);
          }
        };
      }),
    };
    
    // Setup mocked methods
    (voiceUIManager.initialize as jest.Mock).mockResolvedValue(undefined);
    (voiceUIManager.updateState as jest.Mock).mockImplementation(() => {});
    (voiceUIManager.resetWaveform as jest.Mock).mockImplementation(() => {});
    
    (audioStreamBridge.initialize as jest.Mock).mockResolvedValue(undefined);
    (audioStreamBridge.startMicrophoneCapture as jest.Mock).mockResolvedValue(undefined);
    (audioStreamBridge.stopMicrophoneCapture as jest.Mock).mockResolvedValue(undefined);
    (audioStreamBridge.startTTSMonitoring as jest.Mock).mockImplementation(() => {});
    (audioStreamBridge.stopTTSMonitoring as jest.Mock).mockImplementation(() => {});
    (audioStreamBridge.cleanup as jest.Mock).mockResolvedValue(undefined);
  });
  
  describe('Initialization', () => {
    it('should initialize VoiceUIManager and AudioStreamBridge', () => {
      initializeVoiceUIIntegration(mockAssistant as LightAssistant);
      
      expect(voiceUIManager.initialize).toHaveBeenCalledTimes(1);
      expect(audioStreamBridge.initialize).toHaveBeenCalledTimes(1);
    });
    
    it('should start wake word detection', () => {
      initializeVoiceUIIntegration(mockAssistant as LightAssistant);
      
      expect(startWakeWord).toHaveBeenCalledTimes(1);
      expect(startWakeWord).toHaveBeenCalledWith(
        expect.any(Function),
        expect.any(Function)
      );
    });
    
    it('should subscribe to assistant events', () => {
      initializeVoiceUIIntegration(mockAssistant as LightAssistant);
      
      expect(mockAssistant.on).toHaveBeenCalledTimes(1);
      expect(eventHandlers.length).toBe(1);
    });
  });
  
  describe('Wake Word Detection', () => {
    it('should transition Voice UI to listening state when wake word is detected', () => {
      // Initialize integration
      initializeVoiceUIIntegration(mockAssistant as LightAssistant);
      
      // Get the wake word callback
      const { onWake } = (global as any).__wakeWordCallbacks;
      expect(onWake).toBeDefined();
      
      // Simulate wake word detection
      onWake();
      
      // Verify Voice UI state updated to listening
      expect(voiceUIManager.updateState).toHaveBeenCalledWith('listening');
    });
    
    it('should start microphone capture when wake word is detected', () => {
      // Initialize integration
      initializeVoiceUIIntegration(mockAssistant as LightAssistant);
      
      // Get the wake word callback
      const { onWake } = (global as any).__wakeWordCallbacks;
      
      // Simulate wake word detection
      onWake();
      
      // Verify microphone capture started
      expect(audioStreamBridge.startMicrophoneCapture).toHaveBeenCalledTimes(1);
    });
  });
  
  describe('Assistant State Changes', () => {
    it('should update Voice UI state when assistant state changes', () => {
      // Initialize integration
      initializeVoiceUIIntegration(mockAssistant as LightAssistant);
      
      const handler = eventHandlers[0];
      
      // Simulate state change to thinking
      handler({ type: 'state_change', state: 'thinking' });
      
      expect(voiceUIManager.updateState).toHaveBeenCalledWith('thinking');
    });
    
    it('should start microphone capture when transitioning to listening', () => {
      initializeVoiceUIIntegration(mockAssistant as LightAssistant);
      
      const handler = eventHandlers[0];
      
      // Simulate state change to listening
      handler({ type: 'state_change', state: 'listening' });
      
      expect(audioStreamBridge.startMicrophoneCapture).toHaveBeenCalled();
      expect(audioStreamBridge.stopTTSMonitoring).toHaveBeenCalled();
    });
    
    it('should start TTS monitoring when transitioning to speaking', () => {
      initializeVoiceUIIntegration(mockAssistant as LightAssistant);
      
      const handler = eventHandlers[0];
      
      // Simulate state change to speaking
      handler({ type: 'state_change', state: 'speaking' });
      
      expect(audioStreamBridge.startTTSMonitoring).toHaveBeenCalled();
      expect(audioStreamBridge.stopMicrophoneCapture).toHaveBeenCalled();
    });
    
    it('should reset waveform when transitioning to idle', () => {
      initializeVoiceUIIntegration(mockAssistant as LightAssistant);
      
      const handler = eventHandlers[0];
      
      // Simulate state change to idle
      handler({ type: 'state_change', state: 'idle' });
      
      expect(audioStreamBridge.stopMicrophoneCapture).toHaveBeenCalled();
      expect(audioStreamBridge.stopTTSMonitoring).toHaveBeenCalled();
      expect(voiceUIManager.resetWaveform).toHaveBeenCalled();
    });
  });
  
  describe('Error Handling', () => {
    it('should update Voice UI to error state on assistant error', () => {
      initializeVoiceUIIntegration(mockAssistant as LightAssistant);
      
      const handler = eventHandlers[0];
      const errorMessage = 'Test error message';
      
      // Simulate error event
      handler({ type: 'error', message: errorMessage });
      
      expect(voiceUIManager.updateState).toHaveBeenCalledWith('error', errorMessage);
      expect(voiceUIManager.resetWaveform).toHaveBeenCalled();
    });
  });
  
  describe('Cleanup', () => {
    it('should clean up all subscriptions and stop wake word detection', async () => {
      // Initialize integration
      const cleanup = initializeVoiceUIIntegration(mockAssistant as LightAssistant);
      
      // Verify handler was added
      expect(eventHandlers.length).toBe(1);
      
      // Call cleanup
      cleanup();
      
      // Verify cleanup actions
      expect(eventHandlers.length).toBe(0);
      expect(stopWakeWord).toHaveBeenCalledTimes(1);
      
      // Wait for async cleanup
      await new Promise(resolve => setTimeout(resolve, 100));
      expect(audioStreamBridge.cleanup).toHaveBeenCalled();
    });
  });
});
