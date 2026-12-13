'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { getEnabledFeatures } = require('../src/registry');

const root = path.resolve(__dirname, '..');
const enabledFeatures = getEnabledFeatures();
const requiredPortalFeatures = ['screening', 'guardian-portal'];

// Collect all JS files under src/ and scripts/
const jsFiles = [
  path.join(root, 'server.js'),
  ...walk(path.join(root, 'src')).filter((f) => f.endsWith('.js') && !f.includes(`${path.sep}mediapipe${path.sep}`)),
  ...walk(path.join(root, 'scripts')).filter((f) => f.endsWith('.js')),
].filter((f) => fs.existsSync(f));

// Collect all HTML files under src/features/
const htmlFiles = walk(path.join(root, 'src/features')).filter((f) => f.endsWith('.html'));

// Build a lookup of all virtual URL paths served by Express (registry routes + staticMounts + core/shared aliases)
const virtualRoutes = new Set([
  '/',
  '/index.html',
  '/global-profile.js',
  '/maple-global-ui.js',
  '/maple-analytics.js',
  '/style.css',
]);
const virtualPrefixes = [
  { prefix: '/@core/', dir: path.join(root, 'src/core') },
  { prefix: '/@shared/', dir: path.join(root, 'src/shared') },
  { prefix: '/@app/', dir: path.join(root, 'src/app') },
  { prefix: '/shared/', dir: path.join(root, 'src/core') },
  { prefix: '/css/', dir: path.join(root, 'src/shared/styles') },
  { prefix: '/js/', dir: path.join(root, 'src/shared/ui') },
  { prefix: '/assets/', dir: path.join(root, 'src/shared/assets') },
];

for (const feature of enabledFeatures) {
  virtualPrefixes.push({ prefix: `/@features/${feature.id}/`, dir: feature.dir });
  for (const r of feature.routes || []) {
    virtualRoutes.add(r.path);
    for (const lp of r.legacyPaths || []) virtualRoutes.add(lp);
  }
  for (const m of feature.staticMounts || []) {
    const localPath = path.resolve(feature.dir, m.localDir);
    if (fs.existsSync(localPath) && fs.statSync(localPath).isFile()) {
      virtualRoutes.add(m.urlPath);
    } else {
      virtualPrefixes.push({ prefix: m.urlPath.endsWith('/') ? m.urlPath : `${m.urlPath}/`, dir: localPath });
    }
  }
}

const failures = [];

for (const id of requiredPortalFeatures) {
  const feature = enabledFeatures.find((item) => item.id === id);
  if (!feature) { failures.push(`Required feature is missing or disabled: ${id}`); continue; }
  for (const required of ['feature.config.js', 'README.md', 'api/routes.js']) {
    if (!fs.existsSync(path.join(feature.dir, required))) failures.push(`${id} is missing ${required}`);
  }
  const migrationDir = path.join(feature.dir, 'db/migrations');
  if (!fs.existsSync(migrationDir) || !fs.readdirSync(migrationDir).some((file) => file.endsWith('.sql') && !file.endsWith('.down.sql'))) {
    failures.push(`${id} is missing an up migration in db/migrations`);
  }
  for (const route of feature.routes || []) {
    if (!fs.existsSync(path.resolve(feature.dir, route.page))) failures.push(`${id} route ${route.path} points to missing page ${route.page}`);
  }
}

for (const file of jsFiles) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) failures.push(`${rel(file)}: ${result.stderr.trim() || result.stdout.trim()}`);
}

for (const file of htmlFiles) {
  const source = fs.readFileSync(file, 'utf8');
  const pattern = /\b(?:href|src)\s*=\s*(["'])(.*?)\1/gi;
  // Determine the virtual base directory for this HTML file
  const virtualBase = inferVirtualBase(file, enabledFeatures);
  for (const match of source.matchAll(pattern)) {
    const value = match[2].trim();
    if (!value || value.includes('${') || /^(?:#|https?:|\/\/|data:|mailto:|tel:|javascript:)/i.test(value)) continue;
    const pathname = decodeURIComponent(value.split(/[?#]/, 1)[0]);
    if (!pathname) continue;

    // Resolve relative to virtualBase or root
    const resolvedUrl = pathname.startsWith('/')
      ? path.posix.normalize(pathname)
      : path.posix.normalize(path.posix.join(virtualBase, pathname));

    if (virtualRoutes.has(resolvedUrl) || virtualRoutes.has(`${resolvedUrl}/`) || virtualRoutes.has(resolvedUrl.replace(/\/$/, ''))) {
      continue;
    }

    // Check virtual prefixes
    let found = false;
    for (const { prefix, dir } of virtualPrefixes) {
      if (resolvedUrl.startsWith(prefix)) {
        const sub = resolvedUrl.slice(prefix.length);
        let target = path.resolve(dir, sub);
        if (fs.existsSync(target) && fs.statSync(target).isDirectory()) target = path.join(target, 'index.html');
        if (fs.existsSync(target)) { found = true; break; }
      }
    }
    if (found) continue;

    // Also check direct relative path on disk (for intra-feature relative assets)
    let diskTarget = path.resolve(path.dirname(file), pathname);
    if (fs.existsSync(diskTarget) && fs.statSync(diskTarget).isDirectory()) diskTarget = path.join(diskTarget, 'index.html');
    if (fs.existsSync(diskTarget)) continue;

    failures.push(`${rel(file)} references missing ${value} (resolved ${resolvedUrl})`);
  }
}

// Run boundary check
const boundaryResult = spawnSync(process.execPath, [path.join(__dirname, 'check-boundaries.js')], { encoding: 'utf8' });
if (boundaryResult.status !== 0) {
  failures.push((boundaryResult.stderr || boundaryResult.stdout).trim());
}

if (failures.length) {
  console.error(`Build check failed (${failures.length} issue${failures.length === 1 ? '' : 's'}):`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  process.stdout.write(`Build check passed: ${jsFiles.length} JavaScript files parsed; ${htmlFiles.length} application pages checked; ${enabledFeatures.length} features verified.\n`);
}

function inferVirtualBase(file, features) {
  const relToFeatures = path.relative(path.join(root, 'src/features'), file).replaceAll(path.sep, '/');
  const [featureId, ...rest] = relToFeatures.split('/');
  const feature = features.find((f) => f.id === featureId);
  if (!feature) return '/';
  const inner = rest.join('/');
  for (const r of feature.routes || []) {
    if (r.page === inner) return r.baseHref || path.posix.dirname(r.path);
  }
  if (featureId === 'dyslexia-aide' && inner.startsWith('games-worlds/')) {
    return '/games/';
  }
  if (featureId === 'adhd-focus-buddy' && inner.startsWith('adhd/')) {
    return path.posix.dirname('/' + inner);
  }
  return '/';
}

function rel(file) {
  return path.relative(root, file).replaceAll(path.sep, '/');
}

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(file);
    return [file];
  });
}
