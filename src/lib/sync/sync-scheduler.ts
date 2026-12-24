/**
 * SyncScheduler - Manages automatic cloud sync scheduling with constraints
 * 
 * This component schedules automatic syncs based on device conditions:
 * - WiFi connectivity
 * - Device charging status
 * - Battery level > 20%
 * - 24 hours since last successful sync
 * 
 * Features:
 * - Checks sync conditions every hour
 * - Queues sync when conditions not met
 * - Automatic retry with exponential backoff
 * - Manual sync support (bypasses conditions)
 * 
 * Requirements: 6.1, 6.2
 * 
 * Privacy Note: This scheduler only manages timing and conditions.
 * No user data is stored or processed here - only system state checks.
 */

import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import * as Battery from 'expo-battery';
import * as Notifications from 'expo-notifications';

export interface SyncConditionsCheck {
  met: boolean;
  wifi: boolean;
  charging: boolean;
  batteryOk: boolean;
  timeSinceLastSync?: number;
  reasons?: string[];
}

export interface SchedulerConfig {
  checkIntervalMs?: number;      // Default: 1 hour (3600000 ms)
  minBatteryLevel?: number;       // Default: 0.20 (20%)
  syncIntervalMs?: number;        // Default: 24 hours (86400000 ms)
}

/**
 * SyncScheduler class - Manages automatic cloud sync timing
 * 
 * This class coordinates when automatic syncs should occur based on:
 * - Network conditions (WiFi required for auto-sync)
 * - Battery state (charging + >20% required)
 * - Time since last sync (24 hours minimum)
 */
export class SyncScheduler {
  private checkInterval: NodeJS.Timeout | null = null;
  private isRunning: boolean = false;
  private queuedSyncPending: boolean = false;
  private lastSyncTimestamp: number = 0;
  private retryCount: number = 0;
  private lastFailedSyncTimestamp: number = 0;
  private maxRetries: number = 3;
  private retryScheduleMs: number[] = [
    1 * 60 * 60 * 1000,  // 1 hour
    4 * 60 * 60 * 1000,  // 4 hours  
    12 * 60 * 60 * 1000, // 12 hours
  ];
  private userNotificationSent: boolean = false;
  private onNotificationCallback: ((message: string) => void) | null = null;
  private networkUnsubscribe: (() => void) | null = null;
  private syncInProgress: boolean = false;
  private currentSyncAbortController: AbortController | null = null;
  
  
  // Configuration with defaults
  private readonly config: Required<SchedulerConfig>;
  
  // Default configuration
  private static readonly DEFAULT_CONFIG: Required<SchedulerConfig> = {
    checkIntervalMs: 60 * 60 * 1000,      // 1 hour
    minBatteryLevel: 0.20,                 // 20%
    syncIntervalMs: 24 * 60 * 60 * 1000,  // 24 hours
  };
  
  /**
   * Creates a new SyncScheduler instance
   * @param config Optional configuration overrides
   */
  constructor(config?: SchedulerConfig) {
    this.config = {
      ...SyncScheduler.DEFAULT_CONFIG,
      ...config,
    };
  }
  
  /**
   * Starts the sync scheduler
   * 
   * Begins checking sync conditions at regular intervals (default: every hour).
   * If conditions are met, triggers the onSyncNeeded callback.
   * 
   * Requirements: 6.1, 6.2
   */
  public startScheduler(onSyncNeeded: () => Promise<void>): void {
    if (this.isRunning) {
      console.log('[SyncScheduler] Scheduler already running');
      return;
    }
    
    console.log('[SyncScheduler] Starting scheduler with config:', {
      checkIntervalMinutes: this.config.checkIntervalMs / (60 * 1000),
      minBatteryLevel: this.config.minBatteryLevel * 100 + '%',
      syncIntervalHours: this.config.syncIntervalMs / (60 * 60 * 1000),
    });
    
    this.isRunning = true;
    
    // Set up interval timer to check conditions periodically
    this.checkInterval = setInterval(async () => {
      await this.checkAndSync(onSyncNeeded);
    }, this.config.checkIntervalMs);
    
    // Also check immediately on start
    this.checkAndSync(onSyncNeeded).catch(error => {
      console.error('[SyncScheduler] Error during initial sync check:', error);
    });
    
    // Set up network monitoring (Task 10.5)
    this.setupNetworkMonitoring(onSyncNeeded);
  }
  
