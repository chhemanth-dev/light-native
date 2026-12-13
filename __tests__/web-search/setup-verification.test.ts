/**
 * Setup Verification Test
 * 
 * This test verifies that the testing infrastructure is properly configured.
 */

import * as fc from 'fast-check';

describe('Testing Infrastructure Setup', () => {
  describe('Jest Configuration', () => {
    test('should run basic test', () => {
      expect(true).toBe(true);
    });

    test('should handle async operations', async () => {
      const result = await Promise.resolve(42);
      expect(result).toBe(42);
    });
  });

  describe('Fast-Check Integration', () => {
    test('should run property-based tests', () => {
      fc.assert(
        fc.property(fc.integer(), (n) => {
          return n + 0 === n;
        })
      );
    });

    test('should generate random test data', () => {
      fc.assert(
        fc.property(fc.array(fc.string()), (arr) => {
          return Array.isArray(arr);
        })
      );
    });

    test('should handle optional values', () => {
      fc.assert(
        fc.property(fc.option(fc.string(), { nil: undefined }), (str) => {
          return str === undefined || typeof str === 'string';
        })
      );
    });
  });

  describe('TypeScript Support', () => {
    interface TestInterface {
      id: number;
      name: string;
      optional?: string;
    }

    test('should compile TypeScript interfaces', () => {
      const obj: TestInterface = {
        id: 1,
        name: 'test',
      };
      expect(obj.id).toBe(1);
      expect(obj.optional).toBeUndefined();
    });

    test('should support optional chaining', () => {
      const obj: TestInterface | undefined = undefined;
      const result = obj?.name ?? 'default';
      expect(result).toBe('default');
    });
  });
});
