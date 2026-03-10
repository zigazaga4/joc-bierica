const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// spacetimedb's package.json is patched by scripts/patch-spacetimedb.js
// (via postinstall) to add a "react-native" export condition that points
// to dist/index.cjs. Metro then picks that automatically.

module.exports = config;
