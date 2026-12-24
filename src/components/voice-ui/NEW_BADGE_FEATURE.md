# New Badge Feature

**Requirement: 17.5** - Display subtle "New" badge for first 7 days after update

## Overview

The VoiceBottomBar component now displays a small "NEW" badge to help users discover the new voice UI feature. The badge:

- Appears automatically on first use
- Stays visible for 7 days
- Automatically disappears after the 7-day period
- Persists across app restarts using AsyncStorage

## Implementation Details

### Storage Key

The badge uses AsyncStorage to track when it was first shown:

```typescript
STORAGE_KEYS.newBadgeFirstShown = '@voice_ui_new_badge_first_shown'
```

### Badge Configuration

Located in `constants.ts`:

```typescript
export const NEW_BADGE = {
  displayDuration: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
  backgroundColor: '#FF6B00',                // Orange background
  textColor: '#FFFFFF',                      // White text
  fontSize: 10,
  paddingHorizontal: 6,
  paddingVertical: 2,
  borderRadius: 10,
};
```

### Visual Design

- **Position**: Top-right corner of the microphone icon
- **Style**: Small orange pill-shaped badge with "NEW" text
- **Animation**: Fades in smoothly when shown (200ms duration)
- **Accessibility**: Includes accessibility label "New feature"

## Behavior

### First Use

1. User launches app with new Voice UI
2. Component checks AsyncStorage for `newBadgeFirstShown` key
3. Key doesn't exist → stores current timestamp
4. Badge appears with fade-in animation

### Subsequent Uses (Within 7 Days)

1. Component checks AsyncStorage
2. Key exists → compares current time with stored timestamp
3. If less than 7 days elapsed → badge remains visible
4. No new timestamp is stored

### After 7 Days

1. Component checks AsyncStorage
2. Calculates elapsed time
3. If 7 days or more have passed → badge is hidden
4. Badge never appears again

### Error Handling

If AsyncStorage fails:
- Badge is not shown
- Error is logged to console
- App continues to function normally

## Testing

Comprehensive test suite in `__tests__/VoiceBottomBar-new-badge.test.tsx`:

- ✅ Badge appears on first use
- ✅ Badge persists within 7-day window
- ✅ Badge disappears after 7 days
- ✅ Badge hidden on AsyncStorage error
- ✅ Badge works in all assistant states
- ✅ Exact 7-day boundary behavior

## Privacy Considerations

The feature only stores:
- A timestamp (when badge was first shown)
- No user data or personal information
- Complies with privacy requirements

## Manual Testing

To test the badge manually:

### Reset Badge (Show Again)

```javascript
import AsyncStorage from '@react-native-async-storage/async-storage';

// Clear the timestamp to show badge again
await AsyncStorage.removeItem('@voice_ui_new_badge_first_shown');
```

### Simulate 8 Days Later (Hide Badge)

```javascript
import AsyncStorage from '@react-native-async-storage/async-storage';

// Set timestamp to 8 days ago
const eightDaysAgo = Date.now() - (8 * 24 * 60 * 60 * 1000);
await AsyncStorage.setItem(
  '@voice_ui_new_badge_first_shown',
  eightDaysAgo.toString()
);
```

## Future Enhancements

Possible improvements:
- User setting to dismiss badge early
- Different badges for different features
- Badge animation effects (pulse, bounce)
- Customizable display duration
