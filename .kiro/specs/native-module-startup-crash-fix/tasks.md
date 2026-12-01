# Implementation Plan

## Overview

This implementation plan follows the exploratory bugfix workflow using the bug condition methodology. The tasks are structured to explore the bug through testing BEFORE implementing the fix, then verify both fix correctness and preservation of existing functionality.

## Task Dependency Graph

```mermaid
graph TD
    A[1. Bug Condition Exploration Test] --> B[2. Preservation Property Tests]
    B --> C[3. Fix Implementation]
    C --> C1[3.1 AccessibilityModule]
    C --> C2[3.2 LightScreenModule]
    C --> C3[3.3 FloatingAssistantModule]
    C --> C4[3.4 NotificationListenerModule]
    C --> C5[3.5 ReminderModule]
    C --> C6[3.6 ContactsModule]
    C1 --> D[3.7 Verify Bug Fix]
    C2 --> D
    C3 --> D
    C4 --> D
    C5 --> D
    C6 --> D
    D --> E[3.8 Verify Preservation]
    E --> F[4. Checkpoint]
```

```json
{
  "waves": [
    {
      "name": "Wave 1: Bug Exploration",
      "tasks": ["1"],
      "description": "Write test that demonstrates the bug on unfixed code"
    },
    {
      "name": "Wave 2: Preservation Tests",
      "tasks": ["2"],
      "description": "Write tests capturing baseline behavior to preserve"
    },
    {
      "name": "Wave 3: Fix Implementation",
      "tasks": ["3.1", "3.2", "3.3", "3.4", "3.5", "3.6"],
      "description": "Add try-catch wrappers to all 6 native modules (parallelizable)"
    },
    {
      "name": "Wave 4: Fix Verification",
      "tasks": ["3.7"],
      "description": "Verify bug condition test now passes"
    },
    {
      "name": "Wave 5: Preservation Verification",
      "tasks": ["3.8"],
      "description": "Verify no regressions in existing functionality"
    },
    {
      "name": "Wave 6: Final Checkpoint",
      "tasks": ["4"],
      "description": "Full integration testing and validation"
    }
  ]
}
```

**Dependencies:**
- Task 1 (Bug Exploration) must complete before Task 2 (Preservation Tests)
- Task 2 must complete before Task 3 (Fix Implementation)
- All sub-tasks 3.1-3.6 can be done in parallel
- Task 3.7 (Verify Bug Fix) requires all 3.1-3.6 to complete
- Task 3.8 (Verify Preservation) requires 3.7 to pass
- Task 4 (Checkpoint) is the final verification

## Tasks

