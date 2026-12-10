import type { ActivityType } from '../types';

const KM_TO_MI = 0.621371;
const MI_PER_KM_FACTOR = 1.60934;

export function formatDistance(km: number, unit: 'km' | 'mi' = 'km'): string {
  const val = unit === 'mi' ? km * KM_TO_MI : km;
  return `${val.toFixed(2)} ${unit}`;
}

export function formatPace(paceMinPerKm: number, unit: 'km' | 'mi' = 'km'): string {
  if (!paceMinPerKm || paceMinPerKm <= 0 || paceMinPerKm > 60) {
    return `--:-- /${unit}`;
  }
  const adjusted = unit === 'mi' ? paceMinPerKm * MI_PER_KM_FACTOR : paceMinPerKm;
  let mins = Math.floor(adjusted);
  let secs = Math.round((adjusted - mins) * 60);
  if (secs === 60) {
    mins += 1;
    secs = 0;
  }
  return `${mins}:${secs.toString().padStart(2, '0')} /${unit}`;
}

export function calcActivityCalories(
  km: number,
  type: ActivityType,
  weightKg = 70
): number {
  if (km < 0.01) return 0;
  const factor = type === 'run' ? 1.036 : 0.72;
  return Math.round(weightKg * km * factor);
}
