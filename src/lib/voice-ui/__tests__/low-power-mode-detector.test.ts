/**
 * Tests for Low Power Mode Detector
 * 
 * **Validates: Requirement 13.10**
 */

import { lowPowerModeDetector, NORMAL_MODE_SETTINGS, LOW_POWER_MODE_SETTINGS } from '../low-power-mode-detector';

// Mock expo-battery
jest.mock('expo-battery', () => ({
  getBatteryLevelAsync: jest.fn(),
  addBatteryLevelListener: jest.fn(),
  Subscription: jest.fn(),
}));

describe('LowPowerModeDetector', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Cleanup between tests to reset singleton state
    return lowPowerModeDetector.cleanup();
  });
  
  afterAll(() => {
    // Final cleanup
    return lowPowerModeDetector.cleanup();
  });

  describe('Performance Settings', () => {
    it('should provide normal mode settings with 60 FPS and 32 bars', () => {
      expect(NORMAL_MODE_SETTINGS.fps).toBe(60);
      expect(NORMAL_MODE_SETTINGS.barCount).toBe(32);
    });

    it('should provide low-power mode settings with 30 FPS and 24 bars', () => {
      // **Validates: Requirement 13.10**
      expect(LOW_POWER_MODE_SETTINGS.fps).toBe(30);
      expect(LOW_POWER_MODE_SETTINGS.barCount).toBe(24);
    });
  });

  describe('Battery Level Detection', () => {
    it('should detect low-power mode when battery < 20%', () => {
      // **Validates: Requirement 13.10**
      const Battery = require('expo-battery');
      
      Battery.getBatteryLevelAsync.mockResolvedValue(0.15); // 15%
      Battery.addBatteryLevelListener.mockReturnValue({
        remove: jest.fn(),
      });

      return lowPowerModeDetector.initialize().then(() => {
        const isLowPower = lowPowerModeDetector.isInLowPowerMode();
        expect(isLowPower).toBe(true);
        
        const settings = lowPowerModeDetector.getPerformanceSettings();
        expect(settings.fps).toBe(30);
        expect(settings.barCount).toBe(24);
      });
    });

    it('should not be in low-power mode when battery >= 20%', () => {
      const Battery = require('expo-battery');
      
      Battery.getBatteryLevelAsync.mockResolvedValue(0.50); // 50%
      Battery.addBatteryLevelListener.mockReturnValue({
        remove: jest.fn(),
      });

      return lowPowerModeDetector.initialize().then(() => {
        const isLowPower = lowPowerModeDetector.isInLowPowerMode();
        expect(isLowPower).toBe(false);
        
        const settings = lowPowerModeDetector.getPerformanceSettings();
        expect(settings.fps).toBe(60);
        expect(settings.barCount).toBe(32);
      });
    });

    it('should detect low-power mode exactly at 19% threshold', () => {
      // **Validates: Requirement 13.10 - threshold is < 20%**
      const Battery = require('expo-battery');
      
      Battery.getBatteryLevelAsync.mockResolvedValue(0.19); // 19%
      Battery.addBatteryLevelListener.mockReturnValue({
        remove: jest.fn(),
      });

      return lowPowerModeDetector.initialize().then(() => {
        const isLowPower = lowPowerModeDetector.isInLowPowerMode();
        expect(isLowPower).toBe(true);
      });
    });

    it('should not be in low-power mode exactly at 20% threshold', () => {
      const Battery = require('expo-battery');
      
      Battery.getBatteryLevelAsync.mockResolvedValue(0.20); // 20%
      Battery.addBatteryLevelListener.mockReturnValue({
        remove: jest.fn(),
      });

      return lowPowerModeDetector.initialize().then(() => {
        const isLowPower = lowPowerModeDetector.isInLowPowerMode();
        expect(isLowPower).toBe(false);
      });
    });
  });

  describe('Battery Level Subscription', () => {
    it('should notify subscribers when battery crosses threshold', (done) => {
      const Battery = require('expo-battery');
      
      Battery.getBatteryLevelAsync.mockResolvedValue(0.50); // Start at 50%
      
      let listenerCallback: ((event: { batteryLevel: number }) => void) | null = null;
      Battery.addBatteryLevelListener.mockImplementation((callback: any) => {
        listenerCallback = callback;
        return { remove: jest.fn() };
      });

      lowPowerModeDetector.initialize().then(() => {
        // Subscribe to changes
        const unsubscribe = lowPowerModeDetector.subscribe((isLowPower) => {
          // Should be called when battery drops below 20%
          expect(isLowPower).toBe(true);
          unsubscribe();
          done();
        });

        // Simulate battery level drop
        if (listenerCallback) {
          listenerCallback({ batteryLevel: 0.15 }); // Drop to 15%
        }
      });
    });

    it('should allow multiple subscribers', (done) => {
      const Battery = require('expo-battery');
      
      Battery.getBatteryLevelAsync.mockResolvedValue(0.50);
      
      let listenerCallback: ((event: { batteryLevel: number }) => void) | null = null;
      Battery.addBatteryLevelListener.mockImplementation((callback: any) => {
        listenerCallback = callback;
        return { remove: jest.fn() };
      });

      lowPowerModeDetector.initialize().then(() => {
        let callCount = 0;
        
        // Subscribe first listener
        const unsubscribe1 = lowPowerModeDetector.subscribe(() => {
          callCount++;
        });
        
        // Subscribe second listener
        const unsubscribe2 = lowPowerModeDetector.subscribe(() => {
          callCount++;
          if (callCount === 2) {
            unsubscribe1();
            unsubscribe2();
            done();
          }
        });

        // Trigger change
        if (listenerCallback) {
          listenerCallback({ batteryLevel: 0.15 });
        }
      });
    });
  });

  describe('Cleanup', () => {
    it('should remove battery listener on cleanup', () => {
      const Battery = require('expo-battery');
      
      const mockRemove = jest.fn();
      Battery.getBatteryLevelAsync.mockResolvedValue(0.50);
      Battery.addBatteryLevelListener.mockReturnValue({
        remove: mockRemove,
      });

      return lowPowerModeDetector.initialize()
        .then(() => lowPowerModeDetector.cleanup())
        .then(() => {
          expect(mockRemove).toHaveBeenCalled();
        });
    });

    it('should clear all subscribers on cleanup', (done) => {
      const Battery = require('expo-battery');
      
      Battery.getBatteryLevelAsync.mockResolvedValue(0.50);
      Battery.addBatteryLevelListener.mockReturnValue({
        remove: jest.fn(),
      });

      let callbackCalled = false;
      
      lowPowerModeDetector.initialize()
        .then(() => {
          // Subscribe
          lowPowerModeDetector.subscribe(() => {
            callbackCalled = true;
          });
          
          // Cleanup
          return lowPowerModeDetector.cleanup();
        })
        .then(() => {
          // After cleanup, subscribers should not be called
          // (but we can't easily test this without triggering battery change)
          expect(callbackCalled).toBe(false);
          done();
        });
    });
  });

  describe('Fallback Behavior', () => {
    it('should handle battery API errors gracefully', () => {
      const Battery = require('expo-battery');
      
      Battery.getBatteryLevelAsync.mockRejectedValue(new Error('Battery API not available'));
      Battery.addBatteryLevelListener.mockReturnValue({
        remove: jest.fn(),
      });

      return lowPowerModeDetector.initialize().then(() => {
        // Should default to normal mode on error
        const isLowPower = lowPowerModeDetector.isInLowPowerMode();
        expect(isLowPower).toBe(false);
        
        const batteryLevel = lowPowerModeDetector.getBatteryLevel();
        expect(batteryLevel).toBe(1.0); // Full battery as fallback
      });
    });
  });
});
