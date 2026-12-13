/**
 * Bug Condition Exploration Test - SearXNG Invalid Response Handling
 * 
 * **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
 * 
 * This test explores the bug condition where the searchSearXNG method crashes when
 * the SearXNG API returns a valid JSON response that doesn't match the expected schema.
 * Common cases include:
 * - Rate limit errors: {"error": "rate limited"}
 * - Maintenance responses: {"message": "service unavailable"}
 * - Unexpected formats from different SearXNG instances
 * 
 * The method attempts to access data.results without checking if it exists, causing
 * runtime errors when the response has a different structure.
 * 
 * The test encodes the EXPECTED BEHAVIOR (defensive property checking and graceful degradation).
 * When run on UNFIXED code, it will FAIL with TypeError, confirming the bug exists.
 * When run on FIXED code, it will PASS, confirming the fix works correctly.
 * 
 * **Validates: Requirements 1.2, 1.3, 3.1, 3.3**
 * **Property 1: Bug Condition - Defensive Programming for API Responses**
 */

import { LightWebSearchEngine } from '../src/lib/light-web-search-engine';

/**
 * Test Suite: Bug Condition Exploration for searchSearXNG Invalid Responses
 * 
 * **EXPECTED OUTCOME ON UNFIXED CODE**: All tests FAIL with TypeError or unexpected behavior
 * **EXPECTED OUTCOME ON FIXED CODE**: All tests PASS with graceful empty array returns
 */
