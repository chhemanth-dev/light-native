/**
 * Root layout — handles first-run setup and lock-screen routing.
 * 
 * CRITICAL FIX: All initialization moved to async functions to prevent blocking
 * GENESIS PRIME: Epic mech power-up animation on every launch
 */
import { useEffect, useState } from "react";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StyleSheet, View, Text, Pressable } from "react-native";
import * as Notifications from "expo-notifications";
import { isSetupDone } from "../src/lib/vault";
import { getDb } from "../src/lib/db";
import { useAppStore } from "../src/store/appStore";
import { router } from "expo-router";
import { initializeNotifications } from "../src/lib/notificationSetup";
import { initializeTraining } from "../src/lib/initialize-training";
import { loadUserPreferences } from "../src/lib/config-loader";
import SplashAnimation from "./splash-animation";

/**
 * Load API keys safely without blocking startup
 * Wraps synchronous require() in async function to prevent crashes
 */
async function loadAPIKeysAsync(): Promise<void> {
  return new Promise((resolve) => {
    // Defer to next tick to avoid blocking main thread
    setTimeout(async () => {
      try {
        // Try loading local API keys file (development)
        try {
          const apiKeysModule = require("../src/config/init-api-keys.local");
          if (apiKeysModule.initializeMyAPIKeys) {
            console.log('[Setup] 🔑 Loading local API keys...');
            await apiKeysModule.initializeMyAPIKeys();
          }
          if (apiKeysModule.loadSavedAPIKeys) {
            await apiKeysModule.loadSavedAPIKeys();
          }
          console.log('[Setup] ✅ Local API keys loaded');
        } catch (localErr) {
          // No local file - try default
          console.log('[Setup] ℹ️ No local API keys file found, trying default...');
          try {
            const apiKeysModule = require("../src/config/init-api-keys");
            if (apiKeysModule.loadSavedAPIKeys) {
              await apiKeysModule.loadSavedAPIKeys();
            }
          } catch (defaultErr) {
            console.log('[Setup] ℹ️ No API keys module found - will use defaults');
          }
        }
      } catch (error) {
        console.warn('[Setup] ⚠️ Error loading API keys:', error);
        // Don't block startup if API keys fail to load
      }
      resolve();
    }, 50);
  });
}

export default function RootLayout() {
  const [showSplash, setShowSplash] = useState(true);
  const [ready, setReady] = useState(false);
  const [initialRoute, setInitialRoute] = useState<"/setup" | "/lock" | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const { setSetupDone, setLocked } = useAppStore();

  useEffect(() => {
    (async () => {
      try {
        console.log('[RootLayout] 🚀 Starting app initialization...');
        
        // 1. Load API keys asynchronously (won't block)
        console.log('[RootLayout] 🔑 Loading API keys...');
        await loadAPIKeysAsync();
        
        // 2. Initialize database (critical - must succeed)
        console.log('[RootLayout] 💾 Initializing database...');
        await getDb();
        
        // 3. Initialize notifications (channels, permissions)
        console.log('[RootLayout] 🔔 Setting up notifications...');
        await initializeNotifications();
        
        // 4. Load user preferences (AI confidence, etc.)
        console.log('[RootLayout] ⚙️ Loading user preferences...');
        await loadUserPreferences();
        
        // 5. Start Light AI training in background (DON'T WAIT FOR IT)
        console.log('[RootLayout] 🎓 Starting Light AI training (background)...');
        initializeTraining().catch(err => {
          console.warn('[RootLayout] ⚠️ Light AI training failed:', err);
          // App continues working - training failure is not critical
        });
        
        // 6. Check setup status and determine initial route
        console.log('[RootLayout] 🔍 Checking setup status...');
        const setup = await isSetupDone();
        setSetupDone(setup);
        
        if (!setup) {
          console.log('[RootLayout] 📝 Setup not complete - showing setup screen');
          setInitialRoute("/setup");
        } else {
          console.log('[RootLayout] 🔒 Setup complete - showing lock screen');
          setLocked(true);
          setInitialRoute("/lock");
        }
        
        console.log('[RootLayout] ✅ Initialization complete!');
      } catch (err) {
        console.error('[RootLayout] ❌ CRITICAL ERROR during app initialization:', err);
        setError(err as Error);
        // If anything fails, go to setup so user isn't stuck
        setInitialRoute("/setup");
      } finally {
        setReady(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (ready && initialRoute && !showSplash) {
      console.log(`[RootLayout] 🧭 Navigating to ${initialRoute}`);
      router.replace(initialRoute);
    }
  }, [ready, initialRoute, showSplash]);

  const handleSplashComplete = () => {
    console.log('[RootLayout] 🤖 Genesis Prime power-up complete!');
    setShowSplash(false);
  };

  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data;
      if (data?.type === "reminder") {
        router.push("/(tabs)/reminders");
      }
    });
    return () => sub.remove();
  }, []);

  // Error fallback — if something goes wrong, show details and retry option
  if (error) {
    return (
      <GestureHandlerRootView style={styles.root}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>💥 Light Failed to Start</Text>
          <Text style={styles.errorText}>Something went wrong during initialization.</Text>
          {error && (
            <>
              <Text style={styles.errorDetails}>{String(error.message)}</Text>
              {error.stack && (
                <Text style={styles.errorStack} numberOfLines={5}>
                  {String(error.stack)}
                </Text>
              )}
            </>
          )}
          <Pressable 
            style={styles.retryBtn} 
            onPress={() => {
              console.log('[RootLayout] 🔄 Retrying initialization...');
              setError(null);
              setReady(false);
              setInitialRoute(null);
              // Force reload
              if (typeof window !== "undefined") {
                (window as any).location?.reload();
              }
            }}
          >
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
          <Pressable 
            style={[styles.retryBtn, styles.skipBtn]} 
            onPress={() => {
              console.log('[RootLayout] ⏭️ Skipping to setup...');
              setError(null);
              setReady(true);
              setInitialRoute("/setup");
            }}
          >
            <Text style={styles.retryText}>Skip to Setup</Text>
          </Pressable>
        </View>
      </GestureHandlerRootView>
    );
  }

  // Show Genesis Prime power-up animation
  if (showSplash) {
    return (
      <GestureHandlerRootView style={styles.root}>
        <SplashAnimation onComplete={handleSplashComplete} />
      </GestureHandlerRootView>
    );
  }

  if (!ready) {
    return (
      <GestureHandlerRootView style={styles.root}>
        <View style={[styles.root, styles.loadingContainer]}>
          <Text style={styles.loadingText}>Light</Text>
          <Text style={styles.loadingSubtext}>Initializing...</Text>
        </View>
      </GestureHandlerRootView>
    );
  }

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
  root: { 
    flex: 1, 
    backgroundColor: "#050810" 
  },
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
    fontSize: 16,
    color: "#CBD5E1",
    marginBottom: 16,
    textAlign: "center",
  },
  errorDetails: {
    fontSize: 14,
    color: "#94A3B8",
    marginBottom: 16,
    textAlign: "center",
    fontFamily: "monospace",
  },
  errorStack: {
    fontSize: 11,
    color: "#64748B",
    marginBottom: 24,
    textAlign: "left",
    fontFamily: "monospace",
    maxWidth: "100%",
  },
  retryBtn: {
    backgroundColor: "#3B82F6",
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  skipBtn: {
    backgroundColor: "#64748B",
  },
  retryText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
});
