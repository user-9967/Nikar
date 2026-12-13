import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { Crosshair, Footprints, History, MapPin, Play, Share2, Square, Zap } from 'lucide-react';
import type { ActivityType, GpsActivity } from '../types';
import { saveGpsActivity } from '../lib/storage';
import { calcActivityCalories, formatDistance, formatPace } from '../lib/format';
import { InstagramShareModal } from './InstagramShareModal';

interface Props {
  userId: string;
  username: string;
  theme: 'stealth' | 'energetic';
  unit: 'km' | 'mi';
  weightKg: number;
  history: GpsActivity[];
  onActivitySaved: (act: GpsActivity) => void;
}

const LAST_GPS_KEY = 'nikar_last_gps_v1';

function loadLastGps(): [number, number] {
  try {
    const raw = localStorage.getItem(LAST_GPS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as [number, number];
      if (Array.isArray(parsed) && parsed.length === 2 && Number.isFinite(parsed[0]) && Number.isFinite(parsed[1])) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return [19.076, 72.8777];
}

function saveLastGps(lat: number, lng: number) {
  try {
    localStorage.setItem(LAST_GPS_KEY, JSON.stringify([lat, lng]));
  } catch {
    // Ignore storage errors
  }
}

function haversineKm(a: [number, number], b: [number, number]): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[0] - a[0]);
  const dLon = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export const GpsTracker: React.FC<Props> = ({
  userId,
  username,
  theme,
  unit,
  weightKg,
  history,
  onActivitySaved,
}) => {
  const [activityType, setActivityType] = useState<ActivityType>('run');
  const [isPublic, setIsPublic] = useState(true);
  const [tracking, setTracking] = useState(false);
  const [route, setRoute] = useState<[number, number][]>([]);
  const [distanceKm, setDistanceKm] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [gpsStatus, setGpsStatus] = useState<'checking' | 'ready' | 'denied'>('checking');
  const [accuracyMeters, setAccuracyMeters] = useState<number | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [lastSaved, setLastSaved] = useState<GpsActivity | null>(null);
  const [shareActivity, setShareActivity] = useState<GpsActivity | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const polylineRef = useRef<L.Polyline | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);
  const accuracyCircleRef = useRef<L.Circle | null>(null);
  const previewWatchRef = useRef<string | number | null>(null);
  const watchIdRef = useRef<string | number | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const routeRef = useRef<[number, number][]>([]);
  const distanceRef = useRef(0);
  const bestAccuracyRef = useRef<number>(9999);
  const startTimeRef = useRef<number>(0);

  const applyCoords = (lat: number, lng: number, accuracy?: number) => {
    const pt: [number, number] = [lat, lng];
    saveLastGps(lat, lng);
    const acc = typeof accuracy === 'number' ? Math.round(accuracy) : null;
    if (acc !== null) {
      setAccuracyMeters(acc);
      if (acc < bestAccuracyRef.current) bestAccuracyRef.current = acc;
    }
    setGpsStatus('ready');
    setGpsError(null);
    mapRef.current?.panTo(pt, { animate: true, duration: 0.4 });
    if (mapRef.current && mapRef.current.getZoom() < 16) {
      mapRef.current.setZoom(acc && acc <= 40 ? 17 : 16);
    }

    const color = theme === 'energetic' ? '#dc2626' : '#000000';
    if (markerRef.current) {
      markerRef.current.setLatLng(pt);
    } else if (mapRef.current) {
      markerRef.current = L.circleMarker(pt, {
        radius: 7,
        color,
        fillColor: '#ffffff',
        fillOpacity: 1,
        weight: 3,
      }).addTo(mapRef.current);
    }

    if (acc !== null && mapRef.current) {
      if (accuracyCircleRef.current) {
        accuracyCircleRef.current.setLatLng(pt).setRadius(acc);
      } else {
        accuracyCircleRef.current = L.circle(pt, {
          radius: acc,
          color,
          fillColor: color,
          fillOpacity: 0.08,
          weight: 1,
        }).addTo(mapRef.current);
      }
    }
  };

  const stopPreviewWatch = async () => {
    if (previewWatchRef.current !== null) {
      if (typeof previewWatchRef.current === 'string') {
        await Geolocation.clearWatch({ id: previewWatchRef.current }).catch(() => {});
      } else {
        navigator.geolocation.clearWatch(previewWatchRef.current);
      }
      previewWatchRef.current = null;
    }
  };

  const locateUser = async () => {
    setGpsError(null);
    setGpsStatus('checking');

    if (Capacitor.isNativePlatform()) {
      try {
        let perm = await Geolocation.checkPermissions();
        if (perm.location !== 'granted' && perm.coarseLocation !== 'granted') {
          perm = await Geolocation.requestPermissions();
        }
        if (perm.location === 'denied' && perm.coarseLocation === 'denied') {
          setGpsStatus('denied');
          setGpsError('Location permission denied. Enable Precise Location for NIKAR in Settings.');
          return;
        }

        // Instant cached/network lock + simultaneous high-accuracy GPS warm-up
        Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 3000, maximumAge: 60000 })
          .then((pos) => applyCoords(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy))
          .catch(() => {});
        Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 })
          .then((pos) => applyCoords(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy))
          .catch(() => {});

        await stopPreviewWatch();
        const wid = await Geolocation.watchPosition(
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 1000 },
          (pos, err) => {
            if (err) {
              setGpsStatus('denied');
              setGpsError('Turn on GPS / Location Services on your phone and tap Retry.');
              return;
            }
            if (pos) applyCoords(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
          }
        );
        previewWatchRef.current = wid;
      } catch {
        setGpsStatus('denied');
        setGpsError('Turn on GPS / Location Services on your phone and tap Retry.');
      }
      return;
    }

    if (!navigator.geolocation) {
      setGpsStatus('denied');
      setGpsError('Geolocation is not supported by this browser.');
      return;
    }
    if (!window.isSecureContext) {
      setGpsStatus('denied');
      setGpsError('GPS requires HTTPS (or localhost).');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => applyCoords(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy),
      () => {
        navigator.geolocation.getCurrentPosition(
          (pos) => applyCoords(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy),
          (err) => {
            setGpsStatus('denied');
            setGpsError(
              err.code === 1
                ? 'Location permission denied. Tap Allow in settings and retry.'
                : 'Unable to get GPS fix. Turn on device location and tap Retry.'
            );
          },
          { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const initialCenter = loadLastGps();
    const map = L.map(mapContainerRef.current).setView(initialCenter, 16);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
      keepBuffer: 4,
    }).addTo(map);
    const poly = L.polyline([], {
      color: theme === 'energetic' ? '#dc2626' : '#000000',
      weight: 5,
    }).addTo(map);
    mapRef.current = map;
    polylineRef.current = poly;
    locateUser();

    return () => {
      stopPreviewWatch();
      if (watchIdRef.current !== null) {
        if (typeof watchIdRef.current === 'string') {
          Geolocation.clearWatch({ id: watchIdRef.current }).catch(() => {});
        } else {
          navigator.geolocation.clearWatch(watchIdRef.current);
        }
      }
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    polylineRef.current?.setStyle({
      color: theme === 'energetic' ? '#dc2626' : '#000000',
    });
  }, [theme]);

  useEffect(() => {
    if (!tracking) return;
    const timer = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 500);
    return () => clearInterval(timer);
  }, [tracking]);

  const appendPoint = (lat: number, lng: number, accuracy?: number) => {
    const acc = typeof accuracy === 'number' ? Math.round(accuracy) : 999;
    setAccuracyMeters(acc);
    setGpsStatus('ready');

    // Only reject severe cell-tower jumps (>75m) once we have a crisp GPS lock
    if (routeRef.current.length > 0 && acc > 75 && bestAccuracyRef.current <= 35) {
      return;
    }
    if (acc < bestAccuracyRef.current) bestAccuracyRef.current = acc;

    const point: [number, number] = [lat, lng];
    const prev = routeRef.current;
    if (prev.length > 0) {
      const last = prev[prev.length - 1];
      const delta = haversineKm(last, point);
      // Capture smooth curves/corners: 2.5m minimum step when GPS is crisp, 4m otherwise
      const minStepKm = acc <= 25 ? 0.0025 : 0.004;
      if (delta < minStepKm || delta > 0.25) {
        applyCoords(lat, lng, accuracy);
        return;
      }
      distanceRef.current += delta;
      setDistanceKm(distanceRef.current);
    }

    const next = [...prev, point];
    routeRef.current = next;
    setRoute(next);
    polylineRef.current?.setLatLngs(next);
    applyCoords(lat, lng, accuracy);
  };

  const startTracking = async () => {
    setGpsError(null);
    if (gpsStatus !== 'ready') {
      await locateUser();
      if (Capacitor.isNativePlatform()) {
        try {
          const perm = await Geolocation.requestPermissions();
          if (perm.location === 'denied' && perm.coarseLocation === 'denied') {
            setGpsStatus('denied');
            setGpsError('Location access is required to start tracking. Tap Allow when prompted.');
            return;
          }
        } catch {
          // Continue to watchPosition check
        }
      }
    }
    await stopPreviewWatch();

    const initialRoute: [number, number][] = markerRef.current
      ? [[markerRef.current.getLatLng().lat, markerRef.current.getLatLng().lng]]
      : [];
    routeRef.current = initialRoute;
    distanceRef.current = 0;
    setRoute(initialRoute);
    polylineRef.current?.setLatLngs(initialRoute);
    setDistanceKm(0);
    setElapsedSec(0);
    startTimeRef.current = Date.now();
    setTracking(true);

    if ('wakeLock' in navigator) {
      try {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
      } catch {
        // Ignore wake lock errors on unsupported devices
      }
    }

    if (Capacitor.isNativePlatform()) {
      try {
        await Geolocation.requestPermissions();
        const id = await Geolocation.watchPosition(
          { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
          (pos, err) => {
            if (err) {
              setGpsStatus('denied');
              setGpsError(err.message);
              return;
            }
            if (pos) appendPoint(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
          }
        );
        watchIdRef.current = id;
      } catch {
        setGpsStatus('denied');
        setGpsError('Could not start native GPS tracking. Enable Precise Location.');
      }
      return;
    }

    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by this browser.');
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => appendPoint(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy),
      (err) => {
        setGpsStatus('denied');
        setGpsError(err.message);
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }
    );
  };

  const stopAndSave = async () => {
    if (watchIdRef.current !== null) {
      if (typeof watchIdRef.current === 'string') {
        await Geolocation.clearWatch({ id: watchIdRef.current }).catch(() => {});
      } else {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      watchIdRef.current = null;
    }
    if (wakeLockRef.current) {
      await wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
    setTracking(false);

    const finalDist = distanceRef.current;
    const finalSec = startTimeRef.current
      ? Math.max(elapsedSec, Math.floor((Date.now() - startTimeRef.current) / 1000))
      : elapsedSec;
    const finalRoute = routeRef.current.length > 0 ? routeRef.current : route;
    const paceMinPerKm = finalDist >= 0.01 && finalSec > 0 ? finalSec / 60 / finalDist : 0;
    const calories = calcActivityCalories(finalDist, activityType, weightKg);

    const saved = await saveGpsActivity(
      {
        user_id: userId,
        username,
        type: activityType,
        title: `${activityType === 'run' ? 'Morning Run' : 'Daily Walk'}`,
        distance_km: Number(finalDist.toFixed(3)),
        duration_sec: finalSec,
        pace_min_per_km: Number(paceMinPerKm.toFixed(2)),
        calories,
        route: finalRoute,
        is_public: isPublic,
      },
      userId
    );

    onActivitySaved(saved);
    setLastSaved(saved);
    setShareActivity(saved);
    locateUser();
  };

  const livePaceMinPerKm = distanceKm >= 0.01 && elapsedSec > 0 ? elapsedSec / 60 / distanceKm : 0;
  const paceLabel = formatPace(livePaceMinPerKm, unit);
  const mins = Math.floor(elapsedSec / 60);
  const secs = (elapsedSec % 60).toString().padStart(2, '0');

  const gpsLabel =
    gpsStatus === 'ready'
      ? accuracyMeters !== null
        ? `±${accuracyMeters}m ${accuracyMeters <= 30 ? 'Precise' : 'Approx'}`
        : 'GPS Ready'
      : gpsStatus === 'checking'
      ? 'Locating...'
      : 'Locate';

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button
          disabled={tracking}
          onClick={() => setActivityType('run')}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-bold transition"
          style={
            activityType === 'run'
              ? {
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-text)',
                  borderColor: 'var(--accent)',
                }
              : {
                  backgroundColor: 'var(--bg-card)',
                  color: 'var(--text-muted)',
                  borderColor: 'var(--border-subtle)',
                }
          }
        >
          <Zap className="h-4 w-4" />
          Running
        </button>
        <button
          disabled={tracking}
          onClick={() => setActivityType('walk')}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-bold transition"
          style={
            activityType === 'walk'
              ? {
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-text)',
                  borderColor: 'var(--accent)',
                }
              : {
                  backgroundColor: 'var(--bg-card)',
                  color: 'var(--text-muted)',
                  borderColor: 'var(--border-subtle)',
                }
          }
        >
          <Footprints className="h-4 w-4" />
          Walking
        </button>
      </div>

      <div
        className="relative isolate overflow-hidden rounded-2xl border"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <div ref={mapContainerRef} className="z-0 h-64 w-full" />
        <button
          type="button"
          onClick={locateUser}
          title="Center on my location"
          className="font-mono-stats absolute right-3 top-3 z-[400] flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold shadow"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <Crosshair className="h-3.5 w-3.5" />
          {gpsLabel}
        </button>

        <div
          className="grid grid-cols-3 gap-2 border-t p-3 text-center"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <p className="text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
              Distance
            </p>
            <p className="font-mono-stats text-lg font-black">{formatDistance(distanceKm, unit)}</p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
              Time
            </p>
            <p className="font-mono-stats text-lg font-black">
              {mins}:{secs}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
              Pace
            </p>
            <p className="font-mono-stats text-lg font-black">{paceLabel}</p>
          </div>
        </div>
      </div>

      {!tracking && gpsStatus !== 'ready' && (
        <div
          className="flex items-center justify-between gap-2 rounded-xl border p-3 text-xs"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <span className="flex items-center gap-2 font-bold">
            <MapPin className="h-4 w-4 shrink-0" />
            {gpsError || 'Location access needed for live GPS tracking.'}
          </span>
          <button
            type="button"
            onClick={locateUser}
            className="shrink-0 rounded-lg px-3 py-1.5 font-bold"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            Allow GPS
          </button>
        </div>
      )}

      {gpsError && gpsStatus === 'ready' && (
        <div
          className="flex items-center justify-between gap-2 rounded-xl border p-3 text-xs"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <span className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0" />
            {gpsError}
          </span>
          <button
            type="button"
            onClick={locateUser}
            className="shrink-0 rounded-lg px-2.5 py-1 font-bold"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            Retry
          </button>
        </div>
      )}

      <div
        className="flex items-center justify-between rounded-xl border px-3 py-2 text-xs"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <span style={{ color: 'var(--text-muted)' }}>Share GPS route to public feed</span>
        <button
          type="button"
          disabled={tracking}
          onClick={() => setIsPublic((p) => !p)}
          className="rounded-lg px-2.5 py-1 font-bold transition"
          style={
            isPublic
              ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }
              : { backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)' }
          }
        >
          {isPublic ? 'Public' : 'Private'}
        </button>
      </div>

      {!tracking ? (
        <button
          onClick={startTracking}
          className="flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-base font-black shadow-lg transition hover:opacity-90"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
        >
          <Play className="h-5 w-5 fill-current" />
          Start GPS {activityType === 'run' ? 'Run' : 'Walk'}
        </button>
      ) : (
        <button
          onClick={stopAndSave}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 py-3.5 text-base font-black shadow-lg transition hover:opacity-90"
          style={{
            backgroundColor: 'var(--bg-card)',
            color: 'var(--text-primary)',
            borderColor: 'var(--accent)',
          }}
        >
          <Square className="h-5 w-5 fill-current" />
          Finish &amp; Save
        </button>
      )}

      {lastSaved && (
        <div
          className="flex items-center justify-between rounded-xl border p-3"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          <span className="text-sm font-medium">Activity saved! Ready for Instagram?</span>
          <button
            onClick={() => setShareActivity(lastSaved)}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            <Share2 className="h-3.5 w-3.5" />
            Create Card
          </button>
        </div>
      )}

      {history.length > 0 && (
        <div
          className="space-y-2 rounded-2xl border p-4"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2 text-sm font-bold">
            <History className="h-4 w-4" />
            Saved Run &amp; Walk History ({history.length})
          </div>
          <div className="space-y-2">
            {history.slice(0, 10).map((item) => {
              const m = Math.floor(item.duration_sec / 60);
              const s = (item.duration_sec % 60).toString().padStart(2, '0');
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl border px-3 py-2.5"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div>
                    <p className="text-xs font-black uppercase">
                      {item.type} • {formatDistance(item.distance_km, unit)}
                    </p>
                    <p className="font-mono-stats text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {m}:{s} • {formatPace(item.pace_min_per_km, unit)} •{' '}
                      {new Date(item.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShareActivity(item)}
                    className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                  >
                    <Share2 className="h-3 w-3" />
                    Card
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {shareActivity && (
        <InstagramShareModal
          activity={shareActivity}
          theme={theme}
          unit={unit}
          onClose={() => setShareActivity(null)}
        />
      )}
    </div>
  );
};
