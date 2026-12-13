export const APP_VERSION = '1.0.3';
const REPO_API = 'https://api.github.com/repos/user-9967/Nikar/releases/latest';

export interface AppUpdateInfo {
  version: string;
  downloadUrl: string;
}

function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export async function checkForAppUpdate(): Promise<AppUpdateInfo | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(REPO_API, {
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

    return { version: latest, downloadUrl };
  } catch {
    return null;
  }
}
