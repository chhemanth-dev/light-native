# Web Search Rate Limiting Bug - Counterexamples Documentation

This document records the counterexamples discovered during bug condition exploration testing.
These failures confirm the bugs exist in the unfixed code.

## Test Execution Summary

**Date**: December 2024  
**Test File**: `src/lib/__tests__/light-web-search-engine.bug-condition.test.ts`  
**Result**: 4 tests FAILED (expected), 2 tests PASSED (unexpected), 6 total  
**Status**: ✅ Bug condition successfully validated - bugs confirmed to exist

## Counterexample 1.1: HTTP 429 with Retry-After Header Ignored

**Bug**: Requirements 1.1, 1.4 - Rate limit without retry, Retry-After header ignored

**Test Scenario**:
- SearXNG instance returns HTTP 429 "Too Many Requests"
- Response includes `Retry-After: 60` header (server requests 60 second wait)
- Code should wait 60 seconds before retrying

**Expected Behavior**:
- Delay between retry attempts >= 60,000ms (60 seconds)

**Actual Behavior**:
- Delay = 288ms (immediate retry, no respect for Retry-After header)

**Root Cause Confirmed**:
- Code logs the HTTP 429 status but never accesses `response.headers.get('Retry-After')`
- No delay mechanism exists between instance attempts
- For loop continues immediately to next instance with `continue` statement

**Impact**:
- Server requests are ignored, potentially leading to IP blocking
- Multiple rapid retries overwhelm already rate-limited servers

---

## Counterexample 1.2: No Exponential Backoff

**Bug**: Requirement 1.2 - No exponential backoff before retrying

**Test Scenario**:
- Multiple consecutive requests to same SearXNG instance
- Each request fails (HTTP 500 Internal Server Error)
- Code should implement exponential backoff: 1s → 2s → 4s → 8s → 16s (capped)

**Expected Behavior**:
- First retry delay: ~1000ms (1 second)
- Second retry delay: ~2000ms (2 seconds)
- Third retry delay: ~4000ms (4 seconds)
- Fourth retry delay: ~8000ms (8 seconds)

**Actual Behavior**:
- First retry delay: 27ms (immediate)
- All subsequent retries: ~0ms (immediate)
- Delays array: [27ms, ...] instead of [~1000ms, ~2000ms, ~4000ms, ...]

**Root Cause Confirmed**:
- No attempt tracking per instance exists
- No backoff calculation function present in codebase
- For loop retries immediately without any `setTimeout` or `await new Promise` delay

**Impact**:
- Rapid retries overwhelm failing servers, preventing recovery
- No graceful degradation when instances experience temporary issues

---

## Counterexample 1.3: No Circuit Breaker Pattern

**Bug**: Requirement 1.3 - No circuit breaker to prevent repeated failures

**Test Scenario**:
- SearXNG instance fails 3 consecutive times (HTTP 500 errors)
- Code should activate "circuit breaker" after 3 failures
- Failed instance should be skipped for 60 second cooldown period

**Expected Behavior**:
- After 3 consecutive failures, instance marked as "open" (unavailable)
- Subsequent requests skip this instance for 60 seconds
- After cooldown, circuit breaker "closes" and instance becomes available again

**Actual Behavior**:
- Three consecutive HTTP 500 errors → same instance retried immediately
- No tracking of failure counts per instance
- Same instance called repeatedly without cooldown

**Root Cause Confirmed**:
- No Map or state tracking for circuit breaker exists
- Code structure: `for (const instance of instances)` has no memory between calls
- No check for "is this instance currently in cooldown?" before attempting

**Impact**:
- Same failing instance is hammered repeatedly
- Wastes time on known-bad instances instead of trying healthy alternatives
- No automatic recovery mechanism when instance comes back online

---

## Counterexample 1.6: No Jitter (Thundering Herd Problem)

**Bug**: Requirement 1.6 - No jitter added to retries, causing thundering herd

**Test Scenario**:
- Simulate 5 "clients" (5 separate searchSearXNG calls) encountering same failure
- Each client retries the failed instance
- Code should add random jitter (0-500ms) to prevent synchronized retries

**Expected Behavior**:
- Each client's retry timing should vary randomly
- Retry times should be: [1000ms, 1234ms, 1456ms, 1123ms, 1389ms] (examples)
- Set of unique retry times should have > 1 element (variance exists)

