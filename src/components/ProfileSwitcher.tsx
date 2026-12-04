import { useState } from 'react';
import { ChevronDown, Plus, UserCheck, Users, X } from 'lucide-react';
import type { HouseholdProfile } from '../types';
import { AVATAR_COLORS } from '../lib/store';

interface ProfileSwitcherProps {
  profiles: HouseholdProfile[];
  activeProfile: HouseholdProfile;
  onSelect: (profileId: string) => void;
  onAddProfile: (name: string, color: string) => void;
}

export function ProfileSwitcher({
  profiles,
  activeProfile,
  onSelect,
  onAddProfile,
}: ProfileSwitcherProps) {
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const color = AVATAR_COLORS[profiles.length % AVATAR_COLORS.length];
    onAddProfile(trimmed, color);
    setNewName('');
    setAdding(false);
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/90 px-3 py-1.5 text-sm font-medium text-slate-100 transition hover:border-emerald-500/40"
      >
        <span
          className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-slate-950"
          style={{ backgroundColor: activeProfile.avatarColor }}
        >
          {activeProfile.name.charAt(0).toUpperCase()}
        </span>
        <span className="max-w-[110px] truncate">{activeProfile.name}</span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 backdrop-blur-xs sm:items-center">
          <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-950 p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-emerald-400" />
                <h3 className="text-sm font-semibold text-white">
                  Household Profiles (Shared Phone)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-900 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              {profiles.map((p) => {
                const isSelected = p.id === activeProfile.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onSelect(p.id);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                      isSelected
                        ? 'border-emerald-500/50 bg-emerald-500/10 text-white'
                        : 'border-slate-800/80 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-slate-950"
                        style={{ backgroundColor: p.avatarColor }}
                      >
                        {p.name.charAt(0).toUpperCase()}
                      </span>
                      <div>
                        <p className="text-sm font-medium">{p.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {p.isPrimary ? 'Primary Account' : 'Family Profile'}
                        </p>
                      </div>
                    </div>
                    {isSelected && <UserCheck className="h-4 w-4 text-emerald-400" />}
                  </button>
                );
              })}
            </div>

            {adding ? (
              <form onSubmit={handleCreate} className="mt-4 space-y-2.5">
                <input
                  type="text"
                  autoFocus
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Name (e.g., Brother Zaid, Sister Amina)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 rounded-xl bg-emerald-500 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
                  >
                    Add Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdding(false)}
                    className="rounded-xl border border-slate-800 px-3 py-2 text-sm text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setAdding(true)}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-700 py-2.5 text-sm font-medium text-emerald-400 transition hover:border-emerald-500/50 hover:bg-emerald-500/5"
              >
                <Plus className="h-4 w-4" />
                Add Family Member (No Email Needed)
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
