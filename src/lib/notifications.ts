import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

export interface ReminderSettings {
  enabled: boolean;
  time: string; // HH:MM
  hydrationEnabled: boolean;
}

const REMINDER_KEY = 'nikar_reminders_v1';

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

export async function requestReminderPermission(): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await LocalNotifications.requestPermissions();
      return res.display === 'granted';
    } catch {
      return false;
    }
  }
  if ('Notification' in window) {
    const perm = await Notification.requestPermission();
    return perm === 'granted';
  }
  return false;
}

export async function applyReminderSchedule(settings: ReminderSettings): Promise<boolean> {
  saveReminderSettings(settings);

  if (Capacitor.isNativePlatform()) {
    try {
      await LocalNotifications.cancel({ notifications: [{ id: 101 }, { id: 102 }] });
      if (!settings.enabled && !settings.hydrationEnabled) return true;

      const granted = await requestReminderPermission();
      if (!granted) return false;

      const [hourStr, minStr] = settings.time.split(':');
      const hour = Number(hourStr) || 7;
      const minute = Number(minStr) || 0;

      const toSchedule = [];
      if (settings.enabled) {
        toSchedule.push({
          id: 101,
          title: 'NIKAR Daily Training',
          body: 'Time to log your run, workout, and meals. Stay consistent!',
          schedule: { on: { hour, minute }, repeats: true },
        });
      }
      if (settings.hydrationEnabled) {
        toSchedule.push({
          id: 102,
          title: 'NIKAR Hydration Check',
          body: 'Drink 250 ml of water to stay on target today.',
          schedule: { every: 'hour' as const, count: 12 },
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
      const granted = await requestReminderPermission();
      if (!granted) return false;
      await LocalNotifications.schedule({
        notifications: [
          {
            id: 999,
            title: 'NIKAR Reminder Active',
            body: 'Your daily workout & routine reminders are ready!',
            schedule: { at: new Date(Date.now() + 1500) },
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
    new Notification('NIKAR Reminder Active', {
      body: 'Your daily workout & routine reminders are ready!',
    });
    return true;
  }
  return false;
}