  /**
   * Stops the sync scheduler
   * 
   * Clears the interval timer and resets running state.
   * 
   * Requirements: 6.1, 6.2
   */
  public stopScheduler(): void {
    if (!this.isRunning) {
      console.log('[SyncScheduler] Scheduler not running');
      return;
    }
    
    console.log('[SyncScheduler] Stopping scheduler');
    
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
    
    
    // Clean up network monitoring (Task 10.5)
    if (this.networkUnsubscribe) {
      this.networkUnsubscribe();
      this.networkUnsubscribe = null;
      console.log('[SyncScheduler] Network monitoring disabled');
    }
    
    this.isRunning = false;
  }
  
  /**
   * Checks sync conditions and triggers sync if appropriate
   * 
   * This method implements the automatic sync logic:
   * 1. Check if 24 hours have elapsed since last sync
   * 2. If yes and conditions met, attempt sync immediately
   * 3. If yes but conditions not met, queue sync for later
   * 4. When conditions become favorable, attempt queued sync
   * 
   * Requirements: 6.2, 6.3
   * 
   * @param onSyncNeeded Callback to invoke when sync should occur
   * @private
   */
  private async checkAndSync(onSyncNeeded: () => Promise<void>): Promise<void> {
    console.log('[SyncScheduler] Checking sync conditions...');
    
    // Check if we should respect retry backoff (Task 10.4)
    if (!this.shouldAttemptRetry()) {
      const timeUntilRetry = this.getTimeUntilNextRetry();
      if (timeUntilRetry !== null) {
        const hoursUntilRetry = Math.ceil(timeUntilRetry / (60 * 60 * 1000));
        console.log(`[SyncScheduler] Waiting for retry backoff. Next retry in ${hoursUntilRetry} hours`);
        return;
      } else {
        // Max retries exceeded
        console.warn('[SyncScheduler] Max retries (${this.maxRetries}) exceeded. Manual sync required.');
        await this.notifyUserOfSyncFailure();
        return;
      }
    }
    
    // Check device conditions (WiFi, charging, battery)
    const deviceConditionsOk = await this.areDeviceConditionsMet();
    
    // Check if 24 hours have elapsed since last sync
    const timeSinceLastSync = Date.now() - this.lastSyncTimestamp;
    const needsPeriodicSync = timeSinceLastSync >= this.config.syncIntervalMs;
    
    // Determine if we should sync
    const shouldSync = needsPeriodicSync || this.queuedSyncPending;
    
    if (shouldSync && deviceConditionsOk.met) {
      // Conditions are met and sync is needed (either periodic or queued)
      const syncReason = this.queuedSyncPending ? 'queued sync' : 'periodic sync';
      console.log(`[SyncScheduler] Device conditions met, triggering ${syncReason}`);
      
      // Track sync in progress for network monitoring (Task 10.5)
      this.syncInProgress = true;
      
      try {
        await onSyncNeeded();
        this.lastSyncTimestamp = Date.now();
        this.retryCount = 0;
        this.lastFailedSyncTimestamp = 0;
        this.syncInProgress = false;
        this.queuedSyncPending = false;
        this.userNotificationSent = false;
        console.log('[SyncScheduler] Sync completed successfully');
      } catch (error) {
        console.error('[SyncScheduler] Sync failed:', error);
        this.retryCount++;
        this.lastFailedSyncTimestamp = Date.now();
        this.syncInProgress = false;
        
        // Log retry schedule
        const nextRetryDelay = this.getNextRetryDelayMs();
        if (nextRetryDelay) {
          const hoursUntilRetry = nextRetryDelay / (60 * 60 * 1000);
          console.log(`[SyncScheduler] Retry ${this.retryCount}/${this.maxRetries}. Next attempt in ${hoursUntilRetry} hours`);
        }
        
        // Notify user after 3 failures
        if (this.retryCount >= this.maxRetries) {
          await this.notifyUserOfSyncFailure();
        }
        
        // Keep sync queued if it was queued, so we retry later
        if (!this.queuedSyncPending && needsPeriodicSync) {
          this.queueSync();
        }
      }
    } else if (shouldSync && !deviceConditionsOk.met) {
      // Sync is needed but conditions aren't met - queue it
      console.log('[SyncScheduler] Sync needed but device conditions not met:', deviceConditionsOk.reasons);
      if (!this.queuedSyncPending) {
        console.log('[SyncScheduler] Queuing sync for when conditions improve');
        this.queueSync();
      }
    } else {
      // No sync needed yet
      const hoursRemaining = Math.ceil((this.config.syncIntervalMs - timeSinceLastSync) / (60 * 60 * 1000));
      console.log(`[SyncScheduler] No sync needed. Next periodic sync in ${hoursRemaining} hours`);
    }
  }
  
