/**
 * Enhanced Light Core Orb - Interactive multi-layered animation
 * Features: Particle trail, energy field, 3D depth, dynamic colors
 */
import React, { useEffect } from "react";
import { View, StyleSheet, Pressable } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
  cancelAnimation,
  interpolate,
} from "react-native-reanimated";
import Svg, { Path, Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import type { AssistantState } from "../lib/assistant";

type Props = {
  state: AssistantState;
  onPress: () => void;
  size?: number;
};

export function OrbAnimation({ state, onPress, size = 120 }: Props) {
  // Validate props
  if (!state) {
    console.error('[OrbAnimation] Invalid state prop:', state);
    return null;
  }
  
  if (!onPress || typeof onPress !== 'function') {
    console.error('[OrbAnimation] Invalid onPress prop:', onPress);
    return null;
  }

  const pulse = useSharedValue(0);
  const ring1 = useSharedValue(0);
  const ring2 = useSharedValue(0);
  const ring3 = useSharedValue(0);
  const rotate = useSharedValue(0);
  const energyField = useSharedValue(0);
  const particles = useSharedValue(0);

  useEffect(() => {
    cancelAnimation(pulse);
    cancelAnimation(ring1);
    cancelAnimation(ring2);
    cancelAnimation(ring3);
    cancelAnimation(rotate);
    cancelAnimation(energyField);
    cancelAnimation(particles);

    // Energy field always active
    energyField.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 3000, easing: Easing.inOut(Easing.sin) })
      ),
      -1
    );

    // Particles always floating
    particles.value = withRepeat(
      withTiming(1, { duration: 4000, easing: Easing.linear }),
      -1
    );

    if (state === "idle") {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 2500, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 2500, easing: Easing.inOut(Easing.sin) })
        ),
        -1
      );
    } else if (state === "listening") {
      // Enhanced ripple rings
      setTimeout(() => {
        ring1.value = withRepeat(
          withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }),
          -1
        );
      }, 0);
      setTimeout(() => {
        ring2.value = withRepeat(
          withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }),
          -1
        );
      }, 400);
      setTimeout(() => {
        ring3.value = withRepeat(
          withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }),
          -1
        );
      }, 800);
    } else if (state === "thinking") {
      // Rotate with particles
      rotate.value = withRepeat(
        withTiming(360, { duration: 2000, easing: Easing.linear }),
        -1
      );
      pulse.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 800, easing: Easing.inOut(Easing.ease) }),
          withTiming(0, { duration: 800, easing: Easing.inOut(Easing.ease) })
        ),
        -1
      );
    } else if (state === "speaking") {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 300, easing: Easing.inOut(Easing.cubic) }),
          withTiming(0.2, { duration: 300, easing: Easing.inOut(Easing.cubic) })
        ),
        -1
      );
    }
  }, [state]);

  // Core animation
  const coreStyle = useAnimatedStyle(() => {
    const scale =
      state === "idle"
        ? interpolate(pulse.value, [0, 1], [1, 1.08])
        : state === "speaking"
        ? interpolate(pulse.value, [0, 1], [0.92, 1.12])
        : state === "thinking"
        ? interpolate(pulse.value, [0, 1], [1, 1.05])
        : 1;
    return { transform: [{ scale }] };
  });

  // Multi-layered glow
  const glowStyle = useAnimatedStyle(() => {
    const opacity =
      state === "idle" ? interpolate(pulse.value, [0, 1], [0.4, 0.8]) :
      state === "speaking" ? interpolate(pulse.value, [0, 1], [0.5, 0.95]) :
      state === "listening" ? 0.85 :
      state === "thinking" ? interpolate(pulse.value, [0, 1], [0.5, 0.75]) : 0.4;
    return { opacity };
  });

  const outerGlowStyle = useAnimatedStyle(() => {
    const opacity = interpolate(energyField.value, [0, 1], [0.2, 0.5]);
    const scale = interpolate(energyField.value, [0, 1], [1, 1.15]);
    return { opacity, transform: [{ scale }] };
  });

  // Enhanced rings
  const ring1Style = useAnimatedStyle(() => ({
    opacity: interpolate(ring1.value, [0, 0.2, 0.6, 1], [0.9, 0.7, 0.4, 0]),
    transform: [{ scale: interpolate(ring1.value, [0, 1], [1, 2.5]) }],
  }));

  const ring2Style = useAnimatedStyle(() => ({
    opacity: interpolate(ring2.value, [0, 0.2, 0.6, 1], [0.9, 0.7, 0.4, 0]),
    transform: [{ scale: interpolate(ring2.value, [0, 1], [1, 2.5]) }],
  }));

  const ring3Style = useAnimatedStyle(() => ({
    opacity: interpolate(ring3.value, [0, 0.2, 0.6, 1], [0.9, 0.7, 0.4, 0]),
    transform: [{ scale: interpolate(ring3.value, [0, 1], [1, 2.5]) }],
  }));

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotate.value}deg` }],
  }));

  const particlesStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${particles.value * 360}deg` }],
  }));

  const orbColor =
    state === "idle" ? "#3B82F6" :
    state === "listening" ? "#22D3EE" :
    state === "thinking" ? "#A78BFA" :
    state === "speaking" ? "#34D399" :
    "#EF4444";

  const s = size;
  const ringBase = {
    position: "absolute" as const,
    width: s,
    height: s,
    borderRadius: s / 2,
    borderWidth: 3,
    borderColor: orbColor,
  };

  return (
    <Pressable onPress={onPress} style={styles.container}>
      {/* Floating particles */}
      <Animated.View style={[styles.particleContainer, particlesStyle]}>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const angle = (i / 8) * Math.PI * 2;
          const radius = s * 0.9;
          const x = Math.cos(angle) * radius;
          const y = Math.sin(angle) * radius;
          
          return (
            <View
              key={i}
              style={[
                styles.particle,
                {
                  left: x,
                  top: y,
                  backgroundColor: orbColor,
                  shadowColor: orbColor,
                },
              ]}
            />
          );
        })}
      </Animated.View>

      {/* Pulse rings for listening */}
      {state === "listening" && (
        <>
          <Animated.View style={[ringBase, ring1Style]} />
          <Animated.View style={[ringBase, ring2Style]} />
          <Animated.View style={[ringBase, ring3Style]} />
        </>
      )}

      {/* Outer energy field glow */}
      <Animated.View
        style={[
          styles.outerGlow,
          {
            width: s * 1.8,
            height: s * 1.8,
            borderRadius: (s * 1.8) / 2,
            backgroundColor: orbColor,
          },
          outerGlowStyle,
        ]}
      />

      {/* Middle glow layer */}
      <Animated.View
        style={[
          styles.glow,
          {
            width: s * 1.5,
            height: s * 1.5,
            borderRadius: (s * 1.5) / 2,
            backgroundColor: orbColor,
          },
          glowStyle,
        ]}
      />

      {/* Core orb with depth */}
      <Animated.View style={coreStyle}>
        <View
          style={[
            styles.orb,
            {
              width: s,
              height: s,
              borderRadius: s / 2,
              backgroundColor: "#0A0F1E",
              borderWidth: 3,
              borderColor: orbColor,
              shadowColor: orbColor,
            },
          ]}
        >
          {/* Inner glow layer */}
          <View
            style={[
              styles.innerGlow,
              {
                width: s * 0.7,
                height: s * 0.7,
                borderRadius: (s * 0.7) / 2,
                backgroundColor: orbColor,
              },
            ]}
          />

          {/* Thinking spinner with particles */}
          {state === "thinking" && (
            <Animated.View style={[StyleSheet.absoluteFill, styles.center, spinStyle]}>
              <Svg width={s * 0.8} height={s * 0.8} viewBox="0 0 100 100">
                {/* Outer arc */}
                <Path
                  d="M 50 5 A 45 45 0 0 1 95 50"
                  stroke={orbColor}
                  strokeWidth="3"
                  fill="none"
                  strokeLinecap="round"
                  opacity="0.8"
                />
                {/* Inner arc */}
                <Path
                  d="M 50 15 A 35 35 0 0 1 85 50"
                  stroke={orbColor}
                  strokeWidth="2"
                  fill="none"
                  strokeLinecap="round"
                  opacity="0.5"
                />
                {/* Dots on arc */}
                <Circle cx="50" cy="5" r="3" fill={orbColor} />
                <Circle cx="95" cy="50" r="3" fill={orbColor} />
              </Svg>
            </Animated.View>
          )}

          {/* Enhanced mic icon */}
          {(state === "idle" || state === "listening") && (
            <Svg width={s * 0.4} height={s * 0.4} viewBox="0 0 24 24" fill="none">
              <Defs>
                <RadialGradient id="micGradient">
                  <Stop offset="0%" stopColor={orbColor} stopOpacity="1" />
                  <Stop offset="100%" stopColor={orbColor} stopOpacity="0.6" />
                </RadialGradient>
              </Defs>
              <Path
                d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"
                stroke="url(#micGradient)"
                strokeWidth="2"
                strokeLinecap="round"
                fill={state === "listening" ? orbColor : "none"}
                fillOpacity="0.2"
              />
              <Path
                d="M5 10a7 7 0 0 0 14 0"
                stroke="url(#micGradient)"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <Path
                d="M12 19v3M9 22h6"
                stroke="url(#micGradient)"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </Svg>
          )}

          {/* Enhanced sound waves */}
          {state === "speaking" && (
            <View style={styles.waveBars}>
              {[0.3, 0.6, 1, 0.8, 0.5, 0.7, 0.4].map((h, i) => (
                <WaveBar key={i} height={h} color={orbColor} index={i} />
              ))}
            </View>
          )}
        </View>
      </Animated.View>
    </Pressable>
  );
}

