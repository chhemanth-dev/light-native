/**
 * Comprehensive Tests for EncryptionService
 * 
 * Tests AES-256-GCM encryption/decryption with compression and integrity checks.
 * 
 * **Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.10, 4.11, 4.12**
 */

import { EncryptionService, EncryptionResult, DecryptionInput } from '../encryption-service';

// Mock expo-crypto for testing
jest.mock('expo-crypto', () => ({
  getRandomBytesAsync: jest.fn((length: number) => {
    return Promise.resolve(new Uint8Array(length).map(() => Math.floor(Math.random() * 256)));
  }),
  digestStringAsync: jest.fn((algorithm: any, data: string, options: any) => {
    // Simple mock hash - in real tests, use actual crypto
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      hash = ((hash << 5) - hash) + data.charCodeAt(i);
      hash = hash & hash;
    }
    const hexHash = Math.abs(hash).toString(16).padStart(64, '0');
    return Promise.resolve(hexHash);
  }),
  CryptoDigestAlgorithm: {
    SHA256: 'SHA256',
  },
  CryptoEncoding: {
    HEX: 'hex',
  },
}));

// Mock Web Crypto API if not available
if (typeof crypto === 'undefined' || !crypto.subtle) {
  global.crypto = {
    subtle: {
      importKey: jest.fn(),
      encrypt: jest.fn(),
      decrypt: jest.fn(),
    },
  } as any;
}

