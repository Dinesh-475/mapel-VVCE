'use strict';

const fs = require('fs');
const path = require('path');
const express = require('express');

const FEATURES_DIR = path.resolve(__dirname, '../features');

function discoverFeatures() {
  if (!fs.existsSync(FEATURES_DIR)) return [];
  const entries = fs.readdirSync(FEATURES_DIR, { withFileTypes: true });
  const features = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const featureDir = path.join(FEATURES_DIR, entry.name);
    const configPath = path.join(featureDir, 'feature.config.js');
    if (!fs.existsSync(configPath)) continue;

    const manifest = require(configPath);
    if (!manifest || !manifest.id) {
      throw new Error(`Invalid feature manifest at ${configPath}: missing id`);
    }
    if (Array.isArray(manifest.dependencies) && manifest.dependencies.length > 0) {
      throw new Error(`Feature "${manifest.id}" declares disallowed feature dependencies: ${manifest.dependencies.join(', ')}`);
    }

    features.push({
      ...manifest,
      dir: featureDir,
      enabled: manifest.enabled !== false,
    });
  }

  return features.sort((a, b) => (a.order ?? 100) - (b.order ?? 100) || a.id.localeCompare(b.id));
}

function getEnabledFeatures() {
  return discoverFeatures().filter((f) => f.enabled);
}

function getClientManifest() {
  return getEnabledFeatures().map((f) => ({
    id: f.id,
    name: f.name,
    icon: f.icon,
    order: f.order ?? 100,
    navItem: f.navItem || null,
    topBarToggle: f.topBarToggle || null,
    routes: (f.routes || []).map((r) => ({ path: r.path, legacyPaths: r.legacyPaths || [] })),
  }));
}

function mountFeatureRoutes(app, server) {
  const enabled = getEnabledFeatures();

  for (const feature of enabled) {
    // Register pages and redirects before broad static mounts.
    for (const route of feature.routes || []) {
      const targetFile = path.resolve(feature.dir, route.page);
      const handler = (req, res, next) => {
        if (!route.baseHref) return res.sendFile(targetFile);
        fs.readFile(targetFile, 'utf8', (error, html) => {
          if (error) return next(error);
          const baseTag = `<base href="${route.baseHref}">`;
          const page = html.replace(/<head(\s[^>]*)?>/i, (head) => `${head}${baseTag}`);
          res.type('html').send(page);
        });
      };
      app.get(route.path, handler);
      for (const alias of route.legacyPaths || []) {
        app.get(alias, (req, res) => res.redirect(301, `${route.path}${req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : ''}`));
      }
    }

    // Serve feature assets after page aliases so legacy URLs can redirect.
    app.use(`/@features/${feature.id}`, express.static(feature.dir));
    for (const mount of feature.staticMounts || []) {
      const localPath = path.resolve(feature.dir, mount.localDir);
      if (fs.existsSync(localPath)) {
        app.use(mount.urlPath, express.static(localPath));
      }
    }

    // Mount backend API router if declared
    if (feature.apiRouter) {
      const routerPath = path.resolve(feature.dir, feature.apiRouter);
      if (fs.existsSync(routerPath)) {
        const apiModule = require(routerPath);
        if (typeof apiModule.registerRoutes === 'function') {
          apiModule.registerRoutes(app, server);
        } else if (feature.apiPrefix) {
          app.use(feature.apiPrefix, apiModule);
        }
      }
    }
  }

  return enabled;
}

module.exports = {
  FEATURES_DIR,
  discoverFeatures,
  getEnabledFeatures,
  getClientManifest,
  mountFeatureRoutes,
};
