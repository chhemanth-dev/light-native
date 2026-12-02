# Clear old logs
adb logcat -c

Write-Host "=== Watching com.lightnative.app logs only ===" -ForegroundColor Cyan
Write-Host "Press Ctrl+C to stop`n" -ForegroundColor Yellow

# Filter for ONLY your app's logs
adb logcat -s "lightnative.app:*" "ReactNativeJS:*" "AndroidRuntime:*" "ActivityManager:*" | Select-String -Pattern "lightnative|ReactNative|FATAL|Error"
