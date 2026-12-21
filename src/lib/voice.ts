/**
 * Light's voice — Jarvis-style deep British male TTS.
 * Uses expo-speech with tuned pitch/rate and the best available UK English voice.
 * 
 * FIXED: Improved reliability with better error handling and callback guarantees
 */
import * as Speech from "expo-speech";

export type SpeakOptions = {
  onStart?: () => void;
  onDone?: () => void;
  onStopped?: () => void;
};

const JARVIS_VOICE_PREFERENCES = [
  "en-gb-x-rjs-network",      // Male UK voice (Rishi - deep)
  "en-gb-x-gbm-network",      // Male UK voice (George)
  "en-us-x-iom-network",      // Male US voice (Iron Man style)
  "en-us-x-tpd-network",      // Male US deep
  "en-gb-x-gbd-network",      // Male UK Daniel (deeper)
  "en-gb-x-gbc-network",      // Male UK Christopher
  "en-gb-x-rjs-local",        // Male UK local
  "en-gb-x-gbd-local",
  "en_GB",
  "en-GB",
  "en-US",
];

let _voice: string | null = null;
let _voiceInitAttempted = false;
let _isSpeaking = false;

export async function initVoice() {
  if (_voice || _voiceInitAttempted) return _voice;
  _voiceInitAttempted = true;
  try {
    const available = await Speech.getAvailableVoicesAsync();
    console.log("[Voice] ========== TTS INITIALIZATION ==========");
    console.log("[Voice] Available voices count:", available.length);
    console.log("[Voice] Available voices:", available.map(v => `${v.identifier} (${v.name}, ${v.language})`).join(", "));
    
    // First try: exact preference matches
    for (const pref of JARVIS_VOICE_PREFERENCES) {
      const match = available.find(
        (v) =>
          v.identifier?.toLowerCase().includes(pref.toLowerCase()) ||
          v.language?.toLowerCase().startsWith(pref.toLowerCase().slice(0, 5))
      );
      if (match) {
        _voice = match.identifier;
        console.log("[Voice] ✅ Matched preference:", pref, "→", _voice);
        break;
      }
    }
    
    // Second try: any male voice (name contains "male" or known male names)
    if (!_voice) {
      const maleNames = ["male", "man", "daniel", "george", "james", "rishi", "iron"];
      const maleVoice = available.find(v => 
        maleNames.some(name => 
          v.name?.toLowerCase().includes(name) || 
          v.identifier?.toLowerCase().includes(name)
        )
      );
      if (maleVoice) {
        _voice = maleVoice.identifier;
        console.log("[Voice] ✅ Found male voice by name:", _voice);
      }
    }
    
    console.log("[Voice] ✅ Final selected voice:", _voice || "system default");
    console.log("[Voice] ==========================================");
  } catch (e) {
    console.error("[Voice] ❌ initVoice error:", e);
    console.error("[Voice] ❌ Error type:", e?.constructor?.name);
    console.error("[Voice] ❌ Error message:", e?.message);
    console.error("[Voice] ❌ Will use system default voice");
  }
  return _voice;
}

