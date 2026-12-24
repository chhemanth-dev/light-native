/**
 * TypeScript Type Definitions for Voice UI Components
 * 
 * This file defines types specific to the voice UI components, re-exporting
 * relevant types from the RL types module and defining component-specific interfaces.
 * 
 * **Validates: Requirements 9.3, 9.4, 9.5, 9.6, 9.7, 9.8**
 * 
 * @module components/voice-ui/types
 */

// Import ViewStyle from React Native for component props
import type { ViewStyle } from 'react-native';

// Import types from RL module
import type {
  AssistantState,
  AssistantStateData,
  WaveformData,
  InteractionRecord,
  VoiceUIConfig,
  VoiceUIStatistics,
} from '../../lib/rl/types';

// Re-export core types from RL module
export type {
  AssistantState,
  AssistantStateData,
  WaveformData,
  InteractionRecord,
  VoiceUIConfig,
  VoiceUIStatistics,
};

// ============================================================================
// Voice UI Component Types
// ============================================================================

/**
 * Props for the VoiceBottomBar component.
 * Main persistent bottom bar interface.
 * 
 * **Validates: Requirements 9.1-9.14**
 */
export interface VoiceBottomBarProps {
  /** Current assistant state */
  state: AssistantState;
  
  /** Error message to display (when state is 'error') */
  errorMessage?: string;
  
  /** Callback when user taps the bottom bar */
  onTap: () => void;
  
  /** Callback when user swipes up to expand */
  onSwipeUp: () => void;
  
  /** Current waveform data for visualization */
  waveformData?: WaveformData;
  
  /** UI configuration options */
  config?: VoiceUIConfig;
}

/**
 * Props for the WaveformVisualizer component.
 * Real-time audio waveform visualization.
 * 
 * **Validates: Requirements 10.1-10.12**
 */
export interface WaveformVisualizerProps {
  /** Array of bar amplitude values [0, 1] */
  bars: number[];
  
  /** Audio source type for styling */
  sourceType: 'microphone' | 'tts' | 'none';
  
  /** Number of bars to display (24 or 32) */
  barCount: number;
  
  /** Target frames per second (60 or 30) */
  fps: number;
  
  /** Bar color (CSS/hex color string) */
  color: string;
  
  /** Optional style overrides */
  style?: ViewStyle;
}

/**
 * Props for the StateIndicator component.
 * Visual state indicator with animations.
 * 
 * **Validates: Requirements 11.1-11.10**
 */
export interface StateIndicatorProps {
  /** Current assistant state */
  state: AssistantState;
  
  /** Error message to display (when state is 'error') */
  errorMessage?: string;
  
  /** Icon size in dp (default: 24) */
  size?: number;
  
  /** Whether animations are enabled (default: true) */
  animationEnabled?: boolean;
}

/**
 * Props for the FullScreenVoiceInterface component.
 * Expanded full-screen interaction view.
 * 
 * **Validates: Requirements 12.1-12.10**
 */
export interface FullScreenVoiceInterfaceProps {
  /** Whether the interface is visible */
  visible: boolean;
  
  /** Callback when user collapses the interface */
  onCollapse: () => void;
  
  /** Callback when user clears interaction history */
  onClearHistory: () => void;
  
  /** Callback when user opens settings */
  onOpenSettings: () => void;
  
  /** Array of recent interactions to display */
  interactions: InteractionRecord[];
  
  /** Current voice UI statistics */
  statistics: VoiceUIStatistics;
  
  /** Current waveform data */
  waveformData?: WaveformData;
  
  /** Current assistant state */
  currentState: AssistantState;
}

/**
 * State colors configuration.
 * Maps each assistant state to background and foreground colors.
 * 
 * **Validates: Requirements 9.4-9.8**
 */
export interface StateColors {
  idle: { bg: string; fg: string };
  listening: { bg: string; fg: string };
  thinking: { bg: string; fg: string };
  speaking: { bg: string; fg: string };
  error: { bg: string; fg: string };
}

