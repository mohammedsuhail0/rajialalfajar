import { useState } from 'react';
import { Copy, Flame, Globe2, Plus, Trophy, UserPlus, Users } from 'lucide-react';
import type {
  Account,
  HouseholdProfile,
  PrayerGroup,
  PrayerLog,
  PrayerScope,
  TargetPeriod,
} from '../types';
import {
  computeGroupLeaderboard,
  formatLocalDate,
  getSeedCityLeaderboard,
} from '../lib/store';

interface GroupsProps {
  account: Account;
  profiles: HouseholdProfile[];
  activeProfile: HouseholdProfile;
  groups: PrayerGroup[];
  logs: PrayerLog[];
  onCreateGroup: (params: {
    name: string;
    targetPeriod: TargetPeriod;
    prayerScope: PrayerScope;
    targetCount: number;
  }) => void;
  onJoinGroup: (inviteCode: string) => boolean;
}

export function Groups({
  account,
  profiles,
  activeProfile,
  groups,
  logs,
  onCreateGroup,
  onJoinGroup,
}: GroupsProps) {
  const [tab, setTab] = useState<'groups' | 'cities'>('groups');
  const [showCreate, setShowCreate] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joinFeedback, setJoinFeedback] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [groupName, setGroupName] = useState('');
  const [targetPeriod, setTargetPeriod] = useState<TargetPeriod>('weekly');
  const [prayerScope, setPrayerScope] = useState<PrayerScope>('fajr_only');
  const [targetCount, setTargetCount] = useState(7);

  const myGroups = groups.filter((g) => g.memberIds.includes(activeProfile.id));

  const userFajrCount = logs.filter(
    (l) =>
      l.profileId === activeProfile.id &&
      l.status === 'prayed' &&
      l.prayerName === 'fajr' &&
      l.prayerDate >= formatLocalDate(new Date(Date.now() - 30 * 86400 * 1000))
  ).length;

  const cityBoard = getSeedCityLeaderboard(account.cityName, userFajrCount);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    onCreateGroup({
      name: groupName.trim(),
      targetPeriod,
      prayerScope,
      targetCount: Math.max(1, targetCount),
    });
    setGroupName('');
    setShowCreate(false);
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onJoinGroup(joinCode.trim().toUpperCase());
    setJoinFeedback(ok ? 'Joined group!' : 'Invite code not found.');
    if (ok) setJoinCode('');
    setTimeout(() => setJoinFeedback(null), 2500);
  };

  const copyCode = (id: string, code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Sub-tabs */}
      <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-1">
        <button
          type="button"
          onClick={() => setTab('groups')}
          className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition ${
            tab === 'groups'
              ? 'bg-emerald-500 text-slate-950'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          My Groups ({myGroups.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('cities')}
          className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition ${
            tab === 'cities'
              ? 'bg-emerald-500 text-slate-950'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Globe2 className="h-3.5 w-3.5" />
          City Board
        </button>
      </div>

      {tab === 'groups' ? (
        <>
          {/* Actions: Create or Join */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowCreate((v) => !v)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" />
              Create Group
            </button>
            <form onSubmit={handleJoin} className="flex flex-[1.4] gap-1.5">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="Invite code"
                maxLength={6}
                className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs uppercase text-white placeholder:normal-case placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-emerald-400 hover:border-emerald-500/50"
              >
                <UserPlus className="h-4 w-4" />
              </button>
            </form>
          </div>

          {joinFeedback && (
            <p className="text-center text-xs font-medium text-amber-400">
              {joinFeedback}
            </p>
          )}

          {showCreate && (
            <form
              onSubmit={handleCreate}
              className="space-y-3 rounded-2xl border border-emerald-500/30 bg-slate-900/80 p-4"
            >
              <h3 className="text-sm font-semibold text-white">New Namaz Group</h3>
              <input
                type="text"
                required
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Group name (e.g., Family, Masjid Noor)"
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none"
              />
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={targetPeriod}
                  onChange={(e) => {
                    const p = e.target.value as TargetPeriod;
                    setTargetPeriod(p);
                    setTargetCount(
                      p === 'weekly'
                        ? prayerScope === 'fajr_only'
                          ? 7
                          : 35
                        : p === 'monthly'
                        ? prayerScope === 'fajr_only'
                          ? 30
                          : 150
                        : 365
                    );
                  }}
                  className="rounded-xl border border-slate-800 bg-slate-950 px-2.5 py-2 text-xs text-white"
                >
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
                <select
                  value={prayerScope}
                  onChange={(e) => setPrayerScope(e.target.value as PrayerScope)}
                  className="rounded-xl border border-slate-800 bg-slate-950 px-2.5 py-2 text-xs text-white"
                >
                  <option value="fajr_only">Fajr Only</option>
                  <option value="all_5">All 5 Prayers</option>
                </select>
                <input
                  type="number"
                  min={1}
                  value={targetCount}
                  onChange={(e) => setTargetCount(Number(e.target.value))}
                  className="rounded-xl border border-slate-800 bg-slate-950 px-2.5 py-2 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                Create &amp; Auto-Sync
              </button>
            </form>
          )}

          {/* Group Leaderboards */}
          <div className="space-y-4">
            {myGroups.map((group) => {
              const board = computeGroupLeaderboard(
                group,
                profiles,
                logs,
                activeProfile.id
              );

              return (
                <div
                  key={group.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4"
                >
                  <div className="mb-3 flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Trophy className="h-4 w-4 text-amber-400" />
                        <h3 className="text-sm font-bold text-white">{group.name}</h3>
                      </div>
                      <p className="mt-0.5 text-[11px] uppercase tracking-wider text-slate-400">
                        {group.targetPeriod} •{' '}
                        {group.prayerScope === 'fajr_only' ? 'Fajr Only' : 'All 5'} •
                        Target {group.targetCount}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyCode(group.id, group.inviteCode)}
                      className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] font-mono-num text-slate-300 hover:border-emerald-500/40"
                    >
                      <Copy className="h-3 w-3 text-emerald-400" />
                      {copiedId === group.id ? 'Copied!' : group.inviteCode}
                    </button>
                  </div>

                  <div className="space-y-2">
                    {board.map((entry, idx) => {
                      const pct = Math.min(
                        100,
                        Math.round((entry.prayedCount / entry.targetCount) * 100)
                      );
                      return (
                        <div
                          key={entry.profileId}
                          className={`rounded-xl border px-3 py-2.5 ${
                            entry.isCurrentUser
                              ? 'border-emerald-500/40 bg-emerald-500/10'
                              : 'border-slate-800/80 bg-slate-950/60'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <span className="font-mono-num w-4 text-xs font-bold text-slate-400">
                                #{idx + 1}
                              </span>
                              <span
                                className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold text-slate-950"
                                style={{ backgroundColor: entry.avatarColor }}
                              >
                                {entry.name.charAt(0).toUpperCase()}
                              </span>
                              <span className="text-sm font-medium text-white">
                                {entry.name}
                              </span>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className="flex items-center gap-1 text-xs text-amber-400">
                                <Flame className="h-3.5 w-3.5" />
                                {entry.streak}d
                              </span>
                              <span className="font-mono-num text-xs font-bold text-emerald-400">
                                {entry.prayedCount}/{entry.targetCount}
                              </span>
                            </div>
                          </div>

                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full rounded-full bg-emerald-500 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
          <h3 className="text-sm font-bold text-white">
            Rijal al-Fajr — City Aggregate Board (30 Days)
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Community Fajr totals by city. Personal logs stay private.
          </p>

          <div className="mt-4 space-y-2.5">
            {cityBoard.map((city, idx) => (
              <div
                key={city.cityName}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-3 ${
                  city.cityName.toLowerCase() === account.cityName.toLowerCase()
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-slate-800 bg-slate-950/70'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono-num w-5 text-xs font-bold text-amber-400">
                    #{idx + 1}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">{city.cityName}</p>
                    <p className="text-[11px] text-slate-400">
                      {city.activeProfiles} active brothers/sisters
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-mono-num text-sm font-bold text-emerald-400">
                    {city.fajrPrayed.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-slate-500">Fajr logged</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
