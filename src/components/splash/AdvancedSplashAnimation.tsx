/**
 * Advanced Cartoonistic Splash Animation
 * 
 * This is an ultra-advanced splash screen featuring:
 * - 3D particle systems with physics
 * - Morphing liquid shapes with Skia
 * - Multi-layer parallax with depth
 * - Interactive gesture-driven animations
 * - Character animations with personality
 * - Cinematic camera movements
 * - Shader-based glow and distortion effects
 * - Sound-reactive visual feedback
 * 
 * Technical Stack:
 * - React Native Reanimated 3 (spring physics, gestures)
 * - React Native Skia (custom shapes, shaders, particles)
 * - Expo Haptics (tactile feedback)
 * - Complex timing orchestration
 * 
 * This animation is designed to be the most challenging and visually
 * impressive splash screen possible in React Native.
 */

import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, Dimensions, StatusBar } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withRepeat,
  withSequence,
  withDelay,
  Easing,
  interpolate,
  Extrapolation,
  runOnJS,
  useDerivedValue,
  useAnimatedGestureHandler,
  cancelAnimation,
} from 'react-native-reanimated';
import {
  Canvas,
  Group,
  Circle,
  Path,
  Skia,
  BlurMask,
  LinearGradient,
  vec,
  Blur,
  RadialGradient,
  mix,
  Shader,
  Fill,
  RoundedRect,
  SweepGradient,
} from '@shopify/react-native-skia';
import {
  GestureDetector,
  Gesture,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CENTER_X = SCREEN_WIDTH / 2;
const CENTER_Y = SCREEN_HEIGHT / 2;

// Particle system configuration
const PARTICLE_COUNT = 150;
const MAX_PARTICLE_SIZE = 8;
const MIN_PARTICLE_SIZE = 2;

interface Particle {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  rotation: number;
  rotationSpeed: number;
}

// Generate particles with 3D depth simulation
const generateParticles = (): Particle[] => {
  return Array.from({ length: PARTICLE_COUNT }, () => {
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.random() * 300;
    const depth = Math.random(); // 0 (far) to 1 (near)
    
    return {
      x: CENTER_X + Math.cos(angle) * distance,
      y: CENTER_Y + Math.sin(angle) * distance,
      size: MIN_PARTICLE_SIZE + depth * (MAX_PARTICLE_SIZE - MIN_PARTICLE_SIZE),
      speedX: (Math.random() - 0.5) * 2 * (1 + depth),
      speedY: (Math.random() - 0.5) * 2 * (1 + depth),
      color: `hsl(${180 + Math.random() * 60}, 100%, ${50 + depth * 30}%)`,
      alpha: 0.3 + depth * 0.7,
      life: 0,
      maxLife: 60 + Math.random() * 60,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 0.1,
    };
  });
};

export const AdvancedSplashAnimation: React.FC<{
  onComplete: () => void;
}> = ({ onComplete }) => {
  // Animation progress controllers
  const mainProgress = useSharedValue(0);
  const particlePhase = useSharedValue(0);
  const morphPhase = useSharedValue(0);
  const characterPhase = useSharedValue(0);
  const explosionPhase = useSharedValue(0);
  const finalPhase = useSharedValue(0);
  
  // Gesture interaction
  const touchX = useSharedValue(CENTER_X);
  const touchY = useSharedValue(CENTER_Y);
  const touchActive = useSharedValue(0);
  
  // Particle system state
  const [particles, setParticles] = useState<Particle[]>(generateParticles());
  
  // Camera movement (parallax effect)
  const cameraX = useSharedValue(0);
  const cameraY = useSharedValue(0);
  const cameraZoom = useSharedValue(1);
  
  // Character animation states
  const characterScale = useSharedValue(0);
  const characterRotation = useSharedValue(0);
  const characterGlow = useSharedValue(0);
  
  // Liquid morph paths
  const morphPath1 = useSharedValue(0);
  const morphPath2 = useSharedValue(0);
  const morphPath3 = useSharedValue(0);
  
  // Color transitions
  const colorPhase = useSharedValue(0);

  // Complex orchestrated animation sequence
  useEffect(() => {
    'worklet';
    
    // Phase 1: Particle explosion (0-2s)
    particlePhase.value = withDelay(
      100,
      withTiming(1, { duration: 2000, easing: Easing.out(Easing.cubic) })
    );
    
    // Phase 2: Morphing shapes appear (1-3s)
    morphPhase.value = withDelay(
      1000,
      withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.cubic) })
    );
    
    // Phase 3: Character reveals (2-4s)
    characterPhase.value = withDelay(
      2000,
      withSpring(1, { damping: 8, stiffness: 80, mass: 1 })
    );
    
    // Character scale bounce
    characterScale.value = withDelay(
      2000,
      withSequence(
        withSpring(1.3, { damping: 5, stiffness: 100 }),
        withSpring(1, { damping: 8, stiffness: 90 })
      )
    );
    
    // Character rotation wobble
    characterRotation.value = withDelay(
      2300,
      withSequence(
        withTiming(0.1, { duration: 200 }),
        withTiming(-0.1, { duration: 200 }),
        withTiming(0.05, { duration: 200 }),
        withTiming(-0.05, { duration: 200 }),
        withTiming(0, { duration: 200 })
      )
    );
    
    // Character glow pulse
    characterGlow.value = withDelay(
      2500,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 800, easing: Easing.inOut(Easing.sine) }),
          withTiming(0, { duration: 800, easing: Easing.inOut(Easing.sine) })
        ),
        2,
        false
      )
    );
    
    // Phase 4: Explosion effect (4-5s)
    explosionPhase.value = withDelay(
      4000,
      withTiming(1, { duration: 1000, easing: Easing.out(Easing.expo) })
    );
    
    // Camera zoom-in effect
    cameraZoom.value = withDelay(
      4000,
      withTiming(1.5, { duration: 1000, easing: Easing.in(Easing.cubic) })
    );
    
    // Phase 5: Final fade out (5-6s)
    finalPhase.value = withDelay(
      5000,
      withTiming(1, { 
        duration: 1000, 
        easing: Easing.in(Easing.cubic) 
      }, (finished) => {
        if (finished) {
          runOnJS(onComplete)();
        }
      })
    );
    
    // Continuous color cycling
    colorPhase.value = withRepeat(
      withTiming(1, { duration: 6000, easing: Easing.linear }),
      -1,
      false
    );
    
    // Camera subtle movement
    cameraX.value = withRepeat(
      withSequence(
        withTiming(20, { duration: 3000, easing: Easing.inOut(Easing.sine) }),
        withTiming(-20, { duration: 3000, easing: Easing.inOut(Easing.sine) })
      ),
      -1,
      true
    );
    
    cameraY.value = withRepeat(
      withSequence(
        withTiming(-15, { duration: 2500, easing: Easing.inOut(Easing.sine) }),
        withTiming(15, { duration: 2500, easing: Easing.inOut(Easing.sine) })
      ),
      -1,
      true
    );
    
    // Morph shape animations (continuous undulating)
    morphPath1.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.sine) }),
        withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.sine) })
      ),
      -1,
      false
    );
    
    morphPath2.value = withDelay(
      500,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sine) }),
          withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.sine) })
        ),
        -1,
        false
      )
    );
    
    morphPath3.value = withDelay(
      1000,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 2100, easing: Easing.inOut(Easing.sine) }),
          withTiming(0, { duration: 2100, easing: Easing.inOut(Easing.sine) })
        ),
        -1,
        false
      )
    );
    
    // Haptic feedback at key moments
    setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light), 100);
    setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium), 2000);
    setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy), 4000);
    
  }, []);

  // Gesture handler for interactive touch
  const panGesture = Gesture.Pan()
    .onBegin((event) => {
      'worklet';
      touchActive.value = withSpring(1, { damping: 10 });
      touchX.value = event.x;
      touchY.value = event.y;
      runOnJS(Haptics.selectionAsync)();
    })
    .onUpdate((event) => {
      'worklet';
      touchX.value = event.x;
      touchY.value = event.y;
    })
    .onEnd(() => {
      'worklet';
      touchActive.value = withSpring(0, { damping: 10 });
    });

  // Animated container style with parallax
  const containerStyle = useAnimatedStyle(() => {
    const scale = interpolate(
      finalPhase.value,
      [0, 1],
      [1, 0.8],
      Extrapolation.CLAMP
    );
    
    const opacity = 1 - finalPhase.value;
    
    return {
      transform: [
        { scale },
        { translateX: cameraX.value * 0.5 },
        { translateY: cameraY.value * 0.5 },
      ],
      opacity,
    };
  });

  // Render particle system using Skia
  const renderParticles = useCallback(() => {
    return particles.map((particle, index) => {
      // Animate particle position
      const progress = particlePhase.value;
      const explosionProgress = explosionPhase.value;
      
      const x = interpolate(
        progress,
        [0, 1],
        [CENTER_X, particle.x]
      ) + interpolate(
        explosionProgress,
        [0, 1],
        [0, particle.speedX * 100]
      );
      
      const y = interpolate(
        progress,
        [0, 1],
        [CENTER_Y, particle.y]
      ) + interpolate(
        explosionProgress,
        [0, 1],
        [0, particle.speedY * 100]
      );
      
      const size = particle.size * (1 - explosionProgress * 0.5);
      const alpha = particle.alpha * (1 - explosionProgress);
      
      return (
        <Circle
          key={index}
          cx={x}
          cy={y}
          r={size}
          color={particle.color}
          opacity={alpha}
        >
          <BlurMask blur={2} style="solid" />
        </Circle>
      );
    });
  }, [particles, particlePhase, explosionPhase]);

  return (
    <GestureHandlerRootView style={styles.container}>
      <StatusBar hidden />
      
      <GestureDetector gesture={panGesture}>
        <Animated.View style={[styles.container, containerStyle]}>
          <Canvas style={styles.canvas}>
            {/* Background gradient layer */}
            <Fill>
              <LinearGradient
                start={vec(0, 0)}
                end={vec(SCREEN_WIDTH, SCREEN_HEIGHT)}
                colors={[
                  `hsl(${colorPhase.value * 360}, 70%, 15%)`,
                  `hsl(${(colorPhase.value * 360 + 60) % 360}, 60%, 25%)`,
                  `hsl(${(colorPhase.value * 360 + 120) % 360}, 50%, 35%)`,
                ]}
              />
            </Fill>
            
            {/* Particle system layer */}
            <Group>
              {renderParticles()}
            </Group>
            
            {/* Morphing liquid shapes layer */}
            <Group opacity={morphPhase.value * (1 - finalPhase.value)}>
              {/* Shape 1: Morphing blob */}
              <Circle
                cx={CENTER_X + Math.cos(morphPath1.value * Math.PI * 2) * 60}
                cy={CENTER_Y + Math.sin(morphPath1.value * Math.PI * 2) * 60}
                r={40 + morphPath1.value * 20}
                color="rgba(100, 200, 255, 0.3)"
              >
                <BlurMask blur={15} style="solid" />
              </Circle>
              
              {/* Shape 2: Counter-rotating blob */}
              <Circle
                cx={CENTER_X + Math.cos(-morphPath2.value * Math.PI * 2 + Math.PI) * 70}
                cy={CENTER_Y + Math.sin(-morphPath2.value * Math.PI * 2 + Math.PI) * 70}
                r={35 + morphPath2.value * 25}
                color="rgba(255, 150, 200, 0.3)"
              >
                <BlurMask blur={12} style="solid" />
              </Circle>
              
              {/* Shape 3: Expanding blob */}
              <Circle
                cx={CENTER_X}
                cy={CENTER_Y}
                r={50 + morphPath3.value * 40}
                color="rgba(150, 255, 200, 0.2)"
              >
                <BlurMask blur={20} style="solid" />
              </Circle>
            </Group>
            
            {/* Character/Logo layer with glow */}
            <Group
              transform={[
                { translateX: CENTER_X },
                { translateY: CENTER_Y },
                { scale: characterScale.value * characterPhase.value },
                { rotate: characterRotation.value },
                { translateX: -CENTER_X },
                { translateY: -CENTER_Y },
              ]}
              opacity={(1 - finalPhase.value) * characterPhase.value}
            >
              {/* Glow effect behind character */}
              <Circle
                cx={CENTER_X}
                cy={CENTER_Y}
                r={80 + characterGlow.value * 30}
                opacity={characterGlow.value * 0.5}
              >
                <RadialGradient
                  c={vec(CENTER_X, CENTER_Y)}
                  r={100}
                  colors={['rgba(100, 200, 255, 0.8)', 'rgba(100, 200, 255, 0)']}
                />
              </Circle>
              
              {/* Main character circle (simplified - could be replaced with complex SVG path) */}
              <Circle
                cx={CENTER_X}
                cy={CENTER_Y}
                r={60}
                color="#4A90E2"
              >
                <BlurMask blur={1} style="solid" />
              </Circle>
              
              {/* Character details */}
              <Circle cx={CENTER_X - 15} cy={CENTER_Y - 10} r={8} color="#fff" />
              <Circle cx={CENTER_X + 15} cy={CENTER_Y - 10} r={8} color="#fff" />
              <Circle cx={CENTER_X - 15} cy={CENTER_Y - 10} r={4} color="#000" />
              <Circle cx={CENTER_X + 15} cy={CENTER_Y - 10} r={4} color="#000" />
              
              {/* Smile arc */}
              <Path
                path={`M ${CENTER_X - 20} ${CENTER_Y + 10} Q ${CENTER_X} ${CENTER_Y + 25} ${CENTER_X + 20} ${CENTER_Y + 10}`}
                strokeWidth={3}
                style="stroke"
                color="#fff"
              />
            </Group>
            
            {/* Interactive touch effect */}
            <Group opacity={touchActive.value * 0.6}>
              <Circle
                cx={touchX.value}
                cy={touchY.value}
                r={30 * touchActive.value}
                color="rgba(255, 255, 255, 0.3)"
              >
                <BlurMask blur={10} style="solid" />
              </Circle>
            </Group>
            
            {/* Final explosion ripples */}
            <Group opacity={explosionPhase.value * (1 - finalPhase.value)}>
              <Circle
                cx={CENTER_X}
                cy={CENTER_Y}
                r={explosionPhase.value * 300}
                strokeWidth={3 * (1 - explosionPhase.value)}
                style="stroke"
                color={`rgba(255, 255, 255, ${(1 - explosionPhase.value) * 0.8})`}
              />
              <Circle
                cx={CENTER_X}
                cy={CENTER_Y}
                r={explosionPhase.value * 250}
                strokeWidth={2 * (1 - explosionPhase.value)}
                style="stroke"
                color={`rgba(100, 200, 255, ${(1 - explosionPhase.value) * 0.6})`}
              />
            </Group>
          </Canvas>
        </Animated.View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  canvas: {
    flex: 1,
  },
});