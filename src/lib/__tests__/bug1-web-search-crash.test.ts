/**
 * Bug 1: Web Search Crash on Android 16-17 - Exploration Test
 * 
 * **WAVE 1: Bug Condition Exploration Tests**
 * 
 * This is a Property 1: Bug Condition test that will be written BEFORE implementing any fixes.
 * 
 * **CRITICAL EXPECTATIONS:**
 * - This test will FAIL on unfixed code
 * - Test failure PROVES the bug exists
 * - DO NOT attempt to fix the test or code when it fails
 * - Document the counterexamples (error messages, stack traces) when test fails
 * 
 * **GOAL:**
 * Surface counterexamples demonstrating that web search crashes on Android 16-17
 * when processing factual questions.
 * 
 * **Validates Requirements: 1.1**
 */

import { LightWebSearchEngine } from '../light-web-search-engine';

// Mock global fetch for testing
global.fetch = jest.fn();

describe('Bug 1: Web Search Crash on Android 16-17', () => {
  let searchEngine: LightWebSearchEngine;
  let mockFetch: jest.MockedFunction<typeof fetch>;

  beforeEach(() => {
    searchEngine = new LightWebSearchEngine();
    mockFetch = global.fetch as jest.MockedFunction<typeof fetch>;
    mockFetch.mockClear();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  /**
   * Property 1: Bug Condition - Web Search Crash on Android 16-17
   * 
   * **Validates: Requirements 1.1, 1.2, 2.1, 2.2**
   * 
   * This test encodes the EXPECTED behavior: web search should return results
   * or fallback message WITHOUT throwing exceptions on Android 16-17.
   * 
   * **CRITICAL: This test MUST FAIL on unfixed code**
   * When it fails, it proves the bug exists by showing the actual crash/error.
   * 
   * **Scoped PBT Approach**: Testing factual questions on Android 16-17 device
   * 
   * **ROOT CAUSE HYPOTHESIS:**
   * The bug is suspected to be an unhandled promise rejection in the fetch chain
   * OR a JSON parsing error that occurs synchronously before entering try-catch blocks.
   * This test simulates both scenarios to surface the counterexample.
   */
  it('Property 1: Bug Condition - Web search should not crash on Android 16-17', async () => {
    // Mock device as Samsung A06 5G Plus running Android 16-17
    jest.mock('react-native/Libraries/Utilities/Platform', () => ({
      OS: 'android',
      Version: 16,
      select: jest.fn((obj) => obj.android),
    }));

    // Mock a factual question that requires web search
    const factualQuestion = 'what is the capital of France';

    // Mock fetch to simulate Android 16-17 behavior where Promise.all() rejects
    // This simulates the ACTUAL root cause: unhandled promise rejection in fetch chain
    // that bypasses try-catch blocks and crashes the entire conversation flow
    mockFetch.mockImplementation(() =>
      Promise.reject(new Error('Network request failed on Android 16-17: fetch API incompatibility'))
    );

    // **EXPECTED BEHAVIOR (what SHOULD happen after fix):**
    // - Function returns a result WITHOUT throwing exception
    // - Result contains either valid search data OR fallback message
    // - No unhandled promise rejections
    // - No crash in conversation flow
    // - User receives clear error message and can retry

    // **ACTUAL BEHAVIOR (what WILL happen on unfixed code):**
    // - This test WILL FAIL because enhancedSearch() throws or crashes
    // - The unhandled promise rejection propagates despite try-catch blocks
    // - Error message will be identical to previous user reports
    // - Conversation flow gets stuck and requires app restart

    let result;
    let thrownError;

    try {
      result = await searchEngine.enhancedSearch(factualQuestion);
    } catch (error) {
      thrownError = error;
      console.error('====== COUNTEREXAMPLE FOUND ======');
      console.error('Bug confirmed: enhancedSearch() threw exception on Android 16-17');
      console.error('Device: Samsung A06 5G Plus, Android 16-17');
      console.error('Query:', factualQuestion);
      console.error('Error type:', error instanceof Error ? error.constructor.name : typeof error);
      console.error('Error message:', error instanceof Error ? error.message : String(error));
      console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace');
      console.error('==================================');
    }

    // Assert: Function should NOT throw (this will FAIL on unfixed code)
    expect(thrownError).toBeUndefined();

    // Assert: Result should be defined and contain fallback message or valid data
    expect(result).toBeDefined();
    expect(result?.mainAnswer).toBeDefined();
    
    // Assert: Result contains either valid search data OR fallback message
    // The fallback message should match Requirements 2.3:
    // "I searched online but couldn't find specific information about that, sir. 
    //  Could you rephrase your question or be more specific?"
    const isFallbackMessage = 
      result?.mainAnswer.includes('couldn\'t find specific information') ||
      result?.mainAnswer.includes('technical error') ||
      result?.mainAnswer.includes('Search Temporarily Unavailable') ||
      result?.mainAnswer.includes('try again') ||
      result?.mainAnswer.includes('rephrase your question');
    
    const hasValidData = 
      result?.sources && result.sources.length > 0 && 
      result.sources[0].title !== 'Search Temporarily Unavailable';

    // At least one should be true: either we have valid data OR a fallback message
    expect(isFallbackMessage || hasValidData).toBe(true);

    // Additional assertion: If we got a fallback, it should be user-friendly
    if (!hasValidData) {
      expect(result?.mainAnswer).toBeTruthy();
      // The message should be actionable and not expose technical details
      expect(result?.mainAnswer.toLowerCase()).not.toContain('undefined');
      expect(result?.mainAnswer.toLowerCase()).not.toContain('null');
      expect(result?.mainAnswer.toLowerCase()).not.toContain('error:');
    }

    // If this test PASSES, the bug is FIXED (graceful fallback working)
    // If this test FAILS with thrownError defined, the bug EXISTS (crash confirmed)
  });
});
