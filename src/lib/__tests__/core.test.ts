import { describe, expect, it } from 'vitest';
import type { AppState } from '../../types';
import { getDailyPrayerSlots } from '../prayerTimes';
import {
  computeGroupLeaderboard,
  computeStreak,
  createInitialAccount,
  DEFAULT_STATE,
  formatLocalDate,
  generateInviteCode,
  upsertPrayerLog,
} from '../store';

describe('Prayer Times Engine', () => {
  it('computes 5 daily prayer slots for Delhi with 30-min check-in offset', () => {
    const date = new Date('2026-12-05T06:00:00+05:30');
    const hanafi = getDailyPrayerSlots(28.6139, 77.209, 'hanafi', date);
    const standard = getDailyPrayerSlots(28.6139, 77.209, 'standard', date);

    expect(hanafi).toHaveLength(5);
    expect(hanafi.map((s) => s.name)).toEqual([
      'fajr',
      'dhuhr',
      'asr',
      'maghrib',
      'isha',
    ]);

    // 30 minutes check-in offset
    expect(hanafi[0].checkInTime.getTime() - hanafi[0].time.getTime()).toBe(
      30 * 60 * 1000
    );

    // Hanafi Asr is later than Standard Asr
    const hanafiAsr = hanafi.find((s) => s.name === 'asr')!.time.getTime();
    const standardAsr = standard.find((s) => s.name === 'asr')!.time.getTime();
    expect(hanafiAsr).toBeGreaterThan(standardAsr);
  });
});

describe('Multi-Group Auto-Sync & Streaks', () => {
  it('updates all joined groups simultaneously from one prayer log', () => {
    const { account, primaryProfile, defaultGroup } = createInitialAccount({
      name: 'Suhail',
      email: 'suhail@example.com',
      cityName: 'Delhi',
      lat: 28.6139,
      lng: 77.209,
      asrSchool: 'hanafi',
    });

    const secondGroup = {
      ...defaultGroup,
      id: 'group-2',
      name: 'Family Fajr',
      inviteCode: generateInviteCode(),
    };

    let state: AppState = {
      ...DEFAULT_STATE,
      account,
      profiles: [primaryProfile],
      activeProfileId: primaryProfile.id,
      groups: [defaultGroup, secondGroup],
    };

    state = upsertPrayerLog(state, primaryProfile.id, 'fajr', 'prayed');

    const board1 = computeGroupLeaderboard(
      defaultGroup,
      state.profiles,
      state.logs,
      primaryProfile.id
    );
    const board2 = computeGroupLeaderboard(
      secondGroup,
      state.profiles,
      state.logs,
      primaryProfile.id
    );

    expect(board1[0].prayedCount).toBe(1);
    expect(board2[0].prayedCount).toBe(1);
    expect(state.pendingSyncIds).toHaveLength(1);
  });

  it('computes consecutive Fajr streak correctly', () => {
    const today = new Date('2026-12-05T07:00:00');
    const y1 = new Date('2026-12-04T07:00:00');
    const y2 = new Date('2026-12-03T07:00:00');

    let state = { ...DEFAULT_STATE };
    state = upsertPrayerLog(state, 'p1', 'fajr', 'prayed', formatLocalDate(today));
    state = upsertPrayerLog(state, 'p1', 'fajr', 'prayed', formatLocalDate(y1));
    state = upsertPrayerLog(state, 'p1', 'fajr', 'prayed', formatLocalDate(y2));

    expect(computeStreak(state.logs, 'p1', 'fajr_only', today)).toBe(3);
  });
});
