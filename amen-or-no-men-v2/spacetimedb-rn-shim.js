// Polyfill crypto.getRandomValues before spacetimedb loads
require('react-native-get-random-values');

// Re-export everything from spacetimedb's CJS build (Node.js compatible,
// no browser globals at module load time)
module.exports = require('./node_modules/spacetimedb/dist/index.cjs');