describe('EncryptionService - Encryption & Decryption', () => {
  let service: EncryptionService;
  const testToken = 'ghp_test_token_1234567890abcdefghijklmnopqrstuvwxyz';
  const testData = JSON.stringify({
    qTable: {
      'morning_home_high': {
        'music': { qValue: 0.85, visitCount: 42 },
        'email': { qValue: 0.62, visitCount: 18 },
      },
      'evening_work_low': {
        'call': { qValue: 0.73, visitCount: 31 },
        'navigate': { qValue: 0.91, visitCount: 55 },
      },
    },
    metadata: {
      totalUpdates: 146,
      lastModified: Date.now(),
    },
  });

  beforeEach(() => {
    service = new EncryptionService();
    jest.clearAllMocks();
  });

  describe('encrypt method', () => {
    it('should encrypt plaintext and return all required components', async () => {
      const result = await service.encrypt(testData, testToken);

      expect(result).toBeDefined();
      expect(result.encryptedData).toBeDefined();
      expect(typeof result.encryptedData).toBe('string');
      expect(result.iv).toBeDefined();
      expect(typeof result.iv).toBe('string');
      expect(result.authTag).toBeDefined();
      expect(typeof result.authTag).toBe('string');
      expect(result.checksum).toBeDefined();
      expect(typeof result.checksum).toBe('string');
      expect(result.salt).toBeDefined();
      expect(typeof result.salt).toBe('string');
    });

    it('should generate different IVs for each encryption', async () => {
      const result1 = await service.encrypt(testData, testToken);
      const result2 = await service.encrypt(testData, testToken);

      expect(result1.iv).not.toBe(result2.iv);
      expect(result1.salt).not.toBe(result2.salt);
    });

    it('should compress data before encrypting', async () => {
      const compressSpy = jest.spyOn(service, 'compress');
      
      await service.encrypt(testData, testToken);

      expect(compressSpy).toHaveBeenCalledWith(testData);
    });

    it('should calculate checksum of original plaintext', async () => {
      const checksumSpy = jest.spyOn(service, 'calculateChecksum');
      
      const result = await service.encrypt(testData, testToken);

      expect(checksumSpy).toHaveBeenCalledWith(testData);
      expect(result.checksum).toBeDefined();
      expect(result.checksum.length).toBeGreaterThan(0);
    });

    it('should throw error for invalid token', async () => {
      await expect(service.encrypt(testData, '')).rejects.toThrow(
        'GitHub token is required'
      );
    });
  });

  describe('decrypt method', () => {
    let encryptedData: EncryptionResult;

    beforeEach(async () => {
      encryptedData = await service.encrypt(testData, testToken);
    });

    it('should decrypt encrypted data back to original plaintext', async () => {
      const decrypted = await service.decrypt(encryptedData, testToken);

      expect(decrypted).toBe(testData);
    });

    it('should verify authentication tag during decryption', async () => {
      // Tamper with auth tag
      const tamperedData: DecryptionInput = {
        ...encryptedData,
        authTag: 'AAAAAAAAAAAAAAAAAAAAAA==', // Invalid auth tag
      };

      await expect(service.decrypt(tamperedData, testToken)).rejects.toThrow(
        'Authentication tag verification failed'
      );
    });

    it('should verify checksum after decompression', async () => {
      // Tamper with checksum
      const tamperedData: DecryptionInput = {
        ...encryptedData,
        checksum: 'invalid_checksum_123456789',
      };

      await expect(service.decrypt(tamperedData, testToken)).rejects.toThrow(
        'Checksum mismatch'
      );
    });

    it('should fail with wrong decryption token', async () => {
      const wrongToken = 'ghp_wrong_token_xyz';

      await expect(service.decrypt(encryptedData, wrongToken)).rejects.toThrow();
    });

    it('should decompress data after decryption', async () => {
      const decompressSpy = jest.spyOn(service, 'decompress');
      
      await service.decrypt(encryptedData, testToken);

      expect(decompressSpy).toHaveBeenCalled();
    });
  });

  describe('full encryption-decryption round-trip', () => {
    it('should preserve data integrity through full cycle', async () => {
      // Encrypt
      const encrypted = await service.encrypt(testData, testToken);

      // Decrypt
      const decrypted = await service.decrypt(encrypted, testToken);

      // Verify data matches exactly
      expect(decrypted).toBe(testData);
      
      // Verify parsed JSON structure
      const originalObj = JSON.parse(testData);
      const decryptedObj = JSON.parse(decrypted);
      expect(decryptedObj).toEqual(originalObj);
    });

    it('should handle large Q-table data (1000+ entries)', async () => {
      // Generate large Q-table
      const largeQTable: any = {};
      for (let i = 0; i < 1000; i++) {
        largeQTable[`state_${i}`] = {
          [`action_${i % 10}`]: {
            qValue: Math.random() * 2 - 1,
            visitCount: Math.floor(Math.random() * 100),
          },
        };
      }
      
      const largeData = JSON.stringify({ qTable: largeQTable });
      const originalSize = largeData.length;

      console.log(`Testing with ${originalSize} bytes of data`);

      // Encrypt
      const encrypted = await service.encrypt(largeData, testToken);
      
      // Decrypt
      const decrypted = await service.decrypt(encrypted, testToken);

      // Verify
      expect(decrypted).toBe(largeData);
      expect(decrypted.length).toBe(originalSize);
    });

    it('should handle special characters and unicode', async () => {
      const specialData = JSON.stringify({
        message: 'Hello ??! ??',
        symbols: '!@#$%^&*()[]{}|\\/<>?',
        newlines: 'Line 1\nLine 2\r\nLine 3',
        quotes: '"double" and \'single\' quotes',
      });

      const encrypted = await service.encrypt(specialData, testToken);
      const decrypted = await service.decrypt(encrypted, testToken);

      expect(decrypted).toBe(specialData);
    });

    it('should handle empty strings', async () => {
      const emptyData = '';

      const encrypted = await service.encrypt(emptyData, testToken);
      const decrypted = await service.decrypt(encrypted, testToken);

      expect(decrypted).toBe(emptyData);
    });

    it('should handle very small data (< 100 bytes)', async () => {
      const smallData = JSON.stringify({ test: 'data' });

      const encrypted = await service.encrypt(smallData, testToken);
      const decrypted = await service.decrypt(encrypted, testToken);

      expect(decrypted).toBe(smallData);
    });
  });

  describe('performance requirements', () => {
    it('should encrypt and decrypt within acceptable time (< 5s for 10K entries)', async () => {
      // Generate 10K entry Q-table
      const qTable: any = {};
      for (let i = 0; i < 10000; i++) {
        qTable[`state_${i % 1000}`] = {
          [`action_${i % 20}`]: {
            qValue: Math.random() * 2 - 1,
            visitCount: Math.floor(Math.random() * 100),
          },
        };
      }
      
      const largeData = JSON.stringify({ qTable });

      // Measure encryption time
      const encryptStart = Date.now();
      const encrypted = await service.encrypt(largeData, testToken);
      const encryptTime = Date.now() - encryptStart;

      // Measure decryption time
      const decryptStart = Date.now();
      const decrypted = await service.decrypt(encrypted, testToken);
      const decryptTime = Date.now() - decryptStart;

      const totalTime = encryptTime + decryptTime;

      console.log(`Encryption time: ${encryptTime}ms`);
      console.log(`Decryption time: ${decryptTime}ms`);
      console.log(`Total time: ${totalTime}ms`);

      // Requirement 4.11, 4.12: < 5s for 10K entries
      expect(totalTime).toBeLessThan(5000);
      
      // Verify data integrity
      expect(decrypted).toBe(largeData);
    });
  });

  describe('security requirements', () => {
    it('should use 256-bit encryption key', async () => {
      const { key } = await service.deriveKey(testToken);
      const keyBytes = Buffer.from(key, 'base64');
      
      expect(keyBytes.length).toBe(32); // 256 bits = 32 bytes
    });

    it('should use 96-bit IV', async () => {
      const encrypted = await service.encrypt(testData, testToken);
      const ivBytes = Buffer.from(encrypted.iv, 'base64');
      
      expect(ivBytes.length).toBe(12); // 96 bits = 12 bytes
    });

    it('should use 128-bit authentication tag', async () => {
      const encrypted = await service.encrypt(testData, testToken);
      const authTagBytes = Buffer.from(encrypted.authTag, 'base64');
      
      expect(authTagBytes.length).toBe(16); // 128 bits = 16 bytes
    });

    it('should detect tampering of encrypted data', async () => {
      const encrypted = await service.encrypt(testData, testToken);
      
      // Tamper with encrypted data
      const encryptedBytes = Buffer.from(encrypted.encryptedData, 'base64');
      encryptedBytes[0] = encryptedBytes[0] ^ 0xFF; // Flip bits
      const tamperedData: DecryptionInput = {
        ...encrypted,
        encryptedData: encryptedBytes.toString('base64'),
      };

      await expect(service.decrypt(tamperedData, testToken)).rejects.toThrow();
    });
  });

  describe('error handling', () => {
    it('should handle encryption failure gracefully', async () => {
      // Simulate crypto failure by mocking
      const originalEncrypt = crypto.subtle.encrypt;
      crypto.subtle.encrypt = jest.fn().mockRejectedValue(new Error('Crypto error'));

      await expect(service.encrypt(testData, testToken)).rejects.toThrow(
        'Failed to encrypt data'
      );

      // Restore
      crypto.subtle.encrypt = originalEncrypt;
    });

    it('should handle decryption failure gracefully', async () => {
      const encrypted = await service.encrypt(testData, testToken);
      
      // Simulate crypto failure
      const originalDecrypt = crypto.subtle.decrypt;
      crypto.subtle.decrypt = jest.fn().mockRejectedValue(new Error('Crypto error'));

      await expect(service.decrypt(encrypted, testToken)).rejects.toThrow();

      // Restore
      crypto.subtle.decrypt = originalDecrypt;
    });

    it('should handle corrupted compressed data', async () => {
      const encrypted = await service.encrypt(testData, testToken);
      
      // Create corrupted data that will fail decompression
      const corruptedData: DecryptionInput = {
        ...encrypted,
        encryptedData: Buffer.from('corrupted_data').toString('base64'),
      };

      await expect(service.decrypt(corruptedData, testToken)).rejects.toThrow();
    });
  });
});