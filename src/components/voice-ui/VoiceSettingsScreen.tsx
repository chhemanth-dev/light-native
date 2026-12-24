/**
 * VoiceSettingsScreen Component
 * 
 * Settings screen for Voice UI preferences including:
 * - Color-blind mode toggle (orange/purple color scheme)
 * - High contrast mode
 * - Reduced motion
 * - Font size scaling
 * 
 * **Validates: Requirements 15.7, 15.6, 15.8, 15.5**
 * 
 * @module components/voice-ui/VoiceSettingsScreen
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { STORAGE_KEYS, ACCESSIBILITY, STATE_COLORS } from './constants';

export interface VoiceSettingsScreenProps {
  /** Whether the screen is visible */
  visible: boolean;
  
  /** Callback when user closes the screen */
  onClose: () => void;
}

/**
 * VoiceSettingsScreen Component
 * 
 * Features:
 * - Color-blind mode toggle (Requirement 15.7)
 * - High contrast mode toggle (Requirement 15.6)
 * - Reduced motion toggle (Requirement 15.8)
 * - Persistent settings storage
 * - User-friendly explanations for each setting
 * 
 * @param props - Component props
 * @returns JSX element
 */
const VoiceSettingsScreen: React.FC<VoiceSettingsScreenProps> = ({
  visible,
  onClose,
}) => {
  const insets = useSafeAreaInsets();

  // Settings state
  const [colorBlindMode, setColorBlindMode] = useState(false);
  const [highContrastMode, setHighContrastMode] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [loading, setLoading] = useState(true);

  /**
   * Load settings from AsyncStorage on mount.
   * Requirement: Persistent settings storage
   */
  useEffect(() => {
    const loadSettings = async () => {
      try {
        setLoading(true);
        
        const [colorBlind, highContrast, reduced] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.colorBlindMode),
          AsyncStorage.getItem(STORAGE_KEYS.highContrastMode),
          AsyncStorage.getItem(STORAGE_KEYS.reducedMotion),
        ]);

        setColorBlindMode(colorBlind === 'true');
        setHighContrastMode(highContrast === 'true');
        setReducedMotion(reduced === 'true');
      } catch (error) {
        console.error('[VoiceSettingsScreen] Failed to load settings:', error);
        Alert.alert('Error', 'Failed to load settings. Using defaults.');
      } finally {
        setLoading(false);
      }
    };

    if (visible) {
      loadSettings();
    }
  }, [visible]);

  /**
   * Save color-blind mode setting.
   * Requirement: 15.7 - Color-blind mode with orange/purple colors
   */
  const handleColorBlindModeToggle = async (value: boolean) => {
    try {
      setColorBlindMode(value);
      await AsyncStorage.setItem(STORAGE_KEYS.colorBlindMode, value.toString());
      
      console.log('[VoiceSettingsScreen] Color-blind mode:', value ? 'enabled' : 'disabled');
      
      // Show confirmation
      if (Platform.OS === 'android') {
        Alert.alert(
          'Color-Blind Mode',
          value
            ? 'Orange and purple colors will be used instead of blue and green for better visibility.'
            : 'Standard blue and green colors restored.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('[VoiceSettingsScreen] Failed to save color-blind mode:', error);
      setColorBlindMode(!value); // Revert on error
      Alert.alert('Error', 'Failed to save setting. Please try again.');
    }
  };

  /**
   * Save high contrast mode setting.
   * Requirement: 15.6 - High contrast with 4.5:1 contrast ratio
   */
  const handleHighContrastModeToggle = async (value: boolean) => {
    try {
      setHighContrastMode(value);
      await AsyncStorage.setItem(STORAGE_KEYS.highContrastMode, value.toString());
      
      console.log('[VoiceSettingsScreen] High contrast mode:', value ? 'enabled' : 'disabled');
      
      // Show confirmation
      if (Platform.OS === 'android') {
        Alert.alert(
          'High Contrast Mode',
          value
            ? 'Darker colors with higher contrast will be used for better readability.'
            : 'Standard colors restored.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('[VoiceSettingsScreen] Failed to save high contrast mode:', error);
      setHighContrastMode(!value); // Revert on error
      Alert.alert('Error', 'Failed to save setting. Please try again.');
    }
  };

  /**
   * Save reduced motion setting.
   * Requirement: 15.8 - Reduced motion for accessibility
   */
  const handleReducedMotionToggle = async (value: boolean) => {
    try {
      setReducedMotion(value);
      await AsyncStorage.setItem(STORAGE_KEYS.reducedMotion, value.toString());
      
      console.log('[VoiceSettingsScreen] Reduced motion:', value ? 'enabled' : 'disabled');
      
      // Show confirmation
      if (Platform.OS === 'android') {
        Alert.alert(
          'Reduced Motion',
          value
            ? 'Animations will be disabled or simplified for a calmer experience.'
            : 'Full animations restored.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('[VoiceSettingsScreen] Failed to save reduced motion:', error);
      setReducedMotion(!value); // Revert on error
      Alert.alert('Error', 'Failed to save setting. Please try again.');
    }
  };

  /**
   * Reset all settings to defaults.
   */
  const handleResetSettings = () => {
    Alert.alert(
      'Reset Settings',
      'Are you sure you want to reset all Voice UI settings to defaults?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            try {
              await Promise.all([
                AsyncStorage.removeItem(STORAGE_KEYS.colorBlindMode),
                AsyncStorage.removeItem(STORAGE_KEYS.highContrastMode),
                AsyncStorage.removeItem(STORAGE_KEYS.reducedMotion),
              ]);
              
              setColorBlindMode(false);
              setHighContrastMode(false);
              setReducedMotion(false);
              
              Alert.alert('Success', 'All settings reset to defaults.');
            } catch (error) {
              console.error('[VoiceSettingsScreen] Failed to reset settings:', error);
              Alert.alert('Error', 'Failed to reset settings. Please try again.');
            }
          },
        },
      ]
    );
  };

  if (!visible) {
    return null;
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={onClose}
          style={styles.closeButton}
          accessible={true}
          accessibilityLabel="Close settings"
          accessibilityRole="button"
        >
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Voice UI Settings</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Settings Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Accessibility Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Accessibility</Text>
          <Text style={styles.sectionDescription}>
            Customize the voice interface for your needs
          </Text>

          {/* Color-Blind Mode */}
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Color-Blind Mode</Text>
              <Text style={styles.settingDescription}>
                Use orange and purple colors instead of blue and green for better
                distinction with color vision deficiency (deuteranopia, protanopia)
              </Text>
              {colorBlindMode && (
                <View style={styles.colorPreview}>
                  <View style={[styles.colorSwatch, { backgroundColor: ACCESSIBILITY.colorBlindMode.listening }]}>
                    <Text style={styles.colorLabel}>Listening</Text>
                  </View>
                  <View style={[styles.colorSwatch, { backgroundColor: ACCESSIBILITY.colorBlindMode.speaking }]}>
                    <Text style={styles.colorLabel}>Speaking</Text>
                  </View>
                </View>
              )}
            </View>
            <Switch
              value={colorBlindMode}
              onValueChange={handleColorBlindModeToggle}
              disabled={loading}
              trackColor={{ false: '#767577', true: '#FF8C00' }}
              thumbColor={colorBlindMode ? '#FFFFFF' : '#f4f3f4'}
              accessible={true}
              accessibilityLabel="Color-blind mode toggle"
              accessibilityRole="switch"
            />
          </View>

          {/* High Contrast Mode */}
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>High Contrast Mode</Text>
              <Text style={styles.settingDescription}>
                Use darker colors with enhanced contrast (4.5:1 ratio) for better
                readability in bright conditions
              </Text>
            </View>
            <Switch
              value={highContrastMode}
              onValueChange={handleHighContrastModeToggle}
              disabled={loading}
              trackColor={{ false: '#767577', true: '#0064FF' }}
              thumbColor={highContrastMode ? '#FFFFFF' : '#f4f3f4'}
              accessible={true}
              accessibilityLabel="High contrast mode toggle"
              accessibilityRole="switch"
            />
          </View>

          {/* Reduced Motion */}
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Reduced Motion</Text>
              <Text style={styles.settingDescription}>
                Disable waveform animations and use static indicators for a calmer
                experience
              </Text>
            </View>
            <Switch
              value={reducedMotion}
              onValueChange={handleReducedMotionToggle}
              disabled={loading}
              trackColor={{ false: '#767577', true: '#0064FF' }}
              thumbColor={reducedMotion ? '#FFFFFF' : '#f4f3f4'}
              accessible={true}
              accessibilityLabel="Reduced motion toggle"
              accessibilityRole="switch"
            />
          </View>
        </View>

        {/* Information Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <Text style={styles.infoText}>
            These settings help make the voice interface more accessible and
            comfortable for everyone. Changes take effect immediately.
          </Text>
        </View>

        {/* Reset Button */}
        <TouchableOpacity
          onPress={handleResetSettings}
          style={styles.resetButton}
          accessible={true}
          accessibilityLabel="Reset all settings to defaults"
          accessibilityRole="button"
        >
          <Ionicons name="refresh" size={20} color="#FF5050" />
          <Text style={styles.resetButtonText}>Reset to Defaults</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A1A1A',
  },
  
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#2A2A2A',
    borderBottomWidth: 1,
    borderBottomColor: '#3A3A3A',
  },
  
  closeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  
  headerSpacer: {
    width: 40,
  },
  
  scrollView: {
    flex: 1,
  },
  
  scrollContent: {
    padding: 16,
  },
  
  section: {
    marginBottom: 32,
  },
  
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  
  sectionDescription: {
    fontSize: 14,
    color: '#B0B0B0',
    marginBottom: 16,
  },
  
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#3A3A3A',
  },
  
  settingInfo: {
    flex: 1,
    marginRight: 16,
  },
  
  settingLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  
  settingDescription: {
    fontSize: 14,
    color: '#B0B0B0',
    lineHeight: 20,
  },
  
  colorPreview: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 12,
  },
  
  colorSwatch: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 100,
    alignItems: 'center',
  },
  
  colorLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  
  infoText: {
    fontSize: 14,
    color: '#B0B0B0',
    lineHeight: 20,
  },
  
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    backgroundColor: '#2A2A2A',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FF5050',
    marginTop: 16,
    marginBottom: 32,
  },
  
  resetButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF5050',
    marginLeft: 8,
  },
});

export default VoiceSettingsScreen;
