// src/services/NotificationService.ts
import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';
import { CrashEvent, DispatchedResources, EmergencyContact } from '../types';

try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge:  false,
    }),
  });
} catch {}

// ─── Message builders ─────────────────────────────────────────
function buildWhatsAppMessage(
  crash:     CrashEvent,
  resources: DispatchedResources,
  victimName: string,
): string {
  const hospital  = resources.hospital?.name   ?? 'nearest trauma centre';
  const eta       = resources.ambulance?.etaMinutes ?? '—';
  const severity  = crash.severityScore >= 4
    ? '🔴 Critical' : crash.severityScore >= 2.5
    ? '🟠 Moderate' : '🟡 Minor';

  return (
    `🚨 *EMERGENCY ALERT — PranRaksha*\n\n` +
    `*${victimName}* has been in a road accident.\n\n` +
    `📍 *Location:* ${crash.address}\n` +
    `⚠️ *Severity:* ${severity} (${crash.severityScore}/5)\n` +
    `🚑 *Ambulance:* Dispatched — ETA ${eta} min\n` +
    `🏥 *Hospital:* ${hospital}\n\n` +
    `ℹ️ Emergency services are on the way.\n` +
    `📞 Call *108* for ambulance status.\n\n` +
    `_Sent automatically by PranRaksha AI Emergency System_`
  );
}

function buildSMSMessage(
  crash:     CrashEvent,
  resources: DispatchedResources,
  victimName: string,
): string {
  const hospital = resources.hospital?.name ?? 'nearest hospital';
  const eta      = resources.ambulance?.etaMinutes ?? '—';
  return (
    `EMERGENCY [PranRaksha]: ${victimName} in road accident at ` +
    `${crash.address}. Severity: ${crash.severityScore}/5. ` +
    `Ambulance ETA ${eta} min. Taking to ${hospital}. Call 108 for updates.`
  );
}

// ─── Clean phone number ───────────────────────────────────────
function cleanPhone(phone: string): string {
  return phone.replace(/[\s\-().]/g, '');
}

class NotificationServiceClass {

  async requestPermissions(): Promise<boolean> {
    if (Platform.OS === 'web') return false;
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      return status === 'granted';
    } catch { return false; }
  }

  // ─── WhatsApp alert ────────────────────────────────────────
  async sendWhatsApp(
    contact:    EmergencyContact,
    crash:      CrashEvent,
    resources:  DispatchedResources,
    victimName: string,
  ): Promise<boolean> {
    try {
      const message = buildWhatsAppMessage(crash, resources, victimName);
      const phone   = cleanPhone(contact.phone);
      const encoded = encodeURIComponent(message);
      const appUrl  = `whatsapp://send?phone=${phone}&text=${encoded}`;
      const webUrl  = `https://wa.me/${phone.replace('+', '')}?text=${encoded}`;

      const { Alert } = require('react-native');

      return new Promise((resolve) => {
        Alert.alert(
          `WhatsApp ${contact.name}`,
          `Opening WhatsApp with emergency message. Return to PranRaksha after sending.`,
          [
            {
              text:  'Cancel',
              style: 'cancel',
              onPress: () => resolve(false),
            },
            {
              text:    'Open WhatsApp',
              onPress: async () => {
                try {
                  const canApp = await Linking.canOpenURL(appUrl).catch(() => false);
                  await Linking.openURL(canApp ? appUrl : webUrl);
                  resolve(true);
                } catch {
                  resolve(false);
                }
              },
            },
          ],
        );
      });
    } catch (e) {
      console.warn('[Notifications] WhatsApp failed:', e);
      return false;
    }
  }

  async sendSMS(
    contact:    EmergencyContact,
    crash:      CrashEvent,
    resources:  DispatchedResources,
    victimName: string,
  ): Promise<boolean> {
    try {
      const message = buildSMSMessage(crash, resources, victimName);
      const phone   = cleanPhone(contact.phone);
      const encoded = encodeURIComponent(message);
      const sep     = Platform.OS === 'ios' ? '&' : '?';
      const url     = `sms:${phone}${sep}body=${encoded}`;

      const { Alert } = require('react-native');

      return new Promise((resolve) => {
        Alert.alert(
          `SMS ${contact.name}`,
          `Opening SMS with emergency message. Return to PranRaksha after sending.`,
          [
            {
              text:  'Cancel',
              style: 'cancel',
              onPress: () => resolve(false),
            },
            {
              text:    'Open SMS',
              onPress: async () => {
                try {
                  await Linking.openURL(url);
                  resolve(true);
                } catch {
                  resolve(false);
                }
              },
            },
          ],
        );
      });
    } catch (e) {
      console.warn('[Notifications] SMS failed:', e);
      return false;
    }
  }

  // ─── Call ──────────────────────────────────────────────────
  async callContact(contact: EmergencyContact): Promise<void> {
    const phone = cleanPhone(contact.phone);
    await Linking.openURL(`tel:${phone}`);
  }

  // ─── Send to all contacts ──────────────────────────────────
  async sendFamilyAlert(
    crash:      CrashEvent,
    resources:  DispatchedResources,
    contacts:   EmergencyContact[],
    victimName: string = 'Your contact',
  ): Promise<{ whatsapp: number }> {
    if (contacts.length === 0) return { whatsapp: 0 };

    // Auto-open WhatsApp for FIRST contact only during dispatch
    // (opening WhatsApp takes screen focus — can't chain multiple apps)
    const first = contacts[0];
    await this.sendWhatsApp(first, crash, resources, victimName);

    console.log(`[Notifications] WhatsApp opened for ${first.name}. Use Family tab for remaining contacts.`);
    return { whatsapp: 1 };
  }

  // ─── Push notifications ────────────────────────────────────
  async notifyCrashDetected(crash: CrashEvent) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '🚨 Crash detected',
          body:  `Severity ${crash.severityScore.toFixed(1)}/5 · ${crash.address}`,
          data:  { type: 'CRASH_DETECTED', incidentId: crash.id },
        },
        trigger: null,
      });
    } catch {}
  }

  async notifySamaritan(distanceM: number, address: string, severity: number) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '🙏 Accident nearby — can you help?',
          body:  `${Math.round(distanceM)}m away · Severity ${severity.toFixed(1)}/5`,
          data:  { type: 'SAMARITAN_ALERT' },
        },
        trigger: null,
      });
    } catch {}
  }

  addNotificationResponseListener(
    handler: (response: Notifications.NotificationResponse) => void,
  ) {
    try {
      return Notifications.addNotificationResponseReceivedListener(handler);
    } catch {
      return { remove: () => {} };
    }
  }
}

export const NotificationService = new NotificationServiceClass();