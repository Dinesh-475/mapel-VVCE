'use strict';

const express = require('express');
const path = require('path');
const cors = require('cors');
const http = require('http');

const config = require('../core/config');
const { errorHandler } = require('../core/error-handler');
const { getClientManifest, mountFeatureRoutes } = require('../registry');
const { registerCoreRoutes } = require('../core/routes');

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json({ limit: '4mb' }));

// Path-alias static mounts for frontend (@core, @shared, @app, @features)
app.use('/@core', express.static(path.resolve(__dirname, '../core')));
app.use('/@shared', express.static(path.resolve(__dirname, '../shared')));
app.use('/@app', express.static(path.resolve(__dirname)));

// Backward-compatible static aliases for core/shared assets
app.use('/shared', express.static(path.resolve(__dirname, '../core')));
app.use('/css', express.static(path.resolve(__dirname, '../shared/styles')));
app.use('/js', express.static(path.resolve(__dirname, '../shared/ui')));
app.use('/assets', express.static(path.resolve(__dirname, '../shared/assets')));
app.get('/global-profile.js', (_req, res) => res.sendFile(path.resolve(__dirname, '../core/auth-profile.js')));
app.get('/maple-global-ui.js', (_req, res) => res.sendFile(path.resolve(__dirname, '../shared/ui/maple-global-ui.js')));
app.get('/maple-analytics.js', (_req, res) => res.sendFile(path.resolve(__dirname, '../shared/analytics/maple-analytics.js')));
app.get('/style.css', (_req, res) => res.sendFile(path.resolve(__dirname, '../shared/styles/style.css')));

// DyslexiaAide is the app's default and only learning mode.
app.get(['/', '/index.html'], (req, res) => res.redirect(302, req.query.login === '1' ? '/login' : '/home'));

// Registry discovery endpoint for client-side sidebar/topbar/router
app.get('/api/registry', (req, res) => {
  res.json({ features: getClientManifest() });
});

// Core health/status endpoint
app.get('/status', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Maple server running',
    gemini: !!process.env.GEMINI_API_KEY,
    ollama: config.OLLAMA_BASE_URL,
    ollamaModel: config.OLLAMA_MODEL,
    youtube: !!process.env.YOUTUBE_API_KEY,
  });
});

registerCoreRoutes(app);

// Mount all enabled features from src/features/*/feature.config.js
const enabledFeatures = mountFeatureRoutes(app, server);

app.use(errorHandler);

function start() {
  return server.listen(config.PORT, '0.0.0.0', () => {
    console.log(`Maple server running at http://localhost:${config.PORT} (${enabledFeatures.length} features enabled)`);
  });
}

if (require.main === module) {
  start();
}

module.exports = { app, server, start };