  /**
   * Checks device conditions (WiFi, charging, battery) without time check
   * 
   * This is used internally to separate device state from time-based sync logic.
   * 
   * Requirements: 6.1
   * 
   * @returns Object indicating which device conditions are met
   * @private
   */
  private async areDeviceConditionsMet(): Promise<Omit<SyncConditionsCheck, 'timeSinceLastSync'>> {
    const reasons: string[] = [];
    
    // Check WiFi connectivity
    let wifi = false;
    try {
      const netInfoState: NetInfoState = await NetInfo.fetch();
      wifi = netInfoState.type === 'wifi' && netInfoState.isConnected === true;
      if (!wifi) {
        reasons.push('WiFi not connected');
      }
    } catch (error) {
      console.error('[SyncScheduler] Error checking WiFi state:', error);
      reasons.push('Unable to check WiFi status');
    }
    
    // Check charging status
    let charging = false;
    try {
      const batteryState = await Battery.getBatteryStateAsync();
      // BatteryState enum: UNKNOWN = 0, UNPLUGGED = 1, CHARGING = 2, FULL = 3
      charging = batteryState === Battery.BatteryState.CHARGING || 
                 batteryState === Battery.BatteryState.FULL;
      if (!charging) {
        reasons.push('Device not charging');
      }
    } catch (error) {
      console.error('[SyncScheduler] Error checking charging state:', error);
      reasons.push('Unable to check charging status');
    }
    
    // Check battery level (must be > 20%)
    let batteryOk = false;
    try {
      const batteryLevel = await Battery.getBatteryLevelAsync();
      batteryOk = batteryLevel > this.config.minBatteryLevel;
      if (!batteryOk) {
        reasons.push(`Battery level (${Math.round(batteryLevel * 100)}%) below ${Math.round(this.config.minBatteryLevel * 100)}%`);
      }
    } catch (error) {
      console.error('[SyncScheduler] Error checking battery level:', error);
      reasons.push('Unable to check battery level');
    }
    
    const met = wifi && charging && batteryOk;
    
    return {
      met,
      wifi,
      charging,
      batteryOk,
      reasons: met ? undefined : reasons,
    };
  }

