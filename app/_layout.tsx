/**
 * Root layout — MINIMAL VERSION FOR DEBUGGING
 * Stripped down to bare essentials to identify crash cause
 */
import { useEffect, useState } from "react";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StyleSheet, View, Text, Pressable } from "react-native";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useAppStore } from "../src/store/appStore";

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [initialRoute, setInitialRoute] = useState<"/setup" | "/lock" | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const { setSetupDone, setLocked } = useAppStore();

  useEffect(() => {
    (async () => {
      try {
        console.log('[RootLayout] 🚀 MINIMAL VERSION - Starting...');
        
        // MINIMAL INITIALIZATION - only what's absolutely necessary
        try {
          const { isSetupDone } = await import("../src/lib/vault");
          const { getDb } = await import("../src/lib/db");
          
          console.log('[RootLayout] 💾 Init database...');
          await getDb();
          
          console.log('[RootLayout] 🔍 Check setup...');
          const setup = await isSetupDone();
          setSetupDone(setup);
          
          if (!setup) {
            console.log('[RootLayout] → Setup screen');
            setInitialRoute("/setup");
          } else {
            console.log('[RootLayout] → Lock screen');
            setLocked(true);
            setInitialRoute("/lock");
          }
          
          // Start background tasks AFTER app is ready
          setTimeout(async () => {
            try {
              console.log('[RootLayout] 🔔 Init notifications (background)...');
              const { initializeNotifications } = await import("../src/lib/notificationSetup");
              await initializeNotifications();
            } catch (err) {
              console.warn('[RootLayout] Notifications failed:', err);
            }
            
            try {
              console.log('[RootLayout] ⚙️ Load preferences (background)...');
              const { loadUserPreferences } = await import("../src/lib/config-loader");
              await loadUserPreferences();
            } catch (err) {
              console.warn('[RootLayout] Preferences failed:', err);
            }
            
            // Skip training data for now - it's causing crashes
            console.log('[RootLayout] ⏭️ Skipping training data (too large)');
          }, 1000);
          
          console.log('[RootLayout] ✅ Minimal init complete!');
        } catch (innerErr) {
          console.error('[RootLayout] Inner error:', innerErr);
          throw innerErr;
        }
        
      } catch (err) {
        console.error('[RootLayout] ❌ CRASH:', err);
        setError(err as Error);
        setInitialRoute("/setup");
      } finally {
        setReady(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (ready && initialRoute) {
      console.log(`[RootLayout] 🧭 Navigate to ${initialRoute}`);
      router.replace(initialRoute);
    }
  }, [ready, initialRoute]);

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
  if (error) {
    return (
      <GestureHandlerRootView style={styles.root}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>💥 App Crashed</Text>
          <Text style={styles.errorText}>{String(error.message)}</Text>
          <Text style={styles.errorStack} numberOfLines={10}>
            {String(error.stack)}
          </Text>
          <Pressable 
            style={styles.retryBtn} 
            onPress={() => {
              setError(null);
              setReady(false);
              setInitialRoute(null);
            }}
          >
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      </GestureHandlerRootView>
    );
  }

  // Loading screen
  if (!ready) {
    return (
      <GestureHandlerRootView style={styles.root}>
        <View style={[styles.root, styles.loadingContainer]}>
          <Text style={styles.loadingText}>Light</Text>
          <Text style={styles.loadingSubtext}>Starting...</Text>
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
  },
  errorText: {
    fontSize: 14,
    color: "#CBD5E1",
    marginBottom: 16,
    textAlign: "center",
  },
  errorStack: {
    fontSize: 10,
    color: "#64748B",
    marginBottom: 24,
    fontFamily: "monospace",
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
