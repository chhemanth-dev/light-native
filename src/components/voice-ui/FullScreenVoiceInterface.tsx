/**
 * FullScreenVoiceInterface Component
 * 
 * Expanded full-screen voice interface showing interaction history,
 * statistics, and controls. Slides up from VoiceBottomBar.
 * 
 * **Validates: Requirements 12.1-12.10**
 * 
 * @module components/voice-ui/FullScreenVoiceInterface
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Modal,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Platform,
  Alert,
  PanResponder,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { FullScreenVoiceInterfaceProps } from './types';
import WaveformVisualizer from './WaveformVisualizer';
import {
  ANIMATION,
  FULLSCREEN_LAYOUT,
  ACCESSIBILITY_LABELS,
  GESTURES,
  WAVEFORM_COLORS,
  PERFORMANCE,
} from './constants';
import { useAccessibility } from './hooks/useAccessibility';
import { useAccessibilitySettings } from './useAccessibilitySettings';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

/**
 * FullScreenVoiceInterface Component
 * 
 * Features:
 * - Modal overlay with slide-up/down animation (Requirement 12.1, 12.6)
 * - Semi-transparent dark background (Requirement 12.9)
 * - WaveformVisualizer at top (30% screen height) (Requirement 12.2)
 * - Scrollable interaction history (last 20) (Requirement 12.3, 12.4)
 * - Statistics panel (Requirement 12.8)
 * - Bottom control buttons (Requirement 12.5)
 * - Swipe-down to collapse (Requirement 12.6)
 * - Clear History confirmation (Requirement 12.7)
 */
