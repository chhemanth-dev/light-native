/**
 * useAccessibilitySettings Hook
 * 
 * Custom hook for managing Voice UI accessibility settings including:
 * - Color-blind mode (user preference from AsyncStorage)
 * - High contrast mode (detected from system + user preference)
 * - Reduced motion (detected from system + user preference)
 * 
 * This hook handles loading settings from AsyncStorage and provides
 * the appropriate color schemes based on user preferences and system settings.
 * 
 * **Validates: Requirements 15.5, 15.6, 15.7, 15.8**
 * 
 * @module components/voice-ui/useAccessibilitySettings
 */

import { useState, useEffect, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  STATE_COLORS, 
  HIGH_CONTRAST_COLORS,
  HIGH_CONTRAST_WAVEFORM_COLORS,
  WAVEFORM_COLORS,
  ACCESSIBILITY, 
  STORAGE_KEYS 
} from './constants';
import type { AssistantState } from './types';
import { useAccessibility } from './hooks/useAccessibility';

export interface AccessibilitySettings {
  /** Whether color-blind mode is enabled */
  colorBlindMode: boolean;
  
  /** Whether high contrast mode is enabled */
  highContrastMode: boolean;
  
  /** Whether reduced motion is enabled */
  reducedMotion: boolean;
  
  /** Whether settings are still loading */
  loading: boolean;
}

export interface ColorScheme {
  bg: string;
  fg: string;
  text: string;
}

export interface UseAccessibilitySettingsReturn {
  /** Current accessibility settings */
  settings: AccessibilitySettings;
  
  /** Function to get colors for a given state */
  getColors: (state: AssistantState) => ColorScheme;
  
  /** Function to get waveform color for a given state */
  getWaveformColor: (state: AssistantState) => string;
  
  /** Reload settings from storage */
  reloadSettings: () => Promise<void>;
}

/**
 * Hook to manage accessibility settings and provide appropriate color schemes.
 * 
 * Features:
 * - Loads user preferences from AsyncStorage on mount
 * - Detects system accessibility settings (high contrast, reduced motion)
 * - Returns color schemes based on combined system + user settings
 * - Handles color-blind mode (orange/purple) - Requirement 15.7
 * - Handles high contrast mode (system detection) - Requirement 15.6
 * - Handles reduced motion (system detection) - Requirement 15.8
 * 
 * @returns Accessibility settings and color helper functions
 */