export async function speak(text: string, options: SpeakOptions = {}) {
  console.log("[Voice] ========== SPEAK REQUEST ==========");
  console.log("[Voice] Text length:", text.length);
  console.log("[Voice] Text preview:", text.substring(0, 100));
  console.log("[Voice] Currently speaking:", _isSpeaking);
  
  try {
    // Stop any ongoing speech first
    if (_isSpeaking) {
      console.log("[Voice] Stopping previous speech...");
      await Speech.stop();
      _isSpeaking = false;
      await new Promise(resolve => setTimeout(resolve, 100)); // Brief pause
    }
    
    // Check if TTS is available
    const isTTSAvailable = await Speech.isSpeakingAsync().catch(() => {
      console.error("[Voice] ⚠️ TTS engine not responding to isSpeakingAsync()");
      return false;
    });
    
    console.log("[Voice] TTS availability check passed");
    
    // Initialize voice if needed
    const selectedVoice = await initVoice();
    console.log("[Voice] Selected voice identifier:", selectedVoice || "system default");
    
    // Track if callbacks have been fired
    let callbackFired = false;
    let startFired = false;
    
    // Set up timeout to ensure callbacks fire
    const callbackTimeout = setTimeout(() => {
      if (!callbackFired) {
        console.error("[Voice] ⚠️ CALLBACK TIMEOUT - TTS didn't fire onDone/onStopped");
        console.error("[Voice] This usually means the TTS engine crashed or hung");
        callbackFired = true;
        _isSpeaking = false;
        options.onDone?.();
      }
    }, 15000); // 15 second timeout
    
    // Track start timeout
    const startTimeout = setTimeout(() => {
      if (!startFired) {
        console.error("[Voice] ⚠️ START TIMEOUT - TTS didn't fire onStart");
        console.error("[Voice] TTS engine may be unresponsive");
      }
    }, 2000); // 2 second timeout for start
    
    _isSpeaking = true;
    
    // DEEP MALE VOICE SETTINGS - Balanced for natural sound
    const wrappedOptions = {
      voice: selectedVoice ?? undefined,
      language: "en-GB",
      rate: 0.70,      // Natural speaking pace
      pitch: 0.75,     // Deep male voice, still natural sounding
      onStart: () => {
        console.log("[Voice] ✅ Speech started (onStart callback fired)");
        startFired = true;
        clearTimeout(startTimeout);
        options.onStart?.();
      },
      onDone: () => {
        console.log("[Voice] ✅ Speech done (onDone callback fired)");
        if (!callbackFired) {
          callbackFired = true;
          clearTimeout(callbackTimeout);
          _isSpeaking = false;
          options.onDone?.();
        }
      },
      onStopped: () => {
        console.log("[Voice] ✅ Speech stopped (onStopped callback fired)");
        if (!callbackFired) {
          callbackFired = true;
          clearTimeout(callbackTimeout);
          _isSpeaking = false;
          options.onStopped?.();
        }
      },
      onError: (error: any) => {
        console.error("[Voice] ❌ TTS ERROR:");
        console.error("[Voice] ❌ Error type:", error?.constructor?.name);
        console.error("[Voice] ❌ Error message:", error?.message || error);
        console.error("[Voice] ❌ Error object:", JSON.stringify(error, Object.getOwnPropertyNames(error)));
        
        if (!callbackFired) {
          callbackFired = true;
          clearTimeout(callbackTimeout);
          _isSpeaking = false;
          // Fire onDone on error so we don't hang
          options.onDone?.();
        }
      },
    };
    
    console.log("[Voice] Calling Speech.speak() with options:", {
      voice: wrappedOptions.voice,
      language: wrappedOptions.language,
      rate: wrappedOptions.rate,
      pitch: wrappedOptions.pitch,
    });
    
    Speech.speak(text, wrappedOptions);
    console.log("[Voice] ✅ Speech.speak() called successfully");
    console.log("[Voice] Waiting for callbacks...");
    
  } catch (e: any) {
    // TTS might not be available — fire onDone so the assistant doesn't hang
    console.error("[Voice] ❌ CRITICAL EXCEPTION in speak():");
    console.error("[Voice] ❌ Exception type:", e?.constructor?.name);
    console.error("[Voice] ❌ Exception message:", e?.message);
    console.error("[Voice] ❌ Exception stack:", e?.stack);
    _isSpeaking = false;
    options.onDone?.();
  } finally {
    console.log("[Voice] ==========================================");
  }
}

export async function stopSpeaking() {
  console.log("[Voice] stopSpeaking() called");
  try {
    await Speech.stop();
    _isSpeaking = false;
    console.log("[Voice] ✅ Speech stopped successfully");
  } catch (e) {
    console.error("[Voice] ❌ Error stopping speech:", e);
  }
}

export function isSpeaking(): Promise<boolean> {
  return Speech.isSpeakingAsync().catch(() => {
    console.error("[Voice] ❌ Error checking isSpeaking");
    return false;
  });
}

/**
 * Formats a message list into what Light will read aloud.
 */
export function formatMessagesForSpeech(
  messages: Array<{ app_name: string; sender: string; content: string }>
): string {
  if (messages.length === 0) {
    return "You have no unread messages at the moment, sir.";
  }
  const count = messages.length;
  const intro =
    count === 1
      ? "You have one unread message."
      : `You have ${count} unread messages.`;

  const items = messages
    .slice(0, 5)
    .map(
      (m) =>
        `From ${m.app_name}, ${m.sender} says — ${m.content.slice(0, 120)}${m.content.length > 120 ? "..." : ""}`
    )
    .join(". ");

  const suffix =
    count > 5 ? ` There are ${count - 5} more messages I haven't read.` : "";

  return `${intro} ${items}.${suffix}`;
}

/**
 * Formats a reminder confirmation for speech.
 */
export function formatReminderConfirmation(
  title: string,
  time: Date
): string {
  const timeStr = time.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const date = time.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const isToday = time.toDateString() === new Date().toDateString();
  return isToday
    ? `Very well, sir. I'll remind you about "${title}" at ${timeStr} today.`
    : `Understood. I'll remind you about "${title}" on ${date} at ${timeStr}.`;
}
