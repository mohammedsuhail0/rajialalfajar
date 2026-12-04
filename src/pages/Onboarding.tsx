import { useState } from 'react';
import { Compass, MapPin, MoonStar, Plus, Trash2 } from 'lucide-react';
import type { AsrSchool, CityPreset } from '../types';
import { INDIA_CITY_PRESETS } from '../lib/prayerTimes';

interface OnboardingProps {
  onComplete: (data: {
    name: string;
    email: string;
    city: CityPreset;
    asrSchool: AsrSchool;
    familyMembers: string[];
  }) => void;
}

export function Onboarding({ onComplete }: OnboardingProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [selectedCity, setSelectedCity] = useState<CityPreset>(INDIA_CITY_PRESETS[0]);
  const [asrSchool, setAsrSchool] = useState<AsrSchool>('hanafi');
  const [familyDraft, setFamilyDraft] = useState('');
  const [familyMembers, setFamilyMembers] = useState<string[]>([]);

  const handleAddFamily = () => {
    const trimmed = familyDraft.trim();
    if (!trimmed) return;
    setFamilyMembers((prev) => [...prev, trimmed]);
    setFamilyDraft('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    onComplete({
      name: name.trim(),
      email: email.trim(),
      city: selectedCity,
      asrSchool,
      familyMembers,
    });
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10">
          <MoonStar className="h-7 w-7 text-amber-400" />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-white">
          Rijal al-Fajr
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Personal Namaz tracker, household profiles &amp; community leaderboards.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5 shadow-xl"
      >
        <div>
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
            Your Name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Mohammed Suhail"
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
            Email ID
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-slate-400">
              <MapPin className="h-3 w-3 text-emerald-400" />
              Area / City
            </label>
            <select
              value={selectedCity.name}
              onChange={(e) => {
                const found = INDIA_CITY_PRESETS.find((c) => c.name === e.target.value);
                if (found) setSelectedCity(found);
              }}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
            >
              {INDIA_CITY_PRESETS.map((city) => (
                <option key={city.name} value={city.name}>
                  {city.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-slate-400">
              <Compass className="h-3 w-3 text-amber-400" />
              Asr School
            </label>
            <select
              value={asrSchool}
              onChange={(e) => setAsrSchool(e.target.value as AsrSchool)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
            >
              <option value="hanafi">Hanafi</option>
              <option value="standard">Standard (Shafi)</option>
            </select>
          </div>
        </div>

        <div className="border-t border-slate-800 pt-4">
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
            Household Profiles on This Phone (Optional)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={familyDraft}
              onChange={(e) => setFamilyDraft(e.target.value)}
              placeholder="Brother / Sister name"
              className="flex-1 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddFamily}
              className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-emerald-400 hover:bg-emerald-500/20"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {familyMembers.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {familyMembers.map((member, idx) => (
                <span
                  key={`${member}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs text-slate-200"
                >
                  {member}
                  <button
                    type="button"
                    onClick={() =>
                      setFamilyMembers((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="text-slate-400 hover:text-rose-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          className="mt-2 w-full rounded-xl bg-emerald-500 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
        >
          Start Tracking Namaz
        </button>
      </form>
    </div>
  );
}
