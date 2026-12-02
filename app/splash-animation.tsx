/**
 * Genesis Prime Mech Power-Up Animation - EPIC VERSION
 * Cinematic splash screen with 3D-style effects matching the epic mech image
 * Features: Detailed armor panels, glowing Origin Core, hexagonal shield, energy sword,
 * particle systems, dramatic lighting, and camera movements
 */
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  StyleSheet,
  Animated,
  Easing,
  Dimensions,
  Text,
} from "react-native";

const { width, height } = Dimensions.get("window");

interface SplashAnimationProps {
  onComplete: () => void;
}

export default function SplashAnimation({ onComplete }: SplashAnimationProps) {
  // Core animation values
  const fadeIn = useRef(new Animated.Value(0)).current;
  const coreGlow = useRef(new Animated.Value(0)).current;
  const armorPanels = useRef(new Animated.Value(0)).current;
  const mechScale = useRef(new Animated.Value(0.7)).current;
  const mechRotate = useRef(new Animated.Value(0)).current;
  const eyesGlow = useRef(new Animated.Value(0)).current;
  const powerSurge = useRef(new Animated.Value(0)).current;
  const textFade = useRef(new Animated.Value(0)).current;
  const shieldActivate = useRef(new Animated.Value(0)).current;
  const swordCharge = useRef(new Animated.Value(0)).current;
  const particles = useRef(new Animated.Value(0)).current;
  const lightning = useRef(new Animated.Value(0)).current;
  const cameraZoom = useRef(new Animated.Value(1.2)).current;

  const [phase, setPhase] = useState<string>("SYSTEM BOOT");
  const [particleArray] = useState(() =>
    Array.from({ length: 100 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      speed: Math.random() * 2 + 1,
      size: Math.random() * 3 + 1,
      opacity: Math.random() * 0.5 + 0.3,
    }))
  );

  useEffect(() => {
    startEpicAnimation();
  }, []);

  const startEpicAnimation = () => {
    // Epic cinematic sequence
    Animated.sequence([
      // Phase 1: Fade in + Camera zoom (0-0.8s)
      Animated.parallel([
        Animated.timing(fadeIn, {
          toValue: 1,
          duration: 800,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(cameraZoom, {
          toValue: 1,
          duration: 1500,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]),

      // Phase 2: Origin Core ignition + Rotation (0.8-2s)
      Animated.parallel([
        Animated.timing(coreGlow, {
          toValue: 1,
          duration: 1200,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(mechRotate, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.delay(400),
          Animated.timing(textFade, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
        ]),
      ]),

      // Phase 3: Armor panels light up + Particles (2-3.2s)
      Animated.parallel([
        Animated.timing(armorPanels, {
          toValue: 1,
          duration: 1200,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(particles, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(mechScale, {
          toValue: 1,
          duration: 1200,
          easing: Easing.out(Easing.back(1.2)),
          useNativeDriver: true,
        }),
      ]),

      // Phase 4: Eyes activate + Lightning (3.2-3.8s)
      Animated.parallel([
        Animated.timing(eyesGlow, {
          toValue: 1,
          duration: 600,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(lightning, {
          toValue: 1,
          duration: 400,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),

      // Phase 5: Shield + Sword deploy (3.8-4.8s)
      Animated.parallel([
        Animated.timing(shieldActivate, {
          toValue: 1,
          duration: 1000,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(swordCharge, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),

      // Phase 6: Full power surge (4.8-5.5s)
      Animated.timing(powerSurge, {
        toValue: 1,
        duration: 700,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),

      // Hold for dramatic effect
      Animated.delay(300),
    ]).start(() => {
      setTimeout(onComplete, 200);
    });

    // Phase text updates
    setTimeout(() => setPhase("ORIGIN CORE IGNITION"), 800);
    setTimeout(() => setPhase("ARMOR SYNCHRONIZATION"), 2000);
    setTimeout(() => setPhase("WEAPON SYSTEMS ONLINE"), 3200);
    setTimeout(() => setPhase("GENESIS PRIME READY"), 4800);
  };

  // Rotation interpolation
  const rotationDeg = mechRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <View style={styles.container}>
      {/* Animated Background - Dark stormy sky */}
      <Animated.View style={[styles.background, { opacity: fadeIn }]}>
        {/* Dramatic clouds */}
        <View style={styles.clouds}>
          {[...Array(8)].map((_, i) => (
            <View
              key={i}
              style={[
                styles.cloud,
                {
                  left: `${(i * 15) % 100}%`,
                  top: `${(i * 20) % 60}%`,
                  width: 150 + i * 20,
                  height: 60 + i * 10,
                  opacity: 0.3 - i * 0.02,
                },
              ]}
            />
          ))}
        </View>

        {/* Cityscape silhouette */}
        <View style={styles.cityscape}>
          {[...Array(20)].map((_, i) => (
            <View
              key={i}
              style={[
                styles.building,
                {
                  left: `${i * 5}%`,
                  height: 60 + Math.random() * 100,
                  width: 20 + Math.random() * 20,
                },
              ]}
            />
          ))}
        </View>

        {/* Blue particle storm */}
        <Animated.View style={[styles.particleContainer, { opacity: particles }]}>
          {particleArray.map((p, i) => (
            <Animated.View
              key={i}
              style={[
                styles.particle,
                {
                  left: p.x,
                  top: p.y,
                  width: p.size,
                  height: p.size,
                  opacity: p.opacity,
                  transform: [
                    {
                      translateY: particles.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, -p.speed * 100],
                      }),
                    },
                  ],
                },
              ]}
            />
          ))}
        </Animated.View>

        {/* Lightning flashes */}
        <Animated.View
          style={[
            styles.lightning,
            {
              opacity: lightning.interpolate({
                inputRange: [0, 0.3, 0.6, 1],
                outputRange: [0, 0.8, 0.2, 0],
              }),
            },
          ]}
        />
      </Animated.View>

      {/* Main Mech Container with camera zoom */}
      <Animated.View
        style={[
          styles.mechContainer,
          {
            opacity: fadeIn,
            transform: [
              { scale: Animated.multiply(mechScale, cameraZoom) },
              { rotateY: rotationDeg },
            ],
          },
        ]}
      >
        {/* Origin Core - Glowing hexagonal reactor */}
        <Animated.View
          style={[
            styles.originCore,
            {
              opacity: coreGlow,
              transform: [
                {
                  scale: coreGlow.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.3, 1],
                  }),
                },
              ],
            },
          ]}
        >
          {/* Core hexagon layers */}
          <View style={styles.coreHexOuter} />
          <View style={styles.coreHexMid} />
          <View style={styles.coreHexInner} />
          <Animated.View
            style={[
              styles.corePulse,
              {
                opacity: coreGlow.interpolate({
                  inputRange: [0, 0.5, 1],
                  outputRange: [0, 1, 0.5],
                }),
              },
            ]}
          />
          {/* Energy ripples */}
          <Animated.View
            style={[
              styles.coreRipple1,
              {
                opacity: coreGlow,
                transform: [
                  {
                    scale: coreGlow.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 2.5],
                    }),
                  },
                ],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.coreRipple2,
              {
                opacity: coreGlow.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.8, 0],
                }),
                transform: [
                  {
                    scale: coreGlow.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 3.5],
                    }),
                  },
                ],
              },
            ]}
          />
        </Animated.View>

        {/* Armor panels with blue energy lines */}
        <Animated.View
          style={[
            styles.armorSystem,
            {
              opacity: armorPanels,
            },
          ]}
        >
          {/* Chest armor segments */}
          {[...Array(12)].map((_, i) => (
            <Animated.View
              key={`armor-${i}`}
              style={[
                styles.armorPanel,
                {
                  left: `${30 + (i % 4) * 10}%`,
                  top: `${35 + Math.floor(i / 4) * 8}%`,
                  opacity: armorPanels.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 0.9],
                  }),
                  transform: [
                    {
                      translateY: armorPanels.interpolate({
                        inputRange: [0, 1],
                        outputRange: [20, 0],
                      }),
                    },
                  ],
                },
              ]}
            />
          ))}

          {/* Energy conduits */}
          {[...Array(8)].map((_, i) => (
            <Animated.View
              key={`conduit-${i}`}
              style={[
                styles.energyConduit,
                {
                  left: i % 2 === 0 ? "40%" : "60%",
                  top: `${30 + i * 5}%`,
                  height: 40,
                  opacity: armorPanels,
                  transform: [
                    {
                      scaleY: armorPanels.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, 1],
                      }),
                    },
                  ],
                },
              ]}
            />
          ))}
        </Animated.View>

        {/* Eyes - Glowing cyan visor */}
        <Animated.View
          style={[
            styles.eyesContainer,
            {
              opacity: eyesGlow,
            },
          ]}
        >
          <View style={styles.eyeLeft} />
          <View style={styles.eyeRight} />
          <Animated.View
            style={[
              styles.eyeGlowEffect,
              {
                opacity: eyesGlow.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 0.8],
                }),
              },
            ]}
          />
        </Animated.View>

        {/* Crown/Head crest */}
        <Animated.View
          style={[
            styles.crownContainer,
            {
              opacity: armorPanels,
            },
          ]}
        >
          {[...Array(7)].map((_, i) => (
            <View
              key={`spike-${i}`}
              style={[
                styles.crownSpike,
                {
                  left: `${25 + i * 8}%`,
                  height: i === 3 ? 40 : 25 - Math.abs(3 - i) * 3,
                },
              ]}
            />
          ))}
        </Animated.View>

        {/* Hexagonal Shield - Left arm */}
        <Animated.View
          style={[
            styles.shieldContainer,
            {
              opacity: shieldActivate,
              transform: [
                {
                  translateX: shieldActivate.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-100, -60],
                  }),
                },
                {
                  scale: shieldActivate.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.5, 1],
                  }),
                },
              ],
            },
          ]}
        >
          {/* Hexagonal shield layers */}
          <View style={styles.shieldHexOuter} />
          <View style={styles.shieldHexMid} />
          <View style={styles.shieldHexInner} />
          <Animated.View
            style={[
              styles.shieldEnergyField,
              {
                opacity: shieldActivate.interpolate({
                  inputRange: [0, 0.5, 1],
                  outputRange: [0, 0.8, 0.4],
                }),
              },
            ]}
          />
        </Animated.View>

        {/* Energy Sword - Right arm */}
        <Animated.View
          style={[
            styles.swordContainer,
            {
              opacity: swordCharge,
              transform: [
                {
                  translateX: swordCharge.interpolate({
                    inputRange: [0, 1],
                    outputRange: [100, 70],
                  }),
                },
                { rotate: "45deg" },
              ],
            },
          ]}
        >
          <View style={styles.swordHilt} />
          <Animated.View
            style={[
              styles.swordBlade,
              {
                height: swordCharge.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 100],
                }),
              },
            ]}
          />
          <Animated.View
            style={[
              styles.swordGlow,
              {
                opacity: swordCharge.interpolate({
                  inputRange: [0, 0.5, 1],
                  outputRange: [0, 1, 0.6],
                }),
                height: swordCharge.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 110],
                }),
              },
            ]}
          />
        </Animated.View>

        {/* Full-body power aura */}
        <Animated.View
          style={[
            styles.powerAura,
            {
              opacity: powerSurge.interpolate({
                inputRange: [0, 0.5, 1],
                outputRange: [0, 1, 0.3],
              }),
              transform: [
                {
                  scale: powerSurge.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.8, 1.3],
                  }),
                },
              ],
            },
          ]}
        />

        {/* Energy burst effect */}
        <Animated.View
          style={[
            styles.energyBurst,
            {
              opacity: powerSurge.interpolate({
                inputRange: [0, 0.3, 1],
                outputRange: [0, 1, 0],
              }),
              transform: [
                {
                  scale: powerSurge.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.5, 2],
                  }),
                },
              ],
            },
          ]}
        />
      </Animated.View>

      {/* Status HUD */}
      <Animated.View
        style={[
          styles.statusContainer,
          { opacity: textFade },
        ]}
      >
        <View style={styles.statusHeader}>
          <View style={styles.statusIndicator} />
          <Text style={styles.statusText}>{phase}</Text>
        </View>
        <View style={styles.statusBar}>
          <Animated.View
            style={[
              styles.statusBarFill,
              {
                transform: [
                  {
                    scaleX: powerSurge.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, 1],
                    }),
                  },
                ],
              },
            ]}
          />
        </View>
        <Text style={styles.statusSubtext}>ENERGY LEVELS: OPTIMAL</Text>
      </Animated.View>

      {/* Genesis Prime Branding */}
      <Animated.View
        style={[
          styles.brandingContainer,
          { opacity: textFade },
        ]}
      >
        <Text style={styles.brandingTitle}>GENESIS PRIME</Text>
        <View style={styles.brandingLine} />
        <Text style={styles.brandingSubtitle}>ORIGIN CORE SYSTEM v2.0</Text>
        <Text style={styles.brandingTertiary}>PROTOTYPE MECH SERIES</Text>
      </Animated.View>

      {/* Corner decorations (HUD elements) */}
      <Animated.View style={[styles.hudTopLeft, { opacity: textFade }]}>
        <View style={styles.hudCorner} />
        <Text style={styles.hudText}>SYS-001</Text>
      </Animated.View>
      <Animated.View style={[styles.hudTopRight, { opacity: textFade }]}>
        <View style={styles.hudCorner} />
        <Text style={styles.hudText}>PWR-MAX</Text>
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

  // Background
  background: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#0a0e1a",
  },
  clouds: {
    ...StyleSheet.absoluteFillObject,
  },
  cloud: {
    position: "absolute",
    backgroundColor: "#1a2332",
    borderRadius: 50,
  },
  cityscape: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 150,
    flexDirection: "row",
    alignItems: "flex-end",
  },
  building: {
    position: "absolute",
    backgroundColor: "#0d1420",
    borderTopWidth: 1,
    borderTopColor: "#1e3a5f",
  },
  particleContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  particle: {
    position: "absolute",
    backgroundColor: "#3B82F6",
    borderRadius: 50,
    shadowColor: "#3B82F6",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 3,
  },
  lightning: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#60A5FA",
  },

  // Mech Container
  mechContainer: {
    width: width * 0.9,
    height: height * 0.7,
    alignItems: "center",
    justifyContent: "center",
  },

  // Origin Core (chest reactor)
  originCore: {
    position: "absolute",
    width: 100,
    height: 100,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 20,
  },
  coreHexOuter: {
    width: 80,
    height: 80,
    backgroundColor: "#003d5c",
    transform: [{ rotate: "30deg" }],
    borderWidth: 2,
    borderColor: "#00D9FF",
    shadowColor: "#00D9FF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 30,
  },
  coreHexMid: {
    position: "absolute",
    width: 60,
    height: 60,
    backgroundColor: "#005580",
    transform: [{ rotate: "30deg" }],
    borderWidth: 2,
    borderColor: "#00F0FF",
  },
  coreHexInner: {
    position: "absolute",
    width: 40,
    height: 40,
    backgroundColor: "#00D9FF",
    transform: [{ rotate: "30deg" }],
    shadowColor: "#00D9FF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 25,
  },
  corePulse: {
    position: "absolute",
    width: 70,
    height: 70,
    backgroundColor: "#00D9FF",
    borderRadius: 35,
    opacity: 0.4,
  },
  coreRipple1: {
    position: "absolute",
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: "#00D9FF",
  },
  coreRipple2: {
    position: "absolute",
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: "#3B82F6",
  },

  // Armor panels
  armorSystem: {
    ...StyleSheet.absoluteFillObject,
  },
  armorPanel: {
    position: "absolute",
    width: 20,
    height: 25,
    backgroundColor: "#1a2838",
    borderWidth: 1,
    borderColor: "#2d4a66",
    borderLeftWidth: 2,
    borderLeftColor: "#3B82F6",
    shadowColor: "#3B82F6",
    shadowOffset: { width: -2, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 5,
  },
  energyConduit: {
    position: "absolute",
    width: 3,
    backgroundColor: "#3B82F6",
    shadowColor: "#3B82F6",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 10,
  },

  // Eyes
  eyesContainer: {
    position: "absolute",
    top: "18%",
    flexDirection: "row",
    gap: 40,
    zIndex: 15,
  },
  eyeLeft: {
    width: 25,
    height: 10,
    backgroundColor: "#00D9FF",
    shadowColor: "#00D9FF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 20,
  },
  eyeRight: {
    width: 25,
    height: 10,
    backgroundColor: "#00D9FF",
    shadowColor: "#00D9FF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 20,
  },
  eyeGlowEffect: {
    position: "absolute",
    width: 100,
    height: 30,
    backgroundColor: "#00D9FF",
    left: -15,
    top: -10,
    borderRadius: 15,
    opacity: 0.3,
  },

  // Crown/Head crest
  crownContainer: {
    position: "absolute",
    top: "10%",
    flexDirection: "row",
    width: "50%",
    justifyContent: "space-around",
    zIndex: 10,
  },
  crownSpike: {
    position: "absolute",
    width: 8,
    backgroundColor: "#1a2838",
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderTopWidth: 3,
    borderColor: "#3B82F6",
    shadowColor: "#3B82F6",
    shadowOffset: { width: 0, height: -5 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
  },

  // Hexagonal Shield
  shieldContainer: {
    position: "absolute",
    left: "15%",
    top: "35%",
    width: 80,
    height: 80,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 12,
  },
  shieldHexOuter: {
    width: 70,
    height: 70,
    backgroundColor: "transparent",
    borderWidth: 3,
    borderColor: "#00D9FF",
    transform: [{ rotate: "30deg" }],
  },
  shieldHexMid: {
    position: "absolute",
    width: 55,
    height: 55,
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: "#3B82F6",
    transform: [{ rotate: "30deg" }],
  },
  shieldHexInner: {
    position: "absolute",
    width: 40,
    height: 40,
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: "#00D9FF",
    transform: [{ rotate: "30deg" }],
  },
  shieldEnergyField: {
    position: "absolute",
    width: 70,
    height: 70,
    backgroundColor: "#00D9FF",
    opacity: 0.2,
    transform: [{ rotate: "30deg" }],
    shadowColor: "#00D9FF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 20,
  },

  // Energy Sword
  swordContainer: {
    position: "absolute",
    right: "10%",
    top: "30%",
    alignItems: "center",
    zIndex: 12,
  },
  swordHilt: {
    width: 15,
    height: 30,
    backgroundColor: "#2a3f5f",
    borderWidth: 2,
    borderColor: "#3B82F6",
    borderRadius: 3,
  },
  swordBlade: {
    width: 6,
    backgroundColor: "#00D9FF",
    shadowColor: "#00D9FF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 15,
  },
  swordGlow: {
    position: "absolute",
    top: 30,
    width: 20,
    backgroundColor: "#3B82F6",
    opacity: 0.4,
  },

  // Power effects
  powerAura: {
    position: "absolute",
    width: "120%",
    height: "120%",
    backgroundColor: "#3B82F6",
    borderRadius: 50,
    opacity: 0.2,
    shadowColor: "#3B82F6",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 60,
  },
  energyBurst: {
    position: "absolute",
    width: "150%",
    height: "150%",
    backgroundColor: "#00D9FF",
    borderRadius: 100,
    opacity: 0.3,
  },

  // Status HUD
  statusContainer: {
    position: "absolute",
    bottom: 140,
    alignItems: "center",
    gap: 8,
  },
  statusHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  statusIndicator: {
    width: 8,
    height: 8,
    backgroundColor: "#00FF00",
    borderRadius: 4,
    shadowColor: "#00FF00",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 5,
  },
  statusText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#00D9FF",
    letterSpacing: 3,
    textShadowColor: "#00D9FF",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  statusBar: {
    width: 250,
    height: 6,
    backgroundColor: "#0d1420",
    borderRadius: 3,
    borderWidth: 1,
    borderColor: "#1e3a5f",
    overflow: "hidden",
  },
  statusBarFill: {
    width: "100%",
    height: "100%",
    backgroundColor: "#00D9FF",
    shadowColor: "#00D9FF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 8,
  },
  statusSubtext: {
    fontSize: 10,
    color: "#64748B",
    letterSpacing: 2,
    fontWeight: "600",
  },

  // Branding
  brandingContainer: {
    position: "absolute",
    bottom: 60,
    alignItems: "center",
    gap: 5,
  },
  brandingTitle: {
    fontSize: 32,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 5,
    textShadowColor: "#3B82F6",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
  brandingLine: {
    width: 120,
    height: 2,
    backgroundColor: "#3B82F6",
    shadowColor: "#3B82F6",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 10,
  },
  brandingSubtitle: {
    fontSize: 11,
    fontWeight: "600",
    color: "#64748B",
    letterSpacing: 3,
  },
  brandingTertiary: {
    fontSize: 9,
    color: "#475569",
    letterSpacing: 2,
    marginTop: 2,
  },

  // HUD corners
  hudTopLeft: {
    position: "absolute",
    top: 40,
    left: 20,
  },
  hudTopRight: {
    position: "absolute",
    top: 40,
    right: 20,
  },
  hudCorner: {
    width: 40,
    height: 40,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderColor: "#3B82F6",
  },
  hudText: {
    fontSize: 10,
    color: "#3B82F6",
    letterSpacing: 2,
    fontWeight: "700",
    marginTop: 5,
  },
});
