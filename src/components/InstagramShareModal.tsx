import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Film, Image as ImageIcon, Share2, Video, X } from 'lucide-react';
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

  const drawFrame = useCallback(
    (canvas: HTMLCanvasElement, routeProgress: number) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const width = canvas.width;
      const height = canvas.height;
      const isEnergetic = theme === 'energetic';

      // 1. Background (Custom Video, Custom Photo, or Poster)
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
        ctx.fillStyle = isEnergetic ? 'rgba(220, 38, 38, 0.35)' : 'rgba(0, 0, 0, 0.55)';
        ctx.fillRect(0, 0, width, height);
      } else {
        ctx.fillStyle = isEnergetic ? '#dc2626' : '#000000';
        ctx.fillRect(0, 0, width, height);

        ctx.fillStyle = isEnergetic ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.06)';
        for (let gx = 40; gx < width; gx += 44) {
          for (let gy = 40; gy < height; gy += 44) {
            ctx.beginPath();
            ctx.arc(gx, gy, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 2. Branding Header
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 48px system-ui, -apple-system, sans-serif';
      ctx.fillText('NIKAR', 72, 110);

      ctx.fillStyle = isEnergetic ? '#000000' : '#d4d4d8';
      ctx.font = '800 32px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        `@${activity.username || 'athlete'} • ${activity.type.toUpperCase()} • ${new Date(activity.created_at).toLocaleDateString()}`,
        72,
        165
      );

      // 3. Draw GPS Route Polyline + Animated Location Trail
      const boxSize = 560;
      const boxX = (width - boxSize) / 2;
      const boxY = height * 0.28;

      if (activity.route.length > 1) {
        const lats = activity.route.map((p) => p[0]);
        const lngs = activity.route.map((p) => p[1]);
        const minLat = Math.min(...lats);
        const maxLat = Math.max(...lats);
        const minLng = Math.min(...lngs);
        const maxLng = Math.max(...lngs);

        const latSpan = maxLat - minLat || 0.0005;
        const lngSpan = maxLng - minLng || 0.0005;
        const scale = Math.min(boxSize / lngSpan, boxSize / latSpan) * 0.82;

        const centerLng = (minLng + maxLng) / 2;
        const centerLat = (minLat + maxLat) / 2;

        const toPx = (lat: number, lng: number): [number, number] => [
          boxX + boxSize / 2 + (lng - centerLng) * scale,
          boxY + boxSize / 2 - (lat - centerLat) * scale,
        ];

        const totalPts = activity.route.length;
        const maxIdx = Math.max(
          1,
          Math.min(totalPts - 1, Math.floor(routeProgress * (totalPts - 1)))
        );

        if (routeProgress < 1) {
          ctx.save();
          ctx.beginPath();
          activity.route.forEach(([lat, lng], idx) => {
            const [px, py] = toPx(lat, lng);
            if (idx === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
          ctx.lineWidth = 10;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= maxIdx; i++) {
          const [px, py] = toPx(activity.route[i][0], activity.route[i][1]);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = isEnergetic ? 'rgba(0, 0, 0, 0.55)' : 'rgba(255, 255, 255, 0.6)';
        ctx.shadowBlur = 22;
        ctx.stroke();
        ctx.restore();

        const [sx, sy] = toPx(activity.route[0][0], activity.route[0][1]);
        ctx.fillStyle = '#000000';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(sx, sy, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const [ex, ey] = toPx(activity.route[maxIdx][0], activity.route[maxIdx][1]);
        if (routeProgress < 1) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.beginPath();
          ctx.arc(ex, ey, 26, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex, ey, 14, 0, Math.PI * 2);
        ctx.fill();
      } else if (activity.route.length === 1) {
        const cx = width / 2;
        const cy = boxY + boxSize / 2;
        const pulse = routeProgress < 1 ? 28 + Math.sin(routeProgress * Math.PI * 6) * 14 : 38;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(cx, cy, pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx, cy, 14, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = isEnergetic ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.45)';
        ctx.font = '700 28px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('NO GPS MOVEMENT RECORDED', width / 2, boxY + boxSize / 2);
        ctx.textAlign = 'left';
      }

      // 4. Stats Footer Card
      const cardY = height - 380;
      ctx.fillStyle = isEnergetic ? '#ffffff' : '#111111';
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(64, cardY, width - 128, 280, 36);
      } else {
        ctx.rect(64, cardY, width - 128, 280);
      }
      ctx.fill();

      ctx.strokeStyle = isEnergetic ? '#000000' : '#333333';
      ctx.lineWidth = 4;
      ctx.stroke();

      const stats = [
        { label: 'DISTANCE', value: formatDistance(activity.distance_km, unit) },
        { label: 'TIME', value: formatDuration(activity.duration_sec) },
        { label: 'PACE', value: formatPace(activity.pace_min_per_km, unit) },
      ];

      stats.forEach((stat, i) => {
        const sx = 120 + i * 310;
        ctx.fillStyle = isEnergetic ? '#52525b' : '#8e8e93';
        ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
        ctx.fillText(stat.label, sx, cardY + 95);

        ctx.fillStyle = isEnergetic ? '#09090b' : '#ffffff';
        ctx.font = 'bold 58px system-ui, -apple-system, sans-serif';
        ctx.fillText(stat.value, sx, cardY + 175);
      });

      // 5. App watermark
      ctx.fillStyle = isEnergetic ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.6)';
      ctx.font = '700 22px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TRACKED WITH NIKAR', width / 2, height - 42);
      ctx.textAlign = 'left';
    },
    [activity, bgImage, bgVideo, theme, unit]
  );

  // Live preview loop (animates continuously if user uploaded a custom video)
  useEffect(() => {
    if (recording) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 1080;
    canvas.height = aspect === 'story' ? 1920 : 1350;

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

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `nikar-${activity.type}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleNativeShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !navigator.share) {
      handleDownload();
      return;
    }
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], 'nikar-activity.png', { type: 'image/png' });
      try {
        await navigator.share({
          title: activity.title,
          text: `Just finished a ${activity.distance_km.toFixed(2)} km ${activity.type} on NIKAR!`,
          files: [file],
        });
      } catch {
        handleDownload();
      }
    });
  };

  const handleVideoStory = async () => {
    const canvas = canvasRef.current;
    if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      setVideoError('Video recording is not supported on this device.');
      return;
    }

    setVideoError(null);
    setRecording(true);
    setProgress(0);

    canvas.width = 1080;
    canvas.height = aspect === 'story' ? 1920 : 1350;

    if (bgVideo) {
      bgVideo.currentTime = 0;
      await bgVideo.play().catch(() => {});
    }

    const mimeTypes = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
    const mimeType = mimeTypes.find((m) => MediaRecorder.isTypeSupported(m)) || '';
    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: BlobPart[] = [];

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = async () => {
      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
      const file = new File([blob], `nikar-story-${Date.now()}.${ext}`, { type: blob.type });

      setRecording(false);
      setProgress(100);
      drawFrame(canvas, 1);

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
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

    recorder.start();
    const durationMs = 4500;
    const startTime = performance.now();

    const step = (now: number) => {
      const p = Math.min(1, (now - startTime) / durationMs);
      setProgress(Math.round(p * 100));
      drawFrame(canvas, p);
      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        setTimeout(() => recorder.stop(), 400);
      }
    };
    requestAnimationFrame(step);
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

        <div className="mt-4 grid grid-cols-3 gap-2">
          <button
            onClick={handleDownload}
            disabled={recording}
            className="flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <Download className="h-3.5 w-3.5" />
            PNG
          </button>
          <button
            onClick={handleVideoStory}
            disabled={recording}
            className="flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <Film className="h-3.5 w-3.5" />
            {recording ? `${progress}%` : 'Video Story'}
          </button>
          <button
            onClick={handleNativeShare}
            disabled={recording}
            className="flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            <Share2 className="h-3.5 w-3.5" />
            Share
          </button>
        </div>
      </div>
    </div>
  );
};
