/**
 * Tests for Audio Stream Bridge
 * 
 * Validates waveform generation and state management
 * 
 * **Validates: Requirements 10.2, 10.3, 14.3, 14.4**
 */

import { audioStreamBridge } from '../audio-stream-bridge';

// Mock the voice-ui-integration module
jest.mock('../voice-ui-integration', () => ({
  updateVoiceUIWaveform: jest.fn(),
}));

import { updateVoiceUIWaveform } from '../voice-ui-integration';

describe('AudioStreamBridge', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(async () => {
    await audioStreamBridge.cleanup();
    jest.useRealTimers();
  });

  describe('initialization', () => {
    it('should initialize successfully', async () => {
      await expect(audioStreamBridge.initialize()).resolves.not.toThrow();
    });
  });

  describe('microphone capture', () => {
    it('should start microphone simulation', async () => {
      await audioStreamBridge.startMicrophoneCapture();
      
      // Fast-forward to trigger waveform update
      jest.advanceTimersByTime(20); // ~1 frame at 60 FPS
      
      // Verify waveform update was called
      expect(updateVoiceUIWaveform).toHaveBeenCalledWith(
        expect.any(Float32Array),
        'microphone'
      );
    });

    it('should stop microphone simulation', async () => {
      await audioStreamBridge.startMicrophoneCapture();
      jest.clearAllMocks();
      
      await audioStreamBridge.stopMicrophoneCapture();
      
      // Verify empty waveform was sent
      expect(updateVoiceUIWaveform).toHaveBeenCalledWith(
        expect.any(Float32Array),
        'microphone'
      );
      
      // Verify no more updates after stop
      jest.advanceTimersByTime(100);
      expect(updateVoiceUIWaveform).toHaveBeenCalledTimes(1); // Only the stop call
    });

    it('should not start if already listening', async () => {
      await audioStreamBridge.startMicrophoneCapture();
      jest.clearAllMocks();
      
      await audioStreamBridge.startMicrophoneCapture();
      
      // Should not trigger new waveform updates immediately
      expect(updateVoiceUIWaveform).not.toHaveBeenCalled();
    });

    it('should generate realistic waveform data', async () => {
      await audioStreamBridge.startMicrophoneCapture();
      
      // Fast-forward to get several frames
      jest.advanceTimersByTime(100);
      
      // Verify multiple waveform updates with Float32Array
      const calls = (updateVoiceUIWaveform as jest.Mock).mock.calls;
      expect(calls.length).toBeGreaterThan(0);
      
      calls.forEach((call) => {
        const [audioData, sourceType] = call;
        expect(audioData).toBeInstanceOf(Float32Array);
        expect(audioData.length).toBe(1024); // Buffer size
        expect(sourceType).toBe('microphone');
        
        // Check that amplitude values are in reasonable range
        const values = Array.from(audioData);
        const maxValue = Math.max(...values.map(Math.abs));
        expect(maxValue).toBeGreaterThan(0);
        expect(maxValue).toBeLessThanOrEqual(1.0);
      });
    });
  });

  describe('TTS monitoring', () => {
    it('should start TTS monitoring', () => {
      audioStreamBridge.startTTSMonitoring();
      
      // Fast-forward to trigger waveform update
      jest.advanceTimersByTime(20);
      
      // Verify waveform update was called
      expect(updateVoiceUIWaveform).toHaveBeenCalledWith(
        expect.any(Float32Array),
        'tts'
      );
    });

    it('should stop TTS monitoring', () => {
      audioStreamBridge.startTTSMonitoring();
      jest.clearAllMocks();
      
      audioStreamBridge.stopTTSMonitoring();
      
      // Verify empty waveform was sent
      expect(updateVoiceUIWaveform).toHaveBeenCalledWith(
        expect.any(Float32Array),
        'tts'
      );
      
      // Verify no more updates after stop
      jest.advanceTimersByTime(100);
      expect(updateVoiceUIWaveform).toHaveBeenCalledTimes(1);
    });

    it('should generate speech-like waveform', () => {
      audioStreamBridge.startTTSMonitoring();
      
      // Fast-forward to get several frames
      jest.advanceTimersByTime(100);
      
      // Verify waveform characteristics
      const calls = (updateVoiceUIWaveform as jest.Mock).mock.calls;
      expect(calls.length).toBeGreaterThan(0);
      
      calls.forEach((call) => {
        const [audioData, sourceType] = call;
        expect(audioData).toBeInstanceOf(Float32Array);
        expect(sourceType).toBe('tts');
        
        // TTS waveform should have higher base amplitude than microphone
        const avgAmplitude = Array.from(audioData).reduce((a, b) => a + Math.abs(b), 0) / audioData.length;
        expect(avgAmplitude).toBeGreaterThan(0.1);
      });
    });
  });

  describe('cleanup', () => {
    it('should stop all monitoring on cleanup', async () => {
      await audioStreamBridge.startMicrophoneCapture();
      audioStreamBridge.startTTSMonitoring();
      
      jest.clearAllMocks();
      
      await audioStreamBridge.cleanup();
      
      // Fast-forward to verify no more updates
      jest.advanceTimersByTime(100);
      
      // Should have called empty waveform for both sources
      const calls = (updateVoiceUIWaveform as jest.Mock).mock.calls;
      expect(calls.length).toBe(2); // One for mic, one for TTS
    });
  });

  describe('waveform algorithm', () => {
    it('should use RMS-like amplitude calculation', async () => {
      await audioStreamBridge.startMicrophoneCapture();
      
      // Collect several frames
      jest.advanceTimersByTime(200);
      
      const calls = (updateVoiceUIWaveform as jest.Mock).mock.calls;
      
      // Verify that waveform varies over time (not static)
      const amplitudes = calls.map((call) => {
        const audioData = call[0] as Float32Array;
        // Calculate RMS amplitude
        const sumSquares = Array.from(audioData).reduce((sum, val) => sum + val * val, 0);
        return Math.sqrt(sumSquares / audioData.length);
      });
      
      // Should have variation in amplitude
      const maxAmp = Math.max(...amplitudes);
      const minAmp = Math.min(...amplitudes);
      expect(maxAmp - minAmp).toBeGreaterThan(0.01); // Some variation
    });

    it('should send empty waveform with all zeros', async () => {
      await audioStreamBridge.startMicrophoneCapture();
      await audioStreamBridge.stopMicrophoneCapture();
      
      // Find the stop call
      const calls = (updateVoiceUIWaveform as jest.Mock).mock.calls;
      const stopCall = calls[calls.length - 1];
      
      const audioData = stopCall[0] as Float32Array;
      
      // All values should be 0
      const allZero = Array.from(audioData).every((val) => val === 0);
      expect(allZero).toBe(true);
    });
  });

  describe('frame rate', () => {
    it('should update at approximately 60 FPS', async () => {
      await audioStreamBridge.startMicrophoneCapture();
      
      jest.clearAllMocks();
      
      // Fast-forward 1 second
      jest.advanceTimersByTime(1000);
      
      const calls = (updateVoiceUIWaveform as jest.Mock).mock.calls;
      
      // Should have ~60 calls (allow some tolerance)
      expect(calls.length).toBeGreaterThanOrEqual(55);
      expect(calls.length).toBeLessThanOrEqual(65);
    });
  });
});
