/**
 * Tests for EncryptionService
 * 
 * These tests verify the basic structure and key derivation functionality
 * of the EncryptionService class.
 */

import { EncryptionService } from '../encryption-service';

describe('EncryptionService', () => {
  let service: EncryptionService;

  beforeEach(() => {
    service = new EncryptionService();
  });

  describe('deriveKey', () => {
    it('should derive a key from a GitHub token', async () => {
      const token = 'ghp_test_token_1234567890';
      
      const result = await service.deriveKey(token);
      
      expect(result).toBeDefined();
      expect(result.key).toBeDefined();
      expect(result.salt).toBeDefined();
      expect(typeof result.key).toBe('string');
      expect(typeof result.salt).toBe('string');
    });

    it('should generate different keys for different tokens', async () => {
      const token1 = 'ghp_test_token_1111111111';
      const token2 = 'ghp_test_token_2222222222';
      
      const result1 = await service.deriveKey(token1);
      const result2 = await service.deriveKey(token2);
      
      expect(result1.key).not.toBe(result2.key);
    });

    it('should use the same salt if provided', async () => {
      const token = 'ghp_test_token_1234567890';
      
      const result1 = await service.deriveKey(token);
      const result2 = await service.deriveKey(token, result1.salt);
      
      expect(result2.salt).toBe(result1.salt);
      expect(result2.key).toBe(result1.key);
    });

    it('should throw error for empty token', async () => {
      await expect(service.deriveKey('')).rejects.toThrow('GitHub token is required');
    });

    it('should derive deterministic key with same token and salt', async () => {
      const token = 'ghp_test_token_1234567890';
      
      // First derive a key to get a valid salt
      const firstResult = await service.deriveKey(token);
      const salt = firstResult.salt; // Use the salt from first derivation
      
      // Now derive again with the same salt
      const result1 = await service.deriveKey(token, salt);
      const result2 = await service.deriveKey(token, salt);
      
      expect(result1.key).toBe(result2.key);
      expect(result1.salt).toBe(result2.salt);
      expect(result1.salt).toBe(salt);
    });
  });

  describe('calculateChecksum', () => {
    it('should calculate SHA-256 checksum', async () => {
      const plaintext = 'test data for checksum';
      
      const checksum = await service.calculateChecksum(plaintext);
      
      expect(checksum).toBeDefined();
      expect(typeof checksum).toBe('string');
      expect(checksum.length).toBeGreaterThan(0);
    });

    it('should produce same checksum for same input', async () => {
      const plaintext = 'test data for checksum';
      
      const checksum1 = await service.calculateChecksum(plaintext);
      const checksum2 = await service.calculateChecksum(plaintext);
      
      expect(checksum1).toBe(checksum2);
    });

    it('should produce different checksums for different inputs', async () => {
      const plaintext1 = 'test data 1';
      const plaintext2 = 'test data 2';
      
      const checksum1 = await service.calculateChecksum(plaintext1);
      const checksum2 = await service.calculateChecksum(plaintext2);
      
      expect(checksum1).not.toBe(checksum2);
    });
  });

  describe('singleton instance', () => {
    it('should export a singleton instance', async () => {
      const { encryptionService } = await import('../encryption-service');
      
      expect(encryptionService).toBeDefined();
      expect(encryptionService).toBeInstanceOf(EncryptionService);
    });
  });
});
