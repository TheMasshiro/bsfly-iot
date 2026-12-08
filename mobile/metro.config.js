const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  buffer: require.resolve('buffer/'),
};

if (process.env.EXPO_PUBLIC_DEMO === '1') {
  const demoModules = {
    '@clerk/expo': path.join(__dirname, 'src/demo/clerk.tsx'),
    '@clerk/expo/experimental': path.join(__dirname, 'src/demo/clerk.tsx'),
    mqtt: path.join(__dirname, 'src/demo/mqtt.ts'),
  };
  const upstream = config.resolver.resolveRequest;
  config.resolver.resolveRequest = (context, moduleName, platform) => {
    if (demoModules[moduleName]) {
      return { type: 'sourceFile', filePath: demoModules[moduleName] };
    }
    return upstream
      ? upstream(context, moduleName, platform)
      : context.resolveRequest(context, moduleName, platform);
  };
}

module.exports = config;
