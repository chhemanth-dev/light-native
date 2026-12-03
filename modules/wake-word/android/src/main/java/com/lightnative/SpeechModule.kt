package com.lightnative

import android.content.Intent
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule

/**
 * One-shot speech recognition module — used for capturing the user's
 * voice command after the wake word fires.
 * Fires "onSpeechResult" with the final transcript,
 * or "onSpeechError" on failure.
 */
class SpeechModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext), RecognitionListener {

    override fun getName() = "SpeechModule"

    private var recognizer: SpeechRecognizer? = null

    @ReactMethod
    fun startListening(language: String, promise: Promise) {
        reactContext.runOnUiThread {
            try {
                recognizer?.destroy()
                recognizer = SpeechRecognizer.createSpeechRecognizer(reactContext)
                
                if (recognizer == null) {
                    promise.reject("SPEECH_NOT_AVAILABLE", "Speech recognizer not available on this device")
                    return@runOnUiThread
                }
                
                recognizer?.setRecognitionListener(this)

                val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                    putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                    putExtra(RecognizerIntent.EXTRA_LANGUAGE, language)
                    putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
                    putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
                }
                recognizer?.startListening(intent)
                
                // Resolve promise immediately after startListening is called
                // The actual "listening ready" state will be signaled via onReadyForSpeech
                promise.resolve(true)
            } catch (e: Exception) {
                promise.reject("SPEECH_ERROR", "Failed to start speech recognition: ${e.message}", e)
            }
        }
    }

    @ReactMethod
    fun stopListening() {
        reactContext.runOnUiThread {
            recognizer?.stopListening()
        }
    }

    private fun sendEvent(name: String, params: WritableMap) {
        reactContext
            .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            .emit(name, params)
    }

    override fun onResults(results: Bundle) {
        val texts = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
        val transcript = texts?.firstOrNull() ?: ""
        val map = Arguments.createMap().apply { putString("transcript", transcript) }
        sendEvent("onSpeechResult", map)
        recognizer?.destroy()
        recognizer = null
    }

    override fun onError(error: Int) {
        val errorMessage = when(error) {
            SpeechRecognizer.ERROR_AUDIO -> "Audio recording error"
            SpeechRecognizer.ERROR_CLIENT -> "Client side error"
            SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "Insufficient permissions"
            SpeechRecognizer.ERROR_NETWORK -> "Network error"
            SpeechRecognizer.ERROR_NETWORK_TIMEOUT -> "Network timeout"
            SpeechRecognizer.ERROR_NO_MATCH -> "No speech input was detected"
            SpeechRecognizer.ERROR_RECOGNIZER_BUSY -> "Recognition service is busy"
            SpeechRecognizer.ERROR_SERVER -> "Server error"
            SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "No speech input detected - please speak"
            else -> "Speech recognition error: $error"
        }
        val map = Arguments.createMap().apply { 
            putInt("error", error)
            putString("message", errorMessage)
        }
        sendEvent("onSpeechError", map)
        recognizer?.destroy()
        recognizer = null
    }

    override fun onReadyForSpeech(params: Bundle?) {
        // Send event to JS that we're actually ready to listen
        val map = Arguments.createMap()
        sendEvent("onSpeechReady", map)
    }
    override fun onBeginningOfSpeech() {}
    override fun onRmsChanged(rmsdB: Float) {}
    override fun onBufferReceived(buffer: ByteArray?) {}
    override fun onEndOfSpeech() {}
    override fun onPartialResults(partialResults: Bundle?) {}
    override fun onEvent(eventType: Int, params: Bundle?) {}

    @ReactMethod
    fun addListener(eventName: String) {}

    @ReactMethod
    fun removeListeners(count: Int) {}
}