export function useAccessibilitySettings(): UseAccessibilitySettingsReturn {
  /**
   * Detect system accessibility preferences.
   * Requirement: 15.6 - Detect AccessibilityInfo.isHighTextContrastEnabled()
   */
  const { 
    highContrastEnabled: systemHighContrast, 
    reducedMotionEnabled: systemReducedMotion,
    isLoading: systemSettingsLoading,
  } = useAccessibility();

  const [userSettings, setUserSettings] = useState<{
    colorBlindMode: boolean;
    highContrastOverride: boolean | null; // null = use system, true/false = override
    reducedMotionOverride: boolean | null;
    loading: boolean;
  }>({
    colorBlindMode: false,
    highContrastOverride: null,
    reducedMotionOverride: null,
    loading: true,
  });

  /**
   * Load user preferences from AsyncStorage.
   */
  const loadSettings = async () => {
    try {
      const [colorBlind, highContrastOverride, reducedMotionOverride] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.colorBlindMode),
        AsyncStorage.getItem(STORAGE_KEYS.highContrastMode),
        AsyncStorage.getItem(STORAGE_KEYS.reducedMotion),
      ]);

      setUserSettings({
        colorBlindMode: colorBlind === 'true',
        highContrastOverride: highContrastOverride ? highContrastOverride === 'true' : null,
        reducedMotionOverride: reducedMotionOverride ? reducedMotionOverride === 'true' : null,
        loading: false,
      });

      console.log('[useAccessibilitySettings] User settings loaded:', {
        colorBlind: colorBlind === 'true',
        highContrastOverride: highContrastOverride === 'true',
        reducedMotionOverride: reducedMotionOverride === 'true',
      });
    } catch (error) {
      console.error('[useAccessibilitySettings] Failed to load settings:', error);
      
      // Set defaults on error
      setUserSettings({
        colorBlindMode: false,
        highContrastOverride: null,
        reducedMotionOverride: null,
        loading: false,
      });
    }
  };

  /**
   * Load user settings on mount.
   */
  useEffect(() => {
    loadSettings();
  }, []);

  /**
   * Compute effective accessibility settings by combining system + user preferences.
   * User overrides take priority over system settings when explicitly set.
   */
  const settings: AccessibilitySettings = useMemo(() => {
    const isLoading = userSettings.loading || systemSettingsLoading;
    
    return {
      colorBlindMode: userSettings.colorBlindMode,
      highContrastMode: userSettings.highContrastOverride !== null 
        ? userSettings.highContrastOverride 
        : systemHighContrast,
      reducedMotion: userSettings.reducedMotionOverride !== null
        ? userSettings.reducedMotionOverride
        : systemReducedMotion,
      loading: isLoading,
    };
  }, [
    userSettings.colorBlindMode,
    userSettings.highContrastOverride,
    userSettings.reducedMotionOverride,
    userSettings.loading,
    systemHighContrast,
    systemReducedMotion,
    systemSettingsLoading,
  ]);

  /**
   * Get colors for a given assistant state based on accessibility settings.
   * 
   * Priority:
   * 1. High contrast mode (if enabled)
   * 2. Color-blind mode (if enabled, only for listening/speaking)
   * 3. Standard colors
   * 
   * Requirements: 15.6, 15.7
   */
  const getColors = useMemo(() => {
    return (state: AssistantState): ColorScheme => {
      // High contrast mode takes priority
      if (settings.highContrastMode) {
        return HIGH_CONTRAST_COLORS[state];
      }

      // Apply color-blind mode for listening and speaking states
      if (settings.colorBlindMode && (state === 'listening' || state === 'speaking')) {
        const baseColors = STATE_COLORS[state];
        
        return {
          ...baseColors,
          bg: state === 'listening' 
            ? ACCESSIBILITY.colorBlindMode.listening 
            : ACCESSIBILITY.colorBlindMode.speaking,
        };
      }

      // Standard colors
      return STATE_COLORS[state];
    };
  }, [settings.colorBlindMode, settings.highContrastMode]);

  /**
   * Get waveform color for a given state based on accessibility settings.
   * 
   * Requirements: 15.6, 15.7
   */
  const getWaveformColor = useMemo(() => {
    return (state: AssistantState): string => {
      // High contrast mode takes priority (Requirement 15.6)
      if (settings.highContrastMode) {
        if (state === 'listening') return HIGH_CONTRAST_WAVEFORM_COLORS.listening;
        if (state === 'speaking') return HIGH_CONTRAST_WAVEFORM_COLORS.speaking;
        return HIGH_CONTRAST_WAVEFORM_COLORS.idle;
      }
      
      // Apply color-blind mode colors for waveforms (Requirement 15.7)
      if (settings.colorBlindMode) {
        if (state === 'listening') {
          return ACCESSIBILITY.colorBlindMode.listening;
        }
        if (state === 'speaking') {
          return ACCESSIBILITY.colorBlindMode.speaking;
        }
      }

      // Standard colors
      if (state === 'listening') return WAVEFORM_COLORS.listening;
      if (state === 'speaking') return WAVEFORM_COLORS.speaking;
      return WAVEFORM_COLORS.idle;
    };
  }, [settings.colorBlindMode, settings.highContrastMode]);

  return {
    settings,
    getColors,
    getWaveformColor,
    reloadSettings: loadSettings,
  };
}