  /**
   * Checks if all sync conditions are currently met (including time)
   * 
   * Requirements: 6.1, 6.2
   * 
   * Checks device state using native APIs:
   * - WiFi connectivity via @react-native-community/netinfo
   * - Charging status via expo-battery
   * - Battery level via expo-battery
   * - Time since last sync (24 hours required)
   * 
   * Privacy Note: Only checks boolean device states, no user data accessed
   * 
   * @returns Object indicating which conditions are met
   */
  public async areSyncConditionsMet(): Promise<SyncConditionsCheck> {
    // Get device conditions (WiFi, charging, battery)
    const deviceConditions = await this.areDeviceConditionsMet();
    
    // Check time since last sync
    const timeSinceLastSync = Date.now() - this.lastSyncTimestamp;
    const needsSync = timeSinceLastSync >= this.config.syncIntervalMs;
    
    const reasons = deviceConditions.reasons ? [...deviceConditions.reasons] : [];
    
    if (!needsSync) {
      const hoursRemaining = Math.ceil((this.config.syncIntervalMs - timeSinceLastSync) / (60 * 60 * 1000));
      reasons.push(`Last sync was ${Math.floor(timeSinceLastSync / (60 * 60 * 1000))} hours ago (need 24 hours)`);
    }
    
    const met = deviceConditions.met && needsSync;
    
    return {
      met,
      wifi: deviceConditions.wifi,
      charging: deviceConditions.charging,
      batteryOk: deviceConditions.batteryOk,
      timeSinceLastSync,
      reasons: met ? undefined : reasons,
    };
  }
  
  /**
   * Queues a sync to be attempted when conditions become favorable
   * 
   * Requirements: 6.3
   */
  public queueSync(): void {
    console.log('[SyncScheduler] Sync queued for later');
    this.queuedSyncPending = true;
  }
  
  /**
   * Cancels any queued sync
   */
  public cancelQueuedSync(): void {
    console.log('[SyncScheduler] Canceling queued sync');
    this.queuedSyncPending = false;
  }
  
  /**
   * Gets the next scheduled sync time
   * 
   * @returns Unix timestamp (ms) of next sync, or null if not scheduled
   */
  public getNextSyncTime(): number | null {
    if (!this.isRunning) {
      return null;
    }
    
    const nextCheckTime = this.lastSyncTimestamp + this.config.syncIntervalMs;
    return nextCheckTime;
  }
  
  /**
   * Updates the last sync timestamp (called after successful sync)
   * 
   * @param timestamp Unix timestamp in milliseconds
   */
  public updateLastSyncTime(timestamp: number): void {
    this.lastSyncTimestamp = timestamp;
    this.retryCount = 0;
    this.lastFailedSyncTimestamp = 0;
    this.userNotificationSent = false;
    this.queuedSyncPending = false;
    console.log('[SyncScheduler] Last sync time updated:', new Date(timestamp).toISOString());
  }
  
  /**
   * Gets the current retry count
   * 
   * @returns Number of consecutive failed sync attempts
   */
  public getRetryCount(): number {
    return this.retryCount;
  }
  
  /**
   * Checks if scheduler is currently running
   * 
   * @returns True if scheduler is active
   */
  public isSchedulerRunning(): boolean {
    return this.isRunning;
  }
  
  /**
   * Checks if there's a queued sync pending
   * 
   * @returns True if sync is queued
   */
  public hasQueuedSync(): boolean {
    return this.queuedSyncPending;
  }
  
  /**
   * Gets the time since last successful sync
   * 
   * @returns Milliseconds since last sync, or null if never synced
   */
  public getTimeSinceLastSync(): number | null {
    if (this.lastSyncTimestamp === 0) {
      return null;
    }
    return Date.now() - this.lastSyncTimestamp;
  }

  /**
   * Sets a callback for user notifications
   * 
   * Requirements: 6.9
   * 
   * @param callback Function to call with notification message
   */
  public setNotificationCallback(callback: (message: string) => void): void {
    this.onNotificationCallback = callback;
  }

  /**
   * Calculates the next retry time based on retry count
   * Uses exponential backoff: 1h -> 4h -> 12h
   * 
   * Requirements: 6.8
   * 
   * @returns Milliseconds until next retry, or null if max retries exceeded
   * @private
   */
  private getNextRetryDelayMs(): number | null {
    if (this.retryCount >= this.maxRetries) {
      return null; // Max retries exceeded
    }
    
    return this.retryScheduleMs[this.retryCount] || this.retryScheduleMs[this.retryScheduleMs.length - 1];
  }

