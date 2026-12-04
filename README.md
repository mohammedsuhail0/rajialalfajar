# Rijal al-Fajr (`rajialalfajar.in`)

Personal Namaz tracker, shared-phone household profiles, and community group leaderboards — built as a **Web App (PWA)** and **Android APK (Capacitor)**.

## Features
- **Household Profiles (Shared Phone):** Add family members on one device with no extra emails required and switch profiles in one tap.
- **1-Tap Multi-Group Sync:** Logging a prayer updates every joined group (Family, Friends, Local Masjid) simultaneously.
- **Prayer Time Engine:** Automatic local timings via `adhan` with Hanafi / Standard Asr toggle.
- **30-Min Post-Namaz Check-In:** In-app prompt + Capacitor native Android local notifications (`[Yes, Prayed]` / `[No, Missed]`).
- **Offline-First Queue:** Logs prayers offline and syncs to Supabase when back online.
- **Instagram Story Card & City Board:** One-tap PNG streak card export and privacy-safe city aggregate leaderboard.

## Local Development
```bash
npm install
cp .env.example .env   # Add your Supabase URL & anon key (optional; works in local mode without it)
npm run dev
```

## Build Android APK (Capacitor)
```bash
npm run build
npx cap add android    # Run once
npx cap sync android
npx cap open android   # Opens Android Studio -> Build > Build APK(s)
```

## Supabase Setup
Run `supabase/migrations/001_initial_schema.sql` in your Supabase SQL Editor to create tables, RLS policies, and leaderboard RPCs.
