import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

class HapticsEngine {
  private enabled: boolean = true;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  private canTriggerNative(): boolean {
    return this.enabled && Capacitor.isNativePlatform();
  }

  triggerLight(): void {
    if (!this.enabled) return;
    if (this.canTriggerNative()) {
      void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
    } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(10);
      } catch {
        // Ignore unsupported vibration
      }
    }
  }

  triggerMedium(): void {
    if (!this.enabled) return;
    if (this.canTriggerNative()) {
      void Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
    } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(20);
      } catch {
        // Ignore unsupported vibration
      }
    }
  }

  triggerSuccess(): void {
    if (!this.enabled) return;
    if (this.canTriggerNative()) {
      void Haptics.notification({ type: NotificationType.Success }).catch(() => {});
    } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([18, 35, 25]);
      } catch {
        // Ignore unsupported vibration
      }
    }
  }
}

export const hapticsEngine = new HapticsEngine();
