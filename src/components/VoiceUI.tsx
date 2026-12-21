/**
 * VoiceUI - Modern voice interaction interface
 * Professional waveform animation with smooth transitions
 */
import React, { useEffect, useRef } from 'react';
import { View, Text, Pressable, StyleSheet, Animated, Easing } from 'react-native';

interface VoiceUIProps {
  state: 'idle' | 'listening' | 'thinking' | 'speaking' | 'error';
  onPress: () => void;
  errorMessage?: string;
}

export function VoiceUI({ state, onPress, errorMessage }: VoiceUIProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  
  // Smooth waveform animation
  const waveformBars = useRef(
    Array(24).fill(0).map(() => new Animated.Value(0.2))
  ).current;
  
  // Animate microphone icon on press
  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.85,
        duration: 100,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 3,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
    
    onPress();
  };

  // Thinking state - rotating animation
  useEffect(() => {
    if (state === 'thinking') {
      Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
          easing: Easing.linear,
        })
      ).start();
    } else {
      rotateAnim.setValue(0);
    }
  }, [state]);

  // Speaking/Listening - smooth waveform animation
  useEffect(() => {
    if (state === 'listening' || state === 'speaking') {
      const animations = waveformBars.map((bar, index) => {
        return Animated.loop(
          Animated.sequence([
            Animated.timing(bar, {
              toValue: 0.5 + Math.random() * 0.5,
              duration: 300 + index * 20,
              useNativeDriver: false,
              easing: Easing.inOut(Easing.ease),
            }),
            Animated.timing(bar, {
              toValue: 0.2,
              duration: 300 + index * 20,
              useNativeDriver: false,
              easing: Easing.inOut(Easing.ease),
            }),
          ])
        );
      });
      
      Animated.stagger(50, animations).start();
      
      return () => {
        animations.forEach(anim => anim.stop());
        waveformBars.forEach(bar => bar.setValue(0.2));
      };
    } else {
      waveformBars.forEach(bar => bar.setValue(0.2));
    }
  }, [state]);

  // Idle pulse
  useEffect(() => {
    if (state === 'idle') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: 1500,
            useNativeDriver: true,
            easing: Easing.inOut(Easing.ease),
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: true,
            easing: Easing.inOut(Easing.ease),
          }),
        ])
      ).start();
    }
  }, [state]);

  const getBackgroundColor = () => {
    switch (state) {
      case 'listening': return 'rgba(33, 150, 243, 0.95)';
      case 'thinking': return 'rgba(156, 39, 176, 0.95)';
      case 'speaking': return 'rgba(76, 175, 80, 0.95)';
      case 'error': return 'rgba(244, 67, 54, 0.95)';
      default: return 'rgba(15, 23, 42, 0.95)';
    }
  };

  const getStateText = () => {
    switch (state) {
      case 'listening': return 'Listening...';
      case 'thinking': return 'Processing...';
      case 'speaking': return 'Speaking...';
      case 'error': return errorMessage || 'Error';
      default: return 'Tap to speak';
    }
  };

  const getStateIcon = () => {
    switch (state) {
      case 'listening': return '🎤';
      case 'thinking': return '⚙️';
      case 'speaking': return '🔊';
      case 'error': return '⚠️';
      default: return '💬';
    }
  };

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View style={[
      styles.container, 
      { backgroundColor: getBackgroundColor() },
    ]}>
      {/* Left: Animated Icon */}
      <Animated.View style={[
        styles.iconContainer,
        { 
          transform: [
            { scale: Animated.multiply(scaleAnim, state === 'idle' ? pulseAnim : 1) },
            { rotate: state === 'thinking' ? spin : '0deg' }
          ]
        }
      ]}>
        <Pressable onPress={handlePress} style={styles.micButton}>
          <Text style={styles.iconText}>{getStateIcon()}</Text>
        </Pressable>
      </Animated.View>

      {/* Center: Smooth Waveform */}
      {(state === 'listening' || state === 'speaking') && (
        <View style={styles.waveformContainer}>
          {waveformBars.map((barHeight, index) => (
            <Animated.View
              key={index}
              style={[
                styles.waveformBar,
                {
                  height: barHeight.interpolate({
                    inputRange: [0, 1],
                    outputRange: [4, 44],
                  }),
                  backgroundColor: state === 'listening' 
                    ? '#64B5F6' 
                    : '#81C784',
                  opacity: 0.9,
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
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  iconContainer: {
    width: 56,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  micButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  iconText: {
    fontSize: 28,
  },
  waveformContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    marginHorizontal: 20,
    height: 60,
  },
  waveformBar: {
    width: 4,
    borderRadius: 2,
    minHeight: 4,
  },
  textContainer: {
    paddingRight: 8,
  },
  stateText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.3,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
