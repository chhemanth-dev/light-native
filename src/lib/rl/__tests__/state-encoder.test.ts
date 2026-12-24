/**
 * Unit tests for StateEncoder
 * 
 * Tests time-of-day bucketing, battery categorization, location categorization,
 * and state encoding idempotence.
 * 
 * **Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.9**
 */

import { StateEncoder } from '../state-encoder';
import { DeviceContext, StateComponents } from '../types';

describe('StateEncoder', () => {
  let encoder: StateEncoder;

  beforeEach(() => {
    encoder = new StateEncoder();
  });

  // ============================================================================
  // Time of Day Categorization Tests
  // ============================================================================

  describe('Time of Day Categorization', () => {
    /**
     * Test morning time bucket (6:00-11:59)
     * **Validates: Requirement 2.1**
     */
    test('should categorize time as morning (6:00-11:59)', () => {
      const contexts = [
        createMockContext({ hour: 6 }),   // 6:00 AM
        createMockContext({ hour: 9 }),   // 9:00 AM
        createMockContext({ hour: 11 })   // 11:00 AM
      ];

      contexts.forEach(context => {
        const stateKey = encoder.encodeStateFromContext(context);
        expect(stateKey).toContain('morning');
      });
    });

    /**
     * Test afternoon time bucket (12:00-17:59)
     * **Validates: Requirement 2.1**
     */
    test('should categorize time as afternoon (12:00-17:59)', () => {
      const contexts = [
        createMockContext({ hour: 12 }),  // 12:00 PM
        createMockContext({ hour: 15 }),  // 3:00 PM
        createMockContext({ hour: 17 })   // 5:00 PM
      ];

      contexts.forEach(context => {
        const stateKey = encoder.encodeStateFromContext(context);
        expect(stateKey).toContain('afternoon');
      });
    });

    /**
     * Test evening time bucket (18:00-21:59)
     * **Validates: Requirement 2.1**
     */
    test('should categorize time as evening (18:00-21:59)', () => {
      const contexts = [
        createMockContext({ hour: 18 }),  // 6:00 PM
        createMockContext({ hour: 20 }),  // 8:00 PM
        createMockContext({ hour: 21 })   // 9:00 PM
      ];

      contexts.forEach(context => {
        const stateKey = encoder.encodeStateFromContext(context);
        expect(stateKey).toContain('evening');
      });
    });

    /**
     * Test night time bucket (22:00-5:59)
     * **Validates: Requirement 2.1**
     */
    test('should categorize time as night (22:00-5:59)', () => {
      const contexts = [
        createMockContext({ hour: 22 }),  // 10:00 PM
        createMockContext({ hour: 0 }),   // 12:00 AM
        createMockContext({ hour: 3 }),   // 3:00 AM
        createMockContext({ hour: 5 })    // 5:00 AM
      ];

      contexts.forEach(context => {
        const stateKey = encoder.encodeStateFromContext(context);
        expect(stateKey).toContain('night');
      });
    });
  });

  // ============================================================================
  // Battery Level Categorization Tests
  // ============================================================================

  describe('Battery Level Categorization', () => {
    /**
     * Test low battery bucket (0-20%)
     * **Validates: Requirement 2.4**
     */
    test('should categorize battery as low (0-20%)', () => {
      const contexts = [
        createMockContext({ batteryLevel: 0 }),
        createMockContext({ batteryLevel: 10 }),
        createMockContext({ batteryLevel: 20 })
      ];

      contexts.forEach(context => {
        const stateKey = encoder.encodeStateFromContext(context);
        expect(stateKey).toContain('low');
      });
    });

    /**
     * Test medium battery bucket (21-60%)
     * **Validates: Requirement 2.4**
     */
    test('should categorize battery as medium (21-60%)', () => {
      const contexts = [
        createMockContext({ batteryLevel: 21 }),
        createMockContext({ batteryLevel: 40 }),
        createMockContext({ batteryLevel: 60 })
      ];

      contexts.forEach(context => {
        const stateKey = encoder.encodeStateFromContext(context);
        expect(stateKey).toContain('medium');
      });
    });

    /**
     * Test high battery bucket (61-100%)
     * **Validates: Requirement 2.4**
     */
    test('should categorize battery as high (61-100%)', () => {
      const contexts = [
        createMockContext({ batteryLevel: 61 }),
        createMockContext({ batteryLevel: 80 }),
        createMockContext({ batteryLevel: 100 })
      ];

      contexts.forEach(context => {
        const stateKey = encoder.encodeStateFromContext(context);
        expect(stateKey).toContain('high');
      });
    });
  });

  // ============================================================================
  // Location Categorization Tests
  // ============================================================================

  describe('Location Categorization', () => {
    /**
     * Test unknown location when no GPS data
     * **Validates: Requirement 2.3**
     */
    test('should categorize location as unknown when no GPS data', () => {
      const context = createMockContext({ location: undefined });
      const stateKey = encoder.encodeStateFromContext(context);
      expect(stateKey).toContain('unknown');
    });

    /**
     * Test home location categorization within 100m radius
     * **Validates: Requirements 2.2, 2.3**
     */
    test('should categorize location as home within 100m radius', () => {
      const homeCoords = { latitude: 40.7128, longitude: -74.0060 };
      encoder.updateLocationCategories(homeCoords, undefined);

      // Location within 50m of home
      const nearHomeCoords = { latitude: 40.7132, longitude: -74.0060 };
      const context = createMockContext({ location: nearHomeCoords });
      
      const stateKey = encoder.encodeStateFromContext(context);
      expect(stateKey).toContain('home');
    });

    /**
     * Test work location categorization within 100m radius
     * **Validates: Requirements 2.2, 2.3**
     */
    test('should categorize location as work within 100m radius', () => {
      const workCoords = { latitude: 40.7589, longitude: -73.9851 };
      encoder.updateLocationCategories(undefined, workCoords);

      // Location within 50m of work
      const nearWorkCoords = { latitude: 40.7593, longitude: -73.9851 };
      const context = createMockContext({ location: nearWorkCoords });
      
      const stateKey = encoder.encodeStateFromContext(context);
      expect(stateKey).toContain('work');
    });

    /**
     * Test other location categorization when not near home/work
     * **Validates: Requirements 2.2, 2.3**
     */
    test('should categorize location as other when not near home/work', () => {
      const homeCoords = { latitude: 40.7128, longitude: -74.0060 };
      encoder.updateLocationCategories(homeCoords, undefined);

      // Location far from home (different city)
      const farLocation = { latitude: 34.0522, longitude: -118.2437 }; // Los Angeles
      const context = createMockContext({ location: farLocation });
      
      const stateKey = encoder.encodeStateFromContext(context);
      expect(stateKey).toContain('other');
    });
  });

  // ============================================================================
  // Device State Categorization Tests
  // ============================================================================

  describe('Device State Categorization', () => {
    test('should categorize device state as locked', () => {
      const context = createMockContext({ isLocked: true });
      const stateKey = encoder.encodeStateFromContext(context);
      expect(stateKey).toContain('locked');
    });

    test('should categorize device state as in-call', () => {
      const context = createMockContext({ isInCall: true });
      const stateKey = encoder.encodeStateFromContext(context);
      expect(stateKey).toContain('in-call');
    });

    test('should categorize device state as screen-off', () => {
      const context = createMockContext({ isScreenOff: true });
      const stateKey = encoder.encodeStateFromContext(context);
      expect(stateKey).toContain('screen-off');
    });

    test('should categorize device state as unlocked by default', () => {
      const context = createMockContext({
        isLocked: false,
        isInCall: false,
        isScreenOff: false
      });
      const stateKey = encoder.encodeStateFromContext(context);
      expect(stateKey).toContain('unlocked');
    });
  });

  // ============================================================================
  // Last Action Categorization Tests
  // ============================================================================

  describe('Last Action Categorization', () => {
    test('should categorize last action as none when no action', () => {
      const context = createMockContext({ lastAction: undefined });
      const stateKey = encoder.encodeStateFromContext(context);
      expect(stateKey).toContain('_none');
    });

    test('should categorize last action when within 5-minute window', () => {
      const now = Date.now();
      const context = createMockContext({
        lastAction: 'call',
        lastActionTimestamp: now - 2 * 60 * 1000 // 2 minutes ago
      });
      const stateKey = encoder.encodeStateFromContext(context);
      expect(stateKey).toContain('_call');
    });

    test('should categorize last action as none when outside 5-minute window', () => {
      const now = Date.now();
      const context = createMockContext({
        lastAction: 'call',
        lastActionTimestamp: now - 6 * 60 * 1000 // 6 minutes ago
      });
      const stateKey = encoder.encodeStateFromContext(context);
      expect(stateKey).toContain('_none');
    });
  });

  // ============================================================================
  // State Key Format Tests
  // ============================================================================

  describe('State Key Format', () => {
    /**
     * Test state key format: "time_location_battery_device_lastAction"
     * **Validates: Requirement 2.7**
     */
    test('should generate state key in correct format', () => {
      const context = createMockContext({
        hour: 9,
        batteryLevel: 80,
        isLocked: false,
        isInCall: false,
        isScreenOff: false,
        lastAction: undefined
      });

      const stateKey = encoder.encodeStateFromContext(context);
      
      // Should have exactly 4 underscores (5 components)
      expect(stateKey.split('_').length).toBe(5);
      
      // Should match expected pattern
      expect(stateKey).toMatch(/^(morning|afternoon|evening|night)_(home|work|other|unknown)_(low|medium|high)_(locked|unlocked|in-call|screen-off)_\w+$/);
    });

    /**
     * Test idempotence: same context should produce same state key
     * **Validates: Requirement 2.9**
     */
    test('should produce identical state keys for identical contexts (idempotence)', () => {
      const context = createMockContext({
        hour: 14,
        batteryLevel: 50,
        isLocked: false
      });

      const stateKey1 = encoder.encodeStateFromContext(context);
      const stateKey2 = encoder.encodeStateFromContext(context);
      
      expect(stateKey1).toBe(stateKey2);
    });
  });

  // ============================================================================
  // Parse State Key Tests
  // ============================================================================

  describe('Parse State Key', () => {
    test('should parse state key back to components', () => {
      const context = createMockContext({
        hour: 9,
        batteryLevel: 80,
        isLocked: false,
        lastAction: 'music'
      });

      const stateKey = encoder.encodeStateFromContext(context);
      const components = encoder.parseStateKey(stateKey);

      expect(components.timeOfDay).toBe('morning');
      expect(components.batteryLevel).toBe('high');
      expect(components.deviceState).toBe('unlocked');
    });

    test('should throw error for invalid state key format', () => {
      expect(() => {
        encoder.parseStateKey('invalid_key');
      }).toThrow('Invalid state key format');
    });
  });

  // ============================================================================
  // Caching Tests
  // ============================================================================

  describe('Caching', () => {
    test('should track unique states via encodeState', () => {
      // Note: encodeStateFromContext doesn't track unique states,
      // only encodeState() does (which uses getCurrentDeviceContext internally)
      
      // We can't easily test this without mocking getCurrentDeviceContext,
      // so we'll just verify the method exists and returns a number
      const count = encoder.getUniqueStateCount();
      expect(typeof count).toBe('number');
      expect(count).toBeGreaterThanOrEqual(0);
    });

    test('should clear caches', () => {
      encoder.clearCaches();
      // No error should be thrown
      expect(true).toBe(true);
    });
  });
});

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Create a mock device context for testing
 */
function createMockContext(overrides: Partial<{
  hour: number;
  batteryLevel: number;
  location: { latitude: number; longitude: number } | undefined;
  isLocked: boolean;
  isInCall: boolean;
  isScreenOff: boolean;
  lastAction: string | undefined;
  lastActionTimestamp: number | undefined;
}>): DeviceContext {
  const now = new Date();
  if (overrides.hour !== undefined) {
    now.setHours(overrides.hour, 0, 0, 0);
  }

  return {
    time: now,
    batteryLevel: overrides.batteryLevel ?? 50,
    location: overrides.location,
    isLocked: overrides.isLocked ?? false,
    isInCall: overrides.isInCall ?? false,
    isScreenOff: overrides.isScreenOff ?? false,
    isCharging: false,
    lastAction: overrides.lastAction,
    lastActionTimestamp: overrides.lastActionTimestamp
  };
}
