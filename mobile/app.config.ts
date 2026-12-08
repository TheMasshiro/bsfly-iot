import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'BSFly IoT',
  slug: 'bsfly-iot',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'bsfly',
  userInterfaceStyle: 'automatic',
  android: {
    package: 'com.cpe.bsflyiot',
    adaptiveIcon: {
      backgroundColor: '#eef1f2',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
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
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
});
