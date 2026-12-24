/**
 * Audio Stream Bridge: Connects audio streams to waveform visualization
 * 
 * This module simulates audio data for microphone input and TTS output,
 * then forwards it to the waveform visualizer for real-time display.
 * 
 * Note: Since expo-av is not available and we don't have direct access
 * to the native SpeechRecognizer audio stream, we simulate realistic
 * waveform patterns based on speech activity detection.
 * 
 * **Validates: Requirements 10.2, 10.3, 14.3, 14.4**
 * 
 * @module lib/voice-ui/audio-stream-bridge
 */

import { updateVoiceUIWaveform } from './voice-ui-integration';
import { lowPowerModeDetector } from './low-power-mode-detector';

/**
 * Audio simulation configuration
 */
const AUDIO_CONFIG = {
  // Buffer size for waveform calculation (samples)
  bufferSize: 1024,
  
  // Update frequency for waveform (Hz) - will be adjusted based on battery level
  updateFrequency: 60,
};

/**
 * Audio stream bridge instance
 */
class AudioStreamBridge {
  private microphoneInterval: NodeJS.Timeout | null = null;
  private ttsMonitorInterval: NodeJS.Timeout | null = null;
  private isListening: boolean = false;
  private isSpeaking: boolean = false;
  private lowPowerUnsubscribe: (() => void) | null = null;
  
  /**
   * Initialize audio bridge and low-power mode detector.
   * 
   * **Validates: Requirement 13.10**
   */
  async initialize(): Promise<void> {
    console.log('[AudioStreamBridge] Initializing audio bridge...');
    
    // Initialize low-power mode detector
    await lowPowerModeDetector.initialize();
    
    // Subscribe to low-power mode changes
    this.lowPowerUnsubscribe = lowPowerModeDetector.subscribe((isLowPower) => {
      this.handleLowPowerModeChange(isLowPower);
    });
    
    console.log('[AudioStreamBridge] ✅ Audio bridge initialized successfully');
  }
  
  /**
   * Handle low-power mode state change.
   * Adjusts FPS for active audio streams.
   * 
   * **Validates: Requirement 13.10**
   * 
   * @param isLowPower - Whether device is in low-power mode
   */
  private handleLowPowerModeChange(isLowPower: boolean): void {
    const settings = lowPowerModeDetector.getPerformanceSettings();
    console.log('[AudioStreamBridge] Low-power mode changed:', {
      isLowPower,
      fps: settings.fps,
      barCount: settings.barCount,
    });
    
    // Restart active streams with new FPS if needed
    if (this.isListening) {
      this.restartMicrophoneWithNewFPS();
    }
    
    if (this.isSpeaking) {
      this.restartTTSWithNewFPS();
    }
  }
  
  /**
   * Restart microphone monitoring with updated FPS.
   * 
   * **Validates: Requirement 13.10**
   */
  private restartMicrophoneWithNewFPS(): void {
    if (this.microphoneInterval) {
      clearInterval(this.microphoneInterval);
      this.microphoneInterval = null;
    }
    
    if (this.isListening) {
      this.startMicrophoneMonitoring();
    }
  }
  
  /**
   * Restart TTS monitoring with updated FPS.
   * 
   * **Validates: Requirement 13.10**
   */
  private restartTTSWithNewFPS(): void {
    if (this.ttsMonitorInterval) {
      clearInterval(this.ttsMonitorInterval);
      this.ttsMonitorInterval = null;
    }
    
    if (this.isSpeaking) {
      this.startTTSMonitoringInternal();
    }
  }
  
  /**
   * Start simulating microphone input for waveform visualization.
   * Called when assistant enters listening state.
   * 
   * Since we don't have direct access to the microphone audio stream
   * from the native SpeechRecognizer, we simulate realistic waveform
   * patterns that represent active listening.
   * 
   * **Validates: Requirements 10.2, 14.3**
   */
  async startMicrophoneCapture(): Promise<void> {
    if (this.isListening) {
      console.log('[AudioStreamBridge] Microphone simulation already active');
      return;
    }
    
    console.log('[AudioStreamBridge] Starting microphone simulation...');
    
    this.isListening = true;
    
    // Start monitoring and generating waveform
    this.startMicrophoneMonitoring();
    
    console.log('[AudioStreamBridge] ✅ Microphone simulation started');
  }
  