- [x] 1. Write bug condition exploration test
  - **Property 1: Bug Condition** - Native Module Initialization Crash
  - **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **NOTE**: This test encodes the expected behavior - it will validate the fix when it passes after implementation
  - **GOAL**: Surface counterexamples that demonstrate initialization failures cause app crashes
  - **Scoped PBT Approach**: Trigger initialization failures (missing permissions, double registration) to ensure reproducibility
  - Test implementation details from Bug Condition in design:
    - Create test scenarios that trigger AccessibilityModule.initialize() failures
    - Test case 1: Remove permissions and attempt registerReceiver() - should crash unfixed code
    - Test case 2: Call registerReceiver() twice to trigger IllegalArgumentException - should crash unfixed code
    - Test case 3: Launch app without granting required permissions - should crash unfixed code
  - The test assertions should match the Expected Behavior Properties from design:
    - Assert app launches successfully (doesn't crash)
    - Assert Genesis Prime animation displays
    - Assert error is logged with module name and exception details
  - Run test on UNFIXED code
  - **EXPECTED OUTCOME**: Test FAILS (this is correct - it proves the bug exists)
  - Document counterexamples found:
    - Stack traces showing crashes during module initialization
    - IllegalArgumentException: "Receiver already registered" errors
    - SecurityException: "Missing permission" errors
    - Genesis Prime animation never displays due to startup crash
  - Mark task complete when test is written, run, and failure is documented
  - _Requirements: Bug Condition - all 6 modules' initialize() methods can throw uncaught exceptions_

- [x] 2. Write preservation property tests (BEFORE implementing fix)
  - **Property 2: Preservation** - Successful Initialization and Module Functionality
  - **IMPORTANT**: Follow observation-first methodology
  - Observe behavior on UNFIXED code for successful initialization scenarios:
    - Launch app with all permissions granted
    - Observe successful module initialization and Genesis Prime animation display
    - Test all @ReactMethod functions (openApp, openURL, makePhoneCall, etc.)
    - Document exact behavior: timing, return values, side effects
  - Write property-based tests capturing observed behavior patterns from Preservation Requirements:
    - Property: For all permission configurations where initialization succeeds, app launches and Genesis Prime displays with same timing
    - Property: For all successful initializations, all @ReactMethod functions return identical results
    - Property: Module cleanup (onCatalystInstanceDestroy) behaves identically
  - Property-based testing generates many test cases for stronger guarantees:
    - Generate random permission configurations where initialization succeeds
    - Generate random sequences of @ReactMethod calls after successful initialization
    - Verify all behaviors match observed baseline from unfixed code
  - Run tests on UNFIXED code
  - **EXPECTED OUTCOME**: Tests PASS (this confirms baseline behavior to preserve)
  - Mark task complete when tests are written, run, and passing on unfixed code
  - _Requirements: Preservation - successful initialization behavior must remain unchanged, all @ReactMethod functions must work exactly as before_

- [x] 3. Fix for native module startup crash

  - [x] 3.1 Add try-catch wrapper to AccessibilityModule initialization
    - Open `android/app/src/main/java/com/lightnative/app/AccessibilityModule.kt`
    - Add private boolean field `isInitialized = false` at class level
    - Override `initialize()` method if not already present
    - Wrap existing registerReceiver code (lines 29-31) in try-catch block:
      - Catch `IllegalArgumentException` for double-registration errors
      - Catch `SecurityException` for missing permission errors
      - Catch generic `Exception` as fallback
    - Add detailed logging using `android.util.Log`:
      - `Log.d("AccessibilityModule", "✅ Module initialized successfully")` on success
      - `Log.e("AccessibilityModule", "⚠️ Initialization failed - [reason]: ${e.message}", e)` on failure
    - Set `isInitialized = true` only when initialization succeeds
    - Ensure app continues launching even if initialization fails
    - _Bug_Condition: isBugCondition(input) where input.module == 'AccessibilityModule' AND input.method == 'initialize()' AND input.threwException == true_
    - _Expected_Behavior: App continues launching, Genesis Prime displays, error logged with module name and exception details_
    - _Preservation: Successful initialization and all @ReactMethod functions behave identically_
    - _Requirements: 2.1, 2.2, 2.3, 3.1, 3.2, 3.3_

  - [x] 3.2 Add try-catch wrapper to LightScreenModule initialization
    - Open `android/app/src/main/java/com/lightnative/app/LightScreenModule.kt`
    - Add private boolean field `isInitialized = false` at class level
    - Override `initialize()` method with try-catch protection
    - Add detailed logging for initialization success/failure
    - Set `isInitialized = true` only on successful initialization
    - _Bug_Condition: isBugCondition(input) where input.module == 'LightScreenModule'_
    - _Expected_Behavior: Graceful handling of initialization failures_
    - _Preservation: Existing functionality unchanged_
    - _Requirements: 2.1, 2.2, 2.3, 3.1, 3.2, 3.3_

  - [x] 3.3 Add try-catch wrapper to FloatingAssistantModule initialization
    - Open `android/app/src/main/java/com/lightnative/app/FloatingAssistantModule.kt`
    - Add private boolean field `isInitialized = false` at class level
    - Override `initialize()` method with try-catch protection
    - Add detailed logging for initialization success/failure
    - Set `isInitialized = true` only on successful initialization
    - _Bug_Condition: isBugCondition(input) where input.module == 'FloatingAssistantModule'_
    - _Expected_Behavior: Graceful handling of initialization failures_
    - _Preservation: Existing functionality unchanged_
    - _Requirements: 2.1, 2.2, 2.3, 3.1, 3.2, 3.3_

  - [x] 3.4 Add try-catch wrapper to NotificationListenerModule initialization
    - Open `android/app/src/main/java/com/lightnative/app/NotificationListenerModule.kt`
    - Add private boolean field `isInitialized = false` at class level
    - Override `initialize()` method with try-catch protection
    - Add detailed logging for initialization success/failure
    - Set `isInitialized = true` only on successful initialization
    - _Bug_Condition: isBugCondition(input) where input.module == 'NotificationListenerModule'_
    - _Expected_Behavior: Graceful handling of initialization failures_
    - _Preservation: Existing functionality unchanged_
    - _Requirements: 2.1, 2.2, 2.3, 3.1, 3.2, 3.3_

  - [x] 3.5 Add try-catch wrapper to ReminderModule initialization
    - Open `android/app/src/main/java/com/lightnative/app/ReminderModule.kt`
    - Add private boolean field `isInitialized = false` at class level
    - Override `initialize()` method with try-catch protection
    - Add detailed logging for initialization success/failure
    - Set `isInitialized = true` only on successful initialization
    - _Bug_Condition: isBugCondition(input) where input.module == 'ReminderModule'_
    - _Expected_Behavior: Graceful handling of initialization failures_
    - _Preservation: Existing functionality unchanged_
    - _Requirements: 2.1, 2.2, 2.3, 3.1, 3.2, 3.3_

  - [x] 3.6 Add try-catch wrapper to ContactsModule initialization
    - Open `android/app/src/main/java/com/lightnative/app/ContactsModule.kt`
    - Add private boolean field `isInitialized = false` at class level
    - Override `initialize()` method with try-catch protection
    - Add detailed logging for initialization success/failure
    - Set `isInitialized = true` only on successful initialization
    - _Bug_Condition: isBugCondition(input) where input.module == 'ContactsModule'_
    - _Expected_Behavior: Graceful handling of initialization failures_
    - _Preservation: Existing functionality unchanged_
    - _Requirements: 2.1, 2.2, 2.3, 3.1, 3.2, 3.3_

  - [x] 3.7 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - Graceful Module Initialization Failure
    - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
    - The test from task 1 encodes the expected behavior
    - When this test passes, it confirms the expected behavior is satisfied:
      - App launches successfully without crashing
      - Genesis Prime animation displays for 5 seconds
      - Error logs contain module name and exception details
      - Modules marked as degraded when initialization fails
    - Run bug condition exploration test from step 1
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
    - Verify for all test scenarios:
      - Missing permissions scenario: app launches, error logged
      - Double registration scenario: app launches, warning logged
      - Multiple module failures: app still launches
    - _Requirements: Expected Behavior Properties from design - graceful failure handling, Genesis Prime display, comprehensive logging_

  - [x] 3.8 Verify preservation tests still pass
    - **Property 2: Preservation** - Successful Initialization Behavior
    - **IMPORTANT**: Re-run the SAME tests from task 2 - do NOT write new tests
    - Run preservation property tests from step 2
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)
    - Confirm all behaviors preserved:
      - Successful initialization with all permissions works identically
      - All @ReactMethod functions return same results
      - Genesis Prime animation timing unchanged (5 seconds)
      - Module cleanup behavior identical
      - No new crashes introduced for successful paths
    - Confirm all tests still pass after fix (no regressions)

