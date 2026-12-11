'use strict';

/**
 * Maple DB client — built on Node's built-in node:sqlite (Node ≥ 22.5).
 * Zero new npm dependencies.
 *
 * Usage:
 *   const { getDb, closeDb } = require('./db-client');
 *   const db = getDb();          // singleton, opens/creates data/maple.db
 *   db.exec('SELECT 1');
 */

const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');

const config = require('./config');

const DB_PATH = path.join(config.ROOT_DIR, 'data', 'maple.db');

let _db = null;

function getDb() {
  if (_db) return _db;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  _db = new DatabaseSync(DB_PATH);
  // Enable WAL mode for better concurrency and crash-safety
  _db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  return _db;
}

function closeDb() {
  if (_db) {
    try { _db.close(); } catch (_) {}
    _db = null;
  }
}

module.exports = { getDb, closeDb, DB_PATH };
