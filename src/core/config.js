'use strict';

require('dotenv').config();
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '../..');

module.exports = {
  ROOT_DIR,
  PORT: Number(process.env.PORT || 3005),
  GEMINI_MODELS: (process.env.GEMINI_MODEL
    ? [process.env.GEMINI_MODEL]
    : ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite']
  ).filter(Boolean),
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  OLLAMA_BASE_URL: (process.env.OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/$/, ''),
  OLLAMA_MODEL: process.env.OLLAMA_MODEL || 'qwen2.5:7b',
  REPLICATE_API_KEY: process.env.REPLICATE_API_KEY || '',
  YOUTUBE_API_KEY: process.env.YOUTUBE_API_KEY || '',
  CHAT_HISTORY_DIR: path.join(ROOT_DIR, 'data', 'chat-history'),
};