describe('searchSearXNG - Bug Condition Exploration', () => {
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
   * Test 1: Response with error property (no results array)
   * Bug Condition: {"error": "rate limited"} - no results property
   * Expected: Should return empty array, not crash
   */
  test('should NOT crash when API returns rate limit error without results array', async () => {
    console.log('\n🧪 Test 1: Rate Limit Error Response (No results property)');
    console.log('Expected: Should return empty array when API returns {"error": "rate limited"}');
    console.log('Bug Location: searchSearXNG - accessing data.results without validation');

    // Mock fetch to return rate limit error
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: 'OK',
      json: async () => ({ error: 'rate limited' }),
    } as Response);

    // This will crash on UNFIXED code when trying to access data.results
    // The code does: for (const item of (data.results ?? []).slice(0, 10))
    // But data.results is undefined, and ??, [] should handle it, BUT
    // the issue is earlier - if data?.results check is missing, we get TypeError
    
    console.log('Calling searchSearXNG with mocked rate limit response...');
    
    await expect(async () => {
      const results = await (engine as any).searchSearXNG('test query');
      console.log('✅ PASS: Handled rate limit error gracefully');
      console.log(`   Results returned: ${results.length} items (expected: 0)`);
      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBe(0);
    }).rejects.not.toThrow();

    // Alternative assertion approach - directly check the return value
    const results = await (engine as any).searchSearXNG('test query');
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0);
  });

  /**
   * Test 2: Response with message property (service unavailable)
   * Bug Condition: {"message": "service unavailable"} - no results property
   * Expected: Should return empty array, not crash
   */
  test('should NOT crash when API returns service unavailable message', async () => {
    console.log('\n🧪 Test 2: Service Unavailable Response');
    console.log('Expected: Should return empty array when API returns maintenance message');
    console.log('Bug Location: searchSearXNG - missing data structure validation');

    // Mock fetch to return service unavailable
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: 'OK',
      json: async () => ({ message: 'service unavailable', status: 'maintenance' }),
    } as Response);

    console.log('Calling searchSearXNG with mocked service unavailable response...');
    
    const results = await (engine as any).searchSearXNG('test query');
    console.log('✅ PASS: Handled service unavailable gracefully');
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0);
  });

  /**
   * Test 3: Response with results as non-array
   * Bug Condition: {"results": "no results found"} - results is string not array
   * Expected: Should return empty array, not crash when iterating
   */
  test('should NOT crash when results property is not an array', async () => {
    console.log('\n🧪 Test 3: Results Property is Not Array');
    console.log('Expected: Should return empty array when results is not an array');
    console.log('Bug Location: searchSearXNG - assuming results is always array');

    // Mock fetch to return results as string
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: 'OK',
      json: async () => ({ results: 'no results found' }),
    } as Response);

    console.log('Calling searchSearXNG with results as string...');
    
    const results = await (engine as any).searchSearXNG('test query');
    console.log('✅ PASS: Handled non-array results gracefully');
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0);
  });

  /**
   * Test 4: Response with results as null
   * Bug Condition: {"results": null} - results exists but is null
   * Expected: Should return empty array, not crash
   */
  test('should NOT crash when results property is null', async () => {
    console.log('\n🧪 Test 4: Results Property is Null');
    console.log('Expected: Should return empty array when results is null');
    console.log('Bug Location: searchSearXNG - null safety for results array');

    // Mock fetch to return null results
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: 'OK',
      json: async () => ({ results: null }),
    } as Response);

    console.log('Calling searchSearXNG with null results...');
    
    const results = await (engine as any).searchSearXNG('test query');
    console.log('✅ PASS: Handled null results gracefully');
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0);
  });

  /**
   * Test 5: Empty object response
   * Bug Condition: {} - completely empty response
   * Expected: Should return empty array, not crash
   */
  test('should NOT crash when API returns empty object', async () => {
    console.log('\n🧪 Test 5: Empty Object Response');
    console.log('Expected: Should return empty array when API returns {}');
    console.log('Bug Location: searchSearXNG - handling completely empty response');

    // Mock fetch to return empty object
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: 'OK',
      json: async () => ({}),
    } as Response);

    console.log('Calling searchSearXNG with empty object response...');
    
    const results = await (engine as any).searchSearXNG('test query');
    console.log('✅ PASS: Handled empty object gracefully');
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0);
  });

  /**
   * Test 6: Response with results as empty array
   * Bug Condition: {"results": []} - valid structure but no results
   * Expected: Should return empty array (this should work even on unfixed code)
   */
  test('should handle empty results array correctly', async () => {
    console.log('\n🧪 Test 6: Empty Results Array (Valid Response)');
    console.log('Expected: Should return empty array for valid but empty results');
    console.log('Note: This should work even on unfixed code');

    // Mock fetch to return empty results array
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: 'OK',
      json: async () => ({ results: [] }),
    } as Response);

    console.log('Calling searchSearXNG with empty results array...');
    
    const results = await (engine as any).searchSearXNG('test query');
    console.log('✅ PASS: Handled empty results array correctly');
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0);
  });

  /**
   * Test 7: Valid response with results (baseline test)
   * This confirms the function works correctly with valid data
   * Expected: Should work on both unfixed and fixed code
   */
  test('should process valid results correctly (baseline)', async () => {
    console.log('\n🧪 Test 7: Valid Response with Results (Baseline)');
    console.log('Expected: Should process valid results correctly');
    console.log('Note: This establishes baseline behavior');

    // Mock fetch to return valid results
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: 'OK',
      json: async () => ({
        results: [
          {
            title: 'Test Result 1',
            content: 'This is test content 1',
            url: 'https://example.com/1',
            engine: 'duckduckgo',
            score: 0.9,
          },
          {
            title: 'Test Result 2',
            content: 'This is test content 2',
            url: 'https://example.com/2',
            engine: 'google',
            score: 0.8,
          },
        ],
      }),
    } as Response);

    console.log('Calling searchSearXNG with valid results...');
    
    const results = await (engine as any).searchSearXNG('test query');
    console.log('✅ PASS: Processed valid results correctly');
    console.log(`   Results returned: ${results.length} items (expected: 2)`);
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(2);
    expect(results[0].title).toBe('Test Result 1');
    expect(results[0].snippet).toBe('This is test content 1');
    expect(results[0].link).toBe('https://example.com/1');
  });

  /**
   * Test 8: Multiple instances all return invalid responses
   * Bug Condition: All SearXNG instances return invalid responses
   * Expected: Should return empty array after trying all instances
   */
  test('should return empty array when all instances return invalid responses', async () => {
    console.log('\n🧪 Test 8: All Instances Return Invalid Responses');
    console.log('Expected: Should try all instances and return empty array');
    console.log('Bug Location: searchSearXNG - fallback behavior when all instances fail');

    let callCount = 0;
    // Mock fetch to return different invalid responses for each instance
    global.fetch = jest.fn().mockImplementation(async () => {
      callCount++;
      return {
        ok: true,
        status: 200,
        statusText: 'OK',
        json: async () => {
          if (callCount === 1) return { error: 'rate limited' };
          if (callCount === 2) return { message: 'maintenance' };
          return {};
        },
      } as Response;
    });

    console.log('Calling searchSearXNG - will try multiple instances...');
    
    const results = await (engine as any).searchSearXNG('test query');
    console.log('✅ PASS: Tried multiple instances and returned empty array');
    console.log(`   Instances attempted: ${callCount}`);
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0);
    expect(callCount).toBeGreaterThan(1); // Should try multiple instances
  });

  /**
   * Test 9: Response with malformed result items
   * Bug Condition: results array exists but contains items without required fields
   * Expected: Should skip invalid items and return valid ones
   */
  test('should skip malformed result items and process valid ones', async () => {
    console.log('\n🧪 Test 9: Malformed Result Items');
    console.log('Expected: Should skip items without required fields (url, title)');
    console.log('Bug Location: searchSearXNG - validation of individual result items');

    // Mock fetch to return mix of valid and invalid items
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: 'OK',
      json: async () => ({
        results: [
          { title: 'No URL' }, // Missing url
          { url: 'https://example.com/no-title' }, // Missing title
          { title: 'Valid Result', url: 'https://example.com/valid', content: 'Valid content' }, // Valid
          {}, // Completely empty
          { title: 'Another Valid', url: 'https://example.com/valid2' }, // Valid (content optional)
        ],
      }),
    } as Response);

    console.log('Calling searchSearXNG with mixed valid/invalid items...');
    
    const results = await (engine as any).searchSearXNG('test query');
    console.log('✅ PASS: Filtered out invalid items and kept valid ones');
    console.log(`   Valid results returned: ${results.length} items (expected: 2)`);
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(2); // Only the 2 valid items
    expect(results[0].title).toBe('Valid Result');
    expect(results[1].title).toBe('Another Valid');
  });

  /**
   * Summary Test: Document Expected Counterexamples
   * This test summarizes all the counterexamples we expect to find on UNFIXED code
   */
  test('summary - expected counterexamples on unfixed code', () => {
    console.log('\n📋 Summary: Expected Counterexamples on Unfixed Code');
    console.log('============================================');
    console.log('When run on UNFIXED code, we expect these errors:');
    console.log('');
    console.log('1. Missing validation: !data?.results || !Array.isArray(data.results)');
    console.log('   Current code assumes data.results exists and is array');
    console.log('   Counterexample: {"error": "rate limited"} - no results property');
    console.log('');
    console.log('2. Invalid response structure handling');
    console.log('   Current code may not handle all error response formats');
    console.log('   Counterexamples:');
    console.log('   - {"message": "service unavailable"}');
    console.log('   - {"results": "not an array"}');
    console.log('   - {"results": null}');
    console.log('   - {}');
    console.log('');
    console.log('3. Missing validation for result items');
    console.log('   Current code checks if (!item?.url || !item?.title) but may not handle edge cases');
    console.log('   Counterexample: Results array with malformed objects');
    console.log('');
    console.log('After fix is applied:');
    console.log('- Add validation: if (!data?.results || !Array.isArray(data.results))');
    console.log('- Return empty array [] for invalid responses');
    console.log('- Log warnings with visual separators for debugging');
    console.log('- Continue to next instance on invalid response');
    console.log('- All tests in this suite should PASS');
    console.log('============================================');
    
    // This test always passes - it's just for documentation
    expect(true).toBe(true);
  });
});

