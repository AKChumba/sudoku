import type { ExpoConfig } from 'expo/config';

import pkg from './package.json';

// Google's public sample app ID. Safe for development; earns nothing.
const TEST_APP_ID = 'ca-app-pub-3940256099942544~3347511713';

const env = process.env;
const adUnits = {
  banner: env.ADMOB_BANNER_ID,
  interstitial: env.ADMOB_INTERSTITIAL_ID,
  rewarded: env.ADMOB_REWARDED_ID,
};
const appId = env.ADMOB_APP_ID || TEST_APP_ID;

// Set APP_ENV=production for store builds: it refuses to build with missing or test IDs.
if (env.APP_ENV === 'production') {
  const values = { ADMOB_APP_ID: env.ADMOB_APP_ID, ...adUnits };
  const bad = Object.entries(values).filter(([, v]) => !v || v.includes('3940256099942544'));
  if (bad.length) {
    throw new Error(`Production build needs real AdMob IDs. Missing or test: ${bad.map(([k]) => k).join(', ')}`);
  }
}

const config: ExpoConfig = {
  name: 'Sudoku',
  slug: 'sudoku',
  owner: 'alvankc',
  scheme: 'kitochasudoku',
  version: pkg.version,
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  platforms: ['android'],
  icon: './assets/images/icon.png',
  android: {
    package: 'com.kitochagames.sudoku',
    // Increase for every upload to Google Play.
    versionCode: Number(env.ANDROID_VERSION_CODE || 1),
    adaptiveIcon: {
      foregroundImage: './assets/images/adaptive-foreground.png',
      monochromeImage: './assets/images/adaptive-monochrome.png',
      backgroundColor: '#4A90E2',
    },
    permissions: ['android.permission.VIBRATE'],
    blockedPermissions: [
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.RECORD_AUDIO',
      'android.permission.MODIFY_AUDIO_SETTINGS',
      'android.permission.FOREGROUND_SERVICE',
      'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
    ],
  },
  plugins: [
    'expo-router',
    'expo-localization',
    'expo-font',
    'expo-iap',
    [
      'expo-splash-screen',
      {
        image: './assets/images/splash.png',
        imageWidth: 220,
        backgroundColor: '#FFFFFF',
      },
    ],
    ['expo-audio', { microphonePermission: false, recordAudioAndroid: false }],
    [
      'expo-build-properties',
      {
        android: {
          targetSdkVersion: 36,
          enableMinifyInReleaseBuilds: true,
          enableShrinkResourcesInReleaseBuilds: true,
          extraProguardRules: [
            '-keep class com.google.android.gms.internal.consent_sdk.** { *; }',
            // R8 otherwise strips the constructor Room creates reflectively; WorkManager
            // (used by the ads SDK) then crashes the app on launch.
            '-keep class * extends androidx.room.RoomDatabase { <init>(); }',
          ].join('\n'),
        },
      },
    ],
    ['react-native-google-mobile-ads', { androidAppId: appId, delayAppMeasurementInit: true }],
    './plugins/withReleaseSigning',
  ],
  extra: {
    eas: { projectId: '855668fa-4f80-4991-8014-1b792165190a' },
    adUnits,
    privacyPolicyUrl: env.PRIVACY_POLICY_URL || '',
    termsUrl: env.TERMS_URL || '',
  },
};

export default config;
