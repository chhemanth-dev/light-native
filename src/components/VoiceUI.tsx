/**
 * VoiceUI - Modern voice interaction interface
 * Replaces OrbAnimation with a clean bottom bar + waveform design
 */
import React, { useEffect, useRef } from 'react';
import { View, Text, Pressable, StyleSheet, Animated } from 'react-native';
import Svg, { Path } from 'react-native-svg';

interface VoiceUIProps {
  state: 'idle' | 'listening' | 'thinking' | 'speaking' | 'error';
  onPress: () => void;
  errorMessage?: string;
}

export function VoiceUI({ state, onPress, errorMessage }: VoiceUIProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const waveformData = useRef(Array(32).fill(0.1)).current;
  
  // Animate microphone icon on press
  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.9,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
    
    onPress();
  };

  // Generate random waveform data for demo (replace with real audio data)
  useEffect(() => {
    if (state === 'listening' || state === 'speaking') {
      const interval = setInterval(() => {
        for (let i = 0; i < waveformData.length; i++) {
          waveformData[i] = Math.random() * 0.8 + 0.2;
        }
      }, 50);
      return () => clearInterval(interval);
    }
  }, [state]);

  const getBackgroundColor = () => {
    switch (state) {
      case 'listening': return 'rgba(0, 100, 255, 0.9)';
      case 'thinking': return 'rgba(150, 0, 255, 0.9)';
      case 'speaking': return 'rgba(0, 200, 100, 0.9)';
      case 'error': return 'rgba(255, 50, 50, 0.9)';
      default: return 'rgba(0, 0, 0, 0.7)';
    }
  };

  const getStateText = () => {
    switch (state) {
      case 'listening': return 'Listening...';
      case 'thinking': return 'Thinking...';
      case 'speaking': return 'Speaking...';
      case 'error': return errorMessage || 'Error';
      default: return 'Tap to speak';
    }
  };

  const getStateIcon = () => {
    switch (state) {
      case 'listening': return '🎤';
      case 'thinking': return '🧠';
      case 'speaking': return '🔊';
      case 'error': return '⚠️';
      default: return '🎤';
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: getBackgroundColor() }]}>
      {/* Left: Microphone Icon */}
      <Animated.View style={[styles.iconContainer, { transform: [{ scale: scaleAnim }] }]}>
        <Pressable onPress={handlePress} style={styles.micButton}>
          <Text style={styles.iconText}>{getStateIcon()}</Text>
        </Pressable>
      </Animated.View>

      {/* Center: Waveform (only during listening/speaking) */}
      {(state === 'listening' || state === 'speaking') && (
        <View style={styles.waveformContainer}>
          {waveformData.map((height, index) => (
            <View
              key={index}
              style={[
                styles.waveformBar,
                {
                  height: height * 48,
                  backgroundColor: state === 'listening' ? '#4FC3F7' : '#66BB6A',
                },
              ]}
            />
          ))}
        </View>
      )}

      {/* Right: State Text */}
      <View style={styles.textContainer}>
        <Text style={styles.stateText}>{getStateText()}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 70,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  iconContainer: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  micButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconText: {
    fontSize: 24,
  },
  waveformContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    marginHorizontal: 16,
  },
  waveformBar: {
    width: 3,
    borderRadius: 1.5,
    minHeight: 4,
  },
  textContainer: {
    marginLeft: 'auto',
  },
  stateText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});