  /**
   * Stop simulating microphone input.
   * Called when assistant exits listening state.
   */
  async stopMicrophoneCapture(): Promise<void> {
    if (!this.isListening) {
      return;
    }
    
    console.log('[AudioStreamBridge] Stopping microphone simulation...');
    
    // Stop monitoring interval
    if (this.microphoneInterval) {
      clearInterval(this.microphoneInterval);
      this.microphoneInterval = null;
    }
    
    this.isListening = false;
    
    // Send empty waveform
    this.sendEmptyWaveform('microphone');
    
    console.log('[AudioStreamBridge] ✅ Microphone simulation stopped');
  }
  
  /**
   * Start monitoring and generating microphone waveform.
   * Simulates realistic audio input patterns with varying amplitude.
   * Uses FPS based on battery level (60 FPS normal, 30 FPS low-power).
   * 
   * **Validates: Requirements 10.2, 13.10**
   */
  private startMicrophoneMonitoring(): void {
    // Get FPS based on current battery level
    const settings = lowPowerModeDetector.getPerformanceSettings();
    const targetFPS = settings.fps;
    
    // Calculate interval in ms (aim for target FPS)
    const intervalMs = 1000 / targetFPS;
    
    console.log('[AudioStreamBridge] Starting microphone with FPS:', targetFPS);
    
    let phase = 0;
    let baseAmplitude = 0.3; // Start with moderate amplitude
    let amplitudeTarget = 0.3;
    
    this.microphoneInterval = setInterval(() => {
      if (!this.isListening) {
        return;
      }
      
      // Randomly vary the amplitude to simulate speech patterns
      // Every ~500ms, choose a new target amplitude
      if (Math.random() < 0.08) {
        amplitudeTarget = 0.2 + Math.random() * 0.5; // Range: 0.2 to 0.7
      }
      
      // Smoothly interpolate toward target
      baseAmplitude += (amplitudeTarget - baseAmplitude) * 0.1;
      
      // Generate audio buffer with current amplitude
      const audioBuffer = this.generateMicrophoneLikeBuffer(baseAmplitude, phase);
      
      // Update waveform visualization
      updateVoiceUIWaveform(audioBuffer, 'microphone');
      
      phase += 0.15;
    }, intervalMs);
  }
  
  /**
   * Start monitoring TTS output for waveform visualization.
   * Called when assistant enters speaking state.
   * Uses FPS based on battery level (60 FPS normal, 30 FPS low-power).
   * 
   * Since expo-speech doesn't provide direct audio access,
   * we simulate realistic waveform based on speech activity.
   * 
   * **Validates: Requirements 10.3, 14.4, 13.10**
   */
  startTTSMonitoring(): void {
    if (this.isSpeaking) {
      console.log('[AudioStreamBridge] TTS monitoring already active');
      return;
    }
    
    console.log('[AudioStreamBridge] Starting TTS monitoring...');
    this.isSpeaking = true;
    
    this.startTTSMonitoringInternal();
    
    console.log('[AudioStreamBridge] ✅ TTS monitoring started');
  }
  
  /**
   * Internal method to start TTS monitoring with current FPS.
   * 
   * **Validates: Requirements 10.3, 13.10**
   */
  private startTTSMonitoringInternal(): void {
    // Get FPS based on current battery level
    const settings = lowPowerModeDetector.getPerformanceSettings();
    const targetFPS = settings.fps;
    
    // Calculate interval in ms (aim for target FPS)
    const intervalMs = 1000 / targetFPS;
    
    console.log('[AudioStreamBridge] Starting TTS with FPS:', targetFPS);
    
    // Generate animated waveform during TTS playback
    let phase = 0;
    
    this.ttsMonitorInterval = setInterval(() => {
      if (!this.isSpeaking) {
        return;
      }
      
      // Generate synthetic speech-like waveform
      // Use varying amplitude to simulate natural speech patterns
      const baseAmplitude = 0.6 + Math.sin(phase * 0.5) * 0.2;
      const audioBuffer = this.generateSpeechLikeBuffer(baseAmplitude, phase);
      
      // Update waveform visualization
      updateVoiceUIWaveform(audioBuffer, 'tts');
      
      phase += 0.1;
    }, intervalMs);
  }
  
