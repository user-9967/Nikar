import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';

export const APP_VERSION = '1.1.0';
const APK_LATEST_API = 'https://api.github.com/repos/user-9967/Nikar/releases/latest';
const OTA_RELEASE_API = 'https://api.github.com/repos/user-9967/Nikar/releases/tags/ota-live';
const OTA_VERSION_KEY = 'nikar_ota_version_v1';

export interface AppUpdateInfo {
  version: string;
  downloadUrl: string;
  isOta?: boolean;
  bundleId?: string;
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

export async function syncOtaBundle(): Promise<AppUpdateInfo | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(OTA_RELEASE_API, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;

    const data = (await res.json()) as {
      name?: string;
      body?: string;
      assets?: { name?: string; browser_download_url?: string }[];
    };

    const bundleAsset = data.assets?.find((a) => a.name === 'ota-bundle.zip');
    if (!bundleAsset?.browser_download_url) return null;

    const remoteVersion = (data.name || '').replace(/^OTA\s*v?/i, '').trim();
    if (!remoteVersion) return null;

    const activeVersion = getActiveOtaVersion() || APP_VERSION;
    if (compareSemver(remoteVersion, activeVersion) <= 0) return null;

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

    return {
      version: remoteVersion,
      downloadUrl: bundleAsset.browser_download_url,
      isOta: true,
      bundleId: bundle.id,
    };
  } catch {
    return null;
  }
}

export async function checkForAppUpdate(): Promise<AppUpdateInfo | null> {
  // Prefer seamless Over-The-Air web bundle update on native Android
  const ota = await syncOtaBundle();
  if (ota) return ota;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(APK_LATEST_API, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;

    const data = (await res.json()) as {
      tag_name?: string;
      html_url?: string;
      assets?: { name?: string; browser_download_url?: string }[];
    };
    const latest = (data.tag_name || '').replace(/^v/i, '');
    if (!latest || compareSemver(latest, APP_VERSION) <= 0) return null;

    const apk = data.assets?.find((a) => a.name?.toLowerCase().endsWith('.apk'));
    const downloadUrl = apk?.browser_download_url || data.html_url;
    if (!downloadUrl) return null;

    return { version: latest, downloadUrl, isOta: false };
  } catch {
    return null;
  }
}
