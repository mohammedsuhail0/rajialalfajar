import { useEffect, useState } from 'react';
import { Bell, Check, Flame, Share2, Sparkles, X } from 'lucide-react';
import type {
  Account,
  HouseholdProfile,
  PrayerGroup,
  PrayerLog,
  PrayerName,
  PrayerStatus,
} from '../types';
import {
  formatCountdown,
  formatTimeShort,
  getDailyPrayerSlots,
  getNextPrayer,
  getPendingCheckInPrayer,
} from '../lib/prayerTimes';
import { computeStreak, formatLocalDate } from '../lib/store';
import { StreakShareModal } from '../components/StreakShareModal';

interface DashboardProps {
  account: Account;
  activeProfile: HouseholdProfile;
  groups: PrayerGroup[];
  logs: PrayerLog[];
  onLogPrayer: (prayerName: PrayerName, status: PrayerStatus) => void;
  onEnableNotifications: () => void;
  notificationsEnabled: boolean;
}

export function Dashboard({
  account,
  activeProfile,
  groups,
  logs,
  onLogPrayer,
  onEnableNotifications,
  notificationsEnabled,
}: DashboardProps) {
  const [now, setNow] = useState(() => new Date());
  const [showShare, setShowShare] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const todayStr = formatLocalDate(now);
  const slots = getDailyPrayerSlots(account.lat, account.lng, account.asrSchool, now);
  const nextPrayer = getNextPrayer(slots, now);

  const todayLogs = new Map<PrayerName, PrayerStatus>();
  for (const log of logs) {
    if (log.profileId === activeProfile.id && log.prayerDate === todayStr) {
      todayLogs.set(log.prayerName, log.status);
    }
  }

  const loggedSet = new Set<PrayerName>(todayLogs.keys());
  const pendingCheckIn = getPendingCheckInPrayer(slots, loggedSet, now);

  const fajrStreak = computeStreak(logs, activeProfile.id, 'fajr_only', now);
  const all5Streak = computeStreak(logs, activeProfile.id, 'all_5', now);
  const prayedTodayCount = Array.from(todayLogs.values()).filter(
    (s) => s === 'prayed'
  ).length;

  const memberGroupsCount = groups.filter((g) =>
    g.memberIds.includes(activeProfile.id)
  ).length;

  return (
    <div className="space-y-4 pb-24">
      {/* Hero Next Prayer Card */}
      <div className="relative overflow-hidden rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-emerald-950/70 via-slate-900 to-slate-950 p-5 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-400">
              {account.cityName} • {account.asrSchool === 'hanafi' ? 'Hanafi' : 'Standard'}
            </p>
            {nextPrayer ? (
              <>
                <h2 className="mt-1 font-display text-2xl font-bold text-white">
                  {nextPrayer.slot.label}{' '}
                  <span className="text-base font-normal text-slate-400">
                    at {formatTimeShort(nextPrayer.slot.time)}
                  </span>
                </h2>
                <p className="font-mono-num mt-2 text-3xl font-bold text-amber-400">
                  {formatCountdown(nextPrayer.diffMs)}
                </p>
              </>
            ) : (
              <>
                <h2 className="mt-1 font-display text-2xl font-bold text-white">
                  All 5 Prayers Passed
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Rest well for tomorrow&apos;s Fajr.
                </p>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onEnableNotifications}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
              notificationsEnabled
                ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            {notificationsEnabled ? 'Alerts On' : 'Enable Alerts'}
          </button>
        </div>

        {/* Streak + Share strip */}
        <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-amber-400" />
              <span className="font-mono-num text-sm font-bold text-white">
                {fajrStreak}d
              </span>
              <span className="text-xs text-slate-400">Fajr Streak</span>
            </div>
            <div className="text-xs text-slate-400">
              <span className="font-mono-num font-bold text-emerald-400">
                {all5Streak}d
              </span>{' '}
              All-5
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowShare(true)}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/90 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-amber-400/50 hover:text-amber-300"
          >
            <Share2 className="h-3.5 w-3.5" />
            Story Card
          </button>
        </div>
      </div>

      {/* 30-Minute Post-Namaz Pop-Up Banner */}
      {pendingCheckIn && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 shadow-lg">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
                <Sparkles className="h-3.5 w-3.5" />
                30-Min Check-In
              </div>
              <p className="mt-0.5 text-sm font-semibold text-white">
                Did you pray {pendingCheckIn.label}?
              </p>
              <p className="text-xs text-slate-400">
                Updates {memberGroupsCount}{' '}
                {memberGroupsCount === 1 ? 'group' : 'groups'} automatically.
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => onLogPrayer(pendingCheckIn.name, 'prayed')}
                className="flex items-center gap-1 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
              >
                <Check className="h-3.5 w-3.5" />
                YES
              </button>
              <button
                type="button"
                onClick={() => onLogPrayer(pendingCheckIn.name, 'missed')}
                className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-slate-300 transition hover:border-rose-500/50 hover:text-rose-300"
              >
                <X className="h-3.5 w-3.5" />
                NO
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Today's 5 Prayers List */}
      <div className="rounded-2xl border border-slate-800/90 bg-slate-900/50 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">
            Today&apos;s Prayers ({prayedTodayCount}/5)
          </h3>
          <span className="text-xs text-slate-400">
            1 tap updates {memberGroupsCount}{' '}
            {memberGroupsCount === 1 ? 'group' : 'groups'}
          </span>
        </div>

        <div className="space-y-2.5">
          {slots.map((slot) => {
            const status = todayLogs.get(slot.name);
            const isPrayed = status === 'prayed';
            const isMissed = status === 'missed';

            return (
              <div
                key={slot.name}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-3 transition ${
                  isPrayed
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : isMissed
                    ? 'border-rose-500/30 bg-rose-500/5'
                    : 'border-slate-800 bg-slate-950/70'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white">
                      {slot.label}
                    </span>
                    <span className="text-xs text-slate-500">{slot.arabicLabel}</span>
                  </div>
                  <p className="font-mono-num text-xs text-slate-400">
                    {formatTimeShort(slot.time)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onLogPrayer(slot.name, 'prayed')}
                    aria-label={`Mark ${slot.label} prayed`}
                    className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      isPrayed
                        ? 'bg-emerald-500 text-slate-950'
                        : 'border border-slate-700 bg-slate-900 text-slate-300 hover:border-emerald-500/50 hover:text-emerald-300'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => onLogPrayer(slot.name, 'missed')}
                    aria-label={`Mark ${slot.label} missed`}
                    className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      isMissed
                        ? 'bg-rose-500/80 text-white'
                        : 'border border-slate-800 bg-slate-900 text-slate-400 hover:border-rose-500/40 hover:text-rose-300'
                    }`}
                  >
                    <X className="h-3.5 w-3.5" />
                    No
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {showShare && (
        <StreakShareModal
          profileName={activeProfile.name}
          cityName={account.cityName}
          fajrStreak={fajrStreak}
          todayCount={prayedTodayCount}
          onClose={() => setShowShare(false)}
        />
      )}
    </div>
  );
}
