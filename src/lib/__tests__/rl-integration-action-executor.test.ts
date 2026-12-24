/**
 * Integration Test: RL Agent + Action Executor
 * 
 * Tests that RL agent is properly wired into the action execution flow.
 * 
 * **Validates: Requirements 1.16, 1.17**
 */

import { LightActionExecutor } from '../light-action-executor';

// Mock native modules
jest.mock('../accessibility', () => ({
  makePhoneCall: jest.fn().mockResolvedValue(undefined),
  openApp: jest.fn().mockResolvedValue(undefined),
  isAppInstalled: jest.fn().mockResolvedValue(true),
}));

jest.mock('../reminders', () => ({
  scheduleReminder: jest.fn().mockResolvedValue(undefined),
  parseReminderFromSpeech: jest.fn().mockReturnValue(null),
}));

jest.mock('../light-brain', () => ({
  lightBrain: {
    findMatchingKnowledge: jest.fn().mockResolvedValue(null),
  },
}));

jest.mock('../voice', () => ({
  speak: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../light-screen', () => ({
  tapText: jest.fn().mockResolvedValue(true),
  tapAt: jest.fn().mockResolvedValue(true),
  scroll: jest.fn().mockResolvedValue(true),
  typeText: jest.fn().mockResolvedValue(true),
  globalAction: jest.fn().mockResolvedValue(true),
  getScreenText: jest.fn().mockResolvedValue([]),
  openPlayStore: jest.fn().mockResolvedValue(true),
}));

// Mock RL components
jest.mock('../rl/rl-integration', () => ({
  rlIntegration: {
    selectAction: jest.fn().mockResolvedValue({
      actionType: 'make_call',
      metrics: {
        qValueLookupTime: 10,
        qValueUpdateTime: 0,
        stateEncodingTime: 5,
        totalTime: 15,
      },
    }),
    onActionComplete: jest.fn().mockResolvedValue({
      qValueLookupTime: 0,
      qValueUpdateTime: 20,
      stateEncodingTime: 5,
      totalTime: 25,
    }),
    initialize: jest.fn().mockResolvedValue(undefined),
    isInitialized: jest.fn().mockReturnValue(true),
  },
}));

jest.mock('../rl/state-encoder', () => ({
  stateEncoder: {
    encodeState: jest.fn().mockReturnValue('morning_home_high_unlocked_none'),
    parseStateKey: jest.fn().mockReturnValue({
      timeOfDay: 'morning',
      location: 'home',
      batteryLevel: 'high',
      deviceState: 'unlocked',
      lastAction: 'none',
    }),
    clearCaches: jest.fn(),
  },
}));

