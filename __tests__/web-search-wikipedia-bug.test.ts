/**
 * Bug Condition Exploration Test - Wikipedia Partial Array Response
 * 
 * Task 1.2: Test Wikipedia partial array response
 * 
 * **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
 * 
 * This test verifies that the Wikipedia search crashes when receiving an incomplete
 * array response (only 3 elements instead of the required 4-element array format).
 * 
 * Wikipedia API expected format: [query, titles[], descriptions[], urls[]]
 * Bug condition: API returns [query, titles[], descriptions[]] (missing urls[])
 * 
 * **Expected behavior on UNFIXED code**: Test FAILS with crash/TypeError
 * **Expected behavior on FIXED code**: Test PASSES with graceful handling
 */

import { LightWebSearchEngine, SearchResult } from '../src/lib/light-web-search-engine';

describe('Bug Condition Exploration - Wikipedia Partial Array Response', () => {
  let engine: LightWebSearchEngine;
  let originalFetch: typeof global.fetch;

  beforeEach(() => {
    engine = new LightWebSearchEngine();
    originalFetch = global.fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  /**
   * Test 1.2: Wikipedia returns partial array (3 elements instead of 4)
   * 
   * Bug Condition: Wikipedia API returns incomplete response array
   * Expected format: [query, titles[], descriptions[], urls[]]
   * Actual format: [query, titles[], descriptions[]] (missing urls)
   * 
   * This simulates real-world scenarios where:
   * - API response is truncated
   * - Network issues cause partial data delivery
   * - API version changes remove array elements
   * 
   * Expected behavior:
   * - UNFIXED code: Crashes with TypeError when accessing data[3]
   * - FIXED code: Validates array length and element existence, returns empty array gracefully
   */
  test('Wikipedia partial array response (3 elements) should not crash', async () => {
    console.log('\n🧪 Test 1.2: Wikipedia Partial Array Response (3 elements)');
    console.log('Expected: Should NOT crash when Wikipedia returns incomplete array');
    
    // Mock Wikipedia API to return only 3 elements instead of 4
    // Missing the urls array (data[3])
    const partialResponse = [
      'test query',                    // data[0] - query string
      ['Article 1', 'Article 2'],      // data[1] - titles array
      ['Description 1', 'Description 2'], // data[2] - descriptions array
      // data[3] - urls array is MISSING (bug condition)
    ];

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => partialResponse,
    });

    // Execute Wikipedia search
    // On UNFIXED code: This will crash when trying to access data[3]
    // On FIXED code: Should validate array length and handle gracefully
    const results = await (engine as any).searchWikipedia('test query');

    // Expected behavior after fix: Should return empty array when validation fails
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0); // No results because validation should fail on incomplete array
    
    console.log('✅ PASS: Handled partial Wikipedia array gracefully');
    console.log(`   Results: ${results.length} items (expected: 0 due to incomplete array)`);
  });

  /**
   * Test 1.2b: Wikipedia returns partial array with 2 elements
   * 
   * Even more incomplete response - missing both descriptions and urls
   */
  test('Wikipedia partial array response (2 elements) should not crash', async () => {
    console.log('\n🧪 Test 1.2b: Wikipedia Partial Array Response (2 elements)');
    
    const partialResponse = [
      'test query',                    // data[0] - query string
      ['Article 1', 'Article 2'],      // data[1] - titles array
      // data[2] and data[3] are MISSING
    ];

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => partialResponse,
    });

    const results = await (engine as any).searchWikipedia('test query');

    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0);
    
    console.log('✅ PASS: Handled 2-element Wikipedia array gracefully');
  });

  /**
   * Test 1.2c: Wikipedia returns partial array where elements are not arrays
   * 
   * Bug condition: data[1], data[2], data[3] should be arrays but are undefined/null/strings
   */
  test('Wikipedia response with non-array elements should not crash', async () => {
    console.log('\n🧪 Test 1.2c: Wikipedia Response with Non-Array Elements');
    
    const malformedResponse = [
      'test query',                    // data[0] - query string
      'not an array',                  // data[1] - should be array but is string (bug condition)
      null,                            // data[2] - should be array but is null
      undefined,                       // data[3] - should be array but is undefined
    ];

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => malformedResponse,
    });

    // On UNFIXED code: This will crash when trying to iterate over non-array values
    // On FIXED code: Should validate that data[1], data[2], data[3] are arrays
    const results = await (engine as any).searchWikipedia('test query');

    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0); // Should return empty array due to validation failure
    
    console.log('✅ PASS: Handled non-array elements gracefully');
  });

  /**
   * Test 1.2d: Wikipedia returns empty array elements
   * 
   * Valid array structure but all sub-arrays are empty
   * This should be handled gracefully (not a bug condition, just no results)
   */
  test('Wikipedia response with empty array elements should not crash', async () => {
    console.log('\n🧪 Test 1.2d: Wikipedia Response with Empty Arrays');
    
    const emptyArrayResponse = [
      'test query',                    // data[0] - query string
      [],                              // data[1] - empty titles array
      [],                              // data[2] - empty descriptions array
      [],                              // data[3] - empty urls array
    ];

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => emptyArrayResponse,
    });

    const results = await (engine as any).searchWikipedia('test query');

    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0); // No results because arrays are empty
    
    console.log('✅ PASS: Handled empty Wikipedia arrays gracefully');
  });

  /**
   * Test 1.2e: Wikipedia returns mismatched array lengths
   * 
   * Bug condition: Arrays have different lengths which could cause index out of bounds
   * Expected: Use Math.min to safely iterate only over available indices
   */
  test('Wikipedia response with mismatched array lengths should not crash', async () => {
    console.log('\n🧪 Test 1.2e: Wikipedia Response with Mismatched Array Lengths');
    
    const mismatchedResponse = [
      'test query',
      ['Article 1', 'Article 2', 'Article 3'],      // 3 titles
      ['Description 1'],                             // 1 description (mismatched)
      ['https://url1.com', 'https://url2.com'],     // 2 urls (mismatched)
    ];

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mismatchedResponse,
    });

    const results = await (engine as any).searchWikipedia('test query');

    expect(Array.isArray(results)).toBe(true);
    // Should return 1 result (Math.min(3, 1, 2) = 1)
    expect(results.length).toBe(1);
    expect(results[0].title).toBe('Article 1');
    expect(results[0].snippet).toBe('Description 1');
    expect(results[0].link).toBe('https://url1.com');
    
    console.log('✅ PASS: Handled mismatched array lengths with Math.min');
    console.log(`   Results: ${results.length} item (minimum of [3, 1, 2])`);
  });
});

