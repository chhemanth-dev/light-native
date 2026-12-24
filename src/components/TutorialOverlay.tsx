/**
 * Tutorial Overlay Component
 * 
 * First-time user tutorial overlay for Voice UI features.
 * Shows step-by-step tutorial cards with highlight areas and navigation controls.
 * 
 * **Validates: Requirements 17.1, 17.2, 17.5**
 * 
 * Features:
 * - Modal overlay with semi-transparent backdrop
 * - Tutorial cards with title, description, and action buttons
 * - Highlight areas to draw attention to specific UI elements
 * - Support for multi-step tutorial flow
 * - Skip and Next navigation
 * 
 * Privacy: Does not store actual user input data, only tutorial completion status.
 * 
 * @module components/TutorialOverlay
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ============================================================================
// Types
// ============================================================================

/**
 * Tutorial step data structure.
 * Each step represents one screen of the tutorial with a highlight area.
 * 
 * **Validates: Requirement 17.1**
 */
export interface TutorialStep {
  /** Unique identifier for the step */
  id: string;
  
  /** Tutorial card title */
  title: string;
  
  /** Tutorial card description text */
  description: string;
  
  /** Highlight area position and dimensions */
  highlightArea?: {
    /** Top position (percentage of screen height) */
    top: number;
    
    /** Left position (percentage of screen width) */
    left: number;
    
    /** Width (percentage of screen width) */
    width: number;
    
    /** Height (dp) */
    height: number;
  };
  
  /** Card position relative to highlight */
  cardPosition?: 'top' | 'bottom' | 'center';
  
  /** Whether this is the last step */
  isLastStep?: boolean;
}

/**
 * Props for TutorialOverlay component.
 */
export interface TutorialOverlayProps {
  /** Whether the tutorial is visible */
  visible: boolean;
  
  /** Callback when tutorial is completed or skipped */
  onComplete: () => void;
  
  /** Tutorial steps to display */
  steps?: TutorialStep[];
  
  /** Storage key for tutorial completion (default: '@tutorial_shown') */
  storageKey?: string;
}

// ============================================================================
// Default Tutorial Steps for Voice UI
// ============================================================================

/**
 * Default tutorial steps for Voice UI introduction.
 * These steps introduce users to the new Voice UI features.
 * 
 * **Validates: Requirements 17.1, 17.2**
 */
const DEFAULT_TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'step-1-bottom-bar',
    title: 'Welcome to the New Voice UI',
    description: 'Tap the bottom bar anytime to activate voice input. The bar shows real-time feedback while you speak.',
    highlightArea: {
      top: 92, // Bottom of screen (percentage)
      left: 0,
      width: 100,
      height: 60,
    },
    cardPosition: 'top',
  },
  {
    id: 'step-2-waveform',
    title: 'Visual Feedback',
    description: 'Watch the waveform bars animate as you speak. Blue bars show when listening, green bars when Light responds.',
    highlightArea: {
      top: 92,
      left: 20,
      width: 60,
      height: 60,
    },
    cardPosition: 'top',
  },
  {
    id: 'step-3-expand',
    title: 'Swipe Up to Expand',
    description: 'Swipe up on the voice bar to see your full interaction history, statistics, and settings.',
    highlightArea: {
      top: 92,
      left: 85,
      width: 15,
      height: 60,
    },
    cardPosition: 'top',
  },
  {
    id: 'step-4-states',
    title: 'State Indicators',
    description: 'The icon shows what Light is doing: listening (microphone), thinking (brain), speaking (speaker), or idle (ready).',
    highlightArea: {
      top: 92,
      left: 45,
      width: 10,
      height: 60,
    },
    cardPosition: 'top',
  },
  {
    id: 'step-5-ready',
    title: "You're All Set!",
    description: 'Try saying "Hey Light" or tap the voice bar to start. Your learning data will sync automatically when charging on WiFi.',
    cardPosition: 'center',
    isLastStep: true,
  },
];