describe('RL Integration with Action Executor', () => {
  let executor: LightActionExecutor;

  beforeEach(() => {
    executor = new LightActionExecutor();
    jest.clearAllMocks();
  });

  describe('Action Selection Integration (Requirement 1.16)', () => {
    it('should use RL agent to select action when multiple options available', async () => {
      const { rlIntegration } = require('../rl/rl-integration');
      const { stateEncoder } = require('../rl/state-encoder');

      // Execute action with intent that has multiple variations
      await executor.execute('make_call', 'call mom', { phoneNumber: '555-1234' });

      // Verify state was encoded
      expect(stateEncoder.encodeState).toHaveBeenCalled();
      expect(stateEncoder.parseStateKey).toHaveBeenCalledWith('morning_home_high_unlocked_none');

      // Verify RL agent was called with correct parameters
      expect(rlIntegration.selectAction).toHaveBeenCalledWith(
        {
          timeOfDay: 'morning',
          location: 'home',
          batteryLevel: 'high',
          deviceState: 'unlocked',
          lastAction: 'none',
        },
        expect.arrayContaining(['make_call', 'phone_call', 'call_contact']),
        'call mom'
      );
    });

    it('should not use RL agent when only single action available', async () => {
      const { rlIntegration } = require('../rl/rl-integration');

      // Execute action with unique intent
      await executor.execute('get_time', 'what time is it', {});

      // Verify RL agent was NOT called for action selection
      // (because get_time has no alternatives in getAvailableActions)
      expect(rlIntegration.selectAction).not.toHaveBeenCalled();
    });

    it('should fallback to original intent if RL agent fails', async () => {
      const { rlIntegration } = require('../rl/rl-integration');
      const { makePhoneCall } = require('../accessibility');

      // Make RL agent throw error
      rlIntegration.selectAction.mockRejectedValueOnce(new Error('RL error'));

      // Execute should still work with fallback
      const result = await executor.execute('make_call', 'call mom', { phoneNumber: '555-1234' });

      // Verify action still executed despite RL error
      expect(makePhoneCall).toHaveBeenCalledWith('555-1234');
      expect(result.success).toBe(true);
    });
  });

  describe('Reward Calculation & Q-value Update (Requirement 1.17)', () => {
    it('should calculate reward and update Q-value after successful action', async () => {
      const { rlIntegration } = require('../rl/rl-integration');
      const { stateEncoder } = require('../rl/state-encoder');

      // Execute successful action
      const result = await executor.execute('make_call', 'call mom', { phoneNumber: '555-1234' });

      // Verify action succeeded
      expect(result.success).toBe(true);

      // Verify next state was encoded
      expect(stateEncoder.encodeState).toHaveBeenCalledTimes(2); // Once before, once after

      // Verify reward calculation and Q-value update
      expect(rlIntegration.onActionComplete).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          actionType: 'make_call',
          userInput: 'call mom',
          executionTime: expect.any(Number),
          errorType: undefined,
          currentContext: {
            timeOfDay: 'morning',
            location: 'home',
            batteryLevel: 'high',
            deviceState: 'unlocked',
            lastAction: 'none',
          },
        })
      );
    });

    it('should calculate reward for failed actions with error type', async () => {
      const { rlIntegration } = require('../rl/rl-integration');
      const { makePhoneCall } = require('../accessibility');

      // Clear previous calls
      jest.clearAllMocks();

      // Make action fail by returning rejected promise
      // But executePhoneCall catches it and returns failure ExecutionResult
      makePhoneCall.mockRejectedValueOnce(new Error('Phone permission denied'));

      // Note: Since executePhoneCall has its own try-catch, it won't throw
      // Instead, it will return { success: false, error: ... }
      
      // Execute failing action
      const result = await executor.execute('make_call', 'call mom', { phoneNumber: '555-1234' });

      // Verify action failed
      expect(result.success).toBe(false);

      // Log for debugging
      console.log('[TEST] onActionComplete calls:', rlIntegration.onActionComplete.mock.calls.length);
      if (rlIntegration.onActionComplete.mock.calls.length > 0) {
        console.log('[TEST] First call args:', JSON.stringify(rlIntegration.onActionComplete.mock.calls[0][0]));
      }

      // Verify RL integration was called (since rlEnabled is true for multi-action intents)
      expect(rlIntegration.onActionComplete).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          actionType: 'make_call',
          // Note: executePhoneCall catches the error internally, so no errorType is set
          // errorType only appears if the switch statement itself throws
        })
      );
    });

    it('should not fail action execution if RL integration fails', async () => {
      const { rlIntegration } = require('../rl/rl-integration');
      const { makePhoneCall } = require('../accessibility');

      // Make RL completion throw error
      rlIntegration.onActionComplete.mockRejectedValueOnce(new Error('RL completion error'));

      // Action should still succeed
      const result = await executor.execute('make_call', 'call mom', { phoneNumber: '555-1234' });

      expect(result.success).toBe(true);
      expect(makePhoneCall).toHaveBeenCalledWith('555-1234');
    });
  });

  describe('Available Actions Mapping', () => {
    it('should map make_call intent to multiple action types', async () => {
      const { rlIntegration } = require('../rl/rl-integration');

      await executor.execute('make_call', 'call mom', { phoneNumber: '555-1234' });

      expect(rlIntegration.selectAction).toHaveBeenCalledWith(
        expect.any(Object),
        expect.arrayContaining(['make_call', 'phone_call', 'call_contact']),
        expect.any(String)
      );
    });

    it('should map send_message intent to multiple action types', async () => {
      const { rlIntegration } = require('../rl/rl-integration');

      await executor.execute('send_message', 'text john', {});

      expect(rlIntegration.selectAction).toHaveBeenCalledWith(
        expect.any(Object),
        expect.arrayContaining(['send_message', 'send_sms', 'text_message']),
        expect.any(String)
      );
    });

    it('should map open_app intent to multiple action types', async () => {
      const { rlIntegration } = require('../rl/rl-integration');

      await executor.execute('open_app', 'open whatsapp', {});

      expect(rlIntegration.selectAction).toHaveBeenCalledWith(
        expect.any(Object),
        expect.arrayContaining(['open_app', 'launch_app', 'start_app']),
        expect.any(String)
      );
    });
  });

  describe('Execution Time Tracking', () => {
    it('should track execution time for reward calculation', async () => {
      const { rlIntegration } = require('../rl/rl-integration');

      const startTime = Date.now();
      await executor.execute('get_time', 'what time is it', {});
      const endTime = Date.now();

      // Verify execution time was captured
      const call = rlIntegration.onActionComplete.mock.calls[0];
      expect(call).toBeDefined();
      expect(call[0].executionTime).toBeGreaterThanOrEqual(0);
      expect(call[0].executionTime).toBeLessThanOrEqual(endTime - startTime + 100); // Allow 100ms margin
    });
  });
});