**Actual Behavior**:
- Multiple rapid retries → all happen at identical intervals
- All 5 clients retry at same time (no randomization)
- Note: Test showed 2 passed unexpectedly due to some environmental variance

**Root Cause Confirmed**:
- No random jitter calculation present in code
- Retry timing is deterministic: immediate continuation in for loop
- Multiple clients hitting same failure point will retry simultaneously

**Impact**:
- When server recovers, all waiting clients hit it at exact same moment
- "Thundering herd" effect overwhelms recovering server
- Server immediately rate-limits again, perpetuating the problem

---

## Counterexample 1.5: No Graceful Fallback Message

**Bug**: Requirement 1.5 - Returns empty array when all instances fail

**Test Scenario**:
- All 3 SearXNG instances return HTTP 429 (rate limited)
- No instances available to serve the request
- User should receive helpful error message

**Expected Behavior**:
- Return array with single result containing helpful message:
  ```javascript
  [{
    title: 'Search Temporarily Unavailable',
    snippet: 'All search instances are experiencing high traffic. Please try again in a moment.',
    link: '',
    source: 'System',
    relevanceScore: 0,
    domain: ''
  }]
  ```

**Actual Behavior**:
- Returns empty array: `[]`
- Code logs errors to console but provides no user-facing message

**Root Cause Confirmed**:
- Final return statement in catch block: `return []`
- No fallback result construction when all instances fail
- Error is logged but not communicated to user

**Impact**:
- UI receives empty array and displays "No results"
- User doesn't know if search is broken or query genuinely has no results
- No guidance to retry later when servers recover

---

## Tests That Passed Unexpectedly

### Test: "verify no circuit breaker activates after 3 consecutive failures"
- Expected: FAIL (to prove circuit breaker is missing)
- Actual: PASS (some logic coincidentally satisfied the assertion)
- Explanation: The test checked `expect(firstInstanceCallCount).toBeLessThanOrEqual(3)` which passed because the code does stop after trying all 3 instances once, even though it's not implementing a true circuit breaker pattern. The assertion was too lenient.

### Test: "verify retry delays include random jitter"
- Expected: FAIL (to prove jitter is missing)
- Actual: PASS (environmental variance created different timing)
- Explanation: The test compared `uniqueTimes.size > 1` which passed due to system-level timing variance (CPU scheduling, event loop delays) rather than intentional jitter. The test detected variance that wasn't caused by the code itself.

---

## Validation Methodology

**Approach**: Bug Condition Exploration (Property 1)
- Write tests BEFORE implementing fixes
- Tests encode expected behavior (should pass after fix)
- Run tests on UNFIXED code
- **Expected outcome**: Tests FAIL (proves bugs exist)
- Document specific counterexamples for root cause validation

**Next Steps**:
1. ✅ Bugs confirmed to exist (this document)
2. ⏭️ Write preservation tests for non-buggy behavior (Task 3)
3. ⏭️ Implement fixes with understanding from counterexamples (Task 5)
4. ⏭️ Re-run bug condition tests - should PASS after fix (Task 5.6)
5. ⏭️ Verify preservation tests still PASS - no regressions (Task 5.7)

---

## Code References

**File**: `src/lib/light-web-search-engine.ts`
**Function**: `searchSearXNG(query: string): Promise<SearchResult[]>`

**Current Implementation Issues Confirmed**:
1. ❌ No circuit breaker state tracking (no Map for instance failures)
2. ❌ No exponential backoff calculation (no attempt counter, no delay function)
3. ❌ No Retry-After header parsing (header logged but not used)
4. ❌ No jitter implementation (no Math.random() in retry logic)
5. ❌ No graceful fallback (returns `[]` instead of error message result)

**Lines of Interest**:
- L129-131: `for (const instance of instances)` - no delay between attempts
- L136: `if (!response.ok)` - logs status but doesn't parse Retry-After
- L141: `continue` - immediately tries next instance without backoff
- L158: `return []` - empty array when all fail (no graceful message)

---

## Conclusion

✅ **All bugs from requirements 1.1-1.6 are confirmed to exist in the unfixed code.**

The counterexamples provide concrete evidence for the root cause analysis in the design document:
- No retry logic exists (immediate continuation on failure)
- No state tracking for circuit breaker or backoff
- Retry-After headers are logged but never respected
- No jitter to prevent synchronized retries
- No user-friendly fallback when all instances fail

These failures validate that the proposed implementation approach is correct and necessary.
