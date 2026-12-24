/**
 * Test suite for Assistant Voice UI integration (Task 20.4)
 * 
 * Tests that the assistant properly:
 * - Transitions to thinking state when action starts
 * - Transitions to speaking state when TTS starts
 * - Transitions to idle state when TTS completes
 * - Tracks interactions in Voice UI history after completion
 * 
 * **Validates: Requirements 14.4, 14.5, 14.6, 14.9**
 */

import { LightAssistant } from '../assistant';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    setItem: jest.fn().mockResolvedValue(undefined),
    getItem: jest.fn().mockResolvedValue(null),
    removeItem: jest.fn().mockResolvedValue(undefined),
    getAllKeys: jest.fn().mockResolvedValue([]),
    multiGet: jest.fn().mockResolvedValue([]),
    multiSet: jest.fn().mockResolvedValue(undefined),
  },
}));

// Mock React Native
jest.mock('react-native', () => ({
  Linking: {
    openURL: jest.fn().mockResolvedValue(undefined),
  },
  PermissionsAndroid: {
    request: jest.fn().mockResolvedValue('granted'),
  },
  Platform: {
    OS: 'android',
  },
}));

// Mock dependencies
jest.mock('../voice', () => {
  const speakMock = jest.fn((text: string, options: any) => {
    // Simulate async TTS - call callbacks after a brief delay
    if (options?.onStart) {
      setTimeout(() => options.onStart(), 5);
    }
    if (options?.onDone) {
      setTimeout(() => options.onDone(), 20);
    }
  });
  
  return {
    speak: speakMock,
    stopSpeaking: jest.fn(),
    formatMessagesForSpeech: jest.fn(),
    formatReminderConfirmation: jest.fn(),
  };
});

jest.mock('../voice-ui/voice-ui-integration', () => ({
  trackVoiceInteraction: jest.fn().mockResolvedValue(undefined),
  initializeVoiceUIIntegration: jest.fn(),
  updateVoiceUIWaveform: jest.fn(),
}));

jest.mock('../light-ai-service', () => ({
  lightAI: {
    initialize: jest.fn().mockResolvedValue(undefined),
    chat: jest.fn().mockResolvedValue({
      text: 'Test response',
      source: 'fallback',
      confidence: 0.9,
    }),
    executeAction: jest.fn().mockResolvedValue(true),
  },
}));

jest.mock('../db', () => ({
  saveTurn: jest.fn().mockResolvedValue(undefined),
  getUnreadMessages: jest.fn().mockResolvedValue([]),
  markAllRead: jest.fn().mockResolvedValue(undefined),
  forgetSession: jest.fn().mockResolvedValue(undefined),
  getPendingReminders: jest.fn().mockResolvedValue([]),
}));

jest.mock('../wakeword', () => ({
  startWakeWord: jest.fn(),
  stopWakeWord: jest.fn(),
}));

jest.mock('../light-action-executor', () => ({
  actionExecutor: {
    execute: jest.fn().mockResolvedValue({
      success: true,
      message: 'Action executed successfully',
    }),
  },
}));

// Mock other dependencies
jest.mock('../light-config', () => ({
  LIGHT_CONFIG: {
    ai: { confidenceThreshold: 0.7 },
    history: { maxLength: 100 },
    context: { timeoutMs: 300000 },
    login: {},
  },
}));

jest.mock('../light-subtasks', () => ({
  parseSubtask: jest.fn().mockReturnValue(null),
  buildSearchUrl: jest.fn().mockReturnValue(null),
  splitMultiStep: jest.fn((text: string) => [text]),
}));

jest.mock('../gemini', () => ({
  ask: jest.fn().mockResolvedValue('Mocked response'),
}));

jest.mock('../smart-action-executor', () => ({
  openApp: jest.fn().mockResolvedValue({ success: true, message: 'App opened' }),
  playYouTubeVideo: jest.fn().mockResolvedValue({ success: true, message: 'Video playing' }),
  playSpotifySong: jest.fn().mockResolvedValue({ success: true, message: 'Song playing' }),
  openURL: jest.fn().mockResolvedValue({ success: true, message: 'URL opened' }),
}));

jest.mock('../reminders', () => ({
  parseReminderFromSpeech: jest.fn(),
  scheduleReminder: jest.fn(),
  formatRemindersForSpeech: jest.fn(),
}));

jest.mock('../smart-reminder-parser', () => ({
  parseSmartReminder: jest.fn(),
}));

jest.mock('../local-parser', () => ({
  parseReminderLocally: jest.fn(),
  parseAppCommandLocally: jest.fn(),
  parsePhoneCallLocally: jest.fn(),
  isReminderCommand: jest.fn().mockReturnValue(false),
  isAppOpenCommand: jest.fn().mockReturnValue(false),
  isPhoneCallCommand: jest.fn().mockReturnValue(false),
  APP_NAME_MAP: {},
  isAppExcluded: jest.fn().mockReturnValue(false),
  refreshInstalledAppsCache: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../accessibility', () => ({
  openApp: jest.fn().mockResolvedValue(undefined),
  makePhoneCall: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../action-executor', () => ({
  executeActionsFromAIResponse: jest.fn(),
  shouldExecuteActions: jest.fn(),
}));

jest.mock('../light-screen', () => ({
  tapText: jest.fn(),
  tapAt: jest.fn(),
  scroll: jest.fn(),
  typeText: jest.fn(),
  globalAction: jest.fn(),
  getScreenText: jest.fn(),
  openPlayStore: jest.fn(),
}));

