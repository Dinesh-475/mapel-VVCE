'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const featuresDir = path.join(root, 'src/features');
const featureIds = fs.readdirSync(featuresDir, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name);

const violations = [];

for (const id of featureIds) {
  const dir = path.join(featuresDir, id);
  const configFile = path.join(dir, 'feature.config.js');
  if (fs.existsSync(configFile)) {
    const cfg = require(configFile);
    if (Array.isArray(cfg.dependencies) && cfg.dependencies.length > 0) {
      violations.push(`${id}/feature.config.js declares feature dependencies: ${cfg.dependencies.join(', ')}`);
    }
  }

  for (const file of walkJs(dir)) {
    const content = fs.readFileSync(file, 'utf8');
    // Check require() / import / @features references to OTHER features
    const relFile = path.relative(root, file);
    const matches = content.matchAll(/(?:require\(|from\s+|@features\/|#features\/)(['"])([^'"]+)\1|(@features\/[a-z0-9-]+)|(#features\/[a-z0-9-]+)/gi);
    for (const m of matches) {
      const target = (m[2] || m[3] || m[4] || '').trim();
      for (const other of featureIds) {
        if (other === id) continue;
        if (
          target.includes(`features/${other}`) ||
          target.includes(`@features/${other}`) ||
          target.includes(`#features/${other}`) ||
          target.includes(`../${other}/`)
        ) {
          violations.push(`${relFile} imports/references another feature (${other}): ${target}`);
        }
      }
    }
  }
}

if (violations.length) {
  console.error(`Boundary check failed (${violations.length} violation(s)):`);
  violations.forEach((v) => console.error(`- ${v}`));
  process.exitCode = 1;
} else {
  console.log(`Boundary check passed: ${featureIds.length} features checked; 0 cross-feature imports.`);
}

function walkJs(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walkJs(full);
    return entry.name.endsWith('.js') ? [full] : [];
  });
}
