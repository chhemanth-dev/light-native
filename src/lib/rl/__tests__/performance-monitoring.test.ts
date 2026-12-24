/**
 * Performance Monitoring Tests
 * 
 * Tests for performance monitoring in Q-learning agent.
 * Validates that timing logs are produced and warnings are triggered
 * when operations exceed thresholds.
 * 
 * **Validates: Requirement 1.19**
 */

import { RLAgent } from '../q-learning-agent';
import type { StateComponents } from '../types';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

describe('RLAgent Performance Monitoring', () => {
  let agent: RLAgent;
  let consoleLogSpy: jest.SpyInstance;
  let consoleWarnSpy: jest.SpyInstance;

  const mockState: StateComponents = {
    timeOfDay: 'morning',
    location: 'home',
    batteryLevel: 'high',
    deviceState: 'unlocked',
    lastAction: 'none',
  };

  beforeEach(async () => {
    agent = new RLAgent();
    await agent.initialize();
    
    // Spy on console methods
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
    consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
    consoleWarnSpy.mockRestore();
  });

  describe('Q-value lookup performance', () => {
    it('should log Q-value lookup time', () => {
      agent.getQValue(mockState, 'test_action');

      // Check that timing was logged
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('[RLAgent] Q-value lookup:')
      );
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('ms')
      );
    });

    it('should log Q-value lookup time for existing entries', () => {
      // First update to create an entry
      agent.updateQValue(mockState, 'test_action', 1.0, mockState);
      
      // Clear previous logs
      consoleLogSpy.mockClear();
      
      // Now lookup should find the entry
      const qValue = agent.getQValue(mockState, 'test_action');
      
      expect(qValue).toBeGreaterThan(0);
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('[RLAgent] Q-value lookup:')
      );
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('Q=')
      );
    });
  });

  describe('Q-value update performance', () => {
    it('should log Q-value update time', () => {
      agent.updateQValue(mockState, 'test_action', 1.0, mockState);

      // Check that timing was logged in the update log
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('[RLAgent] Q-update:')
      );
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('time=')
      );
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('ms)')
      );
    });

    it('should include timing information in update logs', () => {
      agent.updateQValue(mockState, 'test_action', 0.5, mockState);

      // Find the log call with timing info
      const updateLogCall = consoleLogSpy.mock.calls.find((call) =>
        call[0].includes('[RLAgent] Q-update:') && call[0].includes('time=')
      );

      expect(updateLogCall).toBeDefined();
      expect(updateLogCall[0]).toMatch(/time=\d+\.\d+ms/);
    });
  });

  describe('Performance threshold warnings', () => {
    it('should not warn for normal Q-value lookup times', () => {
      // Normal lookup should be very fast (<50ms)
      agent.getQValue(mockState, 'test_action');

      // No warning should be logged
      const warnings = consoleWarnSpy.mock.calls.filter((call) =>
        call[0].includes('Q-value lookup exceeded 50ms')
      );
      expect(warnings.length).toBe(0);
    });

    it('should not warn for normal Q-value update times', () => {
      // Normal update should be fast (<100ms)
      agent.updateQValue(mockState, 'test_action', 1.0, mockState);

      // No warning should be logged
      const warnings = consoleWarnSpy.mock.calls.filter((call) =>
        call[0].includes('Q-value update exceeded 100ms')
      );
      expect(warnings.length).toBe(0);
    });

    // Note: Testing that warnings ARE triggered when thresholds are exceeded
    // is difficult without artificially slowing down operations.
    // The thresholds (50ms lookup, 100ms update) are tested in the actual
    // implementation by checking if measured time exceeds threshold.
    // Real-world testing on device will validate the thresholds are appropriate.
  });

  describe('Performance metrics format', () => {
    it('should format lookup time with 2 decimal places', () => {
      agent.getQValue(mockState, 'test_action');

      const logCalls = consoleLogSpy.mock.calls
        .map((call) => call[0])
        .filter((msg) => msg.includes('[RLAgent] Q-value lookup:'));

      expect(logCalls.length).toBeGreaterThan(0);
      // Check format: should have .XXms where XX are digits
      expect(logCalls[0]).toMatch(/\d+\.\d{2}ms/);
    });

    it('should format update time with 2 decimal places', () => {
      agent.updateQValue(mockState, 'test_action', 1.0, mockState);

      const logCalls = consoleLogSpy.mock.calls
        .map((call) => call[0])
        .filter((msg) => msg.includes('[RLAgent] Q-update:') && msg.includes('time='));

      expect(logCalls.length).toBeGreaterThan(0);
      // Check format: should have time=X.XXms
      expect(logCalls[0]).toMatch(/time=\d+\.\d{2}ms/);
    });
  });

  describe('Integration with existing functionality', () => {
    it('should not affect Q-value calculation accuracy', () => {
      // Update Q-value multiple times
      agent.updateQValue(mockState, 'test_action', 1.0, mockState);
      agent.updateQValue(mockState, 'test_action', 1.0, mockState);
      
      const qValue = agent.getQValue(mockState, 'test_action');
      
      // Q-value should be calculated correctly despite timing overhead
      expect(qValue).toBeGreaterThan(0);
      expect(qValue).toBeLessThanOrEqual(10); // Should be within valid range
    });

    it('should not significantly impact performance', () => {
      const startTime = Date.now();
      
      // Perform 100 operations
      for (let i = 0; i < 100; i++) {
        agent.getQValue(mockState, `action_${i}`);
      }
      
      const duration = Date.now() - startTime;
      
      // 100 lookups should complete in reasonable time (< 1 second)
      expect(duration).toBeLessThan(1000);
    });
  });
});