  /**
   * Stop monitoring TTS output.
   * Called when assistant exits speaking state.
   */
  stopTTSMonitoring(): void {
    if (!this.isSpeaking) {
      return;
    }
    
    console.log('[AudioStreamBridge] Stopping TTS monitoring...');
    
    // Stop monitoring interval
    if (this.ttsMonitorInterval) {
      clearInterval(this.ttsMonitorInterval);
      this.ttsMonitorInterval = null;
    }
    
    this.isSpeaking = false;
    
    // Send empty waveform
    this.sendEmptyWaveform('tts');
    
    console.log('[AudioStreamBridge] ✅ TTS monitoring stopped');
  }
  
  /**
   * Generate microphone-like audio buffer.
   * Creates realistic patterns that simulate user speech input.
   * 
   * @param amplitude - Base amplitude [0, 1]
   * @param phase - Animation phase for variation
   * @returns Float32Array of audio samples
   */
  private generateMicrophoneLikeBuffer(amplitude: number, phase: number): Float32Array {
    const buffer = new Float32Array(AUDIO_CONFIG.bufferSize);
    
    // Generate samples with characteristics of human speech
    for (let i = 0; i < buffer.length; i++) {
      const t = i / buffer.length;
      
      // Multiple frequency components for natural speech
      const fundamental = Math.sin((t + phase) * Math.PI * 3);
      const harmonic1 = Math.sin((t + phase * 1.5) * Math.PI * 6) * 0.4;
      const harmonic2 = Math.sin((t + phase * 0.8) * Math.PI * 9) * 0.2;
      
      // Add noise for realism
      const noise = (Math.random() - 0.5) * 0.3;
      
      // Combine components
      buffer[i] = amplitude * (fundamental + harmonic1 + harmonic2 + noise) * 0.35;
    }
    
    return buffer;
  }
  
  /**
   * Generate speech-like audio buffer.
   * Creates more natural-looking waveform patterns for TTS.
   * 
   * @param amplitude - Base amplitude [0, 1]
   * @param phase - Animation phase for variation
   * @returns Float32Array of audio samples
   */
  private generateSpeechLikeBuffer(amplitude: number, phase: number): Float32Array {
    const buffer = new Float32Array(AUDIO_CONFIG.bufferSize);
    
    // Generate speech-like patterns with multiple frequencies
    for (let i = 0; i < buffer.length; i++) {
      const t = i / buffer.length;
      
      // Combine multiple sine waves for more natural look
      const wave1 = Math.sin((t + phase) * Math.PI * 4);
      const wave2 = Math.sin((t + phase * 1.3) * Math.PI * 7) * 0.5;
      const wave3 = Math.sin((t + phase * 0.7) * Math.PI * 11) * 0.3;
      
      // Add some randomness
      const noise = (Math.random() - 0.5) * 0.2;
      
      // Combine all components
      buffer[i] = amplitude * (wave1 + wave2 + wave3 + noise) * 0.4;
    }
    
    return buffer;
  }
  
  /**
   * Send empty waveform (silence) to visualizer.
   * 
   * @param sourceType - Source type for the waveform
   */
  private sendEmptyWaveform(sourceType: 'microphone' | 'tts'): void {
    const emptyBuffer = new Float32Array(AUDIO_CONFIG.bufferSize);
    updateVoiceUIWaveform(emptyBuffer, sourceType);
  }
  
  /**
   * Cleanup all audio resources and unsubscribe from low-power mode detector.
   * 
   * **Validates: Requirement 13.10**
   */
  async cleanup(): Promise<void> {
    console.log('[AudioStreamBridge] Cleaning up audio resources...');
    
    await this.stopMicrophoneCapture();
    this.stopTTSMonitoring();
    
    // Unsubscribe from low-power mode detector
    if (this.lowPowerUnsubscribe) {
      this.lowPowerUnsubscribe();
      this.lowPowerUnsubscribe = null;
    }
    
    console.log('[AudioStreamBridge] ✅ Cleanup complete');
  }
}

// Export singleton instance
export const audioStreamBridge = new AudioStreamBridge();
