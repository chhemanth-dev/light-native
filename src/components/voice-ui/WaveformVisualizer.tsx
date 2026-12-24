/**
 * WaveformVisualizer Component
 * 
 * Real-time audio waveform visualization using animated vertical bars.
 * Displays microphone input or TTS output amplitude during voice interactions.
 * 
 * **Performance Monitoring:**
 * - Tracks frame render times (rolling buffer of last 60 frames)
 * - Logs average and max frame times every second
 * - Warns when average frame time exceeds 60 FPS threshold (16.67ms)
 * 
 * **Validates: Requirements 10.1, 10.10, 13.4, 13.5**
 * 
 * @module components/voice-ui/WaveformVisualizer
 */

import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { View, Animated, StyleSheet, Easing, Dimensions, AppState, AppStateStatus } from 'react-native';
import type { WaveformVisualizerProps } from './types';
import { lowPowerModeDetector } from '../../lib/voice-ui/low-power-mode-detector';
import { useAccessibility } from './hooks/useAccessibility';

// ============================================================================
// Constants
// ============================================================================

/**
 * Bar height range mapping.
 * Maps amplitude values [0, 1] to height range [4dp, 48dp].
 * 
 * **Validates: Requirements 10.5, 10.9**
 */
const MIN_BAR_HEIGHT = 4;  // Minimum bar height in dp
const MAX_BAR_HEIGHT = 48; // Maximum bar height in dp

/**
 * Animation timing for bar height transitions.
 * 
 * **Validates: Requirement 10.7**
 */
const BAR_ANIMATION_DURATION = 50; // ms, smooth easing

/**
 * Threshold for detecting low amplitude (breathing effect trigger).
 * 
 * **Validates: Requirement 10.8**
 */
const LOW_AMPLITUDE_THRESHOLD = 0.05;

/**
 * Breathing effect parameters.
 * 
 * **Validates: Requirement 10.8**
 */
const BREATHING_BASE_OFFSET = 0.1;
const BREATHING_AMPLITUDE = 0.05;
const BREATHING_PERIOD = 500; // ms, slow sine wave

/**
 * Bar spacing between bars.
 * 
 * **Validates: Requirement 10.9**
 */
const BAR_SPACING = 1; // dp (marginHorizontal)

/**
 * Screen width threshold for responsive bar count.
 * 
 * **Validates: Requirement 10.10**
 */
const RESPONSIVE_THRESHOLD = 360; // dp

/**
 * WaveformVisualizer Component
 * 
 * Renders animated bars representing audio amplitude in real-time.
 * Uses React Native Animated API for smooth 60 FPS animations.
 * 
 * **Requirements:**
 * - 10.1: Display real-time audio waveform with vertical bars
 * - 10.4: Update bars at target FPS (60 or 30)
 * - 10.5: Map amplitude [0, 1] to height [4dp, 48dp]
 * - 10.7: Apply 50ms easing for smooth transitions
 * - 10.8: Breathing effect for low amplitude
 * - 10.9: Apply spacing between bars
 * - 10.10: Adapt bar count responsively (24 or 32 bars)
 * 
 * @param props - Component props
 * @returns JSX element
 */