const FullScreenVoiceInterface: React.FC<FullScreenVoiceInterfaceProps> = ({
  visible,
  onCollapse,
  onClearHistory,
  onOpenSettings,
  interactions,
  statistics,
  waveformData,
  currentState,
}) => {
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const [localVisible, setLocalVisible] = useState(visible);
  
  /**
   * Detect reduced motion preference from system accessibility settings.
   * 
   * **Validates: Requirement 15.8**
   */
  const { reducedMotionEnabled } = useAccessibility();

  /**
   * Load accessibility settings for high contrast and color-blind mode.
   * 
   * **Validates: Requirements 15.6, 15.7**
   */
  const { getWaveformColor: getAccessibleWaveformColor } = useAccessibilitySettings();

  // ============================================================================
  // Animation Effects
  // ============================================================================

  /**
   * Slide-up/down animation when visibility changes
   * Requirement: 12.1, 12.6 - 300ms animation
   * Requirement: 15.8 - Instant transition when reduced motion is enabled
   */
  useEffect(() => {
    if (visible) {
      setLocalVisible(true);
      
      if (reducedMotionEnabled) {
        // Instant transition for reduced motion
        slideAnim.setValue(0);
      } else {
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: ANIMATION.FULLSCREEN_SLIDE_DURATION,
          useNativeDriver: true,
        }).start();
      }
    } else {
      if (reducedMotionEnabled) {
        // Instant transition for reduced motion
        slideAnim.setValue(SCREEN_HEIGHT);
        setLocalVisible(false);
      } else {
        Animated.timing(slideAnim, {
          toValue: SCREEN_HEIGHT,
          duration: ANIMATION.FULLSCREEN_SLIDE_DURATION,
          useNativeDriver: true,
        }).start(() => {
          setLocalVisible(false);
        });
      }
    }
  }, [visible, slideAnim, reducedMotionEnabled]);

  // ============================================================================
  // Gesture Handler
  // ============================================================================

  /**
   * PanResponder for swipe-down gesture
   * Requirement: 12.6
   */
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dy) > 10;
      },
      onPanResponderRelease: (_, gesture) => {
        // Requirement: 12.6 - Swipe down to collapse
        if (gesture.dy > GESTURES.SWIPE_DOWN_THRESHOLD) {
          onCollapse();
        }
      },
    })
  ).current;

  // ============================================================================
  // Event Handlers
  // ============================================================================

  /**
   * Handle Clear History button press
   * Requirement: 12.7 - Show confirmation dialog
   */
  const handleClearHistory = () => {
    Alert.alert(
      'Clear History',
      'Are you sure you want to clear all interaction history?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: onClearHistory,
        },
      ],
      { cancelable: true }
    );
  };

  /**
   * Format timestamp for interaction cards
   */
  const formatTime = (timestamp: number): string => {
    const date = new Date(timestamp);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  // ============================================================================
  // Computed Values
  // ============================================================================

  const waveformColor = getAccessibleWaveformColor(currentState);

  const waveformSourceType = currentState === 'listening' 
    ? 'microphone' 
    : currentState === 'speaking'
    ? 'tts'
    : 'none';

  const waveformBars = waveformData?.bars || [];

  // ============================================================================
  // Render
  // ============================================================================

  if (!localVisible) return null;

  return (
    <Modal
      visible={localVisible}
      transparent
      animationType="none"
      onRequestClose={onCollapse}
    >
      <Animated.View
        style={[
          styles.container,
          {
            transform: [{ translateY: slideAnim }],
            paddingTop: insets.top,
            paddingBottom: insets.bottom,
          },
        ]}
        {...panResponder.panHandlers}
      >
        {/* Waveform at top - 30% of screen */}
        {/* Requirement: 12.2 */}
        <View style={styles.waveformSection}>
          <WaveformVisualizer
            bars={waveformBars}
            sourceType={waveformSourceType}
            barCount={32}
            fps={PERFORMANCE.WAVEFORM_FPS_HIGH}
            color={waveformColor}
          />
        </View>

        {/* Statistics Panel */}
        {/* Requirement: 12.8, 15.1 */}
        <View 
          style={styles.statisticsSection}
          accessible={true}
          accessibilityRole="summary"
          accessibilityLabel="Voice assistant statistics summary"
        >
          <View 
            style={styles.statItem}
            accessible={true}
            accessibilityLabel={`${statistics.commandsToday} commands today`}
            accessibilityRole="text"
          >
            <Text style={styles.statValue}>{statistics.commandsToday}</Text>
            <Text style={styles.statLabel}>Commands Today</Text>
          </View>
          <View 
            style={styles.statItem}
            accessible={true}
            accessibilityLabel={`${statistics.successRate.toFixed(0)} percent success rate`}
            accessibilityRole="text"
          >
            <Text style={styles.statValue}>{(statistics.successRate).toFixed(0)}%</Text>
            <Text style={styles.statLabel}>Success Rate</Text>
          </View>
          <View 
            style={styles.statItem}
            accessible={true}
            accessibilityLabel={`Most used action: ${statistics.mostUsedAction || 'None'}`}
            accessibilityRole="text"
          >
            <Text style={styles.statValue} numberOfLines={1}>{statistics.mostUsedAction || 'N/A'}</Text>
            <Text style={styles.statLabel}>Most Used</Text>
          </View>
        </View>

        {/* Interaction History - Scrollable */}
        {/* Requirement: 12.3, 12.4 */}
        <ScrollView style={styles.historySection} contentContainerStyle={styles.historyContent}>
          <Text style={styles.sectionTitle}>Recent Interactions</Text>
          {interactions.length === 0 ? (
            <Text style={styles.emptyText}>No interactions yet</Text>
          ) : (
            interactions.slice(0, FULLSCREEN_LAYOUT.maxInteractionsDisplayed).map((interaction, index) => (
              <View 
                key={`${interaction.timestamp}-${index}`} 
                style={styles.interactionCard}
                accessible={true}
                accessibilityLabel={
                  `Interaction at ${formatTime(interaction.timestamp)}. ` +
                  `${interaction.userInput || 'No input'}. ` +
                  `Action: ${interaction.actionTaken}. ` +
                  `${interaction.success ? 'Succeeded' : 'Failed'}`
                }
                accessibilityRole="text"
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTime}>{formatTime(interaction.timestamp)}</Text>
                  <Ionicons
                    name={interaction.success ? 'checkmark-circle' : 'close-circle'}
                    size={20}
                    color={interaction.success ? '#00C864' : '#FF3333'}
                    accessible={false}
                    importantForAccessibility="no"
                  />
                </View>
                <Text style={styles.cardInput} numberOfLines={2}>{interaction.userInput || '[No input]'}</Text>
                <Text style={styles.cardAction}>Action: {interaction.actionTaken}</Text>
              </View>
            ))
          )}
        </ScrollView>

        {/* Bottom Control Buttons */}
        {/* Requirement: 12.5 */}
        <View style={styles.controlsSection}>
          <TouchableOpacity
            style={styles.controlButton}
            onPress={onOpenSettings}
            accessible={true}
            accessibilityLabel={ACCESSIBILITY_LABELS.settingsButton}
            accessibilityRole="button"
          >
            <Ionicons name="settings-outline" size={24} color="#FFFFFF" />
            <Text style={styles.controlButtonText}>Settings</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.controlButton}
            onPress={handleClearHistory}
            accessible={true}
            accessibilityLabel={ACCESSIBILITY_LABELS.clearHistoryButton}
            accessibilityRole="button"
          >
            <Ionicons name="trash-outline" size={24} color="#FFFFFF" />
            <Text style={styles.controlButtonText}>Clear</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.controlButton}
            onPress={onCollapse}
            accessible={true}
            accessibilityLabel={ACCESSIBILITY_LABELS.collapseButton}
            accessibilityRole="button"
          >
            <Ionicons name="chevron-down" size={24} color="#FFFFFF" />
            <Text style={styles.controlButtonText}>Collapse</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Modal>
  );
};

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: `rgba(0, 0, 0, ${FULLSCREEN_LAYOUT.backgroundOpacity})`,
  },
  waveformSection: {
    height: SCREEN_HEIGHT * FULLSCREEN_LAYOUT.waveformHeightPercent,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  statisticsSection: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 4,
  },
  historySection: {
    flex: 1,
  },
  historyContent: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.5)',
    textAlign: 'center',
    marginTop: 20,
  },
  interactionCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardTime: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  cardInput: {
    fontSize: 14,
    color: '#FFFFFF',
    marginBottom: 4,
  },
  cardAction: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  controlsSection: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  controlButton: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    minHeight: 48,  // Requirement 15.3: Minimum 48dp tap target
    minWidth: 80,   // Adequate width for button with icon and text
  },
  controlButtonText: {
    fontSize: 12,
    color: '#FFFFFF',
    marginTop: 4,
  },
});

export default FullScreenVoiceInterface;
