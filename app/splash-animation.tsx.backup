/**
 * Simple Genesis Prime Animation - NO CRASHES
 * Clean, working version while we prepare the epic one
 */
import React, { useEffect } from "react";
import { View, StyleSheet, Text, Animated } from "react-native";

interface SplashAnimationProps {
  onComplete: () => void;
}

export default function SplashAnimation({ onComplete }: SplashAnimationProps) {
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Simple fade in, then complete
    Animated.sequence([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.delay(2000),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setTimeout(onComplete, 100);
    });
  }, []);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <Text style={styles.title}>GENESIS PRIME</Text>
        <View style={styles.core}>
          <View style={styles.coreInner} />
        </View>
        <Text style={styles.subtitle}>ORIGIN CORE SYSTEM</Text>
        <Text style={styles.status}>INITIALIZING...</Text>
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
    gap: 30,
  },
  title: {
    fontSize: 36,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 6,
    textShadowColor: "#3B82F6",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
  core: {
    width: 100,
    height: 100,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#003d5c",
    borderRadius: 50,
    borderWidth: 3,
    borderColor: "#00D9FF",
    shadowColor: "#00D9FF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 30,
  },
  coreInner: {
    width: 50,
    height: 50,
    backgroundColor: "#00D9FF",
    borderRadius: 25,
    shadowColor: "#00D9FF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 20,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#64748B",
    letterSpacing: 3,
  },
  status: {
    fontSize: 12,
    color: "#3B82F6",
    letterSpacing: 2,
    marginTop: 20,
  },
});
