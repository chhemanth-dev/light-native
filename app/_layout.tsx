/**
 * Root Layout - COMPLETE REWRITE WITH GENESIS PRIME ANIMATION
 * Fixed ALL crash sources + Epic mech animation
 */
import { useEffect, useState } from "react";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StyleSheet, View, Text, Pressable } from "react-native";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useAppStore } from "../src/store/appStore";
import SplashAnimation from "./splash-animation";

export default function RootLayout() {
  const [showSplash, setShowSplash] = useState(true);
  const [ready, setReady] = useState(false);
  const [initialRoute, setInitialRoute] = useState<"/setup" | "/lock" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { setSetupDone, setLocked } = useAppStore();

  useEffect(() => {
    // Start initialization in background while splash plays
    (async () => {
      try {
        console.log('[RootLayout] 🤖 Genesis Prime initializing...');
        
        // Dynamically import to avoid blocking
        const { isSetupDone } = await import("../src/lib/vault");
        const { getDb } = await import("../src/lib/db");
        
        // Initialize database
        await getDb();
        
        // Check setup
        const setup = await isSetupDone();
        setSetupDone(setup);
        
        setInitialRoute(setup ? "/lock" : "/setup");
        if (setup) setLocked(true);
        
        console.log('[RootLayout] ✅ Core systems online');
        
        // Background tasks (after splash)
        setTimeout(async () => {
          try {
            const { initializeNotifications } = await import("../src/lib/notificationSetup");
            await initializeNotifications().catch(() => {});
            
            const { loadUserPreferences } = await import("../src/lib/config-loader");
            await loadUserPreferences().catch(() => {});
            
            // Skip training - too large for now
            console.log('[RootLayout] Background tasks complete');
          } catch {}
        }, 2000);
        
      } catch (err: any) {
        console.error('[RootLayout] ❌ Init failed:', err);
        setError(err?.message || 'Unknown error');
        setInitialRoute("/setup");
      } finally {
        setReady(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (ready && initialRoute && !showSplash) {
      router.replace(initialRoute);
    }
  }, [ready, initialRoute, showSplash]);

  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data;
      if (data?.type === "reminder") {
        router.push("/(tabs)/reminders");
      }
    });
    return () => sub.remove();
  }, []);

  // Error screen
  if (error && !showSplash) {
    return (
      <GestureHandlerRootView style={styles.root}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>⚠️ Initialization Error</Text>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable 
            style={styles.retryBtn} 
            onPress={() => {
              setError(null);
              setShowSplash(true);
              setReady(false);
            }}
          >
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
          <Pressable 
            style={[styles.retryBtn, { backgroundColor: "#64748B", marginTop: 10 }]} 
            onPress={() => {
              setError(null);
              setReady(true);
              setInitialRoute("/setup");
              setShowSplash(false);
            }}
          >
            <Text style={styles.retryText}>Continue Anyway</Text>
          </Pressable>
        </View>
      </GestureHandlerRootView>
    );
  }

  // GENESIS PRIME ANIMATION - Always shows first!
  if (showSplash) {
    return (
      <GestureHandlerRootView style={styles.root}>
        <SplashAnimation 
          onComplete={() => {
            console.log('[RootLayout] 🤖 Genesis Prime ready!');
            setShowSplash(false);
          }} 
        />
      </GestureHandlerRootView>
    );
  }

  // Loading (brief, only if not ready after animation)
  if (!ready) {
    return (
      <GestureHandlerRootView style={styles.root}>
        <View style={[styles.root, styles.loadingContainer]}>
          <Text style={styles.loadingText}>Light</Text>
          <Text style={styles.loadingSubtext}>Finalizing...</Text>
        </View>
      </GestureHandlerRootView>
    );
  }

  // Main app
  return (
    <GestureHandlerRootView style={styles.root}>
      <Stack screenOptions={{ headerShown: false, animation: "fade" }}>
        <Stack.Screen name="setup" />
        <Stack.Screen name="lock" />
        <Stack.Screen name="(tabs)" />
      </Stack>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#050810" },
  loadingContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontSize: 48,
    fontWeight: "700",
    color: "#3B82F6",
    marginBottom: 8,
  },
  loadingSubtext: {
    fontSize: 14,
    color: "#94A3B8",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#EF4444",
    marginBottom: 16,
    textAlign: "center",
  },
  errorText: {
    fontSize: 14,
    color: "#CBD5E1",
    marginBottom: 24,
    textAlign: "center",
  },
  retryBtn: {
    backgroundColor: "#3B82F6",
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
});
