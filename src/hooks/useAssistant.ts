/**
 * useAssistant — React hook that wires the LightAssistant to UI state.
 * Handles microphone input via Android's SpeechRecognizer (NativeModule).
 * 
 * FIXED VERSION: Better error handling and state propagation
 */
import { useEffect, useRef, useCallback, useState } from "react";
import { NativeModules, NativeEventEmitter, Platform } from "react-native";
import { useAppStore } from "../store/appStore";
import { assistant } from "../lib/assistant";
import { startSession, endSession } from "../lib/db";
import { pauseWakeWord, resumeWakeWord } from "../lib/wakeword";
import * as Haptics from "expo-haptics";

const SpeechModule = Platform.OS === "android" ? NativeModules.SpeechModule : null;
let _speechEmitter: NativeEventEmitter | null = null;

export function useAssistant() {
  const {
    assistantState,
    currentTranscript,
    lastResponse,
    sessionId,
    isOffline,
    setAssistantState,
    setCurrentTranscript,
    setLastResponse,
    setSessionId,
    setIsOffline,
  } = useAppStore();

  // LOCAL STATE FOR DEBUGGING
  const [localState, setLocalState] = useState<string>("idle");
  const listeningRef = useRef(false);
  const sessionActiveRef = useRef(false);
  const lastListenAttemptRef = useRef<number>(0);

  // Wire assistant events → store
  useEffect(() => {
    const unsub = assistant.on((event) => {
      console.log("[useAssistant] 📨 Event received:", event.type, event);
      if (event.type === "state_change") {
        console.log("[useAssistant] 🔄 State change:", event.state);
        setAssistantState(event.state);
        setLocalState(event.state);
      }
      if (event.type === "transcript") {
        setCurrentTranscript(event.text);
      }
      if (event.type === "response") {
        setLastResponse(event.text);
        setIsOffline(event.offline);
      }
    });
    return unsub;
  }, []);

  // Set up speech emitter once
  useEffect(() => {
    if (Platform.OS === "android" && SpeechModule && !_speechEmitter) {
      _speechEmitter = new NativeEventEmitter(SpeechModule);
      console.log("[useAssistant] ✅ Speech emitter created");
    }
  }, []);

  /**
   * Begin a new session.
   */
  const beginSession = useCallback(async () => {
    if (sessionActiveRef.current) {
      console.log("[useAssistant] ⚠️ Session already active, skipping");
      return;
    }
    sessionActiveRef.current = true;

    console.log("[useAssistant] 🚀 Beginning session...");

    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch { /* haptics not available */ }

    const sid = await startSession();
    setSessionId(sid);
    assistant.startSession(sid);
    console.log("[useAssistant] ✅ Session started with ID:", sid);
  }, []);

  /**
   * Start listening for a single voice command.
   * FIXED: Better state management and error capture
   */
  const startListening = useCallback(async () => {
    const now = Date.now();
    if (now - lastListenAttemptRef.current < 2000) {
      console.log("[useAssistant] ⏸️ Debounce: ignoring rapid startListening call");
      return;
    }
    lastListenAttemptRef.current = now;
    
    if (listeningRef.current) {
      console.log("[useAssistant] ⚠️ Already listening, ignoring");
      return;
    }
    if (Platform.OS !== "android" || !SpeechModule) {
      console.log("[useAssistant] ❌ Platform not supported or SpeechModule not available");
      setLastResponse("Voice input is only available on Android devices.");
      return;
    }

    // PAUSE WAKE WORD during active listening
    pauseWakeWord();
    console.log("[useAssistant] 🔇 Wake word paused for listening");

    listeningRef.current = true;
    
    // IMMEDIATELY SET STATE TO LISTENING
    console.log("[useAssistant] 🎤 Setting state to LISTENING");
    setAssistantState("listening");
    setLocalState("listening");

    if (!_speechEmitter) {
      _speechEmitter = new NativeEventEmitter(SpeechModule);
    }

    let resultSub: ReturnType<NativeEventEmitter["addListener"]> | null = null;
    let errorSub: ReturnType<NativeEventEmitter["addListener"]> | null = null;
    let readySub: ReturnType<NativeEventEmitter["addListener"]> | null = null;
    let listeningStarted = false;
    let timeoutId: NodeJS.Timeout | null = null;

    const cleanup = () => {
      console.log("[useAssistant] 🧹 Cleaning up listeners");
      resultSub?.remove();
      errorSub?.remove();
      readySub?.remove();
      if (timeoutId) clearTimeout(timeoutId);
      listeningRef.current = false;
    };

    // 3-second timeout to detect if listening fails to start
    timeoutId = setTimeout(() => {
      if (!listeningStarted) {
        console.error("[useAssistant] ⏰ TIMEOUT: Listening failed to start within 3 seconds");
        console.error("[useAssistant] This suggests the native SpeechModule is not responding");
        cleanup();
        setAssistantState("idle");
        setLocalState("idle");
        setLastResponse("Could not start voice input. Try using the TYPE INSTEAD button below, or check microphone permissions in Settings.");
        resumeWakeWord();
      }
    }, 3000);

    resultSub = _speechEmitter.addListener(
      "onSpeechResult",
      async (data: { transcript: string }) => {
        console.log("[useAssistant] ✅ onSpeechResult:", data.transcript);
        listeningStarted = true;
        cleanup();
        if (data.transcript?.trim()) {
          await assistant.handleInput(data.transcript.trim());
        } else {
          console.log("[useAssistant] ⚠️ Empty transcript, going idle");
          setAssistantState("idle");
          setLocalState("idle");
        }
      }
    );

    errorSub = _speechEmitter.addListener(
      "onSpeechError",
      (data: { error: number; message?: string }) => {
        const errorMsg = data.message || `Error code: ${data.error}`;
        console.error("[useAssistant] ❌ onSpeechError:", errorMsg);
        console.error("[useAssistant] Error code:", data.error);
        console.error("[useAssistant] Error message:", data.message);
        listeningStarted = true;
        cleanup();
        
        // Log error
        import('../lib/error-logger').then(({ logError }) => {
          logError('VoiceRecognition', new Error(errorMsg), `Error code: ${data.error}`, 'VoiceRecognition');
        }).catch(e => console.error('[useAssistant] Failed to log error:', e));
        
        setAssistantState("error");
        setLocalState("error");
        setLastResponse(`Speech recognition failed: ${errorMsg}. Try using the TYPE INSTEAD button below, or check Error Logs in Settings.`);
        setTimeout(() => {
          setAssistantState("idle");
          setLocalState("idle");
        }, 3000);
        resumeWakeWord();
      }
    );

    // Listen for onSpeechReady event
    readySub = _speechEmitter.addListener(
      "onSpeechReady",
      () => {
        console.log("[useAssistant] ✅ onSpeechReady: Native module is ready to listen");
        console.log("[useAssistant] 🎤 Speech recognition is now active and waiting for input");
        listeningStarted = true;
        if (timeoutId) clearTimeout(timeoutId);
      }
    );

    try {
      console.log("[useAssistant] 📞 Calling SpeechModule.startListening('en-US')...");
      await SpeechModule.startListening("en-US");
      console.log("[useAssistant] ✅ SpeechModule.startListening() call completed");
      console.log("[useAssistant] ⏳ Waiting for onSpeechReady event from native module...");
    } catch (error: any) {
      console.error("[useAssistant] ❌ SpeechModule.startListening error:");
      console.error("[useAssistant] Error type:", error?.constructor?.name);
      console.error("[useAssistant] Error message:", error?.message);
      console.error("[useAssistant] Error stack:", error?.stack);
      
      listeningStarted = true;
      cleanup();
      setAssistantState("idle");
      setLocalState("idle");
      setLastResponse("Voice input failed. Try using the TYPE INSTEAD button below, or check microphone permissions in Settings.");
      resumeWakeWord();
    }
  }, []);

  const stopListening = useCallback(() => {
    console.log("[useAssistant] 🛑 Stopping listening");
    listeningRef.current = false;
    try { 
      SpeechModule?.stopListening?.(); 
    } catch (e) {
      console.error("[useAssistant] Error stopping listening:", e);
    }
  }, []);

  const endCurrentSession = useCallback(async () => {
    const sid = sessionId;
    if (sid) {
      await endSession(sid);
      setSessionId(null);
    }
    sessionActiveRef.current = false;
    await assistant.endSession();
    
    // RESUME WAKE WORD when session ends
    resumeWakeWord();
    console.log("[useAssistant] 🔊 Wake word resumed after session end");
  }, [sessionId]);

  // Debug: Log state changes
  useEffect(() => {
    console.log("[useAssistant] 📊 State changed - assistantState:", assistantState, "localState:", localState);
  }, [assistantState, localState]);

  return {
    assistantState,
    currentTranscript,
    lastResponse,
    sessionId,
    isOffline,
    beginSession,
    startListening,
    stopListening,
    endCurrentSession,
    isListening: listeningRef.current,
    isSpeaking: assistantState === "speaking",
    isThinking: assistantState === "thinking",
    localState, // Expose for debugging
  };
}
