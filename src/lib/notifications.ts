import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { DailyPrayerSlot } from './prayerTimes';
import type { PrayerName, PrayerStatus } from '../types';

export const ACTION_TYPE_ID = 'NAMAZ_CHECKIN';

export async function requestNotificationPermission(): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    const res = await LocalNotifications.requestPermissions();
    return res.display === 'granted';
  }
  if ('Notification' in window) {
    const perm = await Notification.requestPermission();
    return perm === 'granted';
  }
  return false;
}

export async function registerNativeNotificationActions(
  onAction: (prayerName: PrayerName, status: PrayerStatus) => void
): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  await LocalNotifications.registerActionTypes({
    types: [
      {
        id: ACTION_TYPE_ID,
        actions: [
          { id: 'yes', title: 'Yes, Prayed' },
          { id: 'no', title: 'No, Missed' },
        ],
      },
    ],
  });

  await LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
    const prayerName = event.notification.extra?.prayerName as PrayerName | undefined;
    if (!prayerName) return;
    if (event.actionId === 'yes') onAction(prayerName, 'prayed');
    if (event.actionId === 'no') onAction(prayerName, 'missed');
  });
}

export async function scheduleDailyPrayerNotifications(
  slots: DailyPrayerSlot[]
): Promise<number> {
  const now = Date.now();
  const futureSlots = slots.filter((s) => s.checkInTime.getTime() > now);

  if (Capacitor.isNativePlatform()) {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({ notifications: pending.notifications });
    }

    const notifications = futureSlots.flatMap((slot, idx) => {
      const preTime = new Date(slot.time.getTime() - 10 * 60 * 1000);
      const list = [];

      if (preTime.getTime() > now) {
        list.push({
          id: 100 + idx * 2,
          title: `${slot.label} in 10 minutes`,
          body: 'Prepare for Namaz — Rijal al-Fajr',
          schedule: { at: preTime, allowWhileIdle: true },
        });
      }

      list.push({
        id: 101 + idx * 2,
        title: `Did you pray ${slot.label}?`,
        body: 'Tap Yes to update all your groups automatically.',
        actionTypeId: ACTION_TYPE_ID,
        extra: { prayerName: slot.name },
        schedule: { at: slot.checkInTime, allowWhileIdle: true },
      });

      return list;
    });

    if (notifications.length > 0) {
      await LocalNotifications.schedule({ notifications });
    }
    return notifications.length;
  }

  return futureSlots.length;
}
