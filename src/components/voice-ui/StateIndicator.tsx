/**
 * StateIndicator Component
 * 
 * Visual indicator showing the assistant's current state with appropriate
 * icons and animations. Supports:
 * - Different icons for each state (idle, listening, thinking, speaking, error)
 * - Smooth fade transitions between states
 * - Continuous rotation for thinking state
 * - Pulse animation for speaking state
 * - Shake animation for error state
 * - Error message display with auto-dismiss
 * - Accessibility support for screen readers
 * 
 * **Validates: Requirements 11.1-11.10**
 * 
 * @module components/voice-ui/StateIndicator
 */

import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Animated, StyleSheet, AccessibilityInfo, ViewStyle, AppState, AppStateStatus } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { StateIndicatorProps } from './types';
import { 
  ANIMATION, 
  STATE_ANIMATIONS, 
  TYPOGRAPHY, 
  ACCESSIBILITY_LABELS,
  HIGH_CONTRAST_COLORS,
  STATE_COLORS,
} from './constants';
import type { AssistantState } from '../../lib/rl/types';
import { useAccessibility } from './hooks/useAccessibility';

/**
 * Icon mapping for each assistant state.
 * Requirements: 11.1
 */
const STATE_ICONS: Record<AssistantState, keyof typeof Ionicons.glyphMap> = {
  idle: 'mic-outline',
  listening: 'mic',
  thinking: 'bulb-outline',
  speaking: 'volume-high',
  error: 'close-circle',
};

/**
 * StateIndicator Component
 * 
 * Requirements:
 * - 11.1: Display different icons for each state
 * - 11.2: Render icon with size 24dp and color white
 * - 11.3: Animate icon change with 200ms fade transition
 * - 11.4: Rotate brain icon continuously at 120 degrees per second (thinking)
 * - 11.5: Pulse speaker icon scaling between 1.0x and 1.15x (speaking)
 * - 11.6: Shake X icon with 3 rapid oscillations over 300ms (error)
 * - 11.7: Display error message below icon (12sp, red color)
 * - 11.8: Auto-dismiss error message after 5 seconds
 * - 11.10: Support accessibility labels for screen readers
 */
