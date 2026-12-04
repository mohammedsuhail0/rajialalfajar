import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'in.rajialalfajar.app',
  appName: 'Rijal al-Fajr',
  webDir: 'dist',
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_fajr',
      iconColor: '#10b981',
      sound: 'adhan_alert.wav',
    },
  },
};

export default config;