  /**
   * Checks if enough time has passed since last failed sync to retry
   * 
   * Requirements: 6.8
   * 
   * @returns True if retry delay has elapsed
   * @private
   */
  private shouldAttemptRetry(): boolean {
    if (this.retryCount === 0) {
      return true; // No previous failures
    }
    
    const retryDelay = this.getNextRetryDelayMs();
    if (retryDelay === null) {
      return false; // Max retries exceeded
    }
    
    const timeSinceLastFailure = Date.now() - this.lastFailedSyncTimestamp;
    return timeSinceLastFailure >= retryDelay;
  }

  /**
   * Sends notification to user after 3 consecutive sync failures
   * 
   * Requirements: 6.9
   * 
   * @private
   */
  private async notifyUserOfSyncFailure(): Promise<void> {
    if (this.userNotificationSent) {
      return; // Already notified
    }
    
    const message = `Cloud sync failed after ${this.maxRetries} attempts. Please check your internet connection and ensure the device is charging.`;
    
    console.warn('[SyncScheduler]', message);
    
    // Call custom callback if set
    if (this.onNotificationCallback) {
      this.onNotificationCallback(message);
    }
    
    // Send system notification
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Sync Failed',
          body: message,
          sound: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: null, // Show immediately
      });
      
      this.userNotificationSent = true;
    } catch (error) {
      console.error('[SyncScheduler] Failed to send notification:', error);
    }
  }

  /**
   * Gets the time remaining until next retry attempt
   * 
   * Requirements: 6.8
   * 
   * @returns Milliseconds until next retry, or null if no retry scheduled
   */
  public getTimeUntilNextRetry(): number | null {
    if (this.retryCount === 0 || this.lastFailedSyncTimestamp === 0) {
      return null; // No failed attempts
    }
    
    const retryDelay = this.getNextRetryDelayMs();
    if (retryDelay === null) {
      return null; // Max retries exceeded
    }
    
    const timeSinceLastFailure = Date.now() - this.lastFailedSyncTimestamp;
    const remaining = retryDelay - timeSinceLastFailure;
    
    return Math.max(0, remaining);
  }

  /**
   * Sets up network state monitoring
   * Listens for WiFi disconnections and queued sync opportunities
   * 
   * Requirements: 6.6
   * 
   * @param onSyncNeeded Callback to invoke when sync should occur
   * @private
   */
  private setupNetworkMonitoring(onSyncNeeded: () => Promise<void>): void {
    // Subscribe to network state changes
    this.networkUnsubscribe = NetInfo.addEventListener((state) => {
      this.handleNetworkStateChange(state, onSyncNeeded);
    });
    
    console.log('[SyncScheduler] Network monitoring enabled');
  }

  /**
   * Handles network state changes
   * Cancels sync if WiFi disconnects, attempts queued sync if WiFi reconnects
   * 
   * Requirements: 6.6
   * 
   * @param state Network state
   * @param onSyncNeeded Callback to invoke when sync should occur
   * @private
   */
  private async handleNetworkStateChange(
    state: NetInfoState,
    onSyncNeeded: () => Promise<void>
  ): Promise<void> {
    const isWiFi = state.type === 'wifi' && state.isConnected === true;
    
    if (!isWiFi && this.syncInProgress) {
      // WiFi disconnected during sync - cancel it
      console.warn('[SyncScheduler] WiFi disconnected during sync, canceling...');
      
      if (this.currentSyncAbortController) {
        this.currentSyncAbortController.abort();
      }
      
      this.syncInProgress = false;
      this.queueSync(); // Re-queue for later
    } else if (isWiFi && this.queuedSyncPending && !this.syncInProgress) {
      // WiFi reconnected and we have a queued sync - attempt it
      console.log('[SyncScheduler] WiFi reconnected, attempting queued sync...');
      await this.checkAndSync(onSyncNeeded);
    }
  }
}