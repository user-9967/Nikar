import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

export interface ReminderSettings {
  enabled: boolean;
  time: string; // HH:MM
  hydrationEnabled: boolean;
}

const REMINDER_KEY = 'nikar_reminders_v1';
const CHANNEL_ID = 'nikar-reminders-v4';
const SOUND_FILE = 'nikar_chime.wav';

export function loadReminderSettings(): ReminderSettings {
  try {
    const raw = localStorage.getItem(REMINDER_KEY);
    return raw
      ? (JSON.parse(raw) as ReminderSettings)
      : { enabled: false, time: '07:00', hydrationEnabled: false };
  } catch {
    return { enabled: false, time: '07:00', hydrationEnabled: false };
  }
}

export function saveReminderSettings(settings: ReminderSettings) {
  try {
    localStorage.setItem(REMINDER_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export async function playAlertChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    [659.25, 880, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      gain.gain.setValueAtTime(0.28, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.31);
    });
  } catch {
    // Ignore audio context errors
  }
}

export async function sendUpdateNotification(version: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await ensureChannel();
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') return;
    await playAlertChime();
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 777,
          title: `NIKAR v${version} Ready`,
          body: 'A new update has been downloaded. Open NIKAR and tap Reload App.',
          channelId: CHANNEL_ID,
          sound: SOUND_FILE,
          foreground: true,
          schedule: { at: new Date(Date.now() + 800) },
        },
      ],
    });
  } catch {
    // Ignore notification errors
  }
}

export function initNotificationListeners(): () => void {
  if (!Capacitor.isNativePlatform()) return () => {};
  let removeFn: (() => Promise<void>) | null = null;
  LocalNotifications.addListener('localNotificationReceived', () => {
    playAlertChime();
  })
    .then((handle) => {
      removeFn = () => handle.remove();
    })
    .catch(() => {});

  return () => {
    if (removeFn) removeFn().catch(() => {});
  };
}

async function ensureChannel() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: 'NIKAR Reminders',
      description: 'Daily training and hydration reminders with alert sound',
      importance: 5,
      visibility: 1,
      sound: SOUND_FILE,
      vibration: true,
    });
  } catch {
    // Channel already exists or unsupported
  }
}

export async function requestReminderPermission(): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    try {
      await ensureChannel();
      const current = await LocalNotifications.checkPermissions();
      if (current.display === 'granted') return true;
      const res = await LocalNotifications.requestPermissions();
      return res.display === 'granted';
    } catch {
      return false;
    }
  }
  if ('Notification' in window) {
    if (Notification.permission === 'granted') return true;
    const perm = await Notification.requestPermission();
    return perm === 'granted';
  }
  return false;
}

export async function applyReminderSchedule(settings: ReminderSettings): Promise<boolean> {
  saveReminderSettings(settings);

  if (Capacitor.isNativePlatform()) {
    try {
      await ensureChannel();
      await LocalNotifications.cancel({ notifications: [{ id: 101 }, { id: 102 }] }).catch(
        () => {}
      );
      if (!settings.enabled && !settings.hydrationEnabled) return true;

      const granted = await requestReminderPermission();
      if (!granted) return false;

      const [hourStr, minStr] = settings.time.split(':');
      const parsedHour = Number(hourStr);
      const parsedMin = Number(minStr);
      const hour = Number.isFinite(parsedHour) ? parsedHour : 7;
      const minute = Number.isFinite(parsedMin) ? parsedMin : 0;

      const toSchedule = [];
      if (settings.enabled) {
        toSchedule.push({
          id: 101,
          title: 'NIKAR Daily Training',
          body: 'Time to log your run, workout, and meals. Stay consistent!',
          channelId: CHANNEL_ID,
          sound: SOUND_FILE,
          foreground: true,
          isExactNotification: false,
          schedule: { on: { hour, minute }, repeats: true },
        });
      }
      if (settings.hydrationEnabled) {
        toSchedule.push({
          id: 102,
          title: 'NIKAR Hydration Check',
          body: 'Drink 250 ml of water to stay on target today.',
          channelId: CHANNEL_ID,
          sound: SOUND_FILE,
          foreground: true,
          isExactNotification: false,
          schedule: { every: 'hour' as const, repeats: true },
        });
      }
      if (toSchedule.length > 0) {
        await LocalNotifications.schedule({ notifications: toSchedule });
      }
      return true;
    } catch {
      return false;
    }
  }

  if (settings.enabled || settings.hydrationEnabled) {
    return requestReminderPermission();
  }
  return true;
}

export async function sendTestReminder(): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    try {
      await ensureChannel();
      const granted = await requestReminderPermission();
      if (!granted) return false;
      playAlertChime();
      await LocalNotifications.schedule({
        notifications: [
          {
            id: 999,
            title: 'NIKAR Reminder Active',
            body: 'Your daily workout & routine reminders are ready!',
            channelId: CHANNEL_ID,
            sound: SOUND_FILE,
            foreground: true,
            isExactNotification: false,
            schedule: { at: new Date(Date.now() + 1200) },
          },
        ],
      });
      return true;
    } catch {
      return false;
    }
  }
  if ('Notification' in window) {
    const granted = await requestReminderPermission();
    if (!granted) return false;
    playAlertChime();
    new Notification('NIKAR Reminder Active', {
      body: 'Your daily workout & routine reminders are ready!',
    });
    return true;
  }
  return false;
}
