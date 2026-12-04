export type PrayerName = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type PrayerStatus = 'prayed' | 'missed';
export type AsrSchool = 'hanafi' | 'standard';
export type TargetPeriod = 'weekly' | 'monthly' | 'yearly';
export type PrayerScope = 'fajr_only' | 'all_5';

export interface CityPreset {
  name: string;
  lat: number;
  lng: number;
}

export interface Account {
  id: string;
  name: string;
  email: string;
  cityName: string;
  lat: number;
  lng: number;
  asrSchool: AsrSchool;
  createdAt: string;
}

export interface HouseholdProfile {
  id: string;
  accountId: string;
  name: string;
  avatarColor: string;
  isPrimary: boolean;
}

export interface PrayerGroup {
  id: string;
  name: string;
  inviteCode: string;
  targetPeriod: TargetPeriod;
  prayerScope: PrayerScope;
  targetCount: number;
  memberIds: string[];
  createdBy: string;
}

export interface PrayerLog {
  id: string;
  profileId: string;
  prayerDate: string; // YYYY-MM-DD
  prayerName: PrayerName;
  status: PrayerStatus;
  loggedAt: string;
  synced: boolean;
}

export interface LeaderboardEntry {
  profileId: string;
  name: string;
  avatarColor: string;
  prayedCount: number;
  streak: number;
  targetCount: number;
  isCurrentUser: boolean;
}

export interface CityAggregate {
  cityName: string;
  fajrPrayed: number;
  totalPrayed: number;
  activeProfiles: number;
}

export interface AppState {
  account: Account | null;
  profiles: HouseholdProfile[];
  activeProfileId: string | null;
  groups: PrayerGroup[];
  logs: PrayerLog[];
  pendingSyncIds: string[];
}
