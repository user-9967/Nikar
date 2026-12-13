import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { sendUpdateNotification } from './notifications';

export const APP_VERSION = '1.1.1';
const APK_LATEST_API = 'https://api.github.com/repos/user-9967/Nikar/releases/latest';
const OTA_RELEASE_API = 'https://api.github.com/repos/user-9967/Nikar/releases/tags/ota-live';
const OTA_VERSION_KEY = 'nikar_ota_version_v1';
const NOTIFIED_VER_KEY = 'nikar_notified_update_v1';

export interface AppUpdateInfo {
  version: string;
  downloadUrl: string;
  isOta?: boolean;
  bundleId?: string;
}

export interface UpdateCheckResult {
  update: AppUpdateInfo | null;
  statusMessage: string;
}

export function getActiveOtaVersion(): string | null {
  try {
    return localStorage.getItem(OTA_VERSION_KEY);
  } catch {
    return null;
  }
}

function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split(/[.-]/).map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split(/[.-]/).map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function maybeNotifyOnce(version: string) {
  try {
    if (localStorage.getItem(NOTIFIED_VER_KEY) === version) return;
    localStorage.setItem(NOTIFIED_VER_KEY, version);
    sendUpdateNotification(version);
  } catch {
    // Ignore storage errors
  }
}

export async function initOtaUpdater(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await CapacitorUpdater.notifyAppReady();
  } catch {
    // Ignore if running in unsupported environment
  }
}

export async function applyOtaUpdate(bundleId: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await CapacitorUpdater.set({ id: bundleId });
  } catch {
    // Fallback: next() already staged it for next launch
  }
}

export async function syncOtaBundle(): Promise<{
  update: AppUpdateInfo | null;
  error?: string;
}> {
  if (!Capacitor.isNativePlatform()) return { update: null };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(OTA_RELEASE_API, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return { update: null, error: `OTA check HTTP ${res.status}` };

    const data = (await res.json()) as {
      name?: string;
      assets?: { name?: string; browser_download_url?: string }[];
    };

    const bundleAsset = data.assets?.find((a) => a.name === 'ota-bundle.zip');
    if (!bundleAsset?.browser_download_url) {
      return { update: null, error: 'OTA bundle asset not found' };
    }

    const remoteVersion = (data.name || '').replace(/^OTA\s*v?/i, '').trim();
    if (!remoteVersion) return { update: null };

    const activeVersion = getActiveOtaVersion() || APP_VERSION;
    if (compareSemver(remoteVersion, activeVersion) <= 0) {
      return { update: null };
    }

    const bundle = await CapacitorUpdater.download({
      url: bundleAsset.browser_download_url,
      version: remoteVersion,
    });

    try {
      localStorage.setItem(OTA_VERSION_KEY, remoteVersion);
    } catch {
      // Ignore storage errors
    }

    await CapacitorUpdater.next({ id: bundle.id });
    maybeNotifyOnce(remoteVersion);

    return {
      update: {
        version: remoteVersion,
        downloadUrl: bundleAsset.browser_download_url,
        isOta: true,
        bundleId: bundle.id,
      },
    };
  } catch (err) {
    return {
      update: null,
      error: err instanceof Error ? err.message : 'OTA sync failed',
    };
  }
}

export async function checkForAppUpdateDetailed(): Promise<UpdateCheckResult> {
  const otaRes = await syncOtaBundle();
  if (otaRes.update) {
    return {
      update: otaRes.update,
      statusMessage: `Live update v${otaRes.update.version} downloaded & ready!`,
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(APK_LATEST_API, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) {
      return {
        update: null,
        statusMessage: otaRes.error || `Could not check updates (HTTP ${res.status}).`,
      };
    }

    const data = (await res.json()) as {
      tag_name?: string;
      html_url?: string;
      assets?: { name?: string; browser_download_url?: string }[];
    };
    const latest = (data.tag_name || '').replace(/^v/i, '');
    if (!latest || compareSemver(latest, APP_VERSION) <= 0) {
      const current = getActiveOtaVersion() || APP_VERSION;
      return {
        update: null,
        statusMessage: otaRes.error
          ? `Installed v${current} (${otaRes.error})`
          : `You are on the latest version (v${current}).`,
      };
    }

    const apk = data.assets?.find((a) => a.name?.toLowerCase().endsWith('.apk'));
    const downloadUrl = apk?.browser_download_url || data.html_url;
    if (!downloadUrl) {
      return { update: null, statusMessage: `You are on the latest version (v${APP_VERSION}).` };
    }

    maybeNotifyOnce(latest);
    return {
      update: { version: latest, downloadUrl, isOta: false },
      statusMessage: `New app version v${latest} is available!`,
    };
  } catch {
    return {
      update: null,
      statusMessage: otaRes.error || 'Network unavailable. Check your connection and retry.',
    };
  }
}

export async function checkForAppUpdate(): Promise<AppUpdateInfo | null> {
  const res = await checkForAppUpdateDetailed();
  return res.update;
}
