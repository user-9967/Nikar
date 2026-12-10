import React, { useState } from 'react';
import { Heart, Share2 } from 'lucide-react';
import type { GpsActivity } from '../types';
import { giveKudos } from '../lib/storage';
import { formatDistance, formatPace } from '../lib/format';
import { BrandLogo } from './BrandLogo';
import { InstagramShareModal } from './InstagramShareModal';

interface Props {
  activities: GpsActivity[];
  theme: 'stealth' | 'energetic';
  unit: 'km' | 'mi';
  onKudosUpdated: (id: string, nextCount: number) => void;
}

export const SocialFeed: React.FC<Props> = ({ activities, theme, unit, onKudosUpdated }) => {
  const [shareTarget, setShareTarget] = useState<GpsActivity | null>(null);

  const handleKudos = async (act: GpsActivity) => {
    await giveKudos(act.id, act.kudos_count);
    onKudosUpdated(act.id, act.kudos_count + 1);
  };

  if (activities.length === 0) {
    return (
      <div
        className="rounded-2xl border p-8 text-center"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <BrandLogo className="mx-auto mb-3 h-12 w-12" />
        <p className="font-bold">No activities yet</p>
        <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
          Start a GPS Run or Walk to appear on the community feed!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {activities.map((act) => (
        <div
          key={act.id}
          className="rounded-2xl border p-4"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                @{act.username || 'athlete'}
              </p>
              <h4 className="text-base font-black">{act.title}</h4>
            </div>
            <span
              className="rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {act.type}
            </span>
          </div>

          <div
            className="mt-3 grid grid-cols-3 gap-2 rounded-xl p-2.5 text-center"
            style={{ backgroundColor: 'var(--bg-elevated)' }}
          >
            <div>
              <p className="text-[10px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                Distance
              </p>
              <p className="font-mono-stats text-sm font-black">{formatDistance(act.distance_km, unit)}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                Pace
              </p>
              <p className="font-mono-stats text-sm font-black">{formatPace(act.pace_min_per_km, unit)}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                Calories
              </p>
              <p className="text-sm font-black">{act.calories} kcal</p>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between">
            <button
              onClick={() => handleKudos(act)}
              className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <Heart className="h-3.5 w-3.5" />
              Kudos ({act.kudos_count})
            </button>
            <button
              onClick={() => setShareTarget(act)}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              <Share2 className="h-3.5 w-3.5" />
              Instagram Card
            </button>
          </div>
        </div>
      ))}

      {shareTarget && (
        <InstagramShareModal
          activity={shareTarget}
          theme={theme}
          unit={unit}
          onClose={() => setShareTarget(null)}
        />
      )}
    </div>
  );
};
