/**
 * Floating Assistant Manager
 * Manages the floating overlay that stays on top of ALL apps
 * No more switching back to Light app!
 */

import { NativeModules, NativeEventEmitter, PermissionsAndroid, Platform, DeviceEventEmitter } from 'react-native';
import { assistant } from './assistant';
import { beginScreenSession, endScreenSession } from './light-screen';

const { FloatingAssistantModule } = NativeModules;
const SpeechModule = Platform.OS === 'android' ? NativeModules.SpeechModule : null;
let _speechEmitter: NativeEventEmitter | null = null;


class FloatingAssistantManager {
  private active = false;
  private listener: any = null;

  /**
   * Request overlay permission and start floating assistant
   */
  async start(): Promise<boolean> {
    if (Platform.OS !== 'android') {
      console.log('[FloatingAssistant] Only available on Android');
      return false;
    }

    // Check if module is available
    if (!FloatingAssistantModule) {
      console.error('[FloatingAssistant] FloatingAssistantModule not available - native module not loaded');
      return false;
    }

    // Request overlay permission
    const hasPermission = await this.requestOverlayPermission();
    if (!hasPermission) {
      console.log('[FloatingAssistant] Overlay permission denied');
      return false;
    }

    // Start the floating service
    try {
      await FloatingAssistantModule.startFloating();
      this.active = true;
      console.log('[FloatingAssistant] ✅ Started floating overlay');

      // Listen for tap events
      this.listener = DeviceEventEmitter.addListener('FLOATING_ORB_TAPPED', async () => {
        console.log('[FloatingAssistant] 🎤 Floating orb tapped!');
        // Screen reading only happens during the session opened by the orb tap; stopping the overlay ends it.
        await beginScreenSession().catch(() => false);
        await this.onOrbTapped();
      });

      return true;
    } catch (error) {
      console.error('[FloatingAssistant] Failed to start:', error);
      return false;
    }
  }

  /**
   * Stop floating assistant
   */
  async stop(): Promise<void> {
    if (!this.active) return;

    // Screen reading only happens during the session opened by the orb tap; stopping the overlay ends it.
    try {
      await endScreenSession();
    } catch (error) {
      console.error('[FloatingAssistant] Failed to end screen session:', error);
    }

    try {
      if (!FloatingAssistantModule) {
        console.warn("[FloatingAssistant] Module not available");
        return;
      }
      await FloatingAssistantModule.stopFloating();
      this.active = false;
      
      if (this.listener) {
        this.listener.remove();
        this.listener = null;
        await endScreenSession().catch(() => false);
      }
      
      console.log('[FloatingAssistant] ✅ Stopped floating overlay');
    } catch (error) {
      console.error('[FloatingAssistant] Failed to stop:', error);
    }
  }

  /**
   * Show/hide the floating overlay
   */
  async setVisible(visible: boolean): Promise<void> {
    if (!this.active) return;

    try {
      if (!FloatingAssistantModule) return;
      if (visible) {
        await FloatingAssistantModule.showFloating();
      } else {
        await FloatingAssistantModule.hideFloating();
      }
    } catch (error) {
      console.error('[FloatingAssistant] Failed to set visibility:', error);
    }
  }

  /**
   * Update status text on floating overlay
   */
  async updateStatus(status: string): Promise<void> {
    if (!this.active) return;

    try {
      if (!FloatingAssistantModule) return;
      await FloatingAssistantModule.updateStatus(status);
    } catch (error) {
      console.error('[FloatingAssistant] Failed to update status:', error);
    }
  }

  /**
   * Handle orb tap - start listening and execute commands
   */
  private async onOrbTapped(): Promise<void> {
    try {
      await this.updateStatus('Listening...');
      
      console.log('[FloatingAssistant] 🎤 Orb tapped - starting voice recognition');
      
      if (!SpeechModule) throw new Error('SpeechModule unavailable');
      const emitter = _speechEmitter ?? new NativeEventEmitter(SpeechModule);
      _speechEmitter = emitter;

      // Start listening for voice input (same SpeechModule events as useAssistant.ts)
      const transcript = await new Promise<string>((resolve, reject) => {
        let timeout: ReturnType<typeof setTimeout> | undefined;
        let resultSub: { remove: () => void } | null = null;
        let errorSub: { remove: () => void } | null = null;

        // Remove listeners and timer exactly once on resolve/reject paths
        const finish = () => {
          if (timeout) clearTimeout(timeout);
          resultSub?.remove();
          errorSub?.remove();
        };

        resultSub = emitter.addListener('onSpeechResult', (data: { transcript: string }) => {
          console.log('[FloatingAssistant] Got transcript:', data.transcript);
          finish();
          resolve(data.transcript ?? '');
        });

        errorSub = emitter.addListener('onSpeechError', (data: { error: string }) => {
          console.error('[FloatingAssistant] Speech error:', data.error);
          finish();
          reject(new Error(data.error));
        });

        // 10 second timeout
        timeout = setTimeout(() => {
          console.log('[FloatingAssistant] Speech timeout');
          finish();
          try { SpeechModule?.stopListening?.(); } catch { /* ignore */ }
          reject(new Error('Timeout'));
        }, 10000);

        SpeechModule.startListening('en-US').catch((error: unknown) => {
          finish();
          reject(error);
        });
      });
      
      if (transcript && transcript.trim()) {
        console.log('[FloatingAssistant] Processing command:', transcript);
        await this.updateStatus('Processing...');

        // handleInput() returns nothing; the reply arrives as a 'response' event on assistant.on()
        const replies: string[] = [];
        const unsubReply = assistant.on((event) => {
          if (event.type === 'response') replies.push(event.text);
        });
        try {
          await assistant.handleInput(transcript);
        } finally {
          unsubReply();
        }

        const reply = replies[replies.length - 1];
        await this.updateStatus(reply ? reply.slice(0, 120) : 'Done!');
        setTimeout(() => this.updateStatus('Tap to speak'), 2000);
      } else {
        await this.updateStatus('No speech detected');
        setTimeout(() => this.updateStatus('Tap to speak'), 2000);
      }

      
    } catch (error) {
      console.error('[FloatingAssistant] Error handling tap:', error);
      await this.updateStatus('Error');
      setTimeout(() => this.updateStatus('Tap to speak'), 2000);
    }
  }

  /**
   * Request overlay permission (Android 6+)
   */
  private async requestOverlayPermission(): Promise<boolean> {
    if (Platform.OS !== 'android') return false;

    try {
      // Check if already granted
      if (!FloatingAssistantModule) {
        console.error("[FloatingAssistant] Module not available for permission check");
        return false;
      }
      const hasPermission = await FloatingAssistantModule.checkOverlayPermission();
      if (hasPermission) return true;

      // Request permission (opens settings)
      await FloatingAssistantModule.requestOverlayPermission();
      
      // Check again after user comes back
      return await FloatingAssistantModule.checkOverlayPermission();
    } catch (error) {
      console.error('[FloatingAssistant] Permission request failed:', error);
      return false;
    }
  }

  /**
   * Check if floating assistant is active
   */
  isActive(): boolean {
    return this.active;
  }
}

export const floatingAssistant = new FloatingAssistantManager();
