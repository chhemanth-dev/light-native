import { Tabs } from "expo-router";
import { View, Text, StyleSheet } from "react-native";
import { useState, useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import VoiceBottomBar from "../../src/components/voice-ui/VoiceBottomBar";
import FullScreenVoiceInterface from "../../src/components/voice-ui/FullScreenVoiceInterface";
import { TutorialOverlay, hasTutorialBeenShown } from "../../src/components/TutorialOverlay";
import { voiceUIManager } from "../../src/lib/voice-ui/voice-ui-manager";
import type { AssistantState, WaveformData } from "../../src/lib/rl/types";

function TabIcon({ emoji, focused }: { emoji: string; focused: boolean }) {
  return (
    <View style={[styles.tabIcon, focused && styles.tabIconActive]}>
      <Text style={styles.tabEmoji}>{emoji}</Text>
    </View>
  );
}

export default function TabLayout() {
  // Voice UI state
  const [assistantState, setAssistantState] = useState<AssistantState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [waveformData, setWaveformData] = useState<WaveformData>({
    bars: [],
    barCount: 32,
    updateRate: 60,
    sourceType: "none",
  });
  const [isFullScreenVisible, setIsFullScreenVisible] = useState(false);
  const [interactions, setInteractions] = useState<any[]>([]);
  const [statistics, setStatistics] = useState<any>({
    commandsToday: 0,
    successRate: 0,
    mostUsedAction: "none",
    avgResponseTime: 0,
  });

  // Tutorial state - Requirements 17.1, 17.3, 17.4
  const [isTutorialVisible, setIsTutorialVisible] = useState(false);

  // Initialize Voice UI manager
  useEffect(() => {
    voiceUIManager.initialize().catch((error) => {
      console.error("[TabLayout] Failed to initialize VoiceUIManager:", error);
    });

    // Subscribe to state changes
    const unsubscribeState = voiceUIManager.onStateChange(
      (state, error) => {
        setAssistantState(state);
        setErrorMessage(error);
      }
    );

    // Subscribe to waveform data changes
    const unsubscribeWaveform = voiceUIManager.onWaveformDataChange(
      (data) => {
        setWaveformData(data);
      }
    );

    return () => {
      unsubscribeState();
      unsubscribeWaveform();
    };
  }, []);

  // Check tutorial status on first launch - Requirements 17.1, 17.3
  useEffect(() => {
    const checkTutorialStatus = async () => {
      try {
        const tutorialShown = await hasTutorialBeenShown();
        if (!tutorialShown) {
          // Show tutorial on first launch after update
          console.log("[TabLayout] First launch detected - showing tutorial");
          setIsTutorialVisible(true);
        }
      } catch (error) {
        console.error("[TabLayout] Failed to check tutorial status:", error);
      }
    };

    checkTutorialStatus();
  }, []);

  // Handle voice activation tap
  const handleVoiceTap = () => {
    console.log("[TabLayout] Voice tap detected");
    // TODO: Wire this to actual wake word/voice activation system
    // For now, just log
  };

  // Handle swipe up to expand
  const handleSwipeUp = async () => {
    console.log("[TabLayout] Swipe up detected");
    
    // Check if can expand
    if (!voiceUIManager.canExpand()) {
      console.log("[TabLayout] Cannot expand - assistant is busy");
      return;
    }

    // Load interactions and statistics
    try {
      const loadedInteractions = await voiceUIManager.getInteractions();
      const loadedStats = await voiceUIManager.getStatistics();
      setInteractions(loadedInteractions);
      setStatistics(loadedStats);
      setIsFullScreenVisible(true);
    } catch (error) {
      console.error("[TabLayout] Failed to load voice UI data:", error);
    }
  };

  // Handle collapse full screen
  const handleCollapse = () => {
    setIsFullScreenVisible(false);
  };

  // Handle clear history
  const handleClearHistory = async () => {
    try {
      await voiceUIManager.clearHistory();
      setInteractions([]);
      setStatistics({
        commandsToday: 0,
        successRate: 0,
        mostUsedAction: "none",
        avgResponseTime: 0,
      });
    } catch (error) {
      console.error("[TabLayout] Failed to clear history:", error);
    }
  };

  // Handle open settings
  const handleOpenSettings = () => {
    setIsFullScreenVisible(false);
    // TODO: Navigate to voice settings screen
  };

  // Handle tutorial completion - Requirement 17.1
  const handleTutorialComplete = () => {
    console.log("[TabLayout] Tutorial completed");
    setIsTutorialVisible(false);
  };

  return (
    <SafeAreaProvider>
      <View style={styles.container}>
        {/* Main tabs */}
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarStyle: {
              backgroundColor: "#07090F",
              borderTopColor: "#0F172A",
              borderTopWidth: 1,
              height: 90,
              paddingBottom: 28,
              paddingTop: 8,
            },
            tabBarActiveTintColor: "#3B82F6",
            tabBarInactiveTintColor: "#334155",
            tabBarLabelStyle: { fontSize: 10, letterSpacing: 0.5, marginTop: 4 },
          }}
        >
          <Tabs.Screen
            name="index"
            options={{
              title: "Light",
              tabBarIcon: ({ focused }) => <TabIcon emoji="◉" focused={focused} />,
            }}
          />
          <Tabs.Screen
            name="messages"
            options={{
              title: "Messages",
              tabBarIcon: ({ focused }) => <TabIcon emoji="💬" focused={focused} />,
            }}
          />
          <Tabs.Screen
            name="reminders"
            options={{
              title: "Reminders",
              tabBarIcon: ({ focused }) => <TabIcon emoji="⏰" focused={focused} />,
            }}
          />
          <Tabs.Screen
            name="settings"
            options={{
              title: "Settings",
              tabBarIcon: ({ focused }) => <TabIcon emoji="⚙" focused={focused} />,
            }}
          />
        </Tabs>

        {/* Voice UI Bottom Bar - Requirement 9.13 */}
        <VoiceBottomBar
          state={assistantState}
          errorMessage={errorMessage}
          onTap={handleVoiceTap}
          onSwipeUp={handleSwipeUp}
          waveformData={waveformData}
        />

        {/* Full Screen Voice Interface */}
        <FullScreenVoiceInterface
          visible={isFullScreenVisible}
          onCollapse={handleCollapse}
          onClearHistory={handleClearHistory}
          onOpenSettings={handleOpenSettings}
          interactions={interactions}
          statistics={statistics}
          waveformData={waveformData}
          currentState={assistantState}
        />

        {/* Tutorial Overlay - Requirements 17.1, 17.3 */}
        <TutorialOverlay
          visible={isTutorialVisible}
          onComplete={handleTutorialComplete}
        />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: "relative",
  },
  tabIcon: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
  },
  tabIconActive: { backgroundColor: "#0F1F3D" },
  tabEmoji: { fontSize: 16 },
});
