/**
 * Tests for SyncScheduler - Basic Structure (Task 10.1)
 * 
 * Tests the basic SyncScheduler class structure without complex timing logic.
 * Complex automatic sync logic is tested in sync-scheduler-task10.3.test.ts
 */

import { SyncScheduler } from '../sync-scheduler';

// Mock the dependencies
jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: {
    fetch: jest.fn(),
  },
}));

jest.mock('expo-battery', () => ({
  getBatteryStateAsync: jest.fn(),
  getBatteryLevelAsync: jest.fn(),
  BatteryState: {
    UNKNOWN: 0,
    UNPLUGGED: 1,
    CHARGING: 2,
    FULL: 3,
  },
}));

import NetInfo from '@react-native-community/netinfo';
import * as Battery from 'expo-battery';

describe('SyncScheduler - Basic Structure (Task 10.1)', () => {
  let scheduler: SyncScheduler;
  
  beforeEach(() => {
    jest.clearAllMocks();
    scheduler = new SyncScheduler();
    
    // Setup default mocks - favorable conditions
    (NetInfo.fetch as jest.Mock).mockResolvedValue({
      type: 'wifi',
      isConnected: true,
    });
    (Battery.getBatteryStateAsync as jest.Mock).mockResolvedValue(2); // CHARGING
    (Battery.getBatteryLevelAsync as jest.Mock).mockResolvedValue(0.80);
  });
  
  afterEach(() => {
    if (scheduler.isSchedulerRunning()) {
      scheduler.stopScheduler();
    }
  });
  
  describe('Constructor', () => {
    it('should create scheduler with default config', () => {
      expect(scheduler).toBeDefined();
      expect(scheduler.isSchedulerRunning()).toBe(false);
    });
    
    it('should create scheduler with custom config', () => {
      const customScheduler = new SyncScheduler({
        checkIntervalMs: 30 * 60 * 1000, // 30 minutes
        minBatteryLevel: 0.30, // 30%
      });
      
      expect(customScheduler).toBeDefined();
      expect(customScheduler.isSchedulerRunning()).toBe(false);
    });
  });
  
  describe('startScheduler() and stopScheduler()', () => {
    it('should start scheduler successfully', () => {
      const mockCallback = jest.fn().mockResolvedValue(undefined);
      
      scheduler.startScheduler(mockCallback);
      
      expect(scheduler.isSchedulerRunning()).toBe(true);
    });
    
    it('should not start if already running', () => {
      const mockCallback = jest.fn().mockResolvedValue(undefined);
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      
      scheduler.startScheduler(mockCallback);
      scheduler.startScheduler(mockCallback); // Try to start again
      
      expect(scheduler.isSchedulerRunning()).toBe(true);
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('already running')
      );
      
      consoleSpy.mockRestore();
    });
    
    it('should stop scheduler successfully', () => {
      const mockCallback = jest.fn().mockResolvedValue(undefined);
      
      scheduler.startScheduler(mockCallback);
      expect(scheduler.isSchedulerRunning()).toBe(true);
      
      scheduler.stopScheduler();
      expect(scheduler.isSchedulerRunning()).toBe(false);
    });
    
    it('should handle stop when not running', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      
      scheduler.stopScheduler();
      
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('not running')
      );
      
      consoleSpy.mockRestore();
    });
  });
  
  describe('queueSync() and cancelQueuedSync()', () => {
    it('should queue sync', () => {
      expect(scheduler.hasQueuedSync()).toBe(false);
      
      scheduler.queueSync();
      
      expect(scheduler.hasQueuedSync()).toBe(true);
    });
    
    it('should cancel queued sync', () => {
      scheduler.queueSync();
      expect(scheduler.hasQueuedSync()).toBe(true);
      
      scheduler.cancelQueuedSync();
      expect(scheduler.hasQueuedSync()).toBe(false);
    });
  });
  
  describe('getNextSyncTime()', () => {
    it('should return null when scheduler not running', () => {
      expect(scheduler.getNextSyncTime()).toBeNull();
    });
    
    it('should return next sync time when running', () => {
      const mockCallback = jest.fn().mockResolvedValue(undefined);
      const now = Date.now();
      
      scheduler.updateLastSyncTime(now);
      scheduler.startScheduler(mockCallback);
      
      const nextTime = scheduler.getNextSyncTime();
      expect(nextTime).not.toBeNull();
      expect(nextTime).toBeGreaterThan(now);
    });
  });
  
  describe('updateLastSyncTime()', () => {
    it('should update last sync timestamp', () => {
      const timestamp = Date.now();
      
      scheduler.updateLastSyncTime(timestamp);
      
      const timeSince = scheduler.getTimeSinceLastSync();
      expect(timeSince).not.toBeNull();
      expect(timeSince).toBeGreaterThanOrEqual(0);
    });
    
    it('should reset retry count on successful sync', () => {
      scheduler.updateLastSyncTime(Date.now());
      
      expect(scheduler.getRetryCount()).toBe(0);
    });
    
    it('should clear queued sync flag', () => {
      scheduler.queueSync();
      expect(scheduler.hasQueuedSync()).toBe(true);
      
      scheduler.updateLastSyncTime(Date.now());
      expect(scheduler.hasQueuedSync()).toBe(false);
    });
  });
  
  describe('getTimeSinceLastSync()', () => {
    it('should return null if never synced', () => {
      expect(scheduler.getTimeSinceLastSync()).toBeNull();
    });
    
    it('should return time since last sync', () => {
      const timestamp = Date.now() - 1000; // 1 second ago
      scheduler.updateLastSyncTime(timestamp);
      
      const timeSince = scheduler.getTimeSinceLastSync();
      expect(timeSince).not.toBeNull();
      expect(timeSince).toBeGreaterThanOrEqual(1000);
    });
  });
  
  describe('areSyncConditionsMet()', () => {
    it('should return conditions check object', async () => {
      const conditions = await scheduler.areSyncConditionsMet();
      
      expect(conditions).toHaveProperty('met');
      expect(conditions).toHaveProperty('wifi');
      expect(conditions).toHaveProperty('charging');
      expect(conditions).toHaveProperty('batteryOk');
      expect(conditions).toHaveProperty('timeSinceLastSync');
    });
    
    it('should include reasons when conditions not met', async () => {
      const conditions = await scheduler.areSyncConditionsMet();
      
      if (!conditions.met) {
        expect(conditions.reasons).toBeDefined();
        expect(Array.isArray(conditions.reasons)).toBe(true);
        expect(conditions.reasons!.length).toBeGreaterThan(0);
      }
    });
    
    it('should detect WiFi connectivity', async () => {
      // Test WiFi connected
      (NetInfo.fetch as jest.Mock).mockResolvedValue({
        type: 'wifi',
        isConnected: true,
      });
      
      const conditions = await scheduler.areSyncConditionsMet();
      expect(conditions.wifi).toBe(true);
      
      // Test WiFi not connected
      (NetInfo.fetch as jest.Mock).mockResolvedValue({
        type: 'cellular',
        isConnected: true,
      });
      
      const conditions2 = await scheduler.areSyncConditionsMet();
      expect(conditions2.wifi).toBe(false);
    });
    
    it('should detect charging status', async () => {
      // Test charging
      (Battery.getBatteryStateAsync as jest.Mock).mockResolvedValue(2); // CHARGING
      
      const conditions = await scheduler.areSyncConditionsMet();
      expect(conditions.charging).toBe(true);
      
      // Test not charging
      (Battery.getBatteryStateAsync as jest.Mock).mockResolvedValue(1); // UNPLUGGED
      
      const conditions2 = await scheduler.areSyncConditionsMet();
      expect(conditions2.charging).toBe(false);
    });
    
    it('should detect battery level', async () => {
      // Test sufficient battery (80%)
      (Battery.getBatteryLevelAsync as jest.Mock).mockResolvedValue(0.80);
      
      const conditions = await scheduler.areSyncConditionsMet();
      expect(conditions.batteryOk).toBe(true);
      
      // Test low battery (15%)
      (Battery.getBatteryLevelAsync as jest.Mock).mockResolvedValue(0.15);
      
      const conditions2 = await scheduler.areSyncConditionsMet();
      expect(conditions2.batteryOk).toBe(false);
    });
  });
  
  describe('getRetryCount()', () => {
    it('should start at 0', () => {
      expect(scheduler.getRetryCount()).toBe(0);
    });
  });
});
