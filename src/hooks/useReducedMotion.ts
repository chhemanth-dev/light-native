/**
 * useReducedMotion Hook
 * 
 * Custom React hook that detects and monitors the system's reduced motion preference
 * using React Native's AccessibilityInfo API. This supports accessibility requirement 15.8
 * for users who have enabled reduce motion settings on their device.
 * 
 * **Validates: Requirement 15.8**
 * 
 * @module hooks/useReducedMotion
 */

import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Custom hook to detect and monitor reduced motion preference.
 * 
 * This hook:
 * - Checks if the user has enabled reduce motion settings on their device
 * - Listens for changes to the reduce motion setting in real-time
 * - Returns a boolean indicating whether reduced motion is currently enabled
 * 
 * **Usage:**
 * ```tsx
 * const isReducedMotionEnabled = useReducedMotion();
 * 
 * if (isReducedMotionEnabled) {
 *   // Disable animations, use instant transitions
 * } else {
 *   // Use full animations
 * }
 * ```
 * 
 * **Validates: Requirement 15.8**
 * 
 * @returns {boolean} True if reduced motion is enabled, false otherwise
 */
export function useReducedMotion(): boolean {
  const [isReducedMotionEnabled, setIsReducedMotionEnabled] = useState<boolean>(false);

  useEffect(() => {
    // Initial check for reduced motion preference
    const checkReducedMotion = async () => {
      try {
        const isEnabled = await AccessibilityInfo.isReduceMotionEnabled();
        console.log('[useReducedMotion] Initial reduced motion state:', isEnabled);
        setIsReducedMotionEnabled(isEnabled);
      } catch (error) {
        console.error('[useReducedMotion] Error checking reduced motion preference:', error);
        // Default to false if unable to determine
        setIsReducedMotionEnabled(false);
      }
    };

    checkReducedMotion();

    // Listen for changes to reduced motion setting
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (isEnabled: boolean) => {
        console.log('[useReducedMotion] Reduced motion setting changed:', isEnabled);
        setIsReducedMotionEnabled(isEnabled);
      }
    );

    // Cleanup listener on unmount
    return () => {
      subscription.remove();
    };
  }, []);

  return isReducedMotionEnabled;
}