// ============================================================================
// Tutorial Overlay Component
// ============================================================================

/**
 * TutorialOverlay component.
 * 
 * Displays a step-by-step tutorial with highlight areas and navigation controls.
 * 
 * **Validates: Requirements 17.1, 17.2, 17.5**
 * 
 * @param props - Component props
 * @returns Tutorial overlay component
 */
export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  visible,
  onComplete,
  steps = DEFAULT_TUTORIAL_STEPS,
  storageKey = '@tutorial_shown',
}) => {
  // State
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [highlightAnim] = useState(new Animated.Value(0));
  
  // Screen dimensions
  const screenWidth = Dimensions.get('window').width;
  const screenHeight = Dimensions.get('window').height;
  
  // Current step
  const currentStep = steps[currentStepIndex];
  const isLastStep = currentStepIndex === steps.length - 1 || currentStep?.isLastStep;
  
  // ============================================================================
  // Effects
  // ============================================================================
  
  /**
   * Animate in when visible changes.
   */
  useEffect(() => {
    if (visible) {
      // Fade in backdrop
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
      
      // Pulse highlight area
      Animated.loop(
        Animated.sequence([
          Animated.timing(highlightAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(highlightAnim, {
            toValue: 0,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      fadeAnim.setValue(0);
      highlightAnim.stopAnimation();
      setCurrentStepIndex(0);
    }
  }, [visible]);
  
  // ============================================================================
  // Handlers
  // ============================================================================
  
  /**
   * Handle next button press.
   * Advances to next step or completes tutorial.
   */
  const handleNext = () => {
    if (isLastStep) {
      handleComplete();
    } else {
      setCurrentStepIndex((prev) => Math.min(prev + 1, steps.length - 1));
    }
  };
  
  /**
   * Handle skip button press.
   * Skips tutorial and marks as completed.
   */
  const handleSkip = async () => {
    await markTutorialComplete();
    onComplete();
  };
  
  /**
   * Handle complete.
   * Marks tutorial as completed and calls onComplete callback.
   */
  const handleComplete = async () => {
    await markTutorialComplete();
    onComplete();
  };
  
  /**
   * Mark tutorial as completed in storage.
   */
  const markTutorialComplete = async () => {
    try {
      await AsyncStorage.setItem(storageKey, JSON.stringify({
        completed: true,
        completedAt: Date.now(),
      }));
    } catch (error) {
      console.error('Failed to save tutorial completion:', error);
    }
  };
  
  // ============================================================================
  // Render Helpers
  // ============================================================================
  
  /**
   * Render highlight area overlay.
   * Shows a highlighted region to draw attention to specific UI elements.
   */
  const renderHighlightArea = () => {
    if (!currentStep?.highlightArea) {
      return null;
    }
    
    const { top, left, width, height } = currentStep.highlightArea;
    
    // Convert percentages to pixels
    const topPx = (top / 100) * screenHeight;
    const leftPx = (left / 100) * screenWidth;
    const widthPx = (width / 100) * screenWidth;
    
    // Animated opacity for pulsing effect
    const highlightOpacity = highlightAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0.3, 0.6],
    });
    
    return (
      <Animated.View
        style={[
          styles.highlightArea,
          {
            top: topPx,
            left: leftPx,
            width: widthPx,
            height: height,
            opacity: highlightOpacity,
          },
        ]}
      />
    );
  };
  
  /**
   * Render tutorial card.
   * Shows title, description, and navigation buttons.
   */
  const renderTutorialCard = () => {
    if (!currentStep) {
      return null;
    }
    
    // Calculate card position
    let cardTop: number | undefined;
    let cardBottom: number | undefined;
    
    if (currentStep.cardPosition === 'top') {
      cardTop = screenHeight * 0.1; // 10% from top
    } else if (currentStep.cardPosition === 'bottom') {
      cardBottom = screenHeight * 0.1; // 10% from bottom
    } else {
      // Center
      cardTop = screenHeight * 0.5 - 100; // Approximate center
    }
    
    return (
      <Animated.View
        style={[
          styles.tutorialCard,
          {
            top: cardTop,
            bottom: cardBottom,
            opacity: fadeAnim,
          },
        ]}
      >
        {/* Progress indicator */}
        <View style={styles.progressContainer}>
          {steps.map((_, index) => (
            <View
              key={index}
              style={[
                styles.progressDot,
                index === currentStepIndex && styles.progressDotActive,
              ]}
            />
          ))}
        </View>
        
        {/* Card content */}
        <Text style={styles.cardTitle}>{currentStep.title}</Text>
        <Text style={styles.cardDescription}>{currentStep.description}</Text>
        
        {/* Navigation buttons */}
        <View style={styles.buttonContainer}>
          {!isLastStep && (
            <TouchableOpacity
              style={[styles.button, styles.buttonSecondary]}
              onPress={handleSkip}
              accessibilityLabel="Skip tutorial"
              accessibilityRole="button"
            >
              <Text style={styles.buttonTextSecondary}>Skip</Text>
            </TouchableOpacity>
          )}
          
          <TouchableOpacity
            style={[styles.button, styles.buttonPrimary]}
            onPress={handleNext}
            accessibilityLabel={isLastStep ? 'Complete tutorial' : 'Next step'}
            accessibilityRole="button"
          >
            <Text style={styles.buttonTextPrimary}>
              {isLastStep ? 'Get Started' : 'Next'}
            </Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    );
  };
  
  // ============================================================================
  // Render
  // ============================================================================
  
  if (!currentStep) {
    return null;
  }
  
  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={handleSkip}
      accessibilityViewIsModal
    >
      {/* Semi-transparent backdrop */}
      <Animated.View
        style={[
          styles.backdrop,
          {
            opacity: fadeAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 0.9],
            }),
          },
        ]}
      />
      
      {/* Highlight area */}
      {renderHighlightArea()}
      
      {/* Tutorial card */}
      {renderTutorialCard()}
    </Modal>
  );
};

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000',
  },
  
  highlightArea: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    borderRadius: 8,
    backgroundColor: 'transparent',
  },
  
  tutorialCard: {
    position: 'absolute',
    left: 20,
    right: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#CCCCCC',
    marginHorizontal: 4,
  },
  
  progressDotActive: {
    backgroundColor: '#0064FF',
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000000',
    marginBottom: 12,
    textAlign: 'center',
  },
  
  cardDescription: {
    fontSize: 16,
    color: '#333333',
    lineHeight: 24,
    marginBottom: 24,
    textAlign: 'center',
  },
  
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  
  button: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48, // Accessibility: minimum tap target
  },
  
  buttonPrimary: {
    backgroundColor: '#0064FF',
  },
  
  buttonSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#0064FF',
  },
  
  buttonTextPrimary: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  
  buttonTextSecondary: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0064FF',
  },
});

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Check if tutorial has been shown.
 * 
 * @param storageKey - Storage key to check (default: '@tutorial_shown')
 * @returns Promise resolving to true if tutorial has been shown
 */
export const hasTutorialBeenShown = async (
  storageKey: string = '@tutorial_shown'
): Promise<boolean> => {
  try {
    const value = await AsyncStorage.getItem(storageKey);
    if (!value) {
      return false;
    }
    
    const data = JSON.parse(value);
    return data.completed === true;
  } catch (error) {
    console.error('Failed to check tutorial status:', error);
    return false;
  }
};

/**
 * Reset tutorial status.
 * Useful for testing or allowing users to replay tutorial.
 * 
 * @param storageKey - Storage key to reset (default: '@tutorial_shown')
 */
export const resetTutorial = async (
  storageKey: string = '@tutorial_shown'
): Promise<void> => {
  try {
    await AsyncStorage.removeItem(storageKey);
  } catch (error) {
    console.error('Failed to reset tutorial status:', error);
  }
};

export default TutorialOverlay;
