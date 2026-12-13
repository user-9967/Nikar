import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Download, Image as ImageIcon, Share2, Video, X } from 'lucide-react';
import type { GpsActivity } from '../types';
import { formatDistance, formatPace } from '../lib/format';

interface Props {
  activity: GpsActivity;
  theme?: 'stealth' | 'energetic';
  unit?: 'km' | 'mi';
  onClose: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  const h = Math.floor(m / 60);
  if (h > 0) return `${h}h ${m % 60}m`;
  return `${m}m ${s.toString().padStart(2, '0')}s`;
}

export const InstagramShareModal: React.FC<Props> = ({
  activity,
  theme = 'stealth',
  unit = 'km',
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const staticBgRef = useRef<HTMLCanvasElement | null>(null);
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
  const [bgVideo, setBgVideo] = useState<HTMLVideoElement | null>(null);
  const bgVideoUrlRef = useRef<string | null>(null);
  const [aspect, setAspect] = useState<'story' | 'post'>('story');
  const [recording, setRecording] = useState(false);
  const [progress, setProgress] = useState(0);
  const [videoError, setVideoError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (bgVideo) {
        bgVideo.pause();
        bgVideo.src = '';
      }
      if (bgVideoUrlRef.current) {
        URL.revokeObjectURL(bgVideoUrlRef.current);
      }
    };
  }, [bgVideo]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (bgVideo) {
      bgVideo.pause();
      setBgVideo(null);
    }
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setBgImage(img);
      URL.revokeObjectURL(objectUrl);
    };
    img.src = objectUrl;
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBgImage(null);
    if (bgVideoUrlRef.current) {
      URL.revokeObjectURL(bgVideoUrlRef.current);
    }
    const objectUrl = URL.createObjectURL(file);
    bgVideoUrlRef.current = objectUrl;

    const vid = document.createElement('video');
    vid.src = objectUrl;
    vid.muted = true;
    vid.loop = true;
    vid.playsInline = true;
    vid.onloadeddata = () => {
      vid.play().catch(() => {});
      setBgVideo(vid);
    };
  };

  // Pre-render static halftone background once so video frames never lag
  const getStaticBg = useCallback(
    (width: number, height: number) => {
      const isEnergetic = theme === 'energetic';
      if (
        staticBgRef.current &&
        staticBgRef.current.width === width &&
        staticBgRef.current.height === height
      ) {
        return staticBgRef.current;
      }
      const off = document.createElement('canvas');
      off.width = width;
      off.height = height;
      const octx = off.getContext('2d');
      if (octx) {
        octx.fillStyle = isEnergetic ? '#dc2626' : '#000000';
        octx.fillRect(0, 0, width, height);
        octx.fillStyle = isEnergetic ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.06)';
        for (let gx = 32; gx < width; gx += 36) {
          for (let gy = 32; gy < height; gy += 36) {
            octx.beginPath();
            octx.arc(gx, gy, 2.2, 0, Math.PI * 2);
            octx.fill();
          }
        }
      }
      staticBgRef.current = off;
      return off;
    },
    [theme]
  );

  // Invalidate cached background when theme changes
  useEffect(() => {
    staticBgRef.current = null;
  }, [theme]);

  const drawFrame = useCallback(
    (canvas: HTMLCanvasElement, routeProgress: number) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const width = canvas.width;
      const height = canvas.height;
      const s = width / 1080; // Scale factor so 720p & 1080p look identical
      const isEnergetic = theme === 'energetic';

      // 1. Background
      if (bgVideo && bgVideo.readyState >= 2 && bgVideo.videoWidth > 0) {
        const scale = Math.max(width / bgVideo.videoWidth, height / bgVideo.videoHeight);
        const x = (width - bgVideo.videoWidth * scale) / 2;
        const y = (height - bgVideo.videoHeight * scale) / 2;
        ctx.drawImage(bgVideo, x, y, bgVideo.videoWidth * scale, bgVideo.videoHeight * scale);
        ctx.fillStyle = isEnergetic ? 'rgba(220, 38, 38, 0.28)' : 'rgba(0, 0, 0, 0.42)';
        ctx.fillRect(0, 0, width, height);
      } else if (bgImage) {
        const scale = Math.max(width / bgImage.width, height / bgImage.height);
        const x = (width - bgImage.width * scale) / 2;
        const y = (height - bgImage.height * scale) / 2;
        ctx.drawImage(bgImage, x, y, bgImage.width * scale, bgImage.height * scale);
        // Subtle bottom gradient only so photo stays 100% crisp & unblurred
        const grad = ctx.createLinearGradient(0, height * 0.55, 0, height);
        grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0.72)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, height * 0.55, width, height * 0.45);
      } else {
        ctx.drawImage(getStaticBg(width, height), 0, 0);
      }

      // 2. Sculpted Editorial Branding Header
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.round(52 * s)}px "Syne", system-ui, -apple-system, sans-serif`;
      ctx.fillText('N I K A R', 72 * s, 112 * s);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(72 * s, 132 * s);
      ctx.lineTo(290 * s, 132 * s);
      ctx.stroke();

      ctx.fillStyle = isEnergetic ? '#000000' : '#e4e4e7';
      ctx.font = `700 ${Math.round(28 * s)}px "IBM Plex Mono", system-ui, monospace`;
      ctx.fillText(
        `@${activity.username || 'athlete'} • ${activity.type.toUpperCase()} • ${new Date(activity.created_at).toLocaleDateString()}`,
        72 * s,
        175 * s
      );

      // 3. Draw Strava-Style True-Aspect Smooth GPS Route + Directional Chevrons
      const boxSize = 560 * s;
      const boxX = (width - boxSize) / 2;
      const boxY = height * 0.28;

      if (activity.route.length > 1) {
        const lats = activity.route.map((p) => p[0]);
        const lngs = activity.route.map((p) => p[1]);
        const minLat = Math.min(...lats);
        const maxLat = Math.max(...lats);
        const minLng = Math.min(...lngs);
        const maxLng = Math.max(...lngs);

        const centerLng = (minLng + maxLng) / 2;
        const centerLat = (minLat + maxLat) / 2;
        const cosLat = Math.max(0.2, Math.cos((centerLat * Math.PI) / 180));

        const latSpan = maxLat - minLat || 0.0005;
        const lngSpan = (maxLng - minLng) * cosLat || 0.0005;
        const scale = Math.min(boxSize / lngSpan, boxSize / latSpan) * 0.82;

        const toPx = (lat: number, lng: number): [number, number] => [
          boxX + boxSize / 2 + (lng - centerLng) * cosLat * scale,
          boxY + boxSize / 2 - (lat - centerLat) * scale,
        ];

        const allPts = activity.route.map(([lat, lng]) => toPx(lat, lng));
        const totalPts = allPts.length;
        const maxIdx = Math.max(
          1,
          Math.min(totalPts - 1, Math.floor(routeProgress * (totalPts - 1)))
        );
        const visiblePts = allPts.slice(0, maxIdx + 1);

        const traceSmoothPath = (pts: [number, number][]) => {
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          if (pts.length === 2) {
            ctx.lineTo(pts[1][0], pts[1][1]);
            return;
          }
          for (let i = 1; i < pts.length - 1; i++) {
            const mx = (pts[i][0] + pts[i + 1][0]) / 2;
            const my = (pts[i][1] + pts[i + 1][1]) / 2;
            ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
          }
          const last = pts[pts.length - 1];
          ctx.lineTo(last[0], last[1]);
        };

        if (routeProgress < 1) {
          ctx.save();
          traceSmoothPath(allPts);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
          ctx.lineWidth = 10 * s;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();
          ctx.restore();
        }

        // Subtle dark casing so trail stays crisp over bright photos
        ctx.save();
        traceSmoothPath(visiblePts);
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.48)';
        ctx.lineWidth = 20 * s;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.restore();

        // Main smooth route stroke
        ctx.save();
        traceSmoothPath(visiblePts);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 13 * s;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.restore();

        // Directional chevron arrowheads spaced cleanly along the visible route
        let accumPx = 0;
        const chevronStep = 88 * s;
        for (let i = 1; i < visiblePts.length; i++) {
          const [x0, y0] = visiblePts[i - 1];
          const [x1, y1] = visiblePts[i];
          const segLen = Math.hypot(x1 - x0, y1 - y0);
          accumPx += segLen;
          if (accumPx >= chevronStep && segLen > 4 * s) {
            accumPx = 0;
            const angle = Math.atan2(y1 - y0, x1 - x0);
            const mx = (x0 + x1) / 2;
            const my = (y0 + y1) / 2;
            const sz = 11 * s;
            ctx.save();
            ctx.translate(mx, my);
            ctx.rotate(angle);
            ctx.beginPath();
            ctx.moveTo(-sz * 0.55, -sz * 0.7);
            ctx.lineTo(sz * 0.65, 0);
            ctx.lineTo(-sz * 0.55, sz * 0.7);
            ctx.strokeStyle = isEnergetic ? '#dc2626' : '#09090b';
            ctx.lineWidth = 4.5 * s;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke();
            ctx.restore();
          }
        }

        // Start marker (green ring)
        const [sx, sy] = visiblePts[0];
        ctx.fillStyle = '#22c55e';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5 * s;
        ctx.beginPath();
        ctx.arc(sx, sy, 12 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Current / Finish marker
        const [ex, ey] = visiblePts[visiblePts.length - 1];
        if (routeProgress < 1) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.beginPath();
          ctx.arc(ex, ey, 26 * s, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 4 * s;
        ctx.beginPath();
        ctx.arc(ex, ey, 13 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (activity.route.length === 1) {
        const cx = width / 2;
        const cy = boxY + boxSize / 2;
        const pulse = (routeProgress < 1 ? 28 + Math.sin(routeProgress * Math.PI * 6) * 14 : 38) * s;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6 * s;
        ctx.beginPath();
        ctx.arc(cx, cy, pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx, cy, 14 * s, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = isEnergetic ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.45)';
        ctx.font = `700 ${Math.round(28 * s)}px system-ui, -apple-system, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('NO GPS MOVEMENT RECORDED', width / 2, boxY + boxSize / 2);
        ctx.textAlign = 'left';
      }

      // 4. Stats Footer Card
      const cardY = height - 380 * s;
      ctx.fillStyle = isEnergetic ? '#ffffff' : '#111111';
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(64 * s, cardY, width - 128 * s, 280 * s, 36 * s);
      } else {
        ctx.rect(64 * s, cardY, width - 128 * s, 280 * s);
      }
      ctx.fill();

      ctx.strokeStyle = isEnergetic ? '#000000' : '#333333';
      ctx.lineWidth = 4 * s;
      ctx.stroke();

      const stats = [
        { label: 'DISTANCE', value: formatDistance(activity.distance_km, unit) },
        { label: 'TIME', value: formatDuration(activity.duration_sec) },
        { label: 'PACE', value: formatPace(activity.pace_min_per_km, unit) },
      ];

      stats.forEach((stat, i) => {
        const sx = (120 + i * 310) * s;
        ctx.fillStyle = isEnergetic ? '#52525b' : '#8e8e93';
        ctx.font = `bold ${Math.round(26 * s)}px system-ui, -apple-system, sans-serif`;
        ctx.fillText(stat.label, sx, cardY + 95 * s);

        ctx.fillStyle = isEnergetic ? '#09090b' : '#ffffff';
        ctx.font = `bold ${Math.round(54 * s)}px system-ui, -apple-system, sans-serif`;
        ctx.fillText(stat.value, sx, cardY + 175 * s);
      });

      // 5. App watermark signature
      ctx.fillStyle = isEnergetic ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.75)';
      ctx.font = `700 ${Math.round(21 * s)}px "IBM Plex Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText('TRACKED WITH NIKAR  •  IB PRODUCTS', width / 2, height - 42 * s);
      ctx.textAlign = 'left';
    },
    [activity, bgImage, bgVideo, getStaticBg, theme, unit]
  );

  // Live preview loop (1080p for crisp photos, 720p for smooth video)
  useEffect(() => {
    if (recording) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = bgVideo ? 720 : 1080;
    canvas.height = aspect === 'story' ? (bgVideo ? 1280 : 1920) : bgVideo ? 900 : 1350;

    if (!bgVideo) {
      drawFrame(canvas, 1);
      return;
    }

    let rafId = 0;
    const loop = () => {
      drawFrame(canvas, 1);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [aspect, bgVideo, drawFrame, recording]);

  const shareFileNative = async (base64Data: string, fileName: string, title: string) => {
    const saved = await Filesystem.writeFile({
      path: fileName,
      data: base64Data,
      directory: Directory.Cache,
    });
    await Share.share({
      title,
      text: `Tracked with NIKAR — ${formatDistance(activity.distance_km, unit)}`,
      files: [saved.uri],
      dialogTitle: 'Share your NIKAR Story',
    });
  };

  const saveFileNative = async (base64Data: string, fileName: string) => {
    try {
      await Filesystem.writeFile({
        path: `NIKAR/${fileName}`,
        data: base64Data,
        directory: Directory.Documents,
        recursive: true,
      });
      setVideoError(`Saved to Documents/NIKAR/${fileName}`);
    } catch {
      await shareFileNative(base64Data, fileName, activity.title);
    }
  };

  const exportImage = async (share: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const fileName = `nikar-${activity.type}-${Date.now()}.png`;

    if (Capacitor.isNativePlatform()) {
      try {
        const base64 = dataUrl.split(',')[1];
        if (share) {
          await shareFileNative(base64, fileName, activity.title);
        } else {
          await saveFileNative(base64, fileName);
        }
      } catch {
        setVideoError('Could not share/save image. Please try again.');
      }
      return;
    }

    if (!share || !navigator.share) {
      const link = document.createElement('a');
      link.download = fileName;
      link.href = dataUrl;
      link.click();
      return;
    }
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], fileName, { type: 'image/png' });
      try {
        await navigator.share({
          title: activity.title,
          text: `Just finished ${formatDistance(activity.distance_km, unit)} on NIKAR!`,
          files: [file],
        });
      } catch {
        const link = document.createElement('a');
        link.download = fileName;
        link.href = dataUrl;
        link.click();
      }
    });
  };

  const exportVideo = async (share: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      setVideoError('Video recording is not supported on this device. Exporting PNG instead.');
      exportImage(share);
      return;
    }

    setVideoError(null);
    setRecording(true);
    setProgress(0);

    // 720p 24fps encodes smoothly without mobile WebView glitches
    canvas.width = 720;
    canvas.height = aspect === 'story' ? 1280 : 900;

    if (bgVideo) {
      bgVideo.currentTime = 0;
      await bgVideo.play().catch(() => {});
    }

    const mimeTypes = ['video/mp4', 'video/webm;codecs=vp8', 'video/webm'];
    const mimeType = mimeTypes.find((m) => MediaRecorder.isTypeSupported(m)) || '';
    const stream = canvas.captureStream(24);
    const recorder = new MediaRecorder(stream, {
      ...(mimeType ? { mimeType } : {}),
      videoBitsPerSecond: 2_500_000,
    });
    const chunks: BlobPart[] = [];

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = async () => {
      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
      const fileName = `nikar-story-${Date.now()}.${ext}`;
      const file = new File([blob], fileName, { type: blob.type });

      setRecording(false);
      setProgress(100);
      drawFrame(canvas, 1);

      if (Capacitor.isNativePlatform()) {
        const reader = new FileReader();
        reader.onloadend = async () => {
          const dataUrl = reader.result as string;
          const base64 = dataUrl.split(',')[1];
          try {
            if (share) {
              await shareFileNative(base64, fileName, 'NIKAR Story');
            } else {
              await saveFileNative(base64, fileName);
            }
          } catch {
            setVideoError('Could not share/save video on this device.');
          }
        };
        reader.readAsDataURL(blob);
        return;
      }

      if (share && navigator.share && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ title: 'NIKAR Story', files: [file] });
          return;
        } catch {
          // Fall back to direct download
        }
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    };

    recorder.start(250);
    const durationMs = 4000;
    const startTime = performance.now();

    const timer = setInterval(() => {
      const p = Math.min(1, (performance.now() - startTime) / durationMs);
      setProgress(Math.round(p * 100));
      drawFrame(canvas, p);
      if (p >= 1) {
        clearInterval(timer);
        setTimeout(() => recorder.stop(), 300);
      }
    }, 1000 / 24);
  };

  const handleSave = () => {
    if (bgVideo) {
      exportVideo(false);
    } else {
      exportImage(false);
    }
  };

  const handleShare = () => {
    if (bgVideo) {
      exportVideo(true);
    } else {
      exportImage(true);
    }
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div
        className="w-full max-w-md rounded-2xl border p-4 shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-black">Share to Instagram</h3>
          <button
            onClick={onClose}
            disabled={recording}
            className="rounded-lg p-1 transition hover:opacity-70"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-3 flex gap-1.5">
          {(['story', 'post'] as const).map((mode) => (
            <button
              key={mode}
              disabled={recording}
              onClick={() => setAspect(mode)}
              className="flex-1 rounded-lg py-1.5 text-[11px] font-bold uppercase"
              style={
                aspect === mode
                  ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }
                  : { backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)' }
              }
            >
              {mode === 'story' ? '9:16 Story' : '4:5 Post'}
            </button>
          ))}
          <label
            className="flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold"
            style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-primary)' }}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Photo
            <input
              type="file"
              accept="image/*"
              disabled={recording}
              onChange={handlePhotoUpload}
              className="hidden"
            />
          </label>
          <label
            className="flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold"
            style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-primary)' }}
          >
            <Video className="h-3.5 w-3.5" />
            Video
            <input
              type="file"
              accept="video/*"
              disabled={recording}
              onChange={handleVideoUpload}
              className="hidden"
            />
          </label>
        </div>

        <div
          className="flex justify-center overflow-hidden rounded-xl p-2"
          style={{ backgroundColor: 'var(--bg-elevated)' }}
        >
          <canvas ref={canvasRef} className="max-h-[50vh] w-auto rounded-lg object-contain" />
        </div>

        {videoError && <p className="mt-2 text-center text-xs font-bold">{videoError}</p>}

        <div className="mt-4 flex gap-3">
          <button
            onClick={handleSave}
            disabled={recording}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2.5 text-sm font-bold"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <Download className="h-4 w-4" />
            {recording ? `Saving ${progress}%` : bgVideo ? 'Save Video' : 'Save PNG'}
          </button>
          <button
            onClick={handleShare}
            disabled={recording}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-bold"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            <Share2 className="h-4 w-4" />
            Share
          </button>
        </div>
      </div>
    </div>
  );
};