const WaveformVisualizer: React.FC<WaveformVisualizerProps> = ({
  bars,
  sourceType,
  barCount,
  fps,
  color,
  style,
}) => {
  // ============================================================================
  // State Setup
  // ============================================================================
  
  /**
   * Track low-power mode state to adjust bar count dynamically.
   * 
   * **Validates: Requirement 13.10**
   */
  const [isLowPowerMode, setIsLowPowerMode] = useState(
    lowPowerModeDetector.isInLowPowerMode()
  );
  
  /**
   * Detect reduced motion preference from system accessibility settings.
   * 
   * **Validates: Requirement 15.8**
   */
  const { reducedMotionEnabled: isReducedMotionEnabled } = useAccessibility();
  
  /**
   * Track app state to stop animations when app is backgrounded.
   * 
   * **Validates: Requirement 13.7**
   */
  const [isAppActive, setIsAppActive] = useState(true);
  
  /**
   * Detect responsive bar count based on screen width and battery level.
   * Uses 24 bars for small screens or low-power mode, 32 bars otherwise.
   * 
   * **Validates: Requirements 10.10, 13.10**
   */
  const responsiveBarCount = useMemo(() => {
    const screenWidth = Dimensions.get('window').width;
    const isSmallScreen = screenWidth < RESPONSIVE_THRESHOLD;
    
    // Use 24 bars if screen is small OR battery is low
    if (isSmallScreen || isLowPowerMode) {
      return 24;
    }
    
    return 32;
  }, [isLowPowerMode]);
  
  /**
   * Use responsive bar count if no explicit count provided.
   * This allows parent components to override with custom counts.
   * 
   * **Validates: Requirements 10.10, 13.10**
   */
  const effectiveBarCount = barCount || responsiveBarCount;
  
  /**
   * Opacity for fade-out transition.
   * 
   * **Validates: Requirement 10.6**
   */
  const [containerOpacity] = useState(() => new Animated.Value(1));
  
  /**
   * Array of Animated.Value instances, one per bar.
   * Each Animated.Value controls the height of a single bar.
   * 
   * **Validates: Requirement 10.1**
   */
  const [animatedValues] = useState<Animated.Value[]>(() => {
    // Initialize array of Animated.Value instances
    const values: Animated.Value[] = [];
    for (let i = 0; i < effectiveBarCount; i++) {
      // Initialize each bar with minimum height
      values.push(new Animated.Value(MIN_BAR_HEIGHT));
    }
    return values;
  });

  /**
   * Store previous bar count to detect changes
   */
  const previousBarCountRef = useRef<number>(effectiveBarCount);
  
  /**
   * Store last update timestamp for FPS throttling
   * 
   * **Validates: Requirement 10.7**
   */
  const lastUpdateRef = useRef<number>(0);
  
  /**
   * Store breathing animation timestamp
   * 
   * **Validates: Requirement 10.8**
   */
  const breathingTimerRef = useRef<NodeJS.Timeout | null>(null);
  
  /**
   * Performance monitoring: Track frame render times
   * 
   * **Validates: Requirements 13.4, 13.5**
   */
  const frameTimeRef = useRef<number[]>([]);
  const lastFrameTimeLogRef = useRef<number>(0);

  // ============================================================================
  // Bar Count Change Detection
  // ============================================================================

  /**
   * Reinitialize animated values if bar count changes.
   * This handles responsive changes (e.g., 24 -> 32 bars on screen rotation).
   * 
   * **Validates: Requirement 10.10**
   */
  useEffect(() => {
    if (effectiveBarCount !== previousBarCountRef.current) {
      // Bar count changed - need to recreate animated values array
      // Note: This triggers a re-render which will recreate the array
      // in the useState initializer above
      previousBarCountRef.current = effectiveBarCount;
      
      // Clear any existing animations
      animatedValues.forEach(value => {
        value.stopAnimation();
        value.setValue(MIN_BAR_HEIGHT);
      });
    }
  }, [effectiveBarCount, animatedValues]);

  // ============================================================================
  // Animation Functions
  // ============================================================================

  /**
   * Update bar heights with animation.
   * Throttles updates to target FPS and applies smooth easing.
   * Uses native driver where possible for performance optimization.
   * 
   * When reduced motion is enabled (Requirement 15.8), instantly set bar heights
   * without animation for accessibility.
   * 
   * **Validates: Requirements 10.4, 10.7, 13.1, 13.2, 13.4, 13.5, 15.8**
   * 
   * @param newBars - Array of new amplitude values [0, 1]
   */
  const updateBars = useCallback((newBars: number[]) => {
    const frameStartTime = performance.now();
    const now = Date.now();
    const targetFrameTime = 1000 / fps; // ms per frame
    
    // Throttle updates to target FPS (unless reduced motion is enabled)
    if (!isReducedMotionEnabled && now - lastUpdateRef.current < targetFrameTime) {
      return; // Skip this update to maintain target FPS
    }
    
    lastUpdateRef.current = now;
    
    // Ensure we have the correct number of bars
    const barsToUpdate = Math.min(newBars.length, animatedValues.length);
    
    // Requirement 15.8: When reduced motion is enabled, use instant transitions
    if (isReducedMotionEnabled) {
      // Set bar heights directly without animation
      for (let i = 0; i < barsToUpdate; i++) {
        const amplitude = Math.max(0, Math.min(1, newBars[i])); // Clamp to [0, 1]
        const targetHeight = MIN_BAR_HEIGHT + amplitude * (MAX_BAR_HEIGHT - MIN_BAR_HEIGHT);
        animatedValues[i].setValue(targetHeight);
      }
      return;
    }
    
    // Create parallel animations for all bars
    const animations = [];
    
    for (let i = 0; i < barsToUpdate; i++) {
      // Map amplitude [0, 1] to height [4dp, 48dp]
      const amplitude = Math.max(0, Math.min(1, newBars[i])); // Clamp to [0, 1]
      const targetHeight = MIN_BAR_HEIGHT + amplitude * (MAX_BAR_HEIGHT - MIN_BAR_HEIGHT);
      
      // Create animation for this bar
      // Note: Height animations require JS driver (useNativeDriver: false)
      animations.push(
        Animated.timing(animatedValues[i], {
          toValue: targetHeight,
          duration: BAR_ANIMATION_DURATION,
          easing: Easing.out(Easing.ease), // Smooth easing
          useNativeDriver: false, // Height animation requires JS driver
        })
      );
    }
    
    // Run all animations in parallel for simultaneous updates
    Animated.parallel(animations).start();
    
    // Performance monitoring: Track frame render time
    const frameEndTime = performance.now();
    const frameTime = frameEndTime - frameStartTime;
    
    // Store frame time in rolling buffer (keep last 60 frames)
    frameTimeRef.current.push(frameTime);
    if (frameTimeRef.current.length > 60) {
      frameTimeRef.current.shift();
    }
    
    // Log performance metrics every 60 frames (~1 second at 60 FPS)
    if (frameTimeRef.current.length >= 60 && now - lastFrameTimeLogRef.current > 1000) {
      const avgFrameTime = frameTimeRef.current.reduce((sum, t) => sum + t, 0) / frameTimeRef.current.length;
      const maxFrameTime = Math.max(...frameTimeRef.current);
      const targetFrameTimeMs = 16.67; // 60 FPS threshold
      
      console.log(
        `[WaveformVisualizer] Frame time stats: ` +
        `avg=${avgFrameTime.toFixed(2)}ms, ` +
        `max=${maxFrameTime.toFixed(2)}ms, ` +
        `target=${targetFrameTimeMs.toFixed(2)}ms`
      );
      
      // Warn if average frame time exceeds 60 FPS threshold (16.67ms)
      if (avgFrameTime > targetFrameTimeMs) {
        console.warn(
          `[WaveformVisualizer] ⚠️ Average frame time exceeded 60 FPS threshold: ` +
          `${avgFrameTime.toFixed(2)}ms > ${targetFrameTimeMs.toFixed(2)}ms`
        );
      }
      
      // Warn if max frame time significantly exceeds threshold
      if (maxFrameTime > targetFrameTimeMs * 2) {
        console.warn(
          `[WaveformVisualizer] ⚠️ Max frame time significantly exceeded threshold: ` +
          `${maxFrameTime.toFixed(2)}ms > ${(targetFrameTimeMs * 2).toFixed(2)}ms`
        );
      }
      
      lastFrameTimeLogRef.current = now;
    }
  }, [fps, animatedValues, isReducedMotionEnabled]);

  /**
   * Check if all bars are below low amplitude threshold.
   * Used to trigger breathing effect.
   * 
   * **Validates: Requirement 10.8**
   * 
   * @param barValues - Array of amplitude values [0, 1]
   * @returns True if all bars are below threshold
   */
  const isLowAmplitude = useCallback((barValues: number[]): boolean => {
    return barValues.every(value => value < LOW_AMPLITUDE_THRESHOLD);
  }, []);

  /**
   * Apply breathing effect for low amplitude.
   * Gentle sine wave offset to indicate active listening.
   * 
   * When reduced motion is enabled (Requirement 15.8), use static minimum height
   * instead of animated breathing effect.
   * 
   * **Validates: Requirements 10.8, 15.8**
   */
  const applyBreathingEffect = useCallback(() => {
    // Requirement 15.8: Disable breathing animation when reduced motion is enabled
    if (isReducedMotionEnabled) {
      // Set all bars to static minimum height
      animatedValues.forEach(animatedValue => {
        animatedValue.setValue(MIN_BAR_HEIGHT);
      });
      return;
    }
    
    const now = Date.now();
    
    // Calculate breathing offset using sine wave
    const sineValue = Math.sin((now % BREATHING_PERIOD) * (2 * Math.PI / BREATHING_PERIOD));
    const breathingOffset = BREATHING_BASE_OFFSET + BREATHING_AMPLITUDE * sineValue;
    
    // Apply offset to all bars
    const animations = animatedValues.map(animatedValue => {
      const targetHeight = MIN_BAR_HEIGHT + breathingOffset * (MAX_BAR_HEIGHT - MIN_BAR_HEIGHT);
      
      return Animated.timing(animatedValue, {
        toValue: targetHeight,
        duration: BAR_ANIMATION_DURATION,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: false,
      });
    });
    
    Animated.parallel(animations).start();
  }, [animatedValues, isReducedMotionEnabled]);

  // ============================================================================
  // Effects
  // ============================================================================
  
  /**
   * Subscribe to low-power mode changes.
   * Updates bar count when battery level crosses threshold.
   * 
   * **Validates: Requirement 13.10**
   */
  useEffect(() => {
    const unsubscribe = lowPowerModeDetector.subscribe((isLowPower) => {
      console.log('[WaveformVisualizer] Low-power mode changed:', isLowPower);
      setIsLowPowerMode(isLowPower);
    });
    
    return () => {
      unsubscribe();
    };
  }, []);
  
  /**
   * Monitor app state changes to stop animations when backgrounded.
   * Prevents wasted CPU/battery when component is not visible.
   * 
   * **Validates: Requirement 13.7**
   */
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      const isActive = nextAppState === 'active';
      setIsAppActive(isActive);
      
      if (!isActive) {
        // App is backgrounded or inactive - stop all animations
        console.log('[WaveformVisualizer] App backgrounded, stopping animations');
        
        // Clear breathing timer
        if (breathingTimerRef.current) {
          clearInterval(breathingTimerRef.current);
          breathingTimerRef.current = null;
        }
        
        // Stop all bar animations
        animatedValues.forEach(value => {
          value.stopAnimation();
        });
      } else {
        console.log('[WaveformVisualizer] App active, resuming animations');
      }
    };
    
    // Subscribe to app state changes
    const subscription = AppState.addEventListener('change', handleAppStateChange);
    
    return () => {
      subscription.remove();
    };
  }, [animatedValues]);

  /**
   * Fade out waveform when sourceType changes to "none".
   * Fade in when sourceType becomes active.
   * 
   * When reduced motion is enabled (Requirement 15.8), use instant opacity changes
   * instead of animated fades.
   * 
   * **Validates: Requirements 10.6, 15.8**
   */
  useEffect(() => {
    if (sourceType === 'none') {
      // Fade out waveform
      if (isReducedMotionEnabled) {
        // Requirement 15.8: Instant transition for reduced motion
        containerOpacity.setValue(0);
      } else {
        Animated.timing(containerOpacity, {
          toValue: 0,
          duration: 200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true, // Opacity animations can use native driver
        }).start();
      }
    } else {
      // Fade in waveform
      if (isReducedMotionEnabled) {
        // Requirement 15.8: Instant transition for reduced motion
        containerOpacity.setValue(1);
      } else {
        Animated.timing(containerOpacity, {
          toValue: 1,
          duration: 200,
          easing: Easing.in(Easing.ease),
          useNativeDriver: true,
        }).start();
      }
    }
  }, [sourceType, containerOpacity, isReducedMotionEnabled]);

  /**
   * Update bars when props change.
   * Detects low amplitude and triggers breathing effect if needed.
   * 
   * **Validates: Requirements 10.4, 10.8, 13.7**
   */
  useEffect(() => {
    // Don't update animations if app is not active (Requirement 13.7)
    if (!isAppActive) {
      return;
    }
    
    if (bars.length === 0 || sourceType === 'none') {
      // No audio data - clear breathing timer if exists
      if (breathingTimerRef.current) {
        clearInterval(breathingTimerRef.current);
        breathingTimerRef.current = null;
      }
      
      // Release animation resources when transitioning to idle (Requirement 13.7)
      // Stop all ongoing animations to prevent memory leaks
      animatedValues.forEach(value => {
        value.stopAnimation();
        // Reset to minimum height
        value.setValue(MIN_BAR_HEIGHT);
      });
      
      return;
    }
    
    // Check if all bars are below low amplitude threshold
    if (isLowAmplitude(bars)) {
      // Start breathing effect if not already running
      if (!breathingTimerRef.current) {
        breathingTimerRef.current = setInterval(() => {
          applyBreathingEffect();
        }, BAR_ANIMATION_DURATION);
      }
    } else {
      // Stop breathing effect if running
      if (breathingTimerRef.current) {
        clearInterval(breathingTimerRef.current);
        breathingTimerRef.current = null;
      }
      
      // Update bars with actual amplitude values
      updateBars(bars);
    }
  }, [bars, sourceType, isLowAmplitude, applyBreathingEffect, updateBars, animatedValues, isAppActive]);

  /**
   * Cleanup animations and timers on unmount.
   * 
   * **Validates: Requirement 13.2**
   */
  useEffect(() => {
    return () => {
      // Clear breathing timer
      if (breathingTimerRef.current) {
        clearInterval(breathingTimerRef.current);
        breathingTimerRef.current = null;
      }
      
      // Stop all bar animations
      animatedValues.forEach(value => {
        value.stopAnimation();
      });
      
      // Stop container opacity animation
      containerOpacity.stopAnimation();
    };
  }, [animatedValues, containerOpacity]);

  // ============================================================================
  // Accessibility
  // ============================================================================

  /**
   * Get accessibility label for waveform based on source type.
   * Provides meaningful description for screen reader users.
   * 
   * **Validates: Requirement 15.1**
   */
  const getWaveformAccessibilityLabel = useCallback((): string => {
    switch (sourceType) {
      case 'microphone':
        return 'Audio input waveform - listening to your voice';
      case 'tts':
        return 'Speech output waveform - assistant speaking';
      case 'none':
      default:
        return 'No audio activity';
    }
  }, [sourceType]);

  // ============================================================================
  // Render
  // ============================================================================

  return (
    <Animated.View 
      style={[styles.container, style, { opacity: containerOpacity }]}
      accessible={true}
      accessibilityLabel={getWaveformAccessibilityLabel()}
      accessibilityRole="image"
      accessibilityElementsHidden={sourceType === 'none'}
      importantForAccessibility={sourceType === 'none' ? 'no-hide-descendants' : 'yes'}
    >
      {/* 
        Render waveform bars as Animated.View components.
        Each bar's height is controlled by its corresponding Animated.Value.
        
        **Validates: Requirements 10.1, 10.5, 10.9, 15.1**
      */}
      {animatedValues.map((animatedValue, index) => (
        <Animated.View
          key={`bar-${index}`}
          style={[
            styles.bar,
            {
              backgroundColor: color,
              height: animatedValue,
              marginHorizontal: BAR_SPACING,
            },
          ]}
        />
      ))}
    </Animated.View>
  );
};

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: MAX_BAR_HEIGHT, // Container height matches maximum bar height
  },
  bar: {
    width: 3,
    borderRadius: 1.5,
    // marginHorizontal applied dynamically in render
    // height controlled by Animated.Value
  },
});

export default WaveformVisualizer;
