/**
 * The main animated orb � changes appearance based on assistant state.
 * Enhanced with multi-layer glows, premium borders, and depth effects.
 */
import React, { useEffect } from "react";
import { View, StyleSheet, Pressable, Text } from "react-native";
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
import Svg, { Path } from "react-native-svg";
import type { AssistantState } from "../lib/assistant";

type Props = {
  state: AssistantState;
  onPress: () => void;
  size?: number;
};

export function OrbAnimation({ state, onPress, size = 120 }: Props) {
  // CRITICAL: All hooks must be called unconditionally before any early returns
  // This follows React Hooks rules to prevent "Rendered fewer hooks than expected" error
  const pulse = useSharedValue(0);
  const ring1 = useSharedValue(0);
  const ring2 = useSharedValue(0);
  const ring3 = useSharedValue(0);
  const rotate = useSharedValue(0);
  const pressScale = useSharedValue(1);

  // Task 6.3: Wrap onPress handler with useCallback for reference stability
  const handlePress = React.useCallback(() => {
    console.log('[OrbAnimation] onPress fired at', new Date().toISOString(), 'state:', state);
    console.log('[OrbAnimation] Touch event:', { state, timestamp: Date.now(), size });
    
    // Task 6.5: Immediate visual feedback with press scale animation
    pressScale.value = withSequence(
      withTiming(0.95, { duration: 100 }),
      withTiming(1, { duration: 100 })
    );
    
    onPress();
  }, [onPress, state, size, pressScale]);

  useEffect(() => {
    // Skip animation setup if props are invalid
    if (!state) return;

    cancelAnimation(pulse);
    cancelAnimation(ring1);
    cancelAnimation(ring2);
    cancelAnimation(ring3);
    cancelAnimation(rotate);

    if (state === "idle") {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 2000, easing: Easing.inOut(Easing.sin) })
        ),
        -1
      );
    } else if (state === "listening") {
      setTimeout(() => {
        ring1.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.ease) }), -1);
      }, 0);
      setTimeout(() => {
        ring2.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.ease) }), -1);
      }, 600);
      setTimeout(() => {
        ring3.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.ease) }), -1);
      }, 1200);
    } else if (state === "thinking") {
      rotate.value = withRepeat(
        withTiming(360, { duration: 1200, easing: Easing.linear }),
        -1
      );
    } else if (state === "speaking") {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 400, easing: Easing.inOut(Easing.quad) }),
          withTiming(0.3, { duration: 400, easing: Easing.inOut(Easing.quad) })
        ),
        -1
      );
    }
  }, [state]);

  const coreStyle = useAnimatedStyle(() => {
    const scale =
      state === "idle"
        ? interpolate(pulse.value, [0, 1], [1, 1.06])
        : state === "speaking"
        ? interpolate(pulse.value, [0, 1], [0.95, 1.08])
        : 1;
    // Task 6.5: Add pressScale to core orb transform for immediate visual feedback
    return { transform: [{ scale: scale * pressScale.value }] };
  });

  const glow1Style = useAnimatedStyle(() => {
    const opacity =
      state === "idle" ? interpolate(pulse.value, [0, 1], [0.5, 0.8]) :
      state === "speaking" ? interpolate(pulse.value, [0, 1], [0.6, 0.9]) :
      state === "listening" ? 0.8 :
      state === "thinking" ? 0.6 : 0.5;
    return { opacity };
  });

  const glow2Style = useAnimatedStyle(() => {
    const opacity =
      state === "idle" ? interpolate(pulse.value, [0, 1], [0.3, 0.5]) :
      state === "speaking" ? interpolate(pulse.value, [0, 1], [0.4, 0.6]) :
      state === "listening" ? 0.5 :
      state === "thinking" ? 0.4 : 0.3;
    return { opacity };
  });

  const glow3Style = useAnimatedStyle(() => {
    const opacity =
      state === "idle" ? interpolate(pulse.value, [0, 1], [0.2, 0.4]) :
      state === "speaking" ? interpolate(pulse.value, [0, 1], [0.3, 0.5]) :
      state === "listening" ? 0.4 :
      state === "thinking" ? 0.3 : 0.2;
    return { opacity };
  });

  const ring1Style = useAnimatedStyle(() => ({
    opacity: interpolate(ring1.value, [0, 0.3, 1], [0.8, 0.6, 0]),
    transform: [{ scale: interpolate(ring1.value, [0, 1], [1, 2.2]) }],
  }));

  const ring2Style = useAnimatedStyle(() => ({
    opacity: interpolate(ring2.value, [0, 0.3, 1], [0.8, 0.6, 0]),
    transform: [{ scale: interpolate(ring2.value, [0, 1], [1, 2.2]) }],
  }));

  const ring3Style = useAnimatedStyle(() => ({
    opacity: interpolate(ring3.value, [0, 0.3, 1], [0.8, 0.6, 0]),
    transform: [{ scale: interpolate(ring3.value, [0, 1], [1, 2.2]) }],
  }));

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotate.value}deg` }],
  }));

  // AFTER all hooks are called, validate props and render error UI if needed
  if (!state) {
    console.error("[OrbAnimation] Invalid state prop:", state);
    return (
      <View style={[styles.container, { borderWidth: 3, borderColor: "#EF4444" }]}>
        <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: "#7F1D1D", alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: "#FEE2E2", fontSize: 24 }}>??</Text>
        </View>
        <Text style={{ color: "#EF4444", marginTop: 8, fontSize: 12 }}>Invalid State</Text>
      </View>
    );
  }
  
  if (!onPress || typeof onPress !== "function") {
    console.error("[OrbAnimation] Invalid onPress prop:", onPress);
    return (
      <View style={[styles.container, { borderWidth: 3, borderColor: "#EF4444" }]}>
        <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: "#7F1D1D", alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: "#FEE2E2", fontSize: 24 }}>??</Text>
        </View>
        <Text style={{ color: "#EF4444", marginTop: 8, fontSize: 12 }}>Invalid Handler</Text>
      </View>
    );
  }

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
    <Pressable 
      testID="orb-pressable"
      onPress={handlePress}
      onPressIn={() => console.log('[OrbAnimation] Touch detected - onPressIn fired')}
      style={styles.container}
      hitSlop={{top: 20, bottom: 20, left: 20, right: 20}}
    >
      {/* Multi-layer glow system */}
      {/* Task 6.1: Add pointerEvents="none" to all glow layers for touch pass-through */}
      <Animated.View
        style={[
          styles.glow,
          {
            width: s * 1.8,
            height: s * 1.8,
            borderRadius: (s * 1.8) / 2,
            backgroundColor: orbColor,
          },
          glow3Style,
        ]}
        pointerEvents="none"
      />
      <Animated.View
        style={[
          styles.glow,
          {
            width: s * 1.5,
            height: s * 1.5,
            borderRadius: (s * 1.5) / 2,
            backgroundColor: orbColor,
          },
          glow2Style,
        ]}
        pointerEvents="none"
      />
      <Animated.View
        style={[
          styles.glow,
          {
            width: s * 1.25,
            height: s * 1.25,
            borderRadius: (s * 1.25) / 2,
            backgroundColor: orbColor,
          },
          glow1Style,
        ]}
        pointerEvents="none"
      />

      {/* Pulse rings for listening */}
      {/* Task 6.4: Wrap rings with pointerEvents="box-none" container */}
      {state === "listening" && (
        <View pointerEvents="box-none">
          <Animated.View style={[ringBase, ring1Style]} />
          <Animated.View style={[ringBase, ring2Style]} />
          <Animated.View style={[ringBase, ring3Style]} />
        </View>
      )}

      {/* Core orb with enhanced border and shadows */}
      <Animated.View style={coreStyle}>
        <View
          style={[
            styles.orb,
            {
              width: s,
              height: s,
              borderRadius: s / 2,
              backgroundColor: "#0A0F1E",
              borderWidth: 4,
              borderColor: orbColor,
              shadowColor: orbColor,
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.8,
              shadowRadius: 20,
            },
          ]}
        >
          {/* Inner glow for depth */}
          <View
            style={[
              styles.innerGlow,
              {
                width: s * 0.85,
                height: s * 0.85,
                borderRadius: (s * 0.85) / 2,
                backgroundColor: orbColor,
              },
            ]}
          />

          {/* Thinking spinner arc */}
          {state === "thinking" && (
            <Animated.View style={[StyleSheet.absoluteFill, styles.center, spinStyle]}>
              <Svg width={s * 0.7} height={s * 0.7} viewBox="0 0 100 100">
                <Path
                  d="M 50 10 A 40 40 0 0 1 90 50"
                  stroke={orbColor}
                  strokeWidth="5"
                  fill="none"
                  strokeLinecap="round"
                />
              </Svg>
            </Animated.View>
          )}

          {/* Mic icon when idle/listening */}
          {(state === "idle" || state === "listening") && (
            <Svg width={s * 0.35} height={s * 0.35} viewBox="0 0 24 24" fill="none">
              <Path
                d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"
                stroke={orbColor}
                strokeWidth="2"
                strokeLinecap="round"
              />
              <Path
                d="M5 10a7 7 0 0 0 14 0"
                stroke={orbColor}
                strokeWidth="2"
                strokeLinecap="round"
              />
              <Path
                d="M12 19v3M9 22h6"
                stroke={orbColor}
                strokeWidth="2"
                strokeLinecap="round"
              />
            </Svg>
          )}

          {/* Sound waves when speaking */}
          {state === "speaking" && (
            <View style={styles.waveBars}>
              {[0.4, 0.7, 1, 0.7, 0.4].map((h, i) => (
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
        withTiming(1, { duration: 300 + index * 60 }),
        withTiming(height, { duration: 300 + index * 60 })
      ),
      -1
    );
  }, []);
  const style = useAnimatedStyle(() => ({
    height: anim.value * 32,
    backgroundColor: color,
    width: 5,
    borderRadius: 2.5,
    marginHorizontal: 2.5,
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
  orb: {
    alignItems: "center",
    justifyContent: "center",
    elevation: 15,
  },
  glow: {
    position: "absolute",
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
