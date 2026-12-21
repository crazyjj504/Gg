import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.nexusutility.quest',
  appName: 'Nexus Utility',
  webDir: 'www',
  server: {
    url: 'https://id-preview--35713010-4ec3-49da-8a3d-8804f0cd5455.lovable.app',
    cleartext: false,
    androidScheme: 'https'
  },
  android: { allowMixedContent: false }
};

export default config;