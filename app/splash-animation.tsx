/**
 * Genesis Prime Mech Power-Up Animation
 * Epic splash screen that plays on every app launch
 */
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  StyleSheet,
  Animated,
  Easing,
  Dimensions,
  Text,
  ImageBackground,
} from "react-native";

const { width, height } = Dimensions.get("window");

interface SplashAnimationProps {
  onComplete: () => void;
}

export default function SplashAnimation({ onComplete }: SplashAnimationProps) {
  // Animation values
  const fadeIn = useRef(new Animated.Value(0)).current;
  const coreGlow = useRef(new Animated.Value(0)).current;
  const energyLines = useRef(new Animated.Value(0)).current;
  const mechScale = useRef(new Animated.Value(0.8)).current;
  const eyesGlow = useRef(new Animated.Value(0)).current;
  const powerSurge = useRef(new Animated.Value(0)).current;
  const textFade = useRef(new Animated.Value(0)).current;

  const [phase, setPhase] = useState<string>("INITIALIZING");

  useEffect(() => {
    startAnimation();
  }, []);

  const startAnimation = () => {
    // Sequence of animations for power-up effect
    Animated.sequence([
      // Phase 1: Fade in (0-0.5s)
      Animated.timing(fadeIn, {
        toValue: 1,
        duration: 500,
        easing: Easing.ease,
        useNativeDriver: true,
      }),

      // Phase 2: Core activation (0.5-1.5s)
      Animated.parallel([
        Animated.timing(coreGlow, {
          toValue: 1,
          duration: 1000,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.delay(300),
          Animated.timing(textFade, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
        ]),
      ]),

      // Phase 3: Energy lines spreading (1.5-2.5s)
      Animated.parallel([
        Animated.timing(energyLines, {
          toValue: 1,
          duration: 1000,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(mechScale, {
          toValue: 1,
          duration: 1000,
          easing: Easing.out(Easing.back(1.5)),
          useNativeDriver: true,
        }),
      ]),

      // Phase 4: Eyes power up (2.5-3s)
      Animated.timing(eyesGlow, {
        toValue: 1,
        duration: 500,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),

      // Phase 5: Full power surge (3-4s)
      Animated.timing(powerSurge, {
        toValue: 1,
        duration: 1000,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),

      // Phase 6: Hold powered state (4-4.5s)
      Animated.delay(500),
    ]).start(() => {
      // Animation complete - navigate to next screen
      setTimeout(onComplete, 300);
    });

    // Update phase text
    setTimeout(() => setPhase("ORIGIN CORE ONLINE"), 500);
    setTimeout(() => setPhase("ENERGY CONDUITS ACTIVE"), 1500);
    setTimeout(() => setPhase("SYSTEMS NOMINAL"), 2500);
    setTimeout(() => setPhase("GENESIS PRIME - READY"), 3500);
  };

  // Animated style interpolations
  const coreGlowStyle = {
    opacity: coreGlow,
    transform: [
      {
        scale: coreGlow.interpolate({
          inputRange: [0, 1],
          outputRange: [0.5, 1.2],
        }),
      },
    ],
  };

  const energyLinesStyle = {
    opacity: energyLines,
    transform: [
      {
        scaleX: energyLines.interpolate({
          inputRange: [0, 1],
          outputRange: [0, 1],
        }),
      },
    ],
  };

  const eyesGlowStyle = {
    opacity: eyesGlow.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 1],
    }),
  };

  const powerSurgeStyle = {
    opacity: powerSurge.interpolate({
      inputRange: [0, 0.5, 1],
      outputRange: [0, 1, 0.3],
    }),
  };

  return (
    <View style={styles.container}>
      {/* Background - Dark space/cityscape */}
      <View style={styles.background}>
        <Animated.View style={[styles.stars, { opacity: fadeIn }]}>
          {/* Animated stars/particles */}
          {[...Array(50)].map((_, i) => (
            <View
              key={i}
              style={[
                styles.star,
                {
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                  opacity: Math.random() * 0.5 + 0.3,
                },
              ]}
            />
          ))}
        </Animated.View>
      </View>

      {/* Mech silhouette container */}
      <Animated.View
        style={[
          styles.mechContainer,
          {
            opacity: fadeIn,
            transform: [{ scale: mechScale }],
          },
        ]}
      >
        {/* Origin Core (chest) - Pulsing cyan glow */}
        <Animated.View style={[styles.originCore, coreGlowStyle]}>
          <View style={styles.coreInner} />
          <View style={styles.coreOuter} />
          <Animated.View style={[styles.corePulse, { opacity: coreGlow }]} />
        </Animated.View>

        {/* Energy conduits spreading across body */}
        <Animated.View style={[styles.energyLines, energyLinesStyle]}>
          {/* Vertical lines */}
          <View style={[styles.energyLine, styles.lineVertical1]} />
          <View style={[styles.energyLine, styles.lineVertical2]} />
          {/* Horizontal lines */}
          <View style={[styles.energyLine, styles.lineHorizontal1]} />
          <View style={[styles.energyLine, styles.lineHorizontal2]} />
          {/* Diagonal lines */}
          <View style={[styles.energyLine, styles.lineDiagonal1]} />
          <View style={[styles.energyLine, styles.lineDiagonal2]} />
        </Animated.View>

        {/* Eyes glow */}
        <Animated.View style={[styles.eyes, eyesGlowStyle]}>
          <View style={styles.eyeLeft} />
          <View style={styles.eyeRight} />
        </Animated.View>

        {/* Power surge effect (full body aura) */}
        <Animated.View style={[styles.powerSurge, powerSurgeStyle]} />

        {/* Mech outline/silhouette */}
        <View style={styles.mechSilhouette}>
          {/* Head */}
          <View style={styles.mechHead}>
            <View style={styles.mechCrown} />
          </View>
          {/* Torso */}
          <View style={styles.mechTorso} />
          {/* Arms */}
          <View style={styles.mechArmLeft} />
          <View style={styles.mechArmRight} />
          {/* Legs */}
          <View style={styles.mechLegLeft} />
          <View style={styles.mechLegRight} />
          {/* Wings */}
          <View style={styles.mechWingLeft} />
          <View style={styles.mechWingRight} />
        </View>
      </Animated.View>

      {/* Status text */}
      <Animated.View
        style={[
          styles.statusContainer,
          { opacity: textFade },
        ]}
      >
        <Text style={styles.statusText}>{phase}</Text>
        <View style={styles.statusBar}>
          <Animated.View
            style={[
              styles.statusBarFill,
              {
                width: powerSurge.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["0%", "100%"],
                }),
              },
            ]}
          />
        </View>
      </Animated.View>

      {/* Genesis Prime branding */}
      <Animated.View
        style={[
          styles.brandingContainer,
          { opacity: textFade },
        ]}
      >
        <Text style={styles.brandingTitle}>GENESIS PRIME</Text>
        <Text style={styles.brandingSubtitle}>ORIGIN CORE SYSTEM</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },
  background: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#0a0e1a",
  },
  stars: {
    ...StyleSheet.absoluteFillObject,
  },
  star: {
    position: "absolute",
    width: 2,
    height: 2,
    backgroundColor: "#3B82F6",
    borderRadius: 1,
  },
  mechContainer: {
    width: width * 0.8,
    height: height * 0.6,
    alignItems: "center",
    justifyContent: "center",
  },
  
  // Origin Core (chest) styles
  originCore: {
    position: "absolute",
    width: 80,
    height: 80,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  coreInner: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#00D9FF",
    shadowColor: "#00D9FF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 20,
  },
  coreOuter: {
    position: "absolute",
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: "#00D9FF",
    backgroundColor: "transparent",
  },
  corePulse: {
    position: "absolute",
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#00D9FF",
    opacity: 0.3,
  },

  // Energy lines
  energyLines: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  energyLine: {
    position: "absolute",
    backgroundColor: "#3B82F6",
    shadowColor: "#3B82F6",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
  },
  lineVertical1: {
    width: 3,
    height: "60%",
    left: "45%",
    top: "20%",
  },
  lineVertical2: {
    width: 3,
    height: "60%",
    right: "45%",
    top: "20%",
  },
  lineHorizontal1: {
    width: "50%",
    height: 3,
    top: "35%",
  },
  lineHorizontal2: {
    width: "50%",
    height: 3,
    top: "55%",
  },
  lineDiagonal1: {
    width: "40%",
    height: 3,
    top: "30%",
    left: "10%",
    transform: [{ rotate: "45deg" }],
  },
  lineDiagonal2: {
    width: "40%",
    height: 3,
    top: "30%",
    right: "10%",
    transform: [{ rotate: "-45deg" }],
  },

  // Eyes
  eyes: {
    position: "absolute",
    top: "15%",
    flexDirection: "row",
    gap: 30,
    zIndex: 5,
  },
  eyeLeft: {
    width: 15,
    height: 8,
    backgroundColor: "#00D9FF",
    shadowColor: "#00D9FF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 15,
  },
  eyeRight: {
    width: 15,
    height: 8,
    backgroundColor: "#00D9FF",
    shadowColor: "#00D9FF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 15,
  },

  // Power surge aura
  powerSurge: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#3B82F6",
    borderRadius: 20,
    shadowColor: "#3B82F6",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 50,
  },

  // Mech silhouette (simplified shapes)
  mechSilhouette: {
    width: "100%",
    height: "100%",
    alignItems: "center",
  },
  mechHead: {
    width: 60,
    height: 50,
    backgroundColor: "#1a1a1a",
    borderWidth: 2,
    borderColor: "#2a2a2a",
    marginTop: 20,
  },
  mechCrown: {
    width: 80,
    height: 20,
    backgroundColor: "#2a2a2a",
    position: "absolute",
    top: -10,
    left: -10,
  },
  mechTorso: {
    width: 120,
    height: 150,
    backgroundColor: "#1a1a1a",
    borderWidth: 2,
    borderColor: "#2a2a2a",
    marginTop: 10,
  },
  mechArmLeft: {
    width: 40,
    height: 120,
    backgroundColor: "#1a1a1a",
    borderWidth: 2,
    borderColor: "#2a2a2a",
    position: "absolute",
    top: 80,
    left: 20,
  },
  mechArmRight: {
    width: 40,
    height: 120,
    backgroundColor: "#1a1a1a",
    borderWidth: 2,
    borderColor: "#2a2a2a",
    position: "absolute",
    top: 80,
    right: 20,
  },
  mechLegLeft: {
    width: 50,
    height: 140,
    backgroundColor: "#1a1a1a",
    borderWidth: 2,
    borderColor: "#2a2a2a",
    position: "absolute",
    bottom: 20,
    left: 70,
  },
  mechLegRight: {
    width: 50,
    height: 140,
    backgroundColor: "#1a1a1a",
    borderWidth: 2,
    borderColor: "#2a2a2a",
    position: "absolute",
    bottom: 20,
    right: 70,
  },
  mechWingLeft: {
    width: 60,
    height: 100,
    backgroundColor: "#1a1a1a",
    borderWidth: 2,
    borderColor: "#2a2a2a",
    position: "absolute",
    top: 100,
    left: -20,
    transform: [{ rotate: "-30deg" }],
  },
  mechWingRight: {
    width: 60,
    height: 100,
    backgroundColor: "#1a1a1a",
    borderWidth: 2,
    borderColor: "#2a2a2a",
    position: "absolute",
    top: 100,
    right: -20,
    transform: [{ rotate: "30deg" }],
  },

  // Status text
  statusContainer: {
    position: "absolute",
    bottom: 150,
    alignItems: "center",
  },
  statusText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#00D9FF",
    letterSpacing: 2,
    marginBottom: 10,
    textShadowColor: "#00D9FF",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  statusBar: {
    width: 200,
    height: 4,
    backgroundColor: "#1a1a1a",
    borderRadius: 2,
    overflow: "hidden",
  },
  statusBarFill: {
    height: "100%",
    backgroundColor: "#00D9FF",
    shadowColor: "#00D9FF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 5,
  },

  // Branding
  brandingContainer: {
    position: "absolute",
    bottom: 80,
    alignItems: "center",
  },
  brandingTitle: {
    fontSize: 28,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: 4,
    textShadowColor: "#3B82F6",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 15,
  },
  brandingSubtitle: {
    fontSize: 12,
    fontWeight: "400",
    color: "#94A3B8",
    letterSpacing: 3,
    marginTop: 5,
  },
});
