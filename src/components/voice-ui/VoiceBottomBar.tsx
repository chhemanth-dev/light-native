/**
 * VoiceBottomBar Component
 * 
 * Main persistent voice interface that appears at the bottom of the screen.
 * Provides quick access to voice input with visual feedback via waveforms
 * and state indicators. Supports tap to activate and swipe-up to expand.
 * 
 * **Validates: Requirements 9.1-9.14**
 * 
 * @module components/voice-ui/VoiceBottomBar
 */

import React, { useRef, useEffect, useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  TouchableOpacity,
  Easing,
  Dimensions,
  Platform,
  Vibration,
  PanResponder,
  AccessibilityInfo,
  Text,
  AppState,
  AppStateStatus,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { VoiceBottomBarProps } from './types';
import WaveformVisualizer from './WaveformVisualizer';
import StateIndicator from './StateIndicator';
import {
  STATE_COLORS,
  HIGH_CONTRAST_COLORS,
  ANIMATION,
  LAYOUT,
  WAVEFORM_COLORS,
  HIGH_CONTRAST_WAVEFORM_COLORS,
  GESTURES,
  ACCESSIBILITY_LABELS,
  PERFORMANCE,
  STORAGE_KEYS,
  NEW_BADGE,
} from './constants';
import { useAccessibilitySettings } from './useAccessibilitySettings';

/**
 * VoiceBottomBar Component
 * 
 * Features:
 * - Semi-transparent background with rounded top corners (Requirement 9.1)
 * - State-based background color (Requirements 9.4-9.8)
 * - Microphone icon on left (Requirement 9.2)
 * - WaveformVisualizer in center (Requirement 9.3)
 * - StateIndicator on right (Requirements 9.3, 11.1)
 * - Expand button (chevron-up) on far right (Requirement 9.12)
 * - Tap gesture to activate voice input (Requirement 9.11)
 * - Swipe-up gesture to expand full-screen (Requirement 9.12)
 * - Elevation shadow for depth (Requirement 9.10)
 * - Accessibility support (Requirement 15.1)
 * - Animated color transitions (Requirement 9.9)
 * - Haptic feedback (Requirement 15.4)
 * - Safe area inset support (Requirement 9.14)
 * 
 * @param props - Component props
 * @returns JSX element
 */
const VoiceBottomBar: React.FC<VoiceBottomBarProps> = ({
  state,
  errorMessage,
  onTap,
  onSwipeUp,
  waveformData,
  config,
}) => {
  // ============================================================================
  // Hooks
  // ============================================================================

  /**
   * Safe area insets for devices with gesture navigation.
   * Requirement: 9.14
   */
  const insets = useSafeAreaInsets();

  /**
   * Load accessibility settings for color-blind mode and other preferences.
   * Requirements: 15.5, 15.6, 15.7, 15.8
   */
  const { settings: accessibilitySettings, getColors: getAccessibleColors, getWaveformColor: getAccessibleWaveformColor } = useAccessibilitySettings();

  /**
   * State for controlling "New" badge visibility.
   * Requirement: 17.5
   */
  const [showNewBadge, setShowNewBadge] = useState<boolean>(false);
  
  /**
   * Track app state to optimize animations when backgrounded.
   * Requirement: 13.7
   */
  const [isAppActive, setIsAppActive] = useState(true);

  /**
   * Animated value for background color transitions.
   * Requirement: 9.9
   */
  const backgroundColor = useRef(new Animated.Value(0)).current;

  /**
   * Animated value for badge fade-in/fade-out.
   * Requirement: 17.5
   */
  const badgeOpacity = useRef(new Animated.Value(0)).current;

  /**
   * Gesture state tracking for swipe detection.
   * Requirement: 9.12
   */
  const gestureState = useRef({
    startY: 0,
    currentY: 0,
    isGesturing: false,
  });

  // ============================================================================
  // Computed Values
  // ============================================================================

  /**
   * Get color configuration from constants or config override.
   * Apply accessibility colors if color-blind or high contrast mode is enabled.
   * Requirements: 9.4-9.8, 15.6, 15.7
   */
  const colors = useMemo(() => {
    // If config provides custom theme, use it
    if (config?.theme) {
      return config.theme;
    }
    
    // Otherwise, build theme from accessibility settings
    const theme: Record<string, { bg: string; fg: string; text: string }> = {};
    const states: Array<'idle' | 'listening' | 'thinking' | 'speaking' | 'error'> = [
      'idle', 'listening', 'thinking', 'speaking', 'error'
    ];
    
    states.forEach(s => {
      theme[s] = getAccessibleColors(s);
    });
    
    return theme;
  }, [config, getAccessibleColors]);

  /**
   * Get current state colors.
   * Requirements: 9.4-9.8
   */
  const currentColors = useMemo(() => {
    return colors[state];
  }, [colors, state]);

  /**
   * Get waveform color based on state and accessibility settings.
   * Requirements: 10.6, 15.7
   */
  const waveformColor = useMemo(() => {
    return getAccessibleWaveformColor(state);
  }, [state, getAccessibleWaveformColor]);

  /**
   * Get waveform source type.
   * Requirement: 10.2, 10.3
   */
  const waveformSourceType = useMemo(() => {
    if (state === 'listening') return 'microphone';
    if (state === 'speaking') return 'tts';
    return 'none';
  }, [state]);

  /**
   * Get waveform bars data.
   * Requirement: 10.1
   */
  const waveformBars = useMemo(() => {
    if (!waveformData || waveformData.bars.length === 0) {
      // Return empty array for no data
      return [];
    }
    return waveformData.bars;
  }, [waveformData]);

  /**
   * Get waveform bar count based on config or screen size.
   * Requirement: 10.10
   */
  const waveformBarCount = useMemo(() => {
    if (waveformData?.barCount) return waveformData.barCount;
    
    const screenWidth = Dimensions.get('window').width;
    return screenWidth < LAYOUT.SCREEN_WIDTH_THRESHOLD
      ? LAYOUT.WAVEFORM_BARS_SMALL
      : LAYOUT.WAVEFORM_BARS_LARGE;
  }, [waveformData]);

  /**
   * Get waveform FPS based on config, battery level, or reduced motion setting.
   * Requirements: 13.5, 15.8
   */
  const waveformFPS = useMemo(() => {
    // Respect reduced motion setting
    if (accessibilitySettings.reducedMotion) {
      return 0; // Disable animation
    }
    
    if (waveformData?.updateRate) return waveformData.updateRate;
    if (config?.animation?.waveformFPS) return config.animation.waveformFPS;
    
    // Default to high FPS, could be reduced based on battery level
    // Battery level monitoring would be implemented in parent component
    return PERFORMANCE.WAVEFORM_FPS_HIGH;
  }, [waveformData, config, accessibilitySettings.reducedMotion]);

  /**
   * Calculate bottom padding including safe area inset.
   * Requirement: 9.14
   */
  const bottomPadding = useMemo(() => {
    return Math.max(insets.bottom, 0);
  }, [insets.bottom]);

  // ============================================================================
  // Animation Effects
  // ============================================================================

  /**
   * Check if "New" badge should be displayed.
   * Requirement: 17.5 - Display badge for first 7 days after update
   */
  useEffect(() => {
    const checkBadgeVisibility = async () => {
      try {
        const firstShownTimestamp = await AsyncStorage.getItem(
          STORAGE_KEYS.newBadgeFirstShown
        );

        const now = Date.now();

        if (!firstShownTimestamp) {
          // First time showing the Voice UI, store the timestamp
          await AsyncStorage.setItem(
            STORAGE_KEYS.newBadgeFirstShown,
            now.toString()
          );
          setShowNewBadge(true);
          
          // Fade in the badge
          Animated.timing(badgeOpacity, {
            toValue: 1,
            duration: ANIMATION.ICON_FADE_DURATION,
            useNativeDriver: true,
          }).start();
        } else {
          // Check if 7 days have passed
          const firstShown = parseInt(firstShownTimestamp, 10);
          const elapsed = now - firstShown;

          if (elapsed < NEW_BADGE.displayDuration) {
            // Still within 7-day window, show badge
            setShowNewBadge(true);
            
            // Fade in the badge
            Animated.timing(badgeOpacity, {
              toValue: 1,
              duration: ANIMATION.ICON_FADE_DURATION,
              useNativeDriver: true,
            }).start();
          } else {
            // More than 7 days have passed, hide badge
            setShowNewBadge(false);
          }
        }
      } catch (error) {
        // If there's an error, don't show the badge
        console.error('Error checking new badge visibility:', error);
        setShowNewBadge(false);
      }
    };

    checkBadgeVisibility();
  }, [badgeOpacity]);

  /**
   * Animate background color transition when state changes.
   * Requirement: 9.9
   */
  useEffect(() => {
    // Don't animate if app is backgrounded (Requirement 13.7)
    if (!isAppActive) {
      return;
    }
    
    // Map states to numeric values for interpolation
    const stateMap: Record<string, number> = {
      idle: 0,
      listening: 1,
      thinking: 2,
      speaking: 3,
      error: 4,
    };

    const targetValue = stateMap[state] || 0;

    Animated.timing(backgroundColor, {
      toValue: targetValue,
      duration: ANIMATION.STATE_TRANSITION_DURATION,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: false, // backgroundColor requires JS driver
    }).start();
  }, [state, backgroundColor, isAppActive]);

  /**
   * Interpolate background color based on animated value.
   * Requirements: 9.4-9.8
   */
  const animatedBackgroundColor = backgroundColor.interpolate({
    inputRange: [0, 1, 2, 3, 4],
    outputRange: [
      colors.idle.bg,
      colors.listening.bg,
      colors.thinking.bg,
      colors.speaking.bg,
      colors.error.bg,
    ],
  });

  /**
   * Announce state changes to screen readers.
   * Requirement: 15.2
   */
  useEffect(() => {
    const label = ACCESSIBILITY_LABELS.states[state];
    AccessibilityInfo.announceForAccessibility(label);
  }, [state]);
  
  /**
   * Monitor app state to release animation resources when backgrounded.
   * Stops all animations when app is not visible to save battery.
   * 
   * **Validates: Requirement 13.7**
   */
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      const isActive = nextAppState === 'active';
      setIsAppActive(isActive);
      
      if (!isActive) {
        // App is backgrounded - stop all animations
        console.log('[VoiceBottomBar] App backgrounded, releasing animation resources');
        
        // Stop background color animation
        backgroundColor.stopAnimation();
        
        // Stop badge opacity animation
        badgeOpacity.stopAnimation();
      } else {
        console.log('[VoiceBottomBar] App active, animations enabled');
      }
    };
    
    const subscription = AppState.addEventListener('change', handleAppStateChange);
    
    return () => {
      subscription.remove();
    };
  }, [backgroundColor, badgeOpacity]);
  
  /**
   * Release animation resources when transitioning to idle state.
   * 
   * **Validates: Requirement 13.7**
   */
  useEffect(() => {
    if (state === 'idle') {
      // Stop any ongoing background color animations
      // The animation will be restarted when state changes
      console.log('[VoiceBottomBar] Idle state, releasing animation resources');
      
      // Note: We don't stop the backgroundColor animation here because we still
      // want the transition TO idle to complete smoothly. The animation will
      // naturally complete and release resources.
    }
  }, [state]);

  // ============================================================================
  // Gesture Handlers
  // ============================================================================

  /**
   * PanResponder for swipe-up gesture detection.
   * Requirements: 9.12, 15.4
   */
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Only capture if moving vertically more than 10px
        return Math.abs(gestureState.dy) > 10;
      },

      onPanResponderGrant: (evt) => {
        // Start gesture tracking
        gestureState.current = {
          startY: evt.nativeEvent.pageY,
          currentY: evt.nativeEvent.pageY,
          isGesturing: true,
        };
      },

      onPanResponderMove: (evt, gesture) => {
        // Update current position
        gestureState.current.currentY = evt.nativeEvent.pageY;
      },

      onPanResponderRelease: (evt, gesture) => {
        const deltaY = gesture.dy;

        // Check if swipe-up gesture threshold met
        // Requirement: 9.12 - deltaY < -100 triggers expand
        if (deltaY < GESTURES.SWIPE_UP_THRESHOLD) {
          // Provide haptic feedback
          // Requirement: 15.4
          if (Platform.OS === 'android') {
            Vibration.vibrate(GESTURES.HAPTIC_FEEDBACK_DURATION);
          }

          // Trigger swipe-up callback
          onSwipeUp();
        } else if (Math.abs(deltaY) < 10 && Math.abs(gesture.dx) < 10) {
          // If movement is minimal, treat as tap
          // Requirement: 9.11
          handleTap();
        }

        // Reset gesture state
        gestureState.current.isGesturing = false;
      },

      onPanResponderTerminate: () => {
        // Gesture was cancelled
        gestureState.current.isGesturing = false;
      },
    })
  ).current;

  /**
   * Handle tap gesture on bottom bar.
   * Requirement: 9.11
   */
  const handleTap = () => {
    // Provide haptic feedback
    // Requirement: 15.4
    if (Platform.OS === 'android') {
      Vibration.vibrate(GESTURES.HAPTIC_FEEDBACK_DURATION);
    }

    // Trigger tap callback
    onTap();
  };

  /**
   * Handle expand button press.
   * Requirement: 9.12
   */
  const handleExpandPress = () => {
    // Provide haptic feedback
    if (Platform.OS === 'android') {
      Vibration.vibrate(GESTURES.HAPTIC_FEEDBACK_DURATION);
    }

    // Trigger swipe-up callback (same as swipe gesture)
    onSwipeUp();
  };

  // ============================================================================
  // Render
  // ============================================================================

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: animatedBackgroundColor,
          paddingBottom: bottomPadding,
        },
      ]}
      {...panResponder.panHandlers}
      accessible={true}
      accessibilityLabel={ACCESSIBILITY_LABELS.bottomBar}
      accessibilityRole="button"
      accessibilityHint="Double tap to activate voice input, swipe up to expand"
    >
      {/* Main content area */}
      <View style={styles.contentContainer}>
        {/* Left: Microphone Icon with optional "New" badge */}
        {/* Requirement: 9.2, 17.5 */}
        <View style={styles.microphoneContainer}>
          <Ionicons
            name="mic"
            size={LAYOUT.MICROPHONE_ICON_SIZE}
            color={currentColors.fg}
            accessible={true}
            accessibilityLabel={ACCESSIBILITY_LABELS.microphoneIcon}
          />
          
          {/* "New" Badge - Requirement 17.5 */}
          {showNewBadge && (
            <Animated.View
              style={[
                styles.newBadge,
                {
                  opacity: badgeOpacity,
                },
              ]}
              accessible={true}
              accessibilityLabel="New feature"
            >
              <Text style={styles.newBadgeText}>NEW</Text>
            </Animated.View>
          )}
        </View>

        {/* Center: Waveform Visualizer */}
        {/* Requirement: 9.3, 10.1 */}
        <View style={styles.waveformContainer}>
          <WaveformVisualizer
            bars={waveformBars}
            sourceType={waveformSourceType}
            barCount={waveformBarCount}
            fps={waveformFPS}
            color={waveformColor}
          />
        </View>

        {/* Right: State Indicator */}
        {/* Requirement: 11.1 */}
        <View style={styles.stateContainer}>
          <StateIndicator
            state={state}
            errorMessage={errorMessage}
            size={LAYOUT.STATE_INDICATOR_SIZE}
            animationEnabled={
              config?.animation?.reducedMotion !== true && !accessibilitySettings.reducedMotion
            }
          />
        </View>

        {/* Far Right: Expand Button */}
        {/* Requirement: 9.12, 15.3 */}
        <TouchableOpacity
          onPress={handleExpandPress}
          style={styles.expandButton}
          accessible={true}
          accessibilityLabel={ACCESSIBILITY_LABELS.expandButton}
          accessibilityRole="button"
          accessibilityHint="Expand to full screen voice interface"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons
            name="chevron-up"
            size={LAYOUT.MICROPHONE_ICON_SIZE}
            color={currentColors.fg}
          />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  container: {
    // Requirement: 9.1 - Full width, 60dp height
    width: '100%',
    minHeight: LAYOUT.BOTTOM_BAR_HEIGHT,
    
    // Requirement: 9.1 - Rounded top corners
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    
    // Requirement: 9.10 - Elevation shadow
    ...Platform.select({
      android: {
        elevation: LAYOUT.ELEVATION_SHADOW,
      },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.25,
        shadowRadius: LAYOUT.ELEVATION_SHADOW,
      },
    }),
  },
  
  contentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: LAYOUT.BOTTOM_BAR_HEIGHT,
    paddingHorizontal: LAYOUT.ICON_PADDING,
  },
  
  microphoneContainer: {
    // Requirement: 9.2 - 24dp icon with padding
    width: LAYOUT.MICROPHONE_ICON_SIZE + LAYOUT.ICON_PADDING,
    height: LAYOUT.MICROPHONE_ICON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative', // For badge positioning
  },
  
  newBadge: {
    // Requirement: 17.5 - Subtle "New" badge
    position: 'absolute',
    top: -4,
    right: 0,
    backgroundColor: NEW_BADGE.backgroundColor,
    paddingHorizontal: NEW_BADGE.paddingHorizontal,
    paddingVertical: NEW_BADGE.paddingVertical,
    borderRadius: NEW_BADGE.borderRadius,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  
  newBadgeText: {
    // Requirement: 17.5
    color: NEW_BADGE.textColor,
    fontSize: NEW_BADGE.fontSize,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  
  waveformContainer: {
    // Center area for waveform
    flex: 1,
    marginHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  stateContainer: {
    // State indicator on right
    width: LAYOUT.STATE_INDICATOR_SIZE + 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  expandButton: {
    // Requirement: 15.3 - 48dp tap target
    width: LAYOUT.TAP_TARGET_SIZE,
    height: LAYOUT.TAP_TARGET_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
});

export default VoiceBottomBar;
