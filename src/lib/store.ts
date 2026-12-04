import type {
  Account,
  AppState,
  AsrSchool,
  CityAggregate,
  HouseholdProfile,
  LeaderboardEntry,
  PrayerGroup,
  PrayerLog,
  PrayerName,
  PrayerScope,
  PrayerStatus,
  TargetPeriod,
} from '../types';
import { supabase } from './supabase';

const STORAGE_KEY = 'rajialalfajar_state_v1';

export const AVATAR_COLORS = [
  '#10b981', // emerald
  '#f59e0b', // amber
  '#38bdf8', // sky
  '#a78bfa', // violet
  '#fb7185', // rose
  '#2dd4bf', // teal
];

export function formatLocalDate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function getPeriodStartDate(period: TargetPeriod, now: Date = new Date()): string {
  const d = new Date(now);
  if (period === 'weekly') {
    const day = d.getDay(); // 0 = Sun
    const diff = day === 0 ? 6 : day - 1; // Monday start
    d.setDate(d.getDate() - diff);
  } else if (period === 'monthly') {
    d.setDate(1);
  } else {
    d.setMonth(0, 1);
  }
  return formatLocalDate(d);
}

export function computeStreak(
  logs: PrayerLog[],
  profileId: string,
  scope: PrayerScope = 'fajr_only',
  today: Date = new Date()
): number {
  const profileLogs = logs.filter(
    (l) => l.profileId === profileId && l.status === 'prayed'
  );
  const byDate = new Map<string, Set<PrayerName>>();
  for (const log of profileLogs) {
    if (!byDate.has(log.prayerDate)) byDate.set(log.prayerDate, new Set());
    byDate.get(log.prayerDate)!.add(log.prayerName);
  }

  let streak = 0;
  const cursor = new Date(today);

  // If today isn't logged yet, start checking from yesterday so active streaks don't reset at 00:01
  const todayStr = formatLocalDate(cursor);
  const todaySet = byDate.get(todayStr);
  const todayComplete =
    scope === 'fajr_only'
      ? Boolean(todaySet?.has('fajr'))
      : Boolean(todaySet && todaySet.size === 5);

  if (!todayComplete) {
    cursor.setDate(cursor.getDate() - 1);
  }

  for (let i = 0; i < 365; i++) {
    const dateStr = formatLocalDate(cursor);
    const set = byDate.get(dateStr);
    const ok =
      scope === 'fajr_only'
        ? Boolean(set?.has('fajr'))
        : Boolean(set && set.size === 5);
    if (!ok) break;
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

export function computeGroupLeaderboard(
  group: PrayerGroup,
  profiles: HouseholdProfile[],
  logs: PrayerLog[],
  activeProfileId: string | null,
  now: Date = new Date()
): LeaderboardEntry[] {
  const startDate = getPeriodStartDate(group.targetPeriod, now);

  // Seed sample community members if group has only 1 local member so leaderboards feel alive in demo
  const entries: LeaderboardEntry[] = group.memberIds
    .map((pid) => profiles.find((p) => p.id === pid))
    .filter((p): p is HouseholdProfile => Boolean(p))
    .map((profile) => {
      const prayedCount = logs.filter(
        (l) =>
          l.profileId === profile.id &&
          l.status === 'prayed' &&
          l.prayerDate >= startDate &&
          (group.prayerScope === 'all_5' || l.prayerName === 'fajr')
      ).length;

      return {
        profileId: profile.id,
        name: profile.name,
        avatarColor: profile.avatarColor,
        prayedCount,
        streak: computeStreak(logs, profile.id, group.prayerScope, now),
        targetCount: group.targetCount,
        isCurrentUser: profile.id === activeProfileId,
      };
    });

  return entries.sort((a, b) => b.prayedCount - a.prayedCount || b.streak - a.streak);
}

export function getSeedCityLeaderboard(userCity?: string, userFajrCount = 0): CityAggregate[] {
  const base: CityAggregate[] = [
    { cityName: 'Srinagar', fajrPrayed: 1420, totalPrayed: 5890, activeProfiles: 312 },
    { cityName: 'Hyderabad', fajrPrayed: 1185, totalPrayed: 4920, activeProfiles: 264 },
    { cityName: 'Delhi', fajrPrayed: 980, totalPrayed: 4110, activeProfiles: 215 },
    { cityName: 'Mumbai', fajrPrayed: 865, totalPrayed: 3640, activeProfiles: 189 },
    { cityName: 'Lucknow', fajrPrayed: 740, totalPrayed: 3090, activeProfiles: 158 },
  ];

  if (userCity) {
    const existing = base.find(
      (c) => c.cityName.toLowerCase() === userCity.toLowerCase()
    );
    if (existing) {
      existing.fajrPrayed += userFajrCount;
      existing.totalPrayed += userFajrCount;
    } else {
      base.push({
        cityName: userCity,
        fajrPrayed: userFajrCount,
        totalPrayed: userFajrCount,
        activeProfiles: 1,
      });
    }
  }

  return base.sort((a, b) => b.fajrPrayed - a.fajrPrayed);
}

export const DEFAULT_STATE: AppState = {
  account: null,
  profiles: [],
  activeProfileId: null,
  groups: [],
  logs: [],
  pendingSyncIds: [],
};

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    return { ...DEFAULT_STATE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function createInitialAccount(params: {
  name: string;
  email: string;
  cityName: string;
  lat: number;
  lng: number;
  asrSchool: AsrSchool;
}): { account: Account; primaryProfile: HouseholdProfile; defaultGroup: PrayerGroup } {
  const accountId = crypto.randomUUID();
  const profileId = crypto.randomUUID();

  const account: Account = {
    id: accountId,
    name: params.name.trim(),
    email: params.email.trim(),
    cityName: params.cityName,
    lat: params.lat,
    lng: params.lng,
    asrSchool: params.asrSchool,
    createdAt: new Date().toISOString(),
  };

  const primaryProfile: HouseholdProfile = {
    id: profileId,
    accountId,
    name: params.name.trim(),
    avatarColor: AVATAR_COLORS[0],
    isPrimary: true,
  };

  const defaultGroup: PrayerGroup = {
    id: crypto.randomUUID(),
    name: `${params.cityName} Fajr Squad`,
    inviteCode: generateInviteCode(),
    targetPeriod: 'weekly',
    prayerScope: 'fajr_only',
    targetCount: 7,
    memberIds: [profileId],
    createdBy: profileId,
  };

  return { account, primaryProfile, defaultGroup };
}

export function upsertPrayerLog(
  state: AppState,
  profileId: string,
  prayerName: PrayerName,
  status: PrayerStatus,
  prayerDate: string = formatLocalDate()
): AppState {
  const existingIdx = state.logs.findIndex(
    (l) =>
      l.profileId === profileId &&
      l.prayerDate === prayerDate &&
      l.prayerName === prayerName
  );

  const newLog: PrayerLog = {
    id: existingIdx >= 0 ? state.logs[existingIdx].id : crypto.randomUUID(),
    profileId,
    prayerDate,
    prayerName,
    status,
    loggedAt: new Date().toISOString(),
    synced: false,
  };

  const nextLogs = [...state.logs];
  if (existingIdx >= 0) {
    nextLogs[existingIdx] = newLog;
  } else {
    nextLogs.push(newLog);
  }

  const pendingSyncIds = Array.from(new Set([...state.pendingSyncIds, newLog.id]));
  return { ...state, logs: nextLogs, pendingSyncIds };
}

export async function flushSyncQueue(state: AppState): Promise<AppState> {
  if (!supabase || !navigator.onLine || state.pendingSyncIds.length === 0) {
    return state;
  }

  const toSync = state.logs.filter((l) => state.pendingSyncIds.includes(l.id));
  if (toSync.length === 0) return { ...state, pendingSyncIds: [] };

  const { error } = await supabase.from('prayer_logs').upsert(
    toSync.map((l) => ({
      id: l.id,
      profile_id: l.profileId,
      prayer_date: l.prayerDate,
      prayer_name: l.prayerName,
      status: l.status,
      logged_at: l.loggedAt,
    })),
    { onConflict: 'profile_id,prayer_date,prayer_name' }
  );

  if (error) return state;

  const syncedSet = new Set(toSync.map((l) => l.id));
  return {
    ...state,
    logs: state.logs.map((l) => (syncedSet.has(l.id) ? { ...l, synced: true } : l)),
    pendingSyncIds: state.pendingSyncIds.filter((id) => !syncedSet.has(id)),
  };
}