/**
 * Counterexample Documentation
 * 
 * When this test is run on UNFIXED code, we expect to find:
 * 
 * **Counterexample 1.2a**: Wikipedia returns [query, titles[], descriptions[]]
 * - Bug: Code assumes data.length === 4 and accesses data[3] (urls) without validation
 * - Crash: data[3] is undefined → iteration or property access fails
 * - Fix Required: Validate data.length === 4 AND validate data[1], data[2], data[3] are arrays
 * 
 * **Counterexample 1.2b**: Wikipedia returns [query, titles[]]
 * - Bug: Code assumes data[2] and data[3] exist
 * - Crash: Accessing undefined array elements causes TypeError
 * - Fix Required: Same validation as above
 * 
 * **Counterexample 1.2c**: Wikipedia returns [query, 'string', null, undefined]
 * - Bug: Code assumes data[1], data[2], data[3] are arrays but doesn't use Array.isArray()
 * - Crash: Attempting to iterate or use array methods on non-arrays fails
 * - Fix Required: Use Array.isArray() to validate each element before iteration
 * 
 * **Root Cause**: 
 * The searchWikipedia function currently checks `data.length === 4` but on the UNFIXED
 * code version, it may not validate that data[1], data[2], and data[3] are actual arrays
 * before attempting to iterate over them or access their properties.
 * 
 * **Expected Fix** (from Design Change 3):
 * ```typescript
 * if (Array.isArray(data) && data.length === 4 && 
 *     Array.isArray(data[1]) && Array.isArray(data[2]) && Array.isArray(data[3])) {
 *   // Safe to process
 * }
 * ```
 */
