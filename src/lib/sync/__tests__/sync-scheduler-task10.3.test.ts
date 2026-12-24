/**
 * Focused tests for SyncScheduler Task 10.3 implementation
 * Tests the automatic sync logic enhancements
 */

import { SyncScheduler } from '../sync-scheduler';

// Mock the dependencies
jest.mock('@react-native-community/netinfo');
jest.mock('expo-battery');

import NetInfo from '@react-native-community/netinfo';
import * as Battery from 'expo-battery';

describe('SyncScheduler Task 10.3 - Automatic Sync Logic', () => {
  let scheduler: SyncScheduler;

  beforeEach(() => {
    jest.clearAllMocks();
    
    scheduler = new SyncScheduler({
      syncIntervalMs: 24 * 60 * 60 * 1000, // 24 hours
      minBatteryLevel: 0.20,
    });
  });

  describe('Requirement 6.2: Check if 24 hours since last sync', () => {
    it('should identify when 24 hours have elapsed', async () => {
      // Set last sync to 25 hours ago
      const twentyFiveHoursAgo = Date.now() - (25 * 60 * 60 * 1000);
      scheduler.updateLastSyncTime(twentyFiveHoursAgo);

      // Mock favorable conditions
      (NetInfo.fetch as jest.Mock).mockResolvedValue({
        type: 'wifi',
        isConnected: true,
      });
      (Battery.getBatteryStateAsync as jest.Mock).mockResolvedValue(2); // CHARGING
      (Battery.getBatteryLevelAsync as jest.Mock).mockResolvedValue(0.80);

      const conditions = await scheduler.areSyncConditionsMet();

      expect(conditions.met).toBe(true);
      expect(conditions.wifi).toBe(true);
      expect(conditions.charging).toBe(true);
      expect(conditions.batteryOk).toBe(true);
      expect(conditions.timeSinceLastSync).toBeGreaterThan(24 * 60 * 60 * 1000);
    });

    it('should identify when 24 hours have NOT elapsed', async () => {
      // Set last sync to 10 hours ago
      const tenHoursAgo = Date.now() - (10 * 60 * 60 * 1000);
      scheduler.updateLastSyncTime(tenHoursAgo);

      // Mock favorable conditions
      (NetInfo.fetch as jest.Mock).mockResolvedValue({
        type: 'wifi',
        isConnected: true,
      });
      (Battery.getBatteryStateAsync as jest.Mock).mockResolvedValue(2); // CHARGING
      (Battery.getBatteryLevelAsync as jest.Mock).mockResolvedValue(0.80);

      const conditions = await scheduler.areSyncConditionsMet();

      expect(conditions.met).toBe(false);
      expect(conditions.reasons?.[0]).toContain('hours ago (need 24 hours)');
    });
  });

  describe('Requirement 6.3: Queue sync if conditions not met', () => {
    it('should allow queuing a sync', () => {
      expect(scheduler.hasQueuedSync()).toBe(false);
      
      scheduler.queueSync();
      
      expect(scheduler.hasQueuedSync()).toBe(true);
    });

    it('should clear queued sync when updateLastSyncTime is called', () => {
      scheduler.queueSync();
      expect(scheduler.hasQueuedSync()).toBe(true);
      
      scheduler.updateLastSyncTime(Date.now());
      
      expect(scheduler.hasQueuedSync()).toBe(false);
    });

    it('should track when device conditions are not met', async () => {
      // Set last sync to 25 hours ago (time is OK)
      const twentyFiveHoursAgo = Date.now() - (25 * 60 * 60 * 1000);
      scheduler.updateLastSyncTime(twentyFiveHoursAgo);

      // Mock unfavorable conditions (no WiFi)
      (NetInfo.fetch as jest.Mock).mockResolvedValue({
        type: 'cellular',
        isConnected: true,
      });
      (Battery.getBatteryStateAsync as jest.Mock).mockResolvedValue(2); // CHARGING
      (Battery.getBatteryLevelAsync as jest.Mock).mockResolvedValue(0.80);

      const conditions = await scheduler.areSyncConditionsMet();

      expect(conditions.met).toBe(false);
      expect(conditions.wifi).toBe(false);
      expect(conditions.reasons).toContain('WiFi not connected');
    });

    it('should track when device is not charging', async () => {
      // Set last sync to 25 hours ago (time is OK)
      const twentyFiveHoursAgo = Date.now() - (25 * 60 * 60 * 1000);
      scheduler.updateLastSyncTime(twentyFiveHoursAgo);

      // Mock unfavorable conditions (not charging)
      (NetInfo.fetch as jest.Mock).mockResolvedValue({
        type: 'wifi',
        isConnected: true,
      });
      (Battery.getBatteryStateAsync as jest.Mock).mockResolvedValue(1); // UNPLUGGED
      (Battery.getBatteryLevelAsync as jest.Mock).mockResolvedValue(0.80);

      const conditions = await scheduler.areSyncConditionsMet();

      expect(conditions.met).toBe(false);
      expect(conditions.charging).toBe(false);
      expect(conditions.reasons).toContain('Device not charging');
    });

    it('should track when battery is too low', async () => {
      // Set last sync to 25 hours ago (time is OK)
      const twentyFiveHoursAgo = Date.now() - (25 * 60 * 60 * 1000);
      scheduler.updateLastSyncTime(twentyFiveHoursAgo);

      // Mock unfavorable conditions (low battery)
      (NetInfo.fetch as jest.Mock).mockResolvedValue({
        type: 'wifi',
        isConnected: true,
      });
      (Battery.getBatteryStateAsync as jest.Mock).mockResolvedValue(2); // CHARGING
      (Battery.getBatteryLevelAsync as jest.Mock).mockResolvedValue(0.15); // 15% < 20%

      const conditions = await scheduler.areSyncConditionsMet();

      expect(conditions.met).toBe(false);
      expect(conditions.batteryOk).toBe(false);
      expect(conditions.reasons?.[0]).toContain('Battery level (15%) below 20%');
    });
  });

  describe('Requirement 6.3: Attempt sync when conditions become favorable', () => {
    it('should allow checking if sync is queued', () => {
      expect(scheduler.hasQueuedSync()).toBe(false);
      
      scheduler.queueSync();
      
      expect(scheduler.hasQueuedSync()).toBe(true);
    });

    it('should provide method to check current device conditions', async () => {
      // Mock favorable conditions
      (NetInfo.fetch as jest.Mock).mockResolvedValue({
        type: 'wifi',
        isConnected: true,
      });
      (Battery.getBatteryStateAsync as jest.Mock).mockResolvedValue(2); // CHARGING
      (Battery.getBatteryLevelAsync as jest.Mock).mockResolvedValue(0.80);

      const conditions = await scheduler.areSyncConditionsMet();

      // These checks confirm conditions can be tested
      expect(conditions.wifi).toBe(true);
      expect(conditions.charging).toBe(true);
      expect(conditions.batteryOk).toBe(true);
    });

    it('should provide time since last sync for decision making', () => {
      const oneHourAgo = Date.now() - (60 * 60 * 1000);
      scheduler.updateLastSyncTime(oneHourAgo);

      const timeSince = scheduler.getTimeSinceLastSync();

      expect(timeSince).toBeGreaterThan(59 * 60 * 1000); // At least 59 minutes
      expect(timeSince).toBeLessThan(61 * 60 * 1000); // Less than 61 minutes
    });
  });

  describe('State Tracking', () => {
    it('should properly track last sync timestamp', () => {
      const timestamp = Date.now() - (5 * 60 * 60 * 1000); // 5 hours ago
      
      scheduler.updateLastSyncTime(timestamp);
      
      const timeSince = scheduler.getTimeSinceLastSync();
      expect(timeSince).toBeGreaterThan(4.9 * 60 * 60 * 1000); // ~5 hours
      expect(timeSince).toBeLessThan(5.1 * 60 * 60 * 1000);
    });

    it('should return null for time since last sync when never synced', () => {
      // Don't set any last sync time
      const timeSince = scheduler.getTimeSinceLastSync();
      
      expect(timeSince).toBeNull();
    });

    it('should track queued sync state', () => {
      expect(scheduler.hasQueuedSync()).toBe(false);
      
      scheduler.queueSync();
      expect(scheduler.hasQueuedSync()).toBe(true);
      
      scheduler.cancelQueuedSync();
      expect(scheduler.hasQueuedSync()).toBe(false);
    });

    it('should clear queued sync after updateLastSyncTime', () => {
      scheduler.queueSync();
      expect(scheduler.hasQueuedSync()).toBe(true);
      
      scheduler.updateLastSyncTime(Date.now());
      
      expect(scheduler.hasQueuedSync()).toBe(false);
    });
  });

  describe('Integration: Complete Sync Flow', () => {
    it('should correctly determine sync needed with all conditions met', async () => {
      // 25 hours since last sync
      const twentyFiveHoursAgo = Date.now() - (25 * 60 * 60 * 1000);
      scheduler.updateLastSyncTime(twentyFiveHoursAgo);

      // All conditions favorable
      (NetInfo.fetch as jest.Mock).mockResolvedValue({
        type: 'wifi',
        isConnected: true,
      });
      (Battery.getBatteryStateAsync as jest.Mock).mockResolvedValue(2); // CHARGING
      (Battery.getBatteryLevelAsync as jest.Mock).mockResolvedValue(0.80);

      const conditions = await scheduler.areSyncConditionsMet();

      // Should be ready to sync
      expect(conditions.met).toBe(true);
      expect(conditions.reasons).toBeUndefined();
    });

    it('should correctly identify all blocking reasons', async () => {
      // Less than 24 hours since last sync
      const tenHoursAgo = Date.now() - (10 * 60 * 60 * 1000);
      scheduler.updateLastSyncTime(tenHoursAgo);

      // All conditions unfavorable
      (NetInfo.fetch as jest.Mock).mockResolvedValue({
        type: 'cellular',
        isConnected: true,
      });
      (Battery.getBatteryStateAsync as jest.Mock).mockResolvedValue(1); // UNPLUGGED
      (Battery.getBatteryLevelAsync as jest.Mock).mockResolvedValue(0.15); // 15%

      const conditions = await scheduler.areSyncConditionsMet();

      // Should not be ready to sync
      expect(conditions.met).toBe(false);
      expect(conditions.reasons).toHaveLength(4); // WiFi, charging, battery, time
      expect(conditions.reasons).toContain('WiFi not connected');
      expect(conditions.reasons).toContain('Device not charging');
      expect(conditions.reasons?.[2]).toContain('Battery level');
      expect(conditions.reasons?.[3]).toContain('hours ago');
    });
  });
});
