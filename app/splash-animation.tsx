/**
 * Enhanced Light Core Animation - Spectacular startup
 * Features: Particle system, energy pulses, layered glows, light rays
 */
import React, { useEffect, useRef } from "react";
import { View, StyleSheet, Text, Animated, Dimensions } from "react-native";

const { width, height } = Dimensions.get("window");

interface SplashAnimationProps {
  onComplete: () => void;
}

export default function SplashAnimation({ onComplete }: SplashAnimationProps) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const coreScale = useRef(new Animated.Value(0.5)).current;
  const corePulse = useRef(new Animated.Value(0)).current;
  const raysRotate = useRef(new Animated.Value(0)).current;
  const particlesAnim = useRef(Array.from({ length: 20 }, () => new Animated.Value(0))).current;
  const rippleScale = useRef(new Animated.Value(1)).current;
  const rippleOpacity = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    // Main sequence
    Animated.parallel([
      // Fade in
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      
      // Core scale up with spring
      Animated.spring(coreScale, {
        toValue: 1,
        friction: 4,
        tension: 40,
        useNativeDriver: true,
      }),
      
      // Continuous core pulse
      Animated.loop(
        Animated.sequence([
          Animated.timing(corePulse, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: true,
          }),
          Animated.timing(corePulse, {
            toValue: 0,
            duration: 1500,
            useNativeDriver: true,
          }),
        ])
      ),
      
      // Light rays rotation
      Animated.loop(
        Animated.timing(raysRotate, {
          toValue: 1,
          duration: 8000,
          useNativeDriver: true,
        })
      ),
      
      // Ripple effect
      Animated.loop(
        Animated.parallel([
          Animated.timing(rippleScale, {
            toValue: 2.5,
            duration: 2000,
            useNativeDriver: true,
          }),
          Animated.timing(rippleOpacity, {
            toValue: 0,
            duration: 2000,
            useNativeDriver: true,
          }),
        ])
      ),
    ]).start();

    // Animate particles
    particlesAnim.forEach((anim, index) => {
      Animated.loop(
        Animated.sequence([
          Animated.delay(index * 100),
          Animated.timing(anim, {
            toValue: 1,
            duration: 2000 + Math.random() * 1000,
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      ).start();
    });

    // Complete animation
    setTimeout(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }).start(() => {
        setTimeout(onComplete, 100);
      });
    }, 3500);
  }, []);

  const raysRotation = raysRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const coreGlow = corePulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.6, 1],
  });

  const coreSize = corePulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.08],
  });

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        
        {/* Background particles */}
        <View style={StyleSheet.absoluteFill}>
          {particlesAnim.map((anim, i) => {
            const angle = (i / particlesAnim.length) * Math.PI * 2;
            const radius = 150 + Math.random() * 100;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            
            const opacity = anim.interpolate({
              inputRange: [0, 0.5, 1],
              outputRange: [0, 0.8, 0],
            });
            
            const translateY = anim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, -60],
            });
            
            return (
              <Animated.View
                key={i}
                style={[
                  styles.particle,
                  {
                    left: width / 2 + x,
                    top: height / 2 + y,
                    opacity,
                    transform: [{ translateY }],
                  },
                ]}
              />
            );
          })}
        </View>

        {/* Light rays */}
        <Animated.View
          style={[
            styles.raysContainer,
            { transform: [{ rotate: raysRotation }] },
          ]}
        >
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <View
              key={i}
              style={[
                styles.ray,
                { transform: [{ rotate: `${i * 60}deg` }] },
              ]}
            />
          ))}
        </Animated.View>

        {/* Pulsing ripple */}
        <Animated.View
          style={[
            styles.ripple,
            {
              opacity: rippleOpacity,
              transform: [{ scale: rippleScale }],
            },
          ]}
        />

        {/* Core with multiple glow layers */}
        <Animated.View
          style={[
            styles.coreContainer,
            {
              transform: [{ scale: coreScale }],
            },
          ]}
        >
          {/* Outer glow 1 */}
          <Animated.View
            style={[
              styles.outerGlow,
              styles.glow1,
              {
                opacity: coreGlow,
                transform: [{ scale: coreSize }],
              },
            ]}
          />
          
          {/* Outer glow 2 */}
          <Animated.View
            style={[
              styles.outerGlow,
              styles.glow2,
              {
                opacity: coreGlow,
                transform: [{ scale: coreSize }],
              },
            ]}
          />

          {/* Core shell */}
          <View style={styles.coreShell}>
            <View style={styles.coreInner} />
          </View>
        </Animated.View>

        {/* Text content */}
        <View style={styles.textContainer}>
          <Text style={styles.title}>LIGHT CORE SYSTEM</Text>
          <Text style={styles.subtitle}>LIGHT CORE SYSTEM</Text>
          <Animated.View style={[styles.statusContainer, { opacity: corePulse }]}>
            <View style={styles.statusDot} />
            <Text style={styles.status}>CORE ONLINE</Text>
          </Animated.View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0e1a",
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    alignItems: "center",
    justifyContent: "center",
  },
  particle: {
    position: "absolute",
    width: 4,
    height: 4,
    backgroundColor: "#00D9FF",
    borderRadius: 2,
    shadowColor: "#00D9FF",
    shadowOpacity: 1,
    shadowRadius: 10,
  },
  raysContainer: {
    position: "absolute",
    width: 300,
    height: 300,
    alignItems: "center",
    justifyContent: "center",
  },
  ray: {
    position: "absolute",
    width: 2,
    height: 150,
    backgroundColor: "rgba(0, 217, 255, 0.3)",
    top: 0,
    shadowColor: "#00D9FF",
    shadowOpacity: 0.8,
    shadowRadius: 15,
  },
  ripple: {
    position: "absolute",
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 2,
    borderColor: "#00D9FF",
  },
  coreContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  outerGlow: {
    position: "absolute",
    borderRadius: 100,
  },
  glow1: {
    width: 180,
    height: 180,
    backgroundColor: "rgba(0, 217, 255, 0.2)",
    shadowColor: "#00D9FF",
    shadowOpacity: 1,
    shadowRadius: 60,
  },
  glow2: {
    width: 140,
    height: 140,
    backgroundColor: "rgba(0, 217, 255, 0.3)",
    shadowColor: "#00D9FF",
    shadowOpacity: 1,
    shadowRadius: 40,
  },
  coreShell: {
    width: 120,
    height: 120,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0, 61, 92, 0.6)",
    borderRadius: 60,
    borderWidth: 3,
    borderColor: "#00D9FF",
    shadowColor: "#00D9FF",
    shadowOpacity: 1,
    shadowRadius: 30,
  },
  coreInner: {
    width: 60,
    height: 60,
    backgroundColor: "#00D9FF",
    borderRadius: 30,
    shadowColor: "#00D9FF",
    shadowOpacity: 1,
    shadowRadius: 25,
  },
  textContainer: {
    marginTop: 180,
    alignItems: "center",
    gap: 12,
  },
  title: {
    fontSize: 42,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 8,
    textShadowColor: "#00D9FF",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 25,
  },
  subtitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#00D9FF",
    letterSpacing: 4,
    textShadowColor: "#00D9FF",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 15,
  },
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 20,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#00D9FF",
    shadowColor: "#00D9FF",
    shadowOpacity: 1,
    shadowRadius: 10,
  },
  status: {
    fontSize: 13,
    fontWeight: "600",
    color: "#00D9FF",
    letterSpacing: 3,
  },
});
