/**
 * Low Power Mode Detector
 * 
 * Monitors battery level and provides low-power mode state for performance optimization.
 * When battery drops below 20%, the Voice UI should reduce resource usage by:
 * - Lowering waveform update rate from 60 FPS to 30 FPS
 * - Reducing waveform bar count from 32 to 24
 * 
 * **Validates: Requirement 13.10**
 * 
 * @module lib/voice-ui/low-power-mode-detector
 */

import * as Battery from 'expo-battery';

/**
 * Battery threshold for low-power mode (20%)
 * 
 * **Validates: Requirement 13.10**
 */
const LOW_BATTERY_THRESHOLD = 0.20;

/**
 * Performance settings for normal mode
 */
export const NORMAL_MODE_SETTINGS = {
  fps: 60,
  barCount: 32,
};

/**
 * Performance settings for low-power mode
 * 
 * **Validates: Requirement 13.10**
 */
export const LOW_POWER_MODE_SETTINGS = {
  fps: 30,
  barCount: 24,
};

/**
 * Low Power Mode Detector
 * 
 * Monitors battery level and notifies subscribers when low-power mode
 * state changes. Provides current performance settings based on battery level.
 */
class LowPowerModeDetector {
  private isLowPowerMode: boolean = false;
  private batteryLevel: number = 1.0; // Start with full battery assumption
  private listeners: Array<(isLowPower: boolean) => void> = [];
  private batterySubscription: Battery.Subscription | null = null;
  private isInitialized: boolean = false;

  /**
   * Initialize battery monitoring.
   * Sets up battery level listener and checks initial state.
   * 
   * **Validates: Requirement 13.10**
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.log('[LowPowerModeDetector] Already initialized');
      return;
    }

    try {
      console.log('[LowPowerModeDetector] Initializing battery monitoring...');

      // Get initial battery level
      const initialLevel = await Battery.getBatteryLevelAsync();
      this.batteryLevel = initialLevel;
      this.isLowPowerMode = initialLevel < LOW_BATTERY_THRESHOLD;

      console.log('[LowPowerModeDetector] Initial battery level:', {
        level: (initialLevel * 100).toFixed(1) + '%',
        isLowPower: this.isLowPowerMode,
      });

      // Subscribe to battery level changes
      this.batterySubscription = Battery.addBatteryLevelListener(({ batteryLevel }) => {
        this.handleBatteryLevelChange(batteryLevel);
      });

      this.isInitialized = true;
      console.log('[LowPowerModeDetector] ✅ Battery monitoring initialized');
    } catch (error) {
      console.error('[LowPowerModeDetector] Failed to initialize battery monitoring:', error);
      // Fallback to normal mode if battery API fails
      this.isLowPowerMode = false;
      this.batteryLevel = 1.0;
    }
  }

  /**
   * Handle battery level change.
   * Updates low-power mode state and notifies listeners if state changes.
   * 
   * **Validates: Requirement 13.10**
   * 
   * @param newLevel - New battery level (0.0 to 1.0)
   */
  private handleBatteryLevelChange(newLevel: number): void {
    const oldLevel = this.batteryLevel;
    const oldLowPowerMode = this.isLowPowerMode;

    this.batteryLevel = newLevel;
    this.isLowPowerMode = newLevel < LOW_BATTERY_THRESHOLD;

    // Log significant battery level changes
    if (Math.abs(newLevel - oldLevel) >= 0.05) {
      console.log('[LowPowerModeDetector] Battery level changed:', {
        from: (oldLevel * 100).toFixed(1) + '%',
        to: (newLevel * 100).toFixed(1) + '%',
        isLowPower: this.isLowPowerMode,
      });
    }

    // Notify listeners if low-power mode state changed
    if (oldLowPowerMode !== this.isLowPowerMode) {
      console.log('[LowPowerModeDetector] Low-power mode state changed:', {
        isLowPower: this.isLowPowerMode,
        batteryLevel: (newLevel * 100).toFixed(1) + '%',
      });

      this.notifyListeners();
    }
  }

  /**
   * Check if device is currently in low-power mode.
   * 
   * **Validates: Requirement 13.10**
   * 
   * @returns True if battery level is below 20%
   */
  isInLowPowerMode(): boolean {
    return this.isLowPowerMode;
  }

  /**
   * Get current battery level.
   * 
   * @returns Battery level (0.0 to 1.0)
   */
  getBatteryLevel(): number {
    return this.batteryLevel;
  }

  /**
   * Get current performance settings based on battery level.
   * Returns FPS and bar count appropriate for current power mode.
   * 
   * **Validates: Requirement 13.10**
   * 
   * @returns Performance settings object
   */
  getPerformanceSettings(): typeof NORMAL_MODE_SETTINGS {
    return this.isLowPowerMode ? LOW_POWER_MODE_SETTINGS : NORMAL_MODE_SETTINGS;
  }

  /**
   * Subscribe to low-power mode state changes.
   * 
   * @param listener - Callback function that receives isLowPower boolean
   * @returns Unsubscribe function
   */
  subscribe(listener: (isLowPower: boolean) => void): () => void {
    this.listeners.push(listener);

    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  /**
   * Notify all subscribed listeners of state change.
   */
  private notifyListeners(): void {
    this.listeners.forEach(listener => {
      try {
        listener(this.isLowPowerMode);
      } catch (error) {
        console.error('[LowPowerModeDetector] Error in listener callback:', error);
      }
    });
  }

  /**
   * Cleanup battery monitoring.
   * Removes battery level listener and clears subscriptions.
   */
  async cleanup(): Promise<void> {
    console.log('[LowPowerModeDetector] Cleaning up...');

    if (this.batterySubscription) {
      this.batterySubscription.remove();
      this.batterySubscription = null;
    }

    this.listeners = [];
    this.isInitialized = false;
    this.isLowPowerMode = false;
    this.batteryLevel = 1.0;

    console.log('[LowPowerModeDetector] ✅ Cleanup complete');
  }
}

// Export singleton instance
export const lowPowerModeDetector = new LowPowerModeDetector();
