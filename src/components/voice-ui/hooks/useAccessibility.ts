/**
 * useAccessibility Hook
 * 
 * Custom React hook for detecting accessibility preferences including:
 * - High text contrast mode (AccessibilityInfo.isHighTextContrastEnabled)
 * - Reduced motion preference
 * - Screen reader status
 * 
 * **Validates: Requirement 15.6**
 * 
 * @module components/voice-ui/hooks/useAccessibility
 */

import { useState, useEffect } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Accessibility preferences state
 */
export interface AccessibilityPreferences {
  /** High text contrast mode enabled (Android-specific) */
  highContrastEnabled: boolean;
  
  /** Reduced motion preference */
  reducedMotionEnabled: boolean;
  
  /** Screen reader enabled */
  screenReaderEnabled: boolean;
  
  /** Whether preferences have been loaded */
  isLoading: boolean;
}

/**
 * Custom hook to detect and monitor accessibility preferences.
 * 
 * This hook listens to AccessibilityInfo events and updates state when
 * the user changes accessibility settings in their device.
 * 
 * **Validates: Requirement 15.6**
 * 
 * @returns Current accessibility preferences
 * 
 * @example
 * ```tsx
 * const { highContrastEnabled, isLoading } = useAccessibility();
 * 
 * if (!isLoading && highContrastEnabled) {
 *   // Apply high contrast colors
 * }
 * ```
 */
export function useAccessibility(): AccessibilityPreferences {
  const [preferences, setPreferences] = useState<AccessibilityPreferences>({
    highContrastEnabled: false,
    reducedMotionEnabled: false,
    screenReaderEnabled: false,
    isLoading: true,
  });

  useEffect(() => {
    let isMounted = true;

    /**
     * Load all accessibility preferences.
     * Called on mount and when accessibility settings change.
     */
    const loadPreferences = async () => {
      try {
        // Check high text contrast (Android only - iOS doesn't have this API)
        // On iOS, this will be false
        let highContrast = false;
        if (AccessibilityInfo.isHighTextContrastEnabled) {
          highContrast = await AccessibilityInfo.isHighTextContrastEnabled();
        }

        // Check reduced motion preference
        let reducedMotion = false;
        if (AccessibilityInfo.isReduceMotionEnabled) {
          reducedMotion = await AccessibilityInfo.isReduceMotionEnabled();
        }

        // Check screen reader status
        let screenReader = false;
        if (AccessibilityInfo.isScreenReaderEnabled) {
          screenReader = await AccessibilityInfo.isScreenReaderEnabled();
        }

        if (isMounted) {
          setPreferences({
            highContrastEnabled: highContrast,
            reducedMotionEnabled: reducedMotion,
            screenReaderEnabled: screenReader,
            isLoading: false,
          });

          console.log('[useAccessibility] Loaded preferences:', {
            highContrast,
            reducedMotion,
            screenReader,
          });
        }
      } catch (error) {
        console.error('[useAccessibility] Error loading preferences:', error);
        
        if (isMounted) {
          setPreferences({
            highContrastEnabled: false,
            reducedMotionEnabled: false,
            screenReaderEnabled: false,
            isLoading: false,
          });
        }
      }
    };

    // Load initial preferences
    loadPreferences();

    // Set up event listeners for accessibility changes
    // Check if addEventListener exists (may not in test environment)
    let highContrastSubscription: any = null;
    let reducedMotionSubscription: any = null;
    let screenReaderSubscription: any = null;

    if (AccessibilityInfo.addEventListener) {
      highContrastSubscription = AccessibilityInfo.addEventListener(
        'highTextContrastDidChange',
        (enabled: boolean) => {
          console.log('[useAccessibility] High contrast changed:', enabled);
          setPreferences((prev) => ({
            ...prev,
            highContrastEnabled: enabled,
          }));
        }
      );

      reducedMotionSubscription = AccessibilityInfo.addEventListener(
        'reduceMotionChanged',
        (enabled: boolean) => {
          console.log('[useAccessibility] Reduced motion changed:', enabled);
          setPreferences((prev) => ({
            ...prev,
            reducedMotionEnabled: enabled,
          }));
        }
      );

      screenReaderSubscription = AccessibilityInfo.addEventListener(
        'screenReaderChanged',
        (enabled: boolean) => {
          console.log('[useAccessibility] Screen reader changed:', enabled);
          setPreferences((prev) => ({
            ...prev,
            screenReaderEnabled: enabled,
          }));
        }
      );
    }

    // Cleanup
    return () => {
      isMounted = false;
      
      if (highContrastSubscription) {
        highContrastSubscription.remove();
      }
      if (reducedMotionSubscription) {
        reducedMotionSubscription.remove();
      }
      if (screenReaderSubscription) {
        screenReaderSubscription.remove();
      }
    };
  }, []);

  return preferences;
}