export const StateIndicator: React.FC<StateIndicatorProps> = (props) => {
  const {
    state,
    errorMessage,
    size = 24,
    animationEnabled = true,
    style,
  } = props;
  
  /**
   * Detect accessibility preferences including high contrast mode.
   * Requirement: 15.6, 15.8
   */
  const { highContrastEnabled, reducedMotionEnabled } = useAccessibility();
  
  /**
   * Determine if animations should be enabled.
   * Animations are disabled if either:
   * - animationEnabled prop is false
   * - Reduced motion is enabled (Requirement 15.8)
   */
  const shouldAnimate = animationEnabled && !reducedMotionEnabled;
  
  // Animated values for different animations
  const opacity = useRef(new Animated.Value(1)).current;
  const rotation = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const errorOpacity = useRef(new Animated.Value(0)).current;

  // State for tracking previous state and error auto-dismiss
  const [prevState, setPrevState] = useState<AssistantState>(state);
  const [displayError, setDisplayError] = useState<string | undefined>(errorMessage);
  const errorTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const animationRef = useRef<Animated.CompositeAnimation | null>(null);
  
  /**
   * Track app state to stop animations when backgrounded.
   * Requirement: 13.7
   */
  const [isAppActive, setIsAppActive] = useState(true);

  /**
   * State transition animation
   * Requirement: 11.3 - Fade transition when state changes (200ms)
   * Requirement: 15.8 - Disable animations when reduced motion is enabled
   */
  useEffect(() => {
    if (!shouldAnimate || !isAppActive) return;

    if (prevState !== state) {
      // Fade out old icon
      Animated.timing(opacity, {
        toValue: 0,
        duration: ANIMATION.ICON_FADE_DURATION / 2,
        useNativeDriver: true,
      }).start(() => {
        // Update state and fade in new icon
        setPrevState(state);
        Animated.timing(opacity, {
          toValue: 1,
          duration: ANIMATION.ICON_FADE_DURATION / 2,
          useNativeDriver: true,
        }).start();
      });
    }
  }, [state, prevState, shouldAnimate, opacity, isAppActive]);

  /**
   * Thinking state rotation animation
   * Requirement: 11.4 - Continuous 360° rotation at 120 degrees per second
   * Requirement: 15.8 - Disable animation when reduced motion is enabled
   */
  useEffect(() => {
    if (!shouldAnimate || !isAppActive) return;

    // Stop any existing animation
    if (animationRef.current) {
      animationRef.current.stop();
      animationRef.current = null;
    }

    if (state === 'thinking') {
      // Reset rotation value
      rotation.setValue(0);

      // Create looping rotation animation
      // 120 degrees per second = 3 seconds for full 360° rotation
      animationRef.current = Animated.loop(
        Animated.timing(rotation, {
          toValue: 1,
          duration: ANIMATION.THINKING_ROTATION_PERIOD,
          useNativeDriver: true,
        })
      );
      animationRef.current.start();
    } else {
      // Reset rotation when not thinking
      rotation.setValue(0);
    }

    return () => {
      if (animationRef.current) {
        animationRef.current.stop();
        animationRef.current = null;
      }
    };
  }, [state, shouldAnimate, rotation, isAppActive]);

  /**
   * Speaking state pulse animation
   * Requirement: 11.5 - Gentle scale pulse (1.0x to 1.15x) during TTS
   * Requirement: 15.8 - Disable animation when reduced motion is enabled
   */
  useEffect(() => {
    if (!shouldAnimate) return;

    // Stop any existing animation
    if (animationRef.current) {
      animationRef.current.stop();
      animationRef.current = null;
    }

    if (state === 'speaking') {
      // Reset scale value
      scale.setValue(STATE_ANIMATIONS.speakingPulseMin);

      // Create looping pulse animation
      animationRef.current = Animated.loop(
        Animated.sequence([
          Animated.timing(scale, {
            toValue: STATE_ANIMATIONS.speakingPulseMax,
            duration: ANIMATION.SPEAKING_PULSE_PERIOD / 2,
            useNativeDriver: true,
          }),
          Animated.timing(scale, {
            toValue: STATE_ANIMATIONS.speakingPulseMin,
            duration: ANIMATION.SPEAKING_PULSE_PERIOD / 2,
            useNativeDriver: true,
          }),
        ])
      );
      animationRef.current.start();
    } else {
      // Reset scale when not speaking
      scale.setValue(1);
    }

    return () => {
      if (animationRef.current) {
        animationRef.current.stop();
        animationRef.current = null;
      }
    };
  }, [state, shouldAnimate, scale]);

  /**
   * Error state shake animation
   * Requirement: 11.6 - 3 rapid oscillations over 300ms
   * Requirement: 15.8 - Disable animation when reduced motion is enabled
   */
  useEffect(() => {
    if (!shouldAnimate) return;

    if (state === 'error') {
      // Reset translation
      translateX.setValue(0);

      // Create shake sequence
      const shakeDistance = STATE_ANIMATIONS.errorShakeDistance;
      const oscillations = STATE_ANIMATIONS.errorShakeOscillations;
      const duration = ANIMATION.ERROR_SHAKE_DURATION / (oscillations * 2);

      const shakeSequence: Animated.CompositeAnimation[] = [];
      for (let i = 0; i < oscillations; i++) {
        shakeSequence.push(
          Animated.timing(translateX, {
            toValue: shakeDistance,
            duration: duration,
            useNativeDriver: true,
          }),
          Animated.timing(translateX, {
            toValue: -shakeDistance,
            duration: duration,
            useNativeDriver: true,
          })
        );
      }
      // Return to center
      shakeSequence.push(
        Animated.timing(translateX, {
          toValue: 0,
          duration: duration,
          useNativeDriver: true,
        })
      );

      Animated.sequence(shakeSequence).start();
    } else {
      // Reset translation when not in error state
      translateX.setValue(0);
    }
  }, [state, shouldAnimate, translateX]);

  /**
   * Error message display and auto-dismiss
   * Requirements: 11.7, 11.8 - Display error message, auto-dismiss after 5 seconds
   */
  useEffect(() => {
    // Clear existing timeout
    if (errorTimeoutRef.current) {
      clearTimeout(errorTimeoutRef.current);
      errorTimeoutRef.current = null;
    }

    if (state === 'error' && errorMessage) {
      // Show error message
      setDisplayError(errorMessage);
      errorOpacity.setValue(0);
      Animated.timing(errorOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();

      // Auto-dismiss after 5 seconds
      // Requirement: 11.8
      errorTimeoutRef.current = setTimeout(() => {
        Animated.timing(errorOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }).start(() => {
          setDisplayError(undefined);
        });
      }, ANIMATION.ERROR_AUTO_DISMISS_TIMEOUT);
    } else if (state !== 'error') {
      // Clear error message when state changes
      Animated.timing(errorOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(() => {
        setDisplayError(undefined);
      });
    }

    return () => {
      if (errorTimeoutRef.current) {
        clearTimeout(errorTimeoutRef.current);
        errorTimeoutRef.current = null;
      }
    };
  }, [state, errorMessage, errorOpacity]);

  /**
   * Announce state changes to screen readers
   * Requirement: 11.10 - Accessibility support
   */
  useEffect(() => {
    const label = ACCESSIBILITY_LABELS.states[state];
    AccessibilityInfo.announceForAccessibility(label);
  }, [state]);
  
  /**
   * Monitor app state to release animation resources when backgrounded.
   * 
   * **Validates: Requirement 13.7**
   */
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      const isActive = nextAppState === 'active';
      setIsAppActive(isActive);
      
      if (!isActive) {
        // App is backgrounded - stop all animations
        console.log('[StateIndicator] App backgrounded, releasing animation resources');
        
        // Stop ongoing animations
        if (animationRef.current) {
          animationRef.current.stop();
          animationRef.current = null;
        }
        
        // Stop all animated values
        opacity.stopAnimation();
        rotation.stopAnimation();
        scale.stopAnimation();
        translateX.stopAnimation();
        errorOpacity.stopAnimation();
      } else {
        console.log('[StateIndicator] App active, animations enabled');
      }
    };
    
    const subscription = AppState.addEventListener('change', handleAppStateChange);
    
    return () => {
      subscription.remove();
    };
  }, [opacity, rotation, scale, translateX, errorOpacity]);
  
  /**
   * Release animation resources when transitioning to idle state.
   * 
   * **Validates: Requirement 13.7**
   */
  useEffect(() => {
    if (state === 'idle') {
      console.log('[StateIndicator] Idle state, stopping continuous animations');
      
      // Stop any ongoing looping animations
      if (animationRef.current) {
        animationRef.current.stop();
        animationRef.current = null;
      }
      
      // Reset animated values to default
      rotation.setValue(0);
      scale.setValue(1);
      translateX.setValue(0);
    }
  }, [state, rotation, scale, translateX]);

  // Calculate rotation interpolation
  const rotationDeg = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  // Get the icon name for current state
  const iconName = STATE_ICONS[state];
  
  /**
   * Get icon color based on high contrast mode and current state.
   * Requirement: 15.6 - Use colors with 4.5:1 contrast ratio in high contrast mode
   */
  const iconColor = highContrastEnabled 
    ? HIGH_CONTRAST_COLORS[state].fg 
    : STATE_COLORS[state].fg;

  // Compose animated style
  const animatedIconStyle = {
    opacity,
    transform: [
      { rotate: state === 'thinking' ? rotationDeg : '0deg' },
      { scale: state === 'speaking' ? scale : 1 },
      { translateX: state === 'error' ? translateX : 0 },
    ],
  };

  return (
    <View style={[styles.container, style]}>
      {/* State Icon */}
      {/* Requirements: 11.1, 11.2 - Display icon with size and color */}
      <Animated.View
        style={[styles.iconContainer, animatedIconStyle]}
        accessible={true}
        accessibilityLabel={ACCESSIBILITY_LABELS.stateIndicator}
        accessibilityHint={ACCESSIBILITY_LABELS.states[state]}
        accessibilityRole="image"
      >
        <Ionicons
          name={iconName}
          size={size}
          color={iconColor}
        />
      </Animated.View>

      {/* Error Message */}
      {/* Requirement: 11.7 - Display error message text below icon */}
      {displayError && (
        <Animated.View
          style={[styles.errorContainer, { opacity: errorOpacity }]}
          accessible={true}
          accessibilityLabel={`Error: ${displayError}`}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <Text style={styles.errorText}>{displayError}</Text>
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorContainer: {
    marginTop: 8,
    paddingHorizontal: 8,
    maxWidth: 200,
  },
  errorText: {
    // Requirement: 11.7 - Font size 12sp, red color
    fontSize: TYPOGRAPHY.errorMessageSize,
    color: '#FF3333',
    textAlign: 'center',
    fontWeight: '500',
  },
});

export default StateIndicator;
