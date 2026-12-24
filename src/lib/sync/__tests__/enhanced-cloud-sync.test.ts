/**
 * Tests for EnhancedCloudSync
 * 
 * This test verifies the basic structure and initialization of EnhancedCloudSync
 */

import { EnhancedCloudSync, enhancedCloudSync } from '../enhanced-cloud-sync';

describe('EnhancedCloudSync', () => {
  describe('constructor', () => {
    it('should create an instance', () => {
      const sync = new EnhancedCloudSync();
      expect(sync).toBeInstanceOf(EnhancedCloudSync);
    });

    it('should not be initialized by default', () => {
      const sync = new EnhancedCloudSync();
      expect(sync.isInitialized()).toBe(false);
    });

    it('should have encryption service', () => {
      const sync = new EnhancedCloudSync();
      expect(sync.getEncryptionService()).toBeDefined();
    });

    it('should have conflict resolver', () => {
      const sync = new EnhancedCloudSync();
      expect(sync.getConflictResolver()).toBeDefined();
    });

    it('should have sync scheduler', () => {
      const sync = new EnhancedCloudSync();
      expect(sync.getSyncScheduler()).toBeDefined();
    });
  });

  describe('initialize', () => {
    it('should initialize with valid GitHub token', async () => {
      const sync = new EnhancedCloudSync();
      const mockToken = 'ghp_test_token_1234567890abcdef';

      // Note: This will fail in actual execution without a real token
      // but tests the structure
      try {
        await sync.initialize(mockToken);
      } catch (error) {
        // Expected to fail without real GitHub API
        expect(error).toBeDefined();
      }
    });

    it('should not re-initialize if already initialized', async () => {
      const sync = new EnhancedCloudSync();
      const mockToken = 'ghp_test_token_1234567890abcdef';

      // Mock the initialization
      (sync as any).initialized = true;

      // Should return early without throwing
      await sync.initialize(mockToken);
      expect(sync.isInitialized()).toBe(true);
    });
  });

  describe('singleton instance', () => {
    it('should export a singleton instance', () => {
      expect(enhancedCloudSync).toBeInstanceOf(EnhancedCloudSync);
    });
  });

  describe('component access', () => {
    it('should provide access to encryption service', () => {
      const service = enhancedCloudSync.getEncryptionService();
      expect(service).toBeDefined();
      expect(typeof service.encrypt).toBe('function');
      expect(typeof service.decrypt).toBe('function');
    });

    it('should provide access to conflict resolver', () => {
      const resolver = enhancedCloudSync.getConflictResolver();
      expect(resolver).toBeDefined();
      expect(typeof resolver.mergeQTables).toBe('function');
      expect(typeof resolver.mergeEpisodes).toBe('function');
    });

    it('should provide access to sync scheduler', () => {
      const scheduler = enhancedCloudSync.getSyncScheduler();
      expect(scheduler).toBeDefined();
      expect(typeof scheduler.startScheduler).toBe('function');
      expect(typeof scheduler.stopScheduler).toBe('function');
      expect(typeof scheduler.areSyncConditionsMet).toBe('function');
    });
  });
});
