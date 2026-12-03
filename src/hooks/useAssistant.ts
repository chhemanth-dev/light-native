/**
 * useAssistant — React hook that wires the LightAssistant to UI state.
 * Handles microphone input via Android's SpeechRecognizer (NativeModule).
 * 
 * WAKE WORD INTEGRATION:
 * - Pauses wake word during active sessions (prevents conflicts)
 * - Resumes wake word when session ends
 */
import { useEffect, useRef, useCallback } from "react";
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

  const listeningRef    = useRef(false);
  const sessionActiveRef = useRef(false);
  const lastListenAttemptRef = useRef<number>(0);

  // Wire assistant events → store
  useEffect(() => {
    const unsub = assistant.on((event) => {
      if (event.type === "state_change") setAssistantState(event.state);
      if (event.type === "transcript")   setCurrentTranscript(event.text);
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
    }
  }, []);

  /**
   * Begin a new session.
   * Does NOT speak a greeting automatically — avoids conflicting with
   * startListening() that the caller will invoke right after.
   */
  const beginSession = useCallback(async () => {
    if (sessionActiveRef.current) return;
    sessionActiveRef.current = true;

    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch { /* haptics not available */ }

    const sid = await startSession();
    setSessionId(sid);
    assistant.startSession(sid);
  }, []);

  /**
   * Start listening for a single voice command.
   * Returns a promise that resolves once listening has started (or failed).
   * Includes debounce to prevent rapid-fire starts.
   */
  const startListening = useCallback(async () => {
    // Debounce: don't start if we just started in the last 2 seconds
    const now = Date.now();
    if (now - lastListenAttemptRef.current < 2000) {
      console.log("[useAssistant] Debounce: ignoring rapid startListening call");
      return;
    }
    lastListenAttemptRef.current = now;
    
    if (listeningRef.current) {
      console.log("[useAssistant] Already listening, ignoring");
      return;
    }
    if (Platform.OS !== "android" || !SpeechModule) return;

    // PAUSE WAKE WORD during active listening (prevents conflict)
    pauseWakeWord();
    console.log("[useAssistant] Wake word paused for listening");

    listeningRef.current = true;
    setAssistantState("listening");
    console.log("[useAssistant] ? FIXED VERSION v2 - startListening() called with timeout");

    if (!_speechEmitter) {
      _speechEmitter = new NativeEventEmitter(SpeechModule);
    }

    let resultSub: ReturnType<NativeEventEmitter["addListener"]> | null = null;
    let errorSub:  ReturnType<NativeEventEmitter["addListener"]> | null = null;
    let listeningStarted = false;
    let timeoutId: NodeJS.Timeout | null = null;

    let readySub: ReturnType<NativeEventEmitter["addListener"]> | null = null;

    const cleanup = () => {
      console.log("[useAssistant] Cleaning up listeners");
      resultSub?.remove();
      errorSub?.remove();
      readySub?.remove();
      if (timeoutId) clearTimeout(timeoutId);
      listeningRef.current = false;
    };

    // Add 3-second timeout to detect if listening fails to start
    timeoutId = setTimeout(() => {
      if (!listeningStarted) {
        console.error("[useAssistant] ?? Timeout: Listening failed to start within 3 seconds");
        cleanup();
        setAssistantState("idle");
        setLastResponse("Could not start voice input. Try using the TYPE INSTEAD button below, or check microphone permissions in Settings.");
        resumeWakeWord();
      }
    }, 3000);

    resultSub = _speechEmitter.addListener(
      "onSpeechResult",
      async (data: { transcript: string }) => {
        console.log("[useAssistant] onSpeechResult:", data.transcript);
        listeningStarted = true;
        cleanup();
        if (data.transcript?.trim()) {
          await assistant.handleInput(data.transcript.trim());
        } else {
          console.log("[useAssistant] Empty transcript, going idle");
          setAssistantState("idle");
        }
      }
    );

    errorSub = _speechEmitter.addListener(
      "onSpeechError",
      (data: { error: number; message?: string }) => {
        const errorMsg = data.message || `Error code: ${data.error}`;
        console.error("[useAssistant] onSpeechError:", errorMsg);
        listeningStarted = true;
        cleanup();
        
        // Log error
        import('../../src/lib/error-logger').then(({ logError }) => {
          logError('VoiceRecognition', new Error(errorMsg), 'Speech recognition failed', 'VoiceRecognition');
        });
        
        setAssistantState("error");
        // Show the error to the user
        setLastResponse(`Speech recognition failed: ${errorMsg}. Try using the TYPE INSTEAD button below, or check Error Logs in Settings.`);
        // Auto-return to idle after showing error
        setTimeout(() => setAssistantState("idle"), 3000);
        resumeWakeWord();
      }
    );

    // Listen for onSpeechReady event (when native module is actually ready to listen)
    const readySub = _speechEmitter.addListener(
      "onSpeechReady",
      () => {
        console.log("[useAssistant] ? onSpeechReady: Native module is ready to listen");
        listeningStarted = true;
        if (timeoutId) clearTimeout(timeoutId);
      }
    );

    try {
      console.log("[useAssistant] Calling SpeechModule.startListening");
      await SpeechModule.startListening("en-US");
      console.log("[useAssistant] ? SpeechModule.startListening call completed (waiting for onSpeechReady event)");
      // Don't set listeningStarted = true here, wait for onSpeechReady event
    } catch (error) {
      console.error("[useAssistant] ? SpeechModule.startListening error:", error);
      listeningStarted = true;
      cleanup();
      setAssistantState("idle");
      setLastResponse("Voice input failed. Try using the TYPE INSTEAD button below, or check microphone permissions in Settings.");
      resumeWakeWord();
    }
  }, []);

  const stopListening = useCallback(() => {
    listeningRef.current = false;
    try { SpeechModule?.stopListening?.(); } catch { /* ignore */ }
  }, []);

  const endCurrentSession = useCallback(async () => {
    const sid = sessionId;
    if (sid) {
      await endSession(sid);
      setSessionId(null);
    }
    sessionActiveRef.current = false;
    await assistant.endSession();
    
    // RESUME WAKE WORD when session ends (re-enable "Hey Light")
    resumeWakeWord();
    console.log("[useAssistant] Wake word resumed after session end");
  }, [sessionId]);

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
    isSpeaking:  assistantState === "speaking",
    isThinking:  assistantState === "thinking",
  };
}