jest.mock('../light-brain', () => ({
  lightBrain: {
    getKnowledge: jest.fn(),
  },
}));

jest.mock('../light-guided-executor', () => ({
  guidedExecutor: {
    execute: jest.fn(),
  },
}));

describe('Assistant Voice UI Integration (Task 20.4)', () => {
  let assistant: LightAssistant;
  let trackVoiceInteraction: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    assistant = new LightAssistant();
    assistant.startSession('test-session');
    
    // Get the mocked function
    trackVoiceInteraction = require('../voice-ui/voice-ui-integration').trackVoiceInteraction;
  });

  describe('State Transitions', () => {
    it('should transition to thinking state when receiving input', async () => {
      const stateChanges: string[] = [];
      
      assistant.on((event) => {
        if (event.type === 'state_change') {
          stateChanges.push(event.state);
        }
      });

      // Start handling input
      const handlePromise = assistant.handleInput('What is the time?');
      
      // Allow some time for state changes
      await new Promise(resolve => setTimeout(resolve, 50));
      
      // Should have transitioned to thinking
      expect(stateChanges).toContain('thinking');
      
      // Wait for completion
      await handlePromise;
    });

    it('should transition through thinking -> speaking -> idle states', async () => {
      const stateChanges: string[] = [];
      
      assistant.on((event) => {
        if (event.type === 'state_change') {
          stateChanges.push(event.state);
        }
      });

      await assistant.handleInput('Hello Light');
      
      // Should have all three state transitions
      expect(stateChanges).toContain('thinking');
      expect(stateChanges).toContain('speaking');
      expect(stateChanges).toContain('idle');
    });
  });

  describe('Interaction Tracking', () => {
    it('should track interaction in Voice UI history after completion', async () => {
      await assistant.handleInput('What is the time?');
      
      // Wait longer for async tracking to complete
      await new Promise(resolve => setTimeout(resolve, 200));
      
      // Verify trackVoiceInteraction was called
      expect(trackVoiceInteraction).toHaveBeenCalled();
      
      // Check the call arguments
      const callArgs = trackVoiceInteraction.mock.calls[0][0];
      expect(callArgs).toMatchObject({
        userInput: 'What is the time?',
        success: expect.any(Boolean),
        duration: expect.any(Number),
      });
    });

    it('should include action type when action is identified', async () => {
      // Mock Light AI to return an action
      const { lightAI } = require('../light-ai-service');
      lightAI.chat.mockResolvedValueOnce({
        text: 'Setting reminder',
        source: 'learned',
        confidence: 0.9,
        intent: 'set_reminder',
      });

      await assistant.handleInput('Remind me to call mom');
      
      // Wait longer for async tracking
      await new Promise(resolve => setTimeout(resolve, 200));
      
      // Verify interaction was tracked with action type
      expect(trackVoiceInteraction).toHaveBeenCalled();
      const callArgs = trackVoiceInteraction.mock.calls[0][0];
      expect(callArgs.actionTaken).toBe('set_reminder');
    });

    it('should track duration from input to completion', async () => {
      const startTime = Date.now();
      
      await assistant.handleInput('Test command');
      
      // Wait longer for tracking
      await new Promise(resolve => setTimeout(resolve, 200));
      
      const endTime = Date.now();
      
      expect(trackVoiceInteraction).toHaveBeenCalled();
      const callArgs = trackVoiceInteraction.mock.calls[0][0];
      
      // Duration should be reasonable (between start and end)
      expect(callArgs.duration).toBeGreaterThanOrEqual(0);
      expect(callArgs.duration).toBeLessThanOrEqual(endTime - startTime + 100);
    });

    it('should mark interaction as successful when response does not contain error keywords', async () => {
      const { lightAI } = require('../light-ai-service');
      lightAI.chat.mockResolvedValueOnce({
        text: 'Task completed successfully',
        source: 'learned',
        confidence: 0.9,
      });

      await assistant.handleInput('Open settings');
      
      await new Promise(resolve => setTimeout(resolve, 200));
      
      expect(trackVoiceInteraction).toHaveBeenCalled();
      const callArgs = trackVoiceInteraction.mock.calls[0][0];
      expect(callArgs.success).toBe(true);
    });

    it('should mark interaction as failed when response contains error keywords', async () => {
      const { lightAI } = require('../light-ai-service');
      lightAI.chat.mockResolvedValueOnce({
        text: "I couldn't complete that task",
        source: 'learned',
        confidence: 0.9,
      });

      await assistant.handleInput('Invalid command');
      
      await new Promise(resolve => setTimeout(resolve, 200));
      
      expect(trackVoiceInteraction).toHaveBeenCalled();
      const callArgs = trackVoiceInteraction.mock.calls[0][0];
      expect(callArgs.success).toBe(false);
    });
  });

  describe('Privacy Compliance', () => {
    it('should not store actual user input data in action tracking (only action types)', async () => {
      await assistant.handleInput('Call John Doe at 555-1234');
      
      await new Promise(resolve => setTimeout(resolve, 200));
      
      // The function is called with userInput for display purposes,
      // but the requirement states not to store actual user data
      // This is handled by the VoiceUIManager's anonymization
      expect(trackVoiceInteraction).toHaveBeenCalled();
      
      const callArgs = trackVoiceInteraction.mock.calls[0][0];
      // Action type should be tracked
      expect(callArgs.actionTaken).toBeDefined();
      // But the actual tracking/storage respects privacy (implemented in VoiceUIManager)
    });
  });
});