/**
 * Animation timing configuration.
 * 
 * **Validates: Requirements 9.9, 10.4, 11.3**
 */
export interface AnimationTiming {
  /** State transition duration in ms */
  stateTransition: number;
  
  /** Color change duration in ms */
  colorTransition: number;
  
  /** Waveform bar animation duration in ms */
  waveformBarTransition: number;
  
  /** Icon fade duration in ms */
  iconFade: number;
  
  /** Thinking rotation duration in ms */
  thinkingRotation: number;
  
  /** Speaking pulse duration in ms */
  speakingPulse: number;
  
  /** Error shake duration in ms */
  errorShake: number;
  
  /** Waveform fade-out duration in ms */
  waveformFadeOut: number;
}

/**
 * Accessibility labels for screen readers.
 * 
 * **Validates: Requirements 11.10, 15.1-15.2**
 */
export interface AccessibilityLabels {
  idle: string;
  listening: string;
  thinking: string;
  speaking: string;
  error: string;
  activateVoiceInput: string;
  expandInterface: string;
  collapseInterface: string;
  clearHistory: string;
  openSettings: string;
}

/**
 * Icon configuration for each state.
 * 
 * **Validates: Requirement 11.1**
 */
export interface StateIcons {
  idle: string;
  listening: string;
  thinking: string;
  speaking: string;
  error: string;
}

/**
 * Waveform bar animation state.
 * Internal state for WaveformVisualizer.
 */
export interface WaveformAnimationState {
  /** Current bar heights [0, 1] */
  currentBars: number[];
  
  /** Target bar heights [0, 1] */
  targetBars: number[];
  
  /** Animated values for each bar */
  animatedValues: any[]; // Animated.Value[]
  
  /** Last update timestamp */
  lastUpdate: number;
  
  /** Whether breathing effect is active */
  breathingActive: boolean;
}

/**
 * State indicator animation state.
 * Internal state for StateIndicator.
 */
export interface StateIndicatorAnimationState {
  /** Icon opacity animated value */
  opacity: any; // Animated.Value
  
  /** Icon rotation animated value (for thinking) */
  rotation: any; // Animated.Value
  
  /** Icon scale animated value (for speaking) */
  scale: any; // Animated.Value
  
  /** Icon translation animated value (for error shake) */
  translateX: any; // Animated.Value
  
  /** Current animation loop */
  animationLoop?: any; // Animated.CompositeAnimation
}

/**
 * Full-screen interface animation state.
 * Internal state for FullScreenVoiceInterface.
 */
export interface FullScreenAnimationState {
  /** Slide-up/down animated value */
  slidePosition: any; // Animated.Value
  
  /** Background opacity animated value */
  backgroundOpacity: any; // Animated.Value
}

/**
 * Swipe gesture state.
 * State for swipe gesture detection.
 */
export interface SwipeGestureState {
  /** Whether gesture is currently active */
  active: boolean;
  
  /** Initial Y position */
  startY: number;
  
  /** Current Y position */
  currentY: number;
  
  /** Delta Y from start */
  deltaY: number;
  
  /** Gesture timestamp */
  timestamp: number;
}

/**
 * Voice UI dimensions.
 * Responsive dimensions based on screen size.
 * 
 * **Validates: Requirements 9.1, 10.10**
 */
export interface VoiceUIDimensions {
  /** Bottom bar height in dp */
  bottomBarHeight: number;
  
  /** Microphone icon size in dp */
  micIconSize: number;
  
  /** State icon size in dp */
  stateIconSize: number;
  
  /** Expand button size in dp */
  expandButtonSize: number;
  
  /** Waveform bar count */
  waveformBarCount: number;
  
  /** Minimum bar height in dp */
  minBarHeight: number;
  
  /** Maximum bar height in dp */
  maxBarHeight: number;
  
  /** Bar spacing in dp */
  barSpacing: number;
  
  /** Minimum tap target size in dp */
  minTapTarget: number;
}
