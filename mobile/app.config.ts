import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'BSFly IoT',
  slug: 'bsfly-iot',
  owner: 'themasshiro',
  version: process.env.APP_VERSION || '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'bsfly',
  userInterfaceStyle: 'automatic',
  android: {
    package: 'com.cpe.bsflyiot',
    ...(process.env.APP_BUILD ? { versionCode: Number(process.env.APP_BUILD) } : {}),
    adaptiveIcon: {
      backgroundColor: '#2e6b3a',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    output: 'single',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-font',
    'expo-notifications',
    'expo-dev-client',
    '@clerk/expo',
    ['expo-build-properties', { android: { usesCleartextTraffic: true } }],
    [
      'expo-splash-screen',
      {
        backgroundColor: '#eef1f2',
        image: './assets/images/splash-icon.png',
        imageWidth: 120,
        dark: { backgroundColor: '#121518', image: './assets/images/splash-icon.png' },
      },
    ],
  ],
  extra: {
    ...config.extra,
    eas: { projectId: '72d27db4-9137-4e61-a0d5-d2e6f34e858c' },
  },
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
});
