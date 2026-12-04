import { useEffect, useState } from 'react';
import { CalendarCheck2, CloudOff, MoonStar, Settings, Trophy, Wifi } from 'lucide-react';
import type {
  AppState,
  AsrSchool,
  CityPreset,
  PrayerGroup,
  PrayerName,
  PrayerScope,
  PrayerStatus,
  TargetPeriod,
} from './types';
import {
  AVATAR_COLORS,
  createInitialAccount,
  flushSyncQueue,
  generateInviteCode,
  loadState,
  saveState,
  upsertPrayerLog,
} from './lib/store';
import { getDailyPrayerSlots } from './lib/prayerTimes';
import {
  registerNativeNotificationActions,
  requestNotificationPermission,
  scheduleDailyPrayerNotifications,
} from './lib/notifications';
import { isSupabaseConfigured } from './lib/supabase';
import { Onboarding } from './pages/Onboarding';
import { Dashboard } from './pages/Dashboard';
import { Groups } from './pages/Groups';
import { ProfileSwitcher } from './components/ProfileSwitcher';

type NavTab = 'today' | 'groups' | 'settings';

export function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [tab, setTab] = useState<NavTab>('today');
  const [toast, setToast] = useState<string | null>(null);
  const [online, setOnline] = useState(() => navigator.onLine);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const onOnline = () => {
      setOnline(true);
      setState((prev) => {
        void flushSyncQueue(prev).then((next) => setState(next));
        return prev;
      });
    };
    const onOffline = () => setOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    void registerNativeNotificationActions((prayerName, status) => {
      handleLogPrayer(prayerName, status);
    });
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleOnboarding = (data: {
    name: string;
    email: string;
    city: CityPreset;
    asrSchool: AsrSchool;
    familyMembers: string[];
  }) => {
    const { account, primaryProfile, defaultGroup } = createInitialAccount({
      name: data.name,
      email: data.email,
      cityName: data.city.name,
      lat: data.city.lat,
      lng: data.city.lng,
      asrSchool: data.asrSchool,
    });

    const extraProfiles = data.familyMembers.map((memberName, idx) => ({
      id: crypto.randomUUID(),
      accountId: account.id,
      name: memberName,
      avatarColor: AVATAR_COLORS[(idx + 1) % AVATAR_COLORS.length],
      isPrimary: false,
    }));

    const allProfiles = [primaryProfile, ...extraProfiles];
    defaultGroup.memberIds = allProfiles.map((p) => p.id);

    setState({
      account,
      profiles: allProfiles,
      activeProfileId: primaryProfile.id,
      groups: [defaultGroup],
      logs: [],
      pendingSyncIds: [],
    });
  };

  const activeProfile =
    state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0];

  const handleLogPrayer = (prayerName: PrayerName, status: PrayerStatus) => {
    setState((prev) => {
      const targetId = prev.activeProfileId ?? prev.profiles[0]?.id;
      if (!targetId) return prev;
      const next = upsertPrayerLog(prev, targetId, prayerName, status);
      const count = next.groups.filter((g) => g.memberIds.includes(targetId)).length;
      showToast(
        status === 'prayed'
          ? `Logged ${prayerName.toUpperCase()} — updated ${count} ${
              count === 1 ? 'group' : 'groups'
            }`
          : `Marked ${prayerName.toUpperCase()} missed`
      );
      void flushSyncQueue(next).then((synced) => setState(synced));
      return next;
    });
  };

  const handleAddProfile = (name: string, color: string) => {
    if (!state.account) return;
    const newProfile = {
      id: crypto.randomUUID(),
      accountId: state.account.id,
      name,
      avatarColor: color,
      isPrimary: false,
    };
    setState((prev) => ({
      ...prev,
      profiles: [...prev.profiles, newProfile],
      activeProfileId: newProfile.id,
    }));
    showToast(`Switched to ${name}`);
  };

  const handleCreateGroup = (params: {
    name: string;
    targetPeriod: TargetPeriod;
    prayerScope: PrayerScope;
    targetCount: number;
  }) => {
    if (!activeProfile) return;
    const newGroup: PrayerGroup = {
      id: crypto.randomUUID(),
      name: params.name,
      inviteCode: generateInviteCode(),
      targetPeriod: params.targetPeriod,
      prayerScope: params.prayerScope,
      targetCount: params.targetCount,
      memberIds: [activeProfile.id],
      createdBy: activeProfile.id,
    };
    setState((prev) => ({ ...prev, groups: [newGroup, ...prev.groups] }));
    showToast(`Created "${params.name}"`);
  };

  const handleJoinGroup = (inviteCode: string): boolean => {
    if (!activeProfile) return false;
    const found = state.groups.find((g) => g.inviteCode === inviteCode);
    if (!found) return false;
    if (found.memberIds.includes(activeProfile.id)) return true;

    setState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) =>
        g.id === found.id
          ? { ...g, memberIds: [...g.memberIds, activeProfile.id] }
          : g
      ),
    }));
    return true;
  };

  const handleEnableNotifications = async () => {
    const granted = await requestNotificationPermission();
    setNotificationsEnabled(granted);
    if (granted && state.account) {
      const slots = getDailyPrayerSlots(
        state.account.lat,
        state.account.lng,
        state.account.asrSchool
      );
      const scheduled = await scheduleDailyPrayerNotifications(slots);
      showToast(`Scheduled ${scheduled} daily prayer alerts`);
    } else {
      showToast('Notification permission denied');
    }
  };

  if (!state.account || !activeProfile) {
    return <Onboarding onComplete={handleOnboarding} />;
  }

  return (
    <div className="mx-auto min-h-screen max-w-md bg-[#060c1a]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-[#060c1a]/90 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <MoonStar className="h-5 w-5 text-amber-400" />
          <span className="font-display text-lg font-bold text-white">
            Rijal al-Fajr
          </span>
        </div>

        <ProfileSwitcher
          profiles={state.profiles}
          activeProfile={activeProfile}
          onSelect={(id) => setState((prev) => ({ ...prev, activeProfileId: id }))}
          onAddProfile={handleAddProfile}
        />
      </header>

      {/* Main Content */}
      <main className="px-4 pt-4">
        {tab === 'today' && (
          <Dashboard
            account={state.account}
            activeProfile={activeProfile}
            groups={state.groups}
            logs={state.logs}
            onLogPrayer={handleLogPrayer}
            onEnableNotifications={handleEnableNotifications}
            notificationsEnabled={notificationsEnabled}
          />
        )}

        {tab === 'groups' && (
          <Groups
            account={state.account}
            profiles={state.profiles}
            activeProfile={activeProfile}
            groups={state.groups}
            logs={state.logs}
            onCreateGroup={handleCreateGroup}
            onJoinGroup={handleJoinGroup}
          />
        )}

        {tab === 'settings' && (
          <div className="space-y-4 pb-24">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
              <h3 className="text-sm font-bold text-white">Sync &amp; APK Status</h3>
              <div className="mt-3 space-y-2 text-xs text-slate-300">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-400">
                    {online ? (
                      <Wifi className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <CloudOff className="h-3.5 w-3.5 text-amber-400" />
                    )}
                    Network
                  </span>
                  <span>{online ? 'Online' : 'Offline (Queue Active)'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Pending Offline Logs</span>
                  <span className="font-mono-num font-bold text-amber-400">
                    {state.pendingSyncIds.length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Supabase Backend</span>
                  <span>
                    {isSupabaseConfigured ? 'Connected' : 'Local Mode (.env needed)'}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                localStorage.clear();
                window.location.reload();
              }}
              className="w-full rounded-xl border border-rose-500/40 bg-rose-500/10 py-2.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
            >
              Reset Local Demo Data
            </button>
          </div>
        )}
      </main>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-40 -translate-x-1/2 rounded-full border border-emerald-500/40 bg-slate-900 px-4 py-2 text-xs font-medium text-emerald-300 shadow-xl">
          {toast}
        </div>
      )}

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-1/2 z-30 flex w-full max-w-md -translate-x-1/2 border-t border-slate-800 bg-[#060c1a]/95 px-6 py-2.5 backdrop-blur-md">
        <button
          type="button"
          onClick={() => setTab('today')}
          className={`flex flex-1 flex-col items-center gap-1 text-[11px] font-medium ${
            tab === 'today' ? 'text-emerald-400' : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <CalendarCheck2 className="h-5 w-5" />
          Today
        </button>
        <button
          type="button"
          onClick={() => setTab('groups')}
          className={`flex flex-1 flex-col items-center gap-1 text-[11px] font-medium ${
            tab === 'groups' ? 'text-emerald-400' : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <Trophy className="h-5 w-5" />
          Groups
        </button>
        <button
          type="button"
          onClick={() => setTab('settings')}
          className={`flex flex-1 flex-col items-center gap-1 text-[11px] font-medium ${
            tab === 'settings'
              ? 'text-emerald-400'
              : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <Settings className="h-5 w-5" />
          Settings
        </button>
      </nav>
    </div>
  );
}

export default App;
