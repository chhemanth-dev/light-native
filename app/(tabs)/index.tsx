/**
 * Main screen — the orb, wake-word trigger, conversation display, draft reply sheet.
 */
import React, { useEffect, useRef, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, Pressable,
  SafeAreaView, AppState, PermissionsAndroid, Platform,
  TextInput, Keyboard,
} from "react-native";
import * as Network from "expo-network";
import { useAssistant } from "../../src/hooks/useAssistant";
import { useWakeWord } from "../../src/hooks/useWakeWord";
import { useNotificationListener } from "../../src/hooks/useNotifications";
import { useAppStore } from "../../src/store/appStore";
import { OrbAnimation } from "../../src/components/OrbAnimation";
import { OrbErrorBoundary } from "../../src/components/OrbErrorBoundary";
import { TranscriptBubble } from "../../src/components/TranscriptBubble";
import { AssistantStatusBar } from "../../src/components/StatusBar";
import { DraftReplySheet } from "../../src/components/DraftReplySheet";
import { floatingAssistant } from "../../src/lib/floating-assistant";

/**
 * Safe error logger - lazy loads error-logger module on first use
 * Falls back to console.error if module unavailable
 */
let errorLoggerModule: any = null;
let errorLoggerLoadAttempted = false;

async function safeLogError(
  source: string, 
  error: any, 
  context?: string, 
  feature?: string
): Promise<void> {
  // Try to load error-logger module on first call
  if (!errorLoggerLoadAttempted) {
    errorLoggerLoadAttempted = true;
    try {
      errorLoggerModule = await import("../../src/lib/error-logger");
      console.log("[SafeLogger] ✅ Error logger module loaded successfully");
    } catch (loadError) {
      console.error("[SafeLogger] ⚠️ Failed to load error-logger module:", loadError);
      console.error("[SafeLogger] Will use console fallback for error logging");
      errorLoggerModule = null;
    }
  }

  // Use error-logger if available, otherwise fall back to console
  if (errorLoggerModule?.logError) {
    try {
      errorLoggerModule.logError(source, error, context, feature);
    } catch (logError) {
      console.error(`[SafeLogger][${source}][FALLBACK] Error logging failed:`, logError);
      console.error(`[SafeLogger][${source}][ORIGINAL] ${error?.message || String(error)}`, {
        context,
        error,
      });
    }
  } else {
    // Fallback to console logging
    console.error(`[SafeLogger][${source}]${feature ? `[${feature}]` : ''} ${error?.message || String(error)}`, {
      context,
      error,
      stack: error?.stack,
    });
  }
}

function extractDraft(response: string): string | null {
  const patterns = [
    /suggested reply[:\s]+"?([^"]+)"?/i,
    /you could (?:reply|say)[:\s]+"?([^"]+)"?/i,
    /draft[:\s]+"?([^"]+)"?/i,
    /reply[:\s]+"([^"]+)"/i,
  ];
  for (const p of patterns) {
    const m = p.exec(response);
    if (m?.[1]) return m[1].trim();
  }
  return null;
}

async function askMicPermission(): Promise<boolean> {
  if (Platform.OS !== "android") return true;
  try {
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      {
        title: "Microphone Access",
        message: 'Light needs the microphone to hear "Hey Light" and your voice commands.',
        buttonPositive: "Allow",
        buttonNegative: "Deny",
      }
    );
    return result === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}

