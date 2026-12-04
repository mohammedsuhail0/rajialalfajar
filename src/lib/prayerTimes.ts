import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan';
import type { AsrSchool, CityPreset, PrayerName } from '../types';

export const INDIA_CITY_PRESETS: CityPreset[] = [
  { name: 'Delhi', lat: 28.6139, lng: 77.209 },
  { name: 'Srinagar', lat: 34.0837, lng: 74.7973 },
  { name: 'Hyderabad', lat: 17.385, lng: 78.4867 },
  { name: 'Mumbai', lat: 19.076, lng: 72.8777 },
  { name: 'Lucknow', lat: 26.8467, lng: 80.9462 },
  { name: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  { name: 'Kolkata', lat: 22.5726, lng: 88.3639 },
  { name: 'Chennai', lat: 13.0827, lng: 80.2707 },
  { name: 'Jaipur', lat: 26.9124, lng: 75.7873 },
  { name: 'Patna', lat: 25.5941, lng: 85.1376 },
];

export interface DailyPrayerSlot {
  name: PrayerName;
  label: string;
  arabicLabel: string;
  time: Date;
  checkInTime: Date; // +30 mins post-namaz
}

export const PRAYER_META: Record<PrayerName, { label: string; arabic: string }> = {
  fajr: { label: 'Fajr', arabic: 'الفجر' },
  dhuhr: { label: 'Dhuhr', arabic: 'الظهر' },
  asr: { label: 'Asr', arabic: 'العصر' },
  maghrib: { label: 'Maghrib', arabic: 'المغرب' },
  isha: { label: 'Isha', arabic: 'العشاء' },
};

export function getDailyPrayerSlots(
  lat: number,
  lng: number,
  asrSchool: AsrSchool,
  date: Date = new Date()
): DailyPrayerSlot[] {
  const params = CalculationMethod.Karachi();
  params.madhab = asrSchool === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;

  const times = new PrayerTimes(new Coordinates(lat, lng), date, params);
  const order: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

  return order.map((name) => {
    const time = times[name];
    const checkInTime = new Date(time.getTime() + 30 * 60 * 1000);
    return {
      name,
      label: PRAYER_META[name].label,
      arabicLabel: PRAYER_META[name].arabic,
      time,
      checkInTime,
    };
  });
}

export function formatTimeShort(date: Date): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function getPendingCheckInPrayer(
  slots: DailyPrayerSlot[],
  loggedPrayersToday: Set<PrayerName>,
  now: Date = new Date()
): DailyPrayerSlot | null {
  // Find most recent prayer whose 30-min post-namaz check-in window has arrived and isn't logged yet
  const eligible = slots.filter(
    (s) => now.getTime() >= s.checkInTime.getTime() && !loggedPrayersToday.has(s.name)
  );
  return eligible.length > 0 ? eligible[eligible.length - 1] : null;
}

export function getNextPrayer(
  slots: DailyPrayerSlot[],
  now: Date = new Date()
): { slot: DailyPrayerSlot; diffMs: number } | null {
  const upcoming = slots.find((s) => s.time.getTime() > now.getTime());
  if (!upcoming) return null;
  return { slot: upcoming, diffMs: upcoming.time.getTime() - now.getTime() };
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}