- [x] 4. Checkpoint - Ensure all tests pass
  - Run all bug condition tests - should PASS (confirms fix works)
  - Run all preservation tests - should PASS (confirms no regressions)
  - Test integration scenario:
    - Clean install with no permissions → app launches → Genesis Prime displays → errors logged
    - Grant permissions → restart app → modules initialize successfully → all functionality works
  - Verify error logs are clear and actionable
  - If any tests fail, investigate root cause before proceeding
  - Ask user if questions arise about test failures or unexpected behavior


## Notes

### Implementation Pattern

For each module (tasks 3.1-3.6), follow this Kotlin pattern:

```kotlin
private var isInitialized = false

override fun initialize() {
    super.initialize()
    try {
        // Original initialization code here
        // (e.g., registerReceiver for AccessibilityModule)
        
        isInitialized = true
        android.util.Log.d("[ModuleName]", "✅ Module initialized successfully")
    } catch (e: IllegalArgumentException) {
        android.util.Log.e("[ModuleName]", "⚠️ Initialization failed - component already registered: ${e.message}", e)
        // Continue without crashing
    } catch (e: SecurityException) {
        android.util.Log.e("[ModuleName]", "⚠️ Initialization failed - missing permission: ${e.message}", e)
        // Continue without crashing
    } catch (e: Exception) {
        android.util.Log.e("[ModuleName]", "⚠️ Initialization failed - unexpected error: ${e.message}", e)
        // Continue without crashing
    }
}
```

### Testing Notes

- **Bug Condition Test (Task 1)**: Expected to FAIL on unfixed code - this confirms the bug exists
- **Preservation Tests (Task 2)**: Expected to PASS on unfixed code - this captures baseline behavior
- **Property-Based Testing**: Recommended for stronger guarantees across input domains
- **Observation-First**: Document actual behavior before writing preservation tests

### File Locations

- AccessibilityModule: `android/app/src/main/java/com/lightnative/app/AccessibilityModule.kt`
- LightScreenModule: `android/app/src/main/java/com/lightnative/app/LightScreenModule.kt`
- FloatingAssistantModule: `android/app/src/main/java/com/lightnative/app/FloatingAssistantModule.kt`
- NotificationListenerModule: `android/app/src/main/java/com/lightnative/app/NotificationListenerModule.kt`
- ReminderModule: `android/app/src/main/java/com/lightnative/app/ReminderModule.kt`
- ContactsModule: `android/app/src/main/java/com/lightnative/app/ContactsModule.kt`

### Success Criteria

- All 6 modules wrapped with try-catch blocks
- Comprehensive error logging implemented
- Genesis Prime animation displays successfully even when modules fail to initialize
- All existing functionality preserved when initialization succeeds
- No regressions in module behavior
