import React, { useEffect, useRef, useState } from 'react';
import { Download, Share2, Upload, X } from 'lucide-react';
import type { GpsActivity } from '../types';

interface Props {
  activity: GpsActivity;
  theme?: 'stealth' | 'energetic';
  onClose: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  const h = Math.floor(m / 60);
  if (h > 0) return `${h}h ${m % 60}m`;
  return `${m}m ${s.toString().padStart(2, '0')}s`;
}

export const InstagramShareModal: React.FC<Props> = ({ activity, theme = 'stealth', onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
  const [aspect, setAspect] = useState<'story' | 'post'>('story');

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setBgImage(img);
      URL.revokeObjectURL(objectUrl);
    };
    img.src = objectUrl;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 1080;
    const height = aspect === 'story' ? 1920 : 1350;
    canvas.width = width;
    canvas.height = height;

    const isEnergetic = theme === 'energetic';

    // 1. Background (photo or monochrome/energetic poster)
    if (bgImage) {
      const scale = Math.max(width / bgImage.width, height / bgImage.height);
      const x = (width - bgImage.width * scale) / 2;
      const y = (height - bgImage.height * scale) / 2;
      ctx.drawImage(bgImage, x, y, bgImage.width * scale, bgImage.height * scale);
      ctx.fillStyle = isEnergetic ? 'rgba(220, 38, 38, 0.35)' : 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(0, 0, width, height);
    } else {
      ctx.fillStyle = isEnergetic ? '#dc2626' : '#000000';
      ctx.fillRect(0, 0, width, height);

      // Subtle halftone dots on poster background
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

    // 3. Draw GPS Route Polyline in the center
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

      ctx.save();
      ctx.beginPath();
      activity.route.forEach(([lat, lng], idx) => {
        const [px, py] = toPx(lat, lng);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = isEnergetic ? 'rgba(0, 0, 0, 0.5)' : 'rgba(255, 255, 255, 0.45)';
      ctx.shadowBlur = 20;
      ctx.stroke();
      ctx.restore();

      // Start & End markers
      const [sx, sy] = toPx(activity.route[0][0], activity.route[0][1]);
      const [ex, ey] = toPx(
        activity.route[activity.route.length - 1][0],
        activity.route[activity.route.length - 1][1]
      );
      ctx.fillStyle = '#000000';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(sx, sy, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex, ey, 14, 0, Math.PI * 2);
      ctx.fill();
    } else if (activity.route.length === 1) {
      const cx = width / 2;
      const cy = boxY + boxSize / 2;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, 38, 0, Math.PI * 2);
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
      { label: 'DISTANCE', value: `${activity.distance_km.toFixed(2)} km` },
      { label: 'TIME', value: formatDuration(activity.duration_sec) },
      { label: 'PACE', value: `${activity.pace_min_per_km.toFixed(1)} /km` },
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

    // 5. Small app ad / watermark at bottom of story/post
    ctx.fillStyle = isEnergetic ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.6)';
    ctx.font = '700 22px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TRACKED WITH NIKAR', width / 2, height - 42);
    ctx.textAlign = 'left';
  }, [activity, bgImage, aspect, theme]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `stridepulse-${activity.type}-${Date.now()}.png`;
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
      const file = new File([blob], 'stridepulse-activity.png', { type: 'image/png' });
      try {
        await navigator.share({
          title: activity.title,
          text: `Just finished a ${activity.distance_km.toFixed(2)} km ${activity.type} on StridePulse!`,
          files: [file],
        });
      } catch {
        handleDownload();
      }
    });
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
            className="rounded-lg p-1 transition hover:opacity-70"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-3 flex gap-2">
          {(['story', 'post'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setAspect(mode)}
              className="flex-1 rounded-lg py-1.5 text-xs font-bold uppercase"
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
            className="flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold"
            style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-primary)' }}
          >
            <Upload className="h-3.5 w-3.5" />
            Photo
            <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
          </label>
        </div>

        <div
          className="flex justify-center overflow-hidden rounded-xl p-2"
          style={{ backgroundColor: 'var(--bg-elevated)' }}
        >
          <canvas ref={canvasRef} className="max-h-[55vh] w-auto rounded-lg object-contain" />
        </div>

        <div className="mt-4 flex gap-3">
          <button
            onClick={handleDownload}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-bold"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <Download className="h-4 w-4" />
            Save PNG
          </button>
          <button
            onClick={handleNativeShare}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold"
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
