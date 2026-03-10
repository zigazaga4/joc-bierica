const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// spacetimedb ships a "browser" export condition that accesses `window` at
// module load time. When Metro picks that up in a React Native context, it
// crashes before RN finishes initialising (you see "PlatformConstants not found").
// Removing "browser" from the condition list makes Metro fall through to the
// plain CJS build, which works fine in React Native.
config.resolver.unstable_enablePackageExports = false;

module.exports = config;
