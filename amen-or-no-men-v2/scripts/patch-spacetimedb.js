/**
 * Adds a "react-native" export condition to spacetimedb so Metro
 * picks the CJS build instead of the browser build.
 */
const fs = require('fs');
const path = require('path');

const pkgPath = path.resolve(__dirname, '../node_modules/spacetimedb/package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

const entry = pkg.exports?.['.'];
if (entry && !entry['react-native']) {
  entry['react-native'] = './dist/index.cjs';
  // Insert react-native before browser so Metro finds it first
  const ordered = { 'react-native': entry['react-native'] };
  for (const [k, v] of Object.entries(entry)) {
    if (k !== 'react-native') ordered[k] = v;
  }
  pkg.exports['.'] = ordered;
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2));
  console.log('✓ Patched spacetimedb: added react-native export condition');
} else {
  console.log('✓ spacetimedb already patched');
}