export default function HomeScreen() {
  const {
    assistantState, currentTranscript, lastResponse, isOffline,
    beginSession, startListening, endCurrentSession,
  } = useAssistant();

  // Error state
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string | null>(null);

  const { unreadCount, setIsOffline, ownerName } = useAppStore();
  const scrollRef  = useRef<ScrollView>(null);
  const [connected, setConnected] = useState(true);
  const [micGranted, setMicGranted] = useState(false);

  // Draft sheet
  const [draftVisible, setDraftVisible] = useState(false);
  const [draftText,    setDraftText]    = useState("");
  const [draftSender,  setDraftSender]  = useState("");
  const [draftApp,     setDraftApp]     = useState("");
  const [draftOriginal, setDraftOriginal] = useState("");
  
  // Text input fallback (for when mic doesn't work)
  const [textInput, setTextInput] = useState("");
  const [showTextInput, setShowTextInput] = useState(false);
  
  // Floating assistant state
  const [floatingActive, setFloatingActive] = useState(false);

  // Request mic on mount
  useEffect(() => {
    askMicPermission().then(setMicGranted);
  }, []);

  // Network polling
  useEffect(() => {
    const check = async () => {
      try {
        const s = await Network.getNetworkStateAsync();
        const online = s.isConnected ?? true;
        setConnected(online);
        setIsOffline(!online);
      } catch { /* assume online */ }
    };
    check();
    const interval = setInterval(check, 10_000);
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") check();
    });
    return () => { clearInterval(interval); sub.remove(); };
  }, []);

  // Notification listener
  useNotificationListener();

  // Wake word: "Hey Light" - ENABLED with conflict prevention!
  useWakeWord(async () => {
    // Only activate if idle (prevent conflict with orb/ongoing sessions)
    if (assistantState !== 'idle') {
      console.log("[HomeScreen] 🎤 'Hey Light' detected but assistant busy, ignoring");
      return;
    }
    
    console.log("[HomeScreen] 🎤 'Hey Light' detected! Starting session...");
    try {
      await beginSession();
      await startListening();
    } catch (error) {
      console.error("[HomeScreen] Error starting session from wake word:", error);
    }
  }, micGranted);

  // Auto-scroll on new content
  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [lastResponse, currentTranscript]);

  // Show draft sheet when AI suggests a reply
  useEffect(() => {
    if (!lastResponse) return;
    const draft = extractDraft(lastResponse);
    if (!draft) return;
    const t = setTimeout(() => {
      setDraftText(draft);
      setDraftSender("Contact");
      setDraftApp("Messages");
      setDraftOriginal("");
      setDraftVisible(true);
    }, 1500);
    return () => clearTimeout(t);
  }, [lastResponse]);

  async function handleOrbPress() {
    try {
      console.log("[HomeScreen] Orb pressed! State:", assistantState);
      
      // Clear previous errors
      setErrorMessage(null);
      setErrorDetails(null);
      
      if (assistantState !== "idle") {
        console.log("[HomeScreen] Ending current session");
        endCurrentSession();
        return;
      }
      
      console.log("[HomeScreen] Checking mic permission, micGranted:", micGranted);
      const hasMic = micGranted || (await askMicPermission());
      console.log("[HomeScreen] Mic permission result:", hasMic);
      
      if (!hasMic) {
        console.log("[HomeScreen] Mic denied, returning");
        setErrorMessage("Microphone permission denied");
        setErrorDetails("Light needs microphone access to hear your voice commands. Please grant permission in settings.");
        return;
      }
      
      setMicGranted(true);
      console.log("[HomeScreen] Beginning session...");
      await beginSession();
      console.log("[HomeScreen] Starting listening...");
      await startListening();
      console.log("[HomeScreen] Listening started");
    } catch (e: any) {
      console.error("[HomeScreen] Error in handleOrbPress:", e);
      
      // Log error (fire-and-forget, non-blocking)
      safeLogError('OrbPress', e, `State: ${assistantState}, MicGranted: ${micGranted}`);
      
      // Show detailed error to user
      setErrorMessage("Failed to start voice assistant");
      
      // Parse error details
      let details = e?.message || String(e);
      if (details.includes("Audio recording")) {
        details = "Audio recording error. Check if another app is using the microphone, or restart your phone.";
      } else if (details.includes("permission")) {
        details = "Permission issue. Please check app permissions in Settings.";
      } else if (details.includes("Speech")) {
        details = "Speech recognition error. Make sure Google Speech Services is updated.";
      } else if (!details || details === "[object Object]") {
        details = "Unknown error. Check Error Logs in Settings for details.";
      }
      
      setErrorDetails(details);
      
      // Log full error for debugging
      console.error("[HomeScreen] Full error object:", JSON.stringify(e, null, 2));
      console.error("[HomeScreen] Error name:", e?.name);
      console.error("[HomeScreen] Error message:", e?.message);
      console.error("[HomeScreen] Error stack:", e?.stack);
    }
  }

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  // TEST FUNCTION - bypasses speech recognition
  async function testDirectInput() {
    try {
      console.log("[HomeScreen] TEST: Direct input test starting");
      await beginSession();
      console.log("[HomeScreen] TEST: Session started");
      
      // Simulate the assistant receiving "what time is it"
      const { handleInput } = await import("../../src/lib/assistant");
      console.log("[HomeScreen] TEST: Calling handleInput with test phrase");
      await (await import("../../src/lib/assistant")).assistant.handleInput("what time is it");
      console.log("[HomeScreen] TEST: handleInput called");
    } catch (e) {
      console.error("[HomeScreen] TEST: Error:", e);
    }
  }
  
  // TEXT INPUT handler - for when mic is broken
  async function handleTextSubmit() {
    if (!textInput.trim()) return;
    try {
      const input = textInput.trim();
      setTextInput("");
      Keyboard.dismiss();
      setShowTextInput(false);
      
      await beginSession();
      const { assistant } = await import("../../src/lib/assistant");
      await assistant.handleInput(input);
    } catch (e) {
      console.error("[HomeScreen] Text input error:", e);
    }
  }
  
  // FLOATING ASSISTANT toggle
  async function toggleFloatingAssistant() {
    try {
      if (floatingActive) {
        console.log("[HomeScreen] Stopping floating assistant...");
        await floatingAssistant.stop();
        setFloatingActive(false);
      } else {
        console.log("[HomeScreen] Starting floating assistant...");
        const success = await floatingAssistant.start();
        setFloatingActive(success);
        if (success) {
          console.log("[HomeScreen] ✅ Floating assistant started! You can now use Light from ANY app!");
        }
      }
    } catch (e) {
      console.error("[HomeScreen] Error toggling floating assistant:", e);
    }
  }

  return (
    <SafeAreaView style={styles.root}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>LIGHT</Text>
        <Text style={styles.headerSub}>
          {greeting}{ownerName && ownerName !== "there" ? `, ${ownerName}` : ""}
        </Text>
      </View>

      {/* Status bar */}
      <AssistantStatusBar state={assistantState} unreadCount={unreadCount} isOffline={!connected} />

      {/* Conversation */}
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {!currentTranscript && !lastResponse && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              {micGranted ? 'Say "Hey Light" or tap the orb' : "Tap the orb to enable microphone"}
            </Text>
            <View style={styles.quickTips}>
              {[
                "Do I have any messages?",
                "Remind me at 7pm to call mum",
                "What are my reminders?",
                "What time is it?",
              ].map((tip) => (
                <View key={tip} style={styles.tipChip}>
                  <Text style={styles.tipText}>"{tip}"</Text>
                </View>
              ))}
            </View>
            {unreadCount > 0 && (
              <Pressable
                style={styles.unreadChip}
                onPress={async () => { await beginSession(); setTimeout(startListening, 200); }}
              >
                <Text style={styles.unreadChipText}>
                  📩 {unreadCount} unread message{unreadCount > 1 ? "s" : ""} — tap to read aloud
                </Text>
              </Pressable>
            )}
          </View>
        )}
        <TranscriptBubble transcript={currentTranscript} response={lastResponse} isOffline={isOffline} />
      </ScrollView>

      {/* Error Display */}
      {errorMessage && (
        <View style={styles.errorContainer}>
          <View style={styles.errorHeader}>
            <Text style={styles.errorIcon}>⚠️</Text>
            <Text style={styles.errorTitle}>{errorMessage}</Text>
            <Pressable 
              style={styles.errorClose}
              onPress={() => { setErrorMessage(null); setErrorDetails(null); }}
            >
              <Text style={styles.errorCloseText}>✕</Text>
            </Pressable>
          </View>
          {errorDetails && (
            <Text style={styles.errorDetails}>{errorDetails}</Text>
          )}
          <View style={styles.errorActions}>
            <Pressable 
              style={styles.errorBtn}
              onPress={() => { setErrorMessage(null); setErrorDetails(null); handleOrbPress(); }}
            >
              <Text style={styles.errorBtnText}>Try Again</Text>
            </Pressable>
            <Pressable 
              style={[styles.errorBtn, styles.errorBtnSecondary]}
              onPress={() => setShowTextInput(true)}
            >
              <Text style={[styles.errorBtnText, styles.errorBtnTextSecondary]}>Type Instead</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Orb */}
      <View style={styles.orbArea}>
        <OrbErrorBoundary>
          <OrbAnimation state={assistantState} onPress={handleOrbPress} size={140} />
        </OrbErrorBoundary>
        <Text style={styles.orbHint}>
          {assistantState === "idle"      ? (micGranted ? "tap to speak" : "tap to allow mic")
          : assistantState === "listening" ? "listening..."
          : assistantState === "thinking"  ? "thinking..."
          : assistantState === "speaking"  ? "tap to stop"
          : "tap to retry"}
        </Text>
      </View>

      {/* TYPE INSTEAD button - for broken mic */}
      {assistantState === "idle" && !showTextInput && (
        <Pressable 
          style={[styles.endBtn, { backgroundColor: "#0A1F1F", borderColor: "#0891B2", marginBottom: 8 }]} 
          onPress={() => setShowTextInput(true)}
        >
          <Text style={[styles.endBtnText, { color: "#67E8F9" }]}>⌨️ Type Instead (Mic Broken?)</Text>
        </Pressable>
      )}
      
      {/* FLOATING ASSISTANT toggle - Use Light from ANY app! */}
      {assistantState === "idle" && (
        <Pressable 
          style={[
            styles.endBtn, 
            floatingActive 
              ? { backgroundColor: "#0A1F0A", borderColor: "#22C55E", marginBottom: 8 }
              : { backgroundColor: "#1E0A2E", borderColor: "#7C3AED", marginBottom: 8 }
          ]} 
          onPress={toggleFloatingAssistant}
        >
          <Text style={[
            styles.endBtnText, 
            { color: floatingActive ? "#86EFAC" : "#C4B5FD" }
          ]}>
            {floatingActive ? "✅ Floating Assistant Active" : "🚀 Enable Floating Assistant"}
          </Text>
          {floatingActive && (
            <Text style={[styles.endBtnText, { color: "#86EFAC", fontSize: 10, marginTop: 4, opacity: 0.7 }]}>
              You can now use Light from ANY app!
            </Text>
          )}
        </Pressable>
      )}
      
      {/* Text input field */}
      {showTextInput && (
        <View style={styles.textInputContainer}>
          <TextInput
            style={styles.textInput}
            placeholder="Type your message..."
            placeholderTextColor="#475569"
            value={textInput}
            onChangeText={setTextInput}
            onSubmitEditing={handleTextSubmit}
            returnKeyType="send"
            autoFocus
            multiline={false}
          />
          <Pressable 
            style={[styles.sendBtn, !textInput.trim() && { opacity: 0.5 }]} 
            onPress={handleTextSubmit}
            disabled={!textInput.trim()}
          >
            <Text style={styles.sendBtnText}>SEND</Text>
          </Pressable>
          <Pressable 
            style={styles.cancelBtn} 
            onPress={() => { setShowTextInput(false); setTextInput(""); }}
          >
            <Text style={styles.cancelBtnText}>✕</Text>
          </Pressable>
        </View>
      )}

      {/* TEST BUTTON - Remove after testing */}
      <Pressable 
        style={[styles.endBtn, { backgroundColor: "#0A1F0A", borderColor: "#22C55E", marginBottom: 8 }]} 
        onPress={testDirectInput}
      >
        <Text style={[styles.endBtnText, { color: "#86EFAC" }]}>🧪 TEST: What time is it?</Text>
      </Pressable>

      {/* End session */}
      {assistantState !== "idle" && (
        <Pressable style={styles.endBtn} onPress={endCurrentSession}>
          <Text style={styles.endBtnText}>End</Text>
        </Pressable>
      )}

      {/* Draft reply sheet */}
      <DraftReplySheet
        visible={draftVisible}
        senderName={draftSender}
        appName={draftApp}
        originalMessage={draftOriginal}
        draftReply={draftText}
        onClose={() => setDraftVisible(false)}
        onEdit={setDraftText}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#050810" },
  header: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 4 },
  headerTitle: { color: "#E2E8F0", fontSize: 11, letterSpacing: 6, fontWeight: "300" },
  headerSub:   { color: "#334155", fontSize: 13, marginTop: 2 },
  scroll:      { flex: 1 },
  scrollContent: {
    flexGrow: 1, padding: 16, justifyContent: "flex-end", gap: 12, paddingBottom: 20,
  },
  emptyState:  { alignItems: "center", paddingVertical: 32, gap: 16 },
  emptyText:   { color: "#334155", fontSize: 14, textAlign: "center" },
  quickTips:   { gap: 8, alignItems: "center" },
  tipChip: {
    backgroundColor: "#0A0F1E", borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 7,
    borderWidth: 1, borderColor: "#1E293B",
  },
  tipText: { color: "#475569", fontSize: 12, fontStyle: "italic" },
  unreadChip: {
    backgroundColor: "#0F1F3D", borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 10,
    borderWidth: 1, borderColor: "#1D4ED8", marginTop: 8,
  },
  unreadChipText: { color: "#93C5FD", fontSize: 13, textAlign: "center" },
  orbArea:   { alignItems: "center", paddingVertical: 24, gap: 8 },
  orbHint:   { color: "#334155", fontSize: 11, letterSpacing: 1.5, textTransform: "uppercase" },
  textInputContainer: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 12,
    gap: 8,
    alignItems: "center",
  },
  textInput: {
    flex: 1,
    backgroundColor: "#0F172A",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 12,
    padding: 14,
    color: "#E2E8F0",
    fontSize: 15,
  },
  sendBtn: {
    backgroundColor: "#3B82F6",
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  sendBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  cancelBtn: {
    backgroundColor: "#1E293B",
    borderRadius: 12,
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  cancelBtnText: {
    color: "#94A3B8",
    fontSize: 20,
    fontWeight: "300",
  },
  endBtn: {
    marginHorizontal: 60, marginBottom: 12,
    backgroundColor: "#1A0A0A", borderWidth: 1, borderColor: "#7F1D1D",
    borderRadius: 12, padding: 12, alignItems: "center",
  },
  endBtnText: { color: "#FCA5A5", fontSize: 13, fontWeight: "600" },
  
  // Error Display
  errorContainer: {
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: "#1F1410",
    borderWidth: 1,
    borderColor: "#DC2626",
    borderRadius: 12,
    padding: 16,
  },
  errorHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  errorIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  errorTitle: {
    flex: 1,
    color: "#FCA5A5",
    fontSize: 15,
    fontWeight: "700",
  },
  errorClose: {
    padding: 4,
  },
  errorCloseText: {
    color: "#DC2626",
    fontSize: 20,
    fontWeight: "300",
  },
  errorDetails: {
    color: "#F87171",
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
  },
  errorActions: {
    flexDirection: "row",
    gap: 8,
  },
  errorBtn: {
    flex: 1,
    backgroundColor: "#DC2626",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
  },
  errorBtnSecondary: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#DC2626",
  },
  errorBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },
  errorBtnTextSecondary: {
    color: "#FCA5A5",
  },
});
