'use strict';
const { getDb } = require('../src/core/db-client');
const db = getDb();
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map(r => r.name);
console.log(`Tables (${tables.length}):\n${tables.join('\n')}`);
