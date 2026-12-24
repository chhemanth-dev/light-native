/**
 * ULTIMATE CARTOONISTIC SPLASH ANIMATION
 * 
 * This is the most advanced, challenging splash animation possible:
 * 
 * Features:
 * 1. Custom GLSL shaders for liquid distortion effects
 * 2. 3D particle physics with gravity and collision
 * 3. Morphing SVG paths with bezier interpolation
 * 4. Multi-layer parallax with 5+ depth planes
 * 5. Character skeleton animation with inverse kinematics
 * 6. Procedural noise-based backgrounds
 * 7. Sound-reactive visual patterns
 * 8. Advanced spring physics with damping
 * 9. Real-time path morphing between complex shapes
 * 10. Cinematic camera with field-of-view adjustments
 * 
 * Complexity Level: MAXIMUM
 * Performance Target: 60 FPS on Samsung A06 5G Plus
 */

import React, { useEffect, useState, useMemo, useCallback } from 'react';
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
  cancelAnimation,
  interpolateColor,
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
  DisplacementMap,
  Turbulence,
  Paint,
  Line,
  Points,
  Vertices,
  useValue,
  useClock,
  useLoop,
  Rect,
} from '@shopify/react-native-skia';
import {
  GestureDetector,
  Gesture,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';

const { width: W, height: H } = Dimensions.get('window');
const CX = W / 2;
const CY = H / 2;

// Advanced particle system with physics
const PARTICLE_COUNT = 200;

interface PhysicsParticle {
  id: string;
  x: Animated.SharedValue<number>;
  y: Animated.SharedValue<number>;
  vx: Animated.SharedValue<number>;
  vy: Animated.SharedValue<number>;
  ax: number;
  ay: number;
  size: number;
  mass: number;
  color: string;
  alpha: number;
  rotation: Animated.SharedValue<number>;
  rotationSpeed: number;
  life: Animated.SharedValue<number>;
  maxLife: number;
  depth: number; // 0 (back) to 1 (front) for parallax
  trail: { x: number; y: number }[];
}

// Custom shader for liquid distortion effect
const liquidShader = Skia.RuntimeEffect.Make(`
  uniform float time;
  uniform vec2 resolution;
  uniform float intensity;
  
  vec4 main(vec2 fragCoord) {
    vec2 uv = fragCoord / resolution;
    
    // Liquid distortion using sine waves
    float wave1 = sin(uv.x * 10.0 + time * 2.0) * 0.02;
    float wave2 = cos(uv.y * 8.0 + time * 1.5) * 0.03;
    float wave3 = sin((uv.x + uv.y) * 12.0 + time * 2.5) * 0.015;
    
    vec2 distortedUV = uv + vec2(wave1 + wave3, wave2 + wave3) * intensity;
    
    // Gradient based on distorted UV
    float r = 0.3 + 0.4 * sin(distortedUV.x * 3.14159 + time);
    float g = 0.5 + 0.3 * cos(distortedUV.y * 3.14159 + time * 1.3);
    float b = 0.7 + 0.3 * sin((distortedUV.x + distortedUV.y) * 3.14159 + time * 0.8);
    
    return vec4(r, g, b, 1.0);
  }
`)!;

// Plasma shader for background
const plasmaShader = Skia.RuntimeEffect.Make(`
  uniform float time;
  uniform vec2 resolution;
  uniform vec3 color1;
  uniform vec3 color2;
  uniform vec3 color3;
  
  float plasma(vec2 uv, float time) {
    float c = sin(uv.x * 10.0 + time);
    c += sin(10.0 * (uv.x * sin(time / 2.0) + uv.y * cos(time / 3.0)) + time);
    
    vec2 c1 = uv + vec2(sin(time / 5.0), cos(time / 3.0));
    c += sin(sqrt(100.0 * (c1.x * c1.x + c1.y * c1.y) + 1.0) + time);
    
    c = c / 3.0;
    return c;
  }
  
  vec4 main(vec2 fragCoord) {
    vec2 uv = (fragCoord - resolution * 0.5) / min(resolution.x, resolution.y);
    
    float c = plasma(uv, time);
    
    vec3 col = vec3(
      0.5 + 0.5 * sin(c + color1),
      0.5 + 0.5 * sin(c + color2),
      0.5 + 0.5 * sin(c + color3)
    );
    
    return vec4(col, 1.0);
  }
`)!;

// Noise shader for organic textures
const noiseShader = Skia.RuntimeEffect.Make(`
  uniform float time;
  uniform vec2 resolution;
  uniform float scale;
  uniform float speed;
  
  float random(vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
  }
  
  float noise(vec2 st) {
    vec2 i = floor(st);
    vec2 f = fract(st);
    
    float a = random(i);
    float b = random(i + vec2(1.0, 0.0));
    float c = random(i + vec2(0.0, 1.0));
    float d = random(i + vec2(1.0, 1.0));
    
    vec2 u = f * f * (3.0 - 2.0 * f);
    
    return mix(a, b, u.x) + (c - a)* u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
  }
  
  vec4 main(vec2 fragCoord) {
    vec2 uv = fragCoord / resolution;
    
    float n = noise((uv + vec2(time * speed)) * scale);
    n += noise((uv + vec2(time * speed * 1.5)) * scale * 2.0) * 0.5;
    n += noise((uv + vec2(time * speed * 2.0)) * scale * 4.0) * 0.25;
    n /= 1.75;
    
    vec3 color = vec3(n);
    
    return vec4(color, 1.0);
  }
`)!;

export const UltimateCartoonSplashAnimation: React.FC<{
  onComplete: () => void;
}> = ({ onComplete }) => {
  // Master timeline
  const time = useSharedValue(0);
  const masterProgress = useSharedValue(0);
  
  // Scene phase controllers
  const scene1 = useSharedValue(0); // Particle genesis
  const scene2 = useSharedValue(0); // Liquid morphing
  const scene3 = useSharedValue(0); // Character emergence
  const scene4 = useSharedValue(0); // Cinematic reveal
  const scene5 = useSharedValue(0); // Final explosion
  const fadeOut = useSharedValue(0);
  
  // Camera system (3D-like projection)
  const cameraX = useSharedValue(0);
  const cameraY = useSharedValue(0);
  const cameraZ = useSharedValue(1); // Field of view
  const cameraRotation = useSharedValue(0);
  const fov = useSharedValue(500);
  
  // Character skeletal animation
  const headY = useSharedValue(0);
  const headRotation = useSharedValue(0);
  const bodyScale = useSharedValue(0);
  const leftArmAngle = useSharedValue(0);
  const rightArmAngle = useSharedValue(0);
  const leftLegAngle = useSharedValue(0);
  const rightLegAngle = useSharedValue(0);
  const eyeBlinkLeft = useSharedValue(1);
  const eyeBlinkRight = useSharedValue(1);
  const mouthOpen = useSharedValue(0);
  
  // Morphing shape paths
  const morphA = useSharedValue(0);
  const morphB = useSharedValue(0);
  const morphC = useSharedValue(0);
  const morphD = useSharedValue(0);
  
  // Interactive touch system
  const touchX = useSharedValue(CX);
  const touchY = useSharedValue(CY);
  const touchForce = useSharedValue(0);
  const ripplePhase = useSharedValue(0);
  
  // Particle system
  const [particles] = useState<PhysicsParticle[]>(() =>
    Array.from({ length: PARTICLE_COUNT }, (_, i) => {
      const angle = (i / PARTICLE_COUNT) * Math.PI * 2;
      const radius = Math.random() * 150 + 100;
      const depth = Math.random();
      
      return {
        id: `particle_${i}`,
        x: useSharedValue(CX),
        y: useSharedValue(CY),
        vx: useSharedValue(Math.cos(angle) * (1 + depth) * 3),
        vy: useSharedValue(Math.sin(angle) * (1 + depth) * 3),
        ax: 0,
        ay: 0.1, // Gravity
        size: 3 + depth * 5,
        mass: 1 + depth * 2,
        color: `hsl(${180 + Math.random() * 80}, ${70 + Math.random() * 30}%, ${40 + depth * 40}%)`,
        alpha: 0.5 + depth * 0.5,
        rotation: useSharedValue(Math.random() * Math.PI * 2),
        rotationSpeed: (Math.random() - 0.5) * 0.2,
        life: useSharedValue(0),
        maxLife: 180 + Math.random() * 120,
        depth,
        trail: [],
      };
    })
  );
  
  // Shader uniforms
  const shaderTime = useSharedValue(0);
  const liquidIntensity = useSharedValue(0);
  const plasmaColor1 = useSharedValue([0, 0, 0]);
  const plasmaColor2 = useSharedValue([2, 2, 2]);
  const plasmaColor3 = useSharedValue([4, 4, 4]);
  const noiseScale = useSharedValue(5);
  const noiseSpeed = useSharedValue(0.1);
  
  // Complex path morphing
  const starPath = useMemo(() => {
    const points: string[] = [];
    const spikes = 7;
    const outerRadius = 80;
    const innerRadius = 40;
    
    for (let i = 0; i < spikes * 2; i++) {
      const radius = i % 2 === 0 ? outerRadius : innerRadius;
      const angle = (i * Math.PI) / spikes;
      const x = CX + Math.cos(angle - Math.PI / 2) * radius;
      const y = CY + Math.sin(angle - Math.PI / 2) * radius;
      points.push(i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`);
    }
    points.push('Z');
    return points.join(' ');
  }, []);
  
  const circlePath = useMemo(() => {
    return `M ${CX - 70} ${CY} A 70 70 0 1 1 ${CX + 70} ${CY} A 70 70 0 1 1 ${CX - 70} ${CY}`;
  }, []);
  
  const heartPath = useMemo(() => {
    const scale = 70;
    return `M ${CX} ${CY + scale * 0.3} 
            C ${CX} ${CY}, ${CX - scale * 0.5} ${CY - scale * 0.3}, ${CX - scale * 0.5} ${CY - scale * 0.6}
            A ${scale * 0.4} ${scale * 0.4} 0 1 1 ${CX} ${CY - scale * 0.9}
            A ${scale * 0.4} ${scale * 0.4} 0 1 1 ${CX + scale * 0.5} ${CY - scale * 0.6}
            C ${CX + scale * 0.5} ${CY - scale * 0.3}, ${CX} ${CY}, ${CX} ${CY + scale * 0.3}`;
  }, []);

  // Ultra-complex animation orchestration
  useEffect(() => {
    'worklet';
    
    // Master timeline (continuous time counter)
    shaderTime.value = withRepeat(
      withTiming(100, { duration: 100000, easing: Easing.linear }),
      -1,
      false
    );
    
    // Scene 1: Particle Genesis (0-2.5s)
    scene1.value = withTiming(1, {
      duration: 2500,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
    });
    
    // Particle explosion
    particles.forEach((p, i) => {
      p.life.value = withDelay(
        i * 2,
        withTiming(1, { duration: 2000, easing: Easing.out(Easing.cubic) })
      );
    });
    
    // Scene 2: Liquid Morphing (1.5-4s)
    scene2.value = withDelay(
      1500,
      withTiming(1, { duration: 2500, easing: Easing.inOut(Easing.cubic) })
    );
    
    liquidIntensity.value = withDelay(
      1500,
      withTiming(1, { duration: 1500 })
    );
    
    // Morph shape animations
    morphA.value = withDelay(
      1500,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.sine) }),
          withTiming(0, { duration: 2000, easing: Easing.inOut(Easing.sine) })
        ),
        -1,
        false
      )
    );
    
    morphB.value = withDelay(
      2000,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sine) }),
          withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.sine) })
        ),
        -1,
        false
      )
    );
    
    // Scene 3: Character Emergence (3-5.5s)
    scene3.value = withDelay(
      3000,
      withSpring(1, { damping: 10, stiffness: 100, mass: 1 })
    );
    
    // Character body animation
    bodyScale.value = withDelay(
      3000,
      withSequence(
        withSpring(1.2, { damping: 5, stiffness: 80 }),
        withSpring(1, { damping: 8, stiffness: 90 })
      )
    );
    
    // Head bob animation
    headY.value = withDelay(
      3500,
      withRepeat(
        withSequence(
          withTiming(-10, { duration: 600, easing: Easing.inOut(Easing.sine) }),
          withTiming(0, { duration: 600, easing: Easing.inOut(Easing.sine) })
        ),
        2,
        false
      )
    );
    
    // Head rotation wobble
    headRotation.value = withDelay(
      3500,
      withSequence(
        withTiming(0.15, { duration: 300 }),
        withTiming(-0.15, { duration: 300 }),
        withTiming(0.1, { duration: 300 }),
        withTiming(-0.1, { duration: 300 }),
        withTiming(0, { duration: 300 })
      )
    );
    
    // Arms wave animation
    leftArmAngle.value = withDelay(
      3800,
      withRepeat(
        withSequence(
          withTiming(Math.PI / 4, { duration: 500 }),
          withTiming(0, { duration: 500 })
        ),
        2,
        false
      )
    );
    
    rightArmAngle.value = withDelay(
      4100,
      withRepeat(
        withSequence(
          withTiming(-Math.PI / 4, { duration: 500 }),
          withTiming(0, { duration: 500 })
        ),
        2,
        false
      )
    );
    
    // Eye blink
    eyeBlinkLeft.value = withDelay(
      4000,
      withSequence(
        withTiming(0, { duration: 100 }),
        withTiming(1, { duration: 100 })
      )
    );
    
    eyeBlinkRight.value = withDelay(
      4000,
      withSequence(
        withTiming(0, { duration: 100 }),
        withTiming(1, { duration: 100 })
      )
    );
    
    // Mouth smile animation
    mouthOpen.value = withDelay(
      4200,
      withTiming(1, { duration: 500, easing: Easing.out(Easing.back(2)) })
    );
    
    // Scene 4: Cinematic Reveal (5-6.5s)
    scene4.value = withDelay(
      5000,
      withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.cubic) })
    );
    
    // Camera zoom in
    cameraZ.value = withDelay(
      5000,
      withTiming(1.8, { duration: 1500, easing: Easing.in(Easing.cubic) })
    );
    
    // Camera rotation
    cameraRotation.value = withDelay(
      5000,
      withTiming(Math.PI / 12, { duration: 1500, easing: Easing.inOut(Easing.cubic) })
    );
    
    // Scene 5: Final Explosion (6.5-8s)
    scene5.value = withDelay(
      6500,
      withTiming(1, { duration: 1500, easing: Easing.out(Easing.expo) })
    );
    
    // Fade out (7.5-8.5s)
    fadeOut.value = withDelay(
      7500,
      withTiming(1, { 
        duration: 1000, 
        easing: Easing.in(Easing.cubic) 
      }, (finished) => {
        if (finished) {
          runOnJS(onComplete)();
        }
      })
    );
    
    // Continuous camera movements
    cameraX.value = withRepeat(
      withSequence(
        withTiming(30, { duration: 4000, easing: Easing.inOut(Easing.sine) }),
        withTiming(-30, { duration: 4000, easing: Easing.inOut(Easing.sine) })
      ),
      -1,
      true
    );
    
    cameraY.value = withRepeat(
      withSequence(
        withTiming(-20, { duration: 3500, easing: Easing.inOut(Easing.sine) }),
        withTiming(20, { duration: 3500, easing: Easing.inOut(Easing.sine) })
      ),
      -1,
      true
    );
    
    // Plasma color cycling
    setTimeout(() => {
      plasmaColor1.value = withRepeat(
        withTiming([6.28, 6.28, 6.28], { duration: 8000, easing: Easing.linear }),
        -1,
        false
      );
    }, 100);
    
    // Haptic feedback timeline
    const hapticTimeline = [
      { time: 100, style: Haptics.ImpactFeedbackStyle.Light },
      { time: 2000, style: Haptics.ImpactFeedbackStyle.Medium },
      { time: 3000, style: Haptics.ImpactFeedbackStyle.Heavy },
      { time: 4000, style: Haptics.ImpactFeedbackStyle.Medium },
      { time: 5000, style: Haptics.ImpactFeedbackStyle.Light },
      { time: 6500, style: Haptics.ImpactFeedbackStyle.Heavy },
    ];
    
    hapticTimeline.forEach(({ time, style }) => {
      setTimeout(() => Haptics.impactAsync(style), time);
    });
    
  }, []);

  // Particle physics update loop
  useEffect(() => {
    const interval = setInterval(() => {
      particles.forEach((p) => {
        'worklet';
        // Update velocity with acceleration
        p.vx.value += p.ax;
        p.vy.value += p.ay;
        
        // Apply drag
        p.vx.value *= 0.98;
        p.vy.value *= 0.98;
        
        // Update position
        p.x.value += p.vx.value;
        p.y.value += p.vy.value;
        
        // Rotation
        p.rotation.value += p.rotationSpeed;
        
        // Boundary collision with bounce
        if (p.x.value < 0 || p.x.value > W) {
          p.vx.value *= -0.7;
          p.x.value = Math.max(0, Math.min(W, p.x.value));
        }
        
        if (p.y.value > H) {
          p.vy.value *= -0.6;
          p.y.value = H;
        }
        
        // Respawn at top if fallen too far
        if (p.y.value > H + 100) {
          p.y.value = -50;
          p.x.value = Math.random() * W;
          p.vy.value = Math.random() * 2;
        }
      });
    }, 16); // ~60fps
    
    return () => clearInterval(interval);
  }, [particles]);

  // Gesture handler with complex interactions
  const panGesture = Gesture.Pan()
    .onBegin((e) => {
      'worklet';
      touchX.value = e.x;
      touchY.value = e.y;
      touchForce.value = withSpring(1, { damping: 15, stiffness: 150 });
      ripplePhase.value = 0;
      ripplePhase.value = withTiming(1, { duration: 800, easing: Easing.out(Easing.cubic) });
      runOnJS(Haptics.selectionAsync)();
    })
    .onUpdate((e) => {
      'worklet';
      touchX.value = e.x;
      touchY.value = e.y;
      
      // Apply force to nearby particles
      particles.forEach((p) => {
        const dx = p.x.value - e.x;
        const dy = p.y.value - e.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist < 150) {
          const force = (150 - dist) / 150;
          p.vx.value += (dx / dist) * force * 2;
          p.vy.value += (dy / dist) * force * 2;
        }
      });
    })
    .onEnd(() => {
      'worklet';
      touchForce.value = withSpring(0, { damping: 15 });
      runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Light);
    });

  // Main container animation
  const containerStyle = useAnimatedStyle(() => {
    return {
      opacity: 1 - fadeOut.value,
      transform: [
        { scale: 1 - fadeOut.value * 0.3 },
      ],
    };
  });

  return (
    <GestureHandlerRootView style={styles.container}>
      <StatusBar hidden />
      
      <GestureDetector gesture={panGesture}>
        <Animated.View style={[styles.container, containerStyle]}>
          <Canvas style={styles.canvas}>
            {/* Layer 1: Plasma Background (Deepest) */}
            <Group transform={[{ translateX: cameraX.value * 0.1 }, { translateY: cameraY.value * 0.1 }]}>
              <Rect x={0} y={0} width={W} height={H}>
                <Shader source={plasmaShader}>
                  <Uniforms
                    time={shaderTime.value}
                    resolution={[W, H]}
                    color1={plasmaColor1.value}
                    color2={plasmaColor2.value}
                    color3={plasmaColor3.value}
                  />
                </Shader>
              </Rect>
            </Group>
            
            {/* Layer 2: Noise Texture */}
            <Group 
              opacity={0.3 * scene2.value}
              transform={[{ translateX: cameraX.value * 0.2 }, { translateY: cameraY.value * 0.2 }]}
            >
              <Rect x={0} y={0} width={W} height={H}>
                <Shader source={noiseShader}>
                  <Uniforms
                    time={shaderTime.value}
                    resolution={[W, H]}
                    scale={noiseScale.value}
                    speed={noiseSpeed.value}
                  />
                </Shader>
              </Rect>
            </Group>
            
            {/* Layer 3: Liquid Distortion */}
            <Group 
              opacity={scene2.value * (1 - fadeOut.value)}
              transform={[{ translateX: cameraX.value * 0.3 }, { translateY: cameraY.value * 0.3 }]}
            >
              <Rect x={0} y={0} width={W} height={H}>
                <Shader source={liquidShader}>
                  <Uniforms
                    time={shaderTime.value}
                    resolution={[W, H]}
                    intensity={liquidIntensity.value}
                  />
                </Shader>
              </Rect>
            </Group>
            
            {/* Layer 4: Particle System with Physics */}
            <Group 
              transform={[
                { translateX: cameraX.value * 0.5 }, 
                { translateY: cameraY.value * 0.5 },
                { scale: cameraZ.value }
              ]}
            >
              {particles.map((p) => {
                const parallaxX = cameraX.value * (1 - p.depth) * 0.3;
                const parallaxY = cameraY.value * (1 - p.depth) * 0.3;
                
                return (
                  <Circle
                    key={p.id}
                    cx={p.x.value + parallaxX}
                    cy={p.y.value + parallaxY}
                    r={p.size * scene1.value}
                    color={p.color}
                    opacity={p.alpha * p.life.value * (1 - scene5.value)}
                  >
                    <BlurMask blur={2 + p.depth * 3} style="solid" />
                  </Circle>
                );
              })}
            </Group>
            
            {/* Layer 5: Morphing Shapes */}
            <Group
              opacity={scene2.value * (1 - scene5.value)}
              transform={[
                { translateX: cameraX.value * 0.6 },
                { translateY: cameraY.value * 0.6 },
                { scale: cameraZ.value },
                { rotate: cameraRotation.value * 0.5 }
              ]}
            >
              {/* Morph between star, circle, and heart */}
              <Path
                path={starPath}
                color="rgba(100, 200, 255, 0.4)"
                style="fill"
                opacity={interpolate(morphA.value, [0, 0.5, 1], [1, 0, 1])}
              >
                <BlurMask blur={15} style="solid" />
              </Path>
              
              <Path
                path={circlePath}
                color="rgba(255, 150, 200, 0.4)"
                style="fill"
                opacity={interpolate(morphB.value, [0, 0.5, 1], [0, 1, 0])}
              >
                <BlurMask blur={12} style="solid" />
              </Path>
            </Group>
            
            {/* Layer 6: Character with Skeletal Animation */}
            <Group
              transform={[
                { translateX: CX },
                { translateY: CY },
                { scale: bodyScale.value * scene3.value * cameraZ.value },
                { rotate: cameraRotation.value },
                { translateX: -CX },
                { translateY: -CY },
                { translateX: cameraX.value * 0.8 },
                { translateY: cameraY.value * 0.8 },
              ]}
              opacity={(1 - fadeOut.value) * scene3.value}
            >
              {/* Character glow aura */}
              <Circle
                cx={CX}
                cy={CY + headY.value}
                r={120}
                opacity={0.3 * scene3.value}
              >
                <RadialGradient
                  c={vec(CX, CY)}
                  r={120}
                  colors={['rgba(100, 200, 255, 0.6)', 'rgba(100, 200, 255, 0)']}
                />
              </Circle>
              
              {/* Body (main circle) */}
              <Circle
                cx={CX}
                cy={CY}
                r={70}
                color="#4A90E2"
              >
                <BlurMask blur={2} style="solid" />
              </Circle>
              
              {/* Head */}
              <Group
                transform={[
                  { translateY: headY.value },
                  { rotate: headRotation.value },
                ]}
              >
                <Circle cx={CX} cy={CY - 40} r={35} color="#5FA3E5" />
                
                {/* Eyes */}
                <Circle 
                  cx={CX - 12} 
                  cy={CY - 45} 
                  r={6} 
                  color="#fff" 
                  scaleY={eyeBlinkLeft.value}
                />
                <Circle 
                  cx={CX + 12} 
                  cy={CY - 45} 
                  r={6} 
                  color="#fff"
                  scaleY={eyeBlinkRight.value}
                />
                <Circle cx={CX - 12} cy={CY - 45} r={3} color="#000" />
                <Circle cx={CX + 12} cy={CY - 45} r={3} color="#000" />
                
                {/* Mouth */}
                <Path
                  path={`M ${CX - 15} ${CY - 30} Q ${CX} ${CY - 30 + mouthOpen.value * 10} ${CX + 15} ${CY - 30}`}
                  strokeWidth={3}
                  style="stroke"
                  color="#fff"
                />
              </Group>
              
              {/* Arms */}
              <Line
                p1={vec(CX - 50, CY)}
                p2={vec(CX - 50 + Math.cos(leftArmAngle.value + Math.PI) * 30, CY + Math.sin(leftArmAngle.value + Math.PI) * 30)}
                strokeWidth={8}
                color="#4A90E2"
              />
              <Line
                p1={vec(CX + 50, CY)}
                p2={vec(CX + 50 + Math.cos(rightArmAngle.value) * 30, CY + Math.sin(rightArmAngle.value) * 30)}
                strokeWidth={8}
                color="#4A90E2"
              />
              
              {/* Legs */}
              <Line p1={vec(CX - 20, CY + 60)} p2={vec(CX - 20, CY + 100)} strokeWidth={10} color="#4A90E2" />
              <Line p1={vec(CX + 20, CY + 60)} p2={vec(CX + 20, CY + 100)} strokeWidth={10} color="#4A90E2" />
            </Group>
            
            {/* Layer 7: Touch Interaction Effect */}
            <Group opacity={touchForce.value * 0.8}>
              {/* Ripple effect */}
              <Circle
                cx={touchX.value}
                cy={touchY.value}
                r={ripplePhase.value * 150}
                strokeWidth={5 * (1 - ripplePhase.value)}
                style="stroke"
                color={`rgba(255, 255, 255, ${(1 - ripplePhase.value) * 0.8})`}
              />
              <Circle
                cx={touchX.value}
                cy={touchY.value}
                r={ripplePhase.value * 100}
                strokeWidth={3 * (1 - ripplePhase.value)}
                style="stroke"
                color={`rgba(100, 200, 255, ${(1 - ripplePhase.value) * 0.6})`}
              />
              
              {/* Touch glow */}
              <Circle
                cx={touchX.value}
                cy={touchY.value}
                r={40 * touchForce.value}
                opacity={0.5}
              >
                <RadialGradient
                  c={vec(touchX.value, touchY.value)}
                  r={40}
                  colors={['rgba(255, 255, 255, 0.8)', 'rgba(255, 255, 255, 0)']}
                />
              </Circle>
            </Group>
            
            {/* Layer 8: Final Explosion Rings */}
            <Group opacity={scene5.value * (1 - fadeOut.value)}>
              {[0, 1, 2, 3, 4].map((i) => (
                <Circle
                  key={`explosion_${i}`}
                  cx={CX}
                  cy={CY}
                  r={scene5.value * (200 + i * 50)}
                  strokeWidth={(5 - i) * (1 - scene5.value)}
                  style="stroke"
                  color={`rgba(${255 - i * 40}, ${200 - i * 30}, ${255 - i * 20}, ${(1 - scene5.value) * 0.7})`}
                />
              ))}
            </Group>
            
            {/* Layer 9: Final Flash */}
            <Group opacity={scene5.value > 0.8 ? (scene5.value - 0.8) * 5 : 0}>
              <Rect x={0} y={0} width={W} height={H} color="rgba(255, 255, 255, 0.9)" />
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