'use strict';

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const config = require('./config');

const CHAT_CLIENT_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getChatHistoryPath(clientId) {
  if (!CHAT_CLIENT_ID_PATTERN.test(clientId)) return null;
  return path.join(config.CHAT_HISTORY_DIR, `${clientId}.json`);
}

function normalizeChatHistory(history) {
  if (!Array.isArray(history) || history.length > 400) return null;
  const normalized = [];
  for (const message of history) {
    if (!message || !['user', 'ai'].includes(message.role) || typeof message.content !== 'string' || message.content.length > 1000000) {
      return null;
    }
    normalized.push({ role: message.role, content: message.content });
  }
  return normalized;
}

async function readChatHistory(filePath) {
  const stored = await fs.promises.readFile(filePath, 'utf8').then(JSON.parse);
  const history = normalizeChatHistory(stored.history);
  if (!history) throw new Error('Stored chat history has an invalid format');
  return history;
}

async function writeChatHistory(filePath, history) {
  await fs.promises.mkdir(config.CHAT_HISTORY_DIR, { recursive: true });
  const temporaryPath = `${filePath}.${process.pid}.${crypto.randomUUID()}.tmp`;
  try {
    await fs.promises.writeFile(temporaryPath, JSON.stringify({ history, updatedAt: new Date().toISOString() }), 'utf8');
    await fs.promises.rename(temporaryPath, filePath);
  } catch (error) {
    await fs.promises.rm(temporaryPath, { force: true }).catch(() => {});
    throw error;
  }
}

module.exports = {
  CHAT_CLIENT_ID_PATTERN,
  getChatHistoryPath,
  normalizeChatHistory,
  readChatHistory,
  writeChatHistory,
};
