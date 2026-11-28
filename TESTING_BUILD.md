# CRITICAL TEST BUILD - Native Modules Disabled

## What This Build Does

This is a **diagnostic build** to find the crash cause. I've disabled:

✅ All custom native modules (Accessibility, Screen Control, Floating Orb)  
✅ All custom Android services  
✅ Notification listener  
✅ Reminders receiver  
✅ Contacts module  

## Why?

You're experiencing **immediate crash on launch** - the app doesn't even show a splash screen. This indicates a **native layer crash**, not JavaScript.

## What to Test

1. **Download this new APK** from: https://github.com/light-glitch12/light-native/releases
   (Wait ~10 minutes for build to complete)

2. **Uninstall the old crashing version**

3. **Install this test APK**

4. **Try to open it**

## Expected Results

### Scenario A: App Opens Successfully ✅
**This means:** The crash was caused by one of the custom native modules  
**Next step:** I'll re-enable them one by one to find which one crashes

### Scenario B: App Still Crashes ❌
**This means:** The crash is NOT in custom modules  
**Possible causes:**
- Expo module incompatibility with Samsung A06 5G
- Android SDK version mismatch
- Memory issue during JavaScript bundle load
- React Native/Hermes issue

**Next step:** We MUST get crash logs with ADB

## How to Get Crash Logs (If Still Crashes)

```bash
# 1. Enable USB Debugging on phone
#    Settings → About Phone → Tap Build Number 7 times
#    Settings → Developer Options → Turn ON USB Debugging

# 2. Connect phone to computer

# 3. Run these commands:
adb devices  # Should show your device
adb logcat -c  # Clear old logs
adb logcat > crash-log.txt  # Start capturing

# 4. Open Light app on your phone (let it crash)

# 5. Wait 10 seconds, press Ctrl+C

# 6. Send me crash-log.txt
```

## Important Notes

- This test build will be **missing features** (no floating orb, no notification reading, etc.)
- This is ONLY to diagnose the crash
- Once we find the cause, I'll fix it and restore all features

## Build Info

- **Commit:** 7851ec3
- **Changes:** Disabled all custom native modules
- **Purpose:** Isolate crash cause
- **ETA:** ~10 minutes from push

---

**Please let me know the result as soon as you test it!**
