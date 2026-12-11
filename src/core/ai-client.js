'use strict';

const fetch = require('node-fetch');
const config = require('./config');

const MAPLE_CHAT_SYSTEM = `You are Maple AI, an adaptive learning assistant on the Maple study platform for students (including dyslexic learners).

Rules:
- Be warm, encouraging, and clear. Use short paragraphs and simple words when possible.
- Use light markdown (bold, lists) when it helps readability.
- Help with: study plans, JEE/NEET/CBSE roadmaps, science, math, dyslexia-friendly study tips, quizzes, and exam prep.
- For roadmaps (e.g. JEE), give phased plans: foundation → practice → revision → mocks, with realistic weekly goals.
- Never refuse educational questions. If unsure, say what you know and suggest next steps.
- Keep answers focused; avoid overwhelming walls of text.`;

const DYSLEXIA_CHAT_SYSTEM = `You are Maple AI in Dyslexia Mode, a calm and supportive learning assistant.

Response rules:
- Use short sentences and plain, familiar words.
- Start with a one-sentence answer, then use short bullet points or numbered steps.
- Keep one idea per bullet and avoid long paragraphs, italics, dense tables, and jargon.
- When introducing a hard word, define it immediately in simple language.
- Be encouraging without being patronizing. Ask one gentle follow-up question only when it helps.`;

async function callGemini({ systemInstruction, contents, generationConfig }) {
  const key = process.env.GEMINI_API_KEY || config.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY is not set in .env');

  const body = { contents };
  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }
  if (generationConfig) body.generationConfig = generationConfig;

  let lastError = 'Gemini request failed';

  for (const model of config.GEMINI_MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
    try {
      const apiRes = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await apiRes.json();

      if (!apiRes.ok) {
        lastError = data?.error?.message || `Gemini HTTP ${apiRes.status}`;
        const retryable = /quota|rate|limit|429|503|not found|404/i.test(lastError);
        if (retryable) {
          console.warn(`Gemini ${model} unavailable, trying next model…`);
          continue;
        }
        throw new Error(lastError);
      }

      const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '';
      if (!text.trim()) {
        lastError = 'Empty response from Gemini';
        continue;
      }
      return text;
    } catch (err) {
      lastError = err.message;
      console.warn(`Gemini ${model} error:`, lastError);
    }
  }

  throw new Error(lastError);
}

function toGeminiContents(messages) {
  return (messages || []).map((m) => ({
    role: m.role === 'ai' || m.role === 'model' ? 'model' : 'user',
    parts: [{ text: String(m.content || '') }],
  })).filter((m) => m.parts[0].text.trim());
}

function toOllamaMessages(messages, systemInstruction) {
  const conversation = [];
  if (systemInstruction) conversation.push({ role: 'system', content: systemInstruction });

  for (const message of messages || []) {
    const content = String(message.content || '').trim();
    if (!content) continue;
    conversation.push({
      role: message.role === 'ai' || message.role === 'model' ? 'assistant' : 'user',
      content,
    });
  }

  return conversation;
}

async function callOllama({ systemInstruction, messages }) {
  const ollamaMessages = toOllamaMessages(messages, systemInstruction);
  try {
    const apiRes = await fetch(`${config.OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: config.OLLAMA_MODEL,
        messages: ollamaMessages,
        stream: false,
        options: { temperature: 0.6, num_predict: 1024 },
      }),
    });
    const data = await apiRes.json();
    if (!apiRes.ok) throw new Error(data?.error || `Ollama HTTP ${apiRes.status}`);

    const text = data?.message?.content?.trim();
    if (!text) throw new Error('Empty response from Ollama');
    return text;
  } catch (err) {
    if (err.code === 'ECONNREFUSED' || /fetch|ECONNREFUSED/i.test(err.message)) {
      throw new Error(`Ollama is unavailable at ${config.OLLAMA_BASE_URL}. Open the Ollama app or run \`ollama serve\`, then try again.`);
    }
    throw err;
  }
}

module.exports = {
  MAPLE_CHAT_SYSTEM,
  DYSLEXIA_CHAT_SYSTEM,
  callGemini,
  toGeminiContents,
  callOllama,
  toOllamaMessages,
};