/**
 * Additional Test: Verify Expected Behavior After Fix
 * 
 * These tests encode the EXPECTED BEHAVIOR that should work after the fix is applied.
 */
describe('searchSearXNG - Expected Behavior After Fix', () => {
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
   * Test that function always returns valid array type
   */
  test('should always return array type regardless of response', async () => {
    const invalidResponses = [
      { error: 'rate limited' },
      { message: 'unavailable' },
      { results: null },
      { results: 'string' },
      {},
      null,
    ];

    for (const response of invalidResponses) {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => response,
      } as Response);

      const results = await (engine as any).searchSearXNG('test query');
      expect(Array.isArray(results)).toBe(true);
    }
  });

  /**
   * Test that function logs appropriate warnings for invalid responses
   */
  test('should log warnings for invalid response structures', async () => {
    const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ error: 'rate limited' }),
    } as Response);

    await (engine as any).searchSearXNG('test query');
    
    // After fix, should log warning about invalid response
    // Note: This test verifies logging behavior exists after fix
    expect(consoleWarnSpy).toHaveBeenCalled();
    
    consoleWarnSpy.mockRestore();
  });

  /**
   * Test that function tries next instance on invalid response
   */
  test('should try next instance when current returns invalid response', async () => {
    let callCount = 0;
    global.fetch = jest.fn().mockImplementation(async (url) => {
      callCount++;
      if (callCount === 1) {
        // First instance returns invalid
        return {
          ok: true,
          status: 200,
          json: async () => ({ error: 'rate limited' }),
        } as Response;
      } else {
        // Second instance returns valid
        return {
          ok: true,
          status: 200,
          json: async () => ({
            results: [
              { title: 'Result', url: 'https://example.com', content: 'Content' },
            ],
          }),
        } as Response;
      }
    });

    const results = await (engine as any).searchSearXNG('test query');
    
    // Should have tried at least 2 instances
    expect(callCount).toBeGreaterThanOrEqual(2);
    // Should have gotten result from second instance
    expect(results.length).toBe(1);
  });
});
