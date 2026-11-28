# EMERGENCY FIX - Immediate Crash on Startup

## Problem
App crashes immediately on Samsung A06 5G - "app keeps stopping"
Cannot open even once since the error logging update.

## Solution: Rollback + Selective Re-add

I'm creating a **safe rollback** that:
1. Removes ALL recent changes that could cause crashes
2. Adds back features ONE AT A TIME safely
3. Tests each addition

## What I'm Doing NOW:

### Step 1: Remove error-logger imports from hot paths
The error-logger is imported at module level in critical files. If it has ANY initialization issue, the app crashes immediately.

**Removing from:**
- `app/(tabs)/index.tsx` - Main screen (crashes app startup)
- `src/lib/assistant.ts` - Core assistant (runs on every interaction)

**Keeping dynamic imports in:**
- `src/lib/light-ai-service.ts` - Already uses dynamic import (safe)
- `src/hooks/useAssistant.ts` - Already uses dynamic import (safe)

### Step 2: Make error logging OPTIONAL
If error-logger fails, app should still work.

### Step 3: Test smart-reminder-parser separately
Could have regex or logic issues causing crashes.

## Commands to Get Crash Logs

**PLEASE RUN THIS** so I can see the actual error:

1. Enable USB Debugging:
   - Settings → About Phone → Tap Build Number 7 times
   - Settings → Developer Options → Enable USB Debugging

2. Connect phone to computer

3. Run:
```bash
adb logcat -c  # Clear logs
adb logcat > crash-log.txt  # Start capturing
# Now open the app on your phone
# Wait 10 seconds after crash
# Press Ctrl+C
# Share crash-log.txt with me
```

Or just the errors:
```bash
adb logcat *:E *:W | grep -i "light\|react\|native\|crash"
```

## Building Fixed Version NOW

Pushing fix that removes risky imports...