function WaveBar({ height, color, index }: { height: number; color: string; index: number }) {
  const anim = useSharedValue(height);
  useEffect(() => {
    anim.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 250 + index * 40, easing: Easing.inOut(Easing.ease) }),
        withTiming(height, { duration: 250 + index * 40, easing: Easing.inOut(Easing.ease) })
      ),
      -1
    );
  }, []);
  const style = useAnimatedStyle(() => ({
    height: anim.value * 32,
    backgroundColor: color,
    width: 3.5,
    borderRadius: 2,
    marginHorizontal: 1.5,
    shadowColor: color,
    shadowOpacity: 0.8,
    shadowRadius: 4,
  }));
  return <Animated.View style={style} />;
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    width: 200,
    height: 200,
  },
  particleContainer: {
    position: "absolute",
    width: 240,
    height: 240,
    alignItems: "center",
    justifyContent: "center",
  },
  particle: {
    position: "absolute",
    width: 5,
    height: 5,
    borderRadius: 2.5,
    shadowOpacity: 1,
    shadowRadius: 10,
    opacity: 0.6,
  },
  orb: {
    alignItems: "center",
    justifyContent: "center",
    shadowOpacity: 0.8,
    shadowRadius: 25,
    elevation: 15,
  },
  outerGlow: {
    position: "absolute",
    opacity: 0.15,
  },
  glow: {
    position: "absolute",
    opacity: 0.3,
  },
  innerGlow: {
    position: "absolute",
    opacity: 0.15,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
  },
  waveBars: {
    flexDirection: "row",
    alignItems: "center",
    height: 40,
  },
});
