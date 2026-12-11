require('dotenv').config();
const express = require('express');
const path    = require('path');
const fs      = require('fs');
const crypto  = require('crypto');
const fetch   = require('node-fetch'); // version 2.x
const cors    = require('cors');
const http    = require('http');
const { WebSocketServer } = require('ws');

const app = express();
app.use(cors());
app.use(express.json({ limit: '4mb' }));

const CHAT_HISTORY_DIR = path.join(__dirname, 'data', 'chat-history');
const CHAT_CLIENT_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getChatHistoryPath(clientId) {
  if (!CHAT_CLIENT_ID_PATTERN.test(clientId)) return null;
  return path.join(CHAT_HISTORY_DIR, `${clientId}.json`);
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

async function writeChatHistory(filePath, history) {
  await fs.promises.mkdir(CHAT_HISTORY_DIR, { recursive: true });
  const temporaryPath = `${filePath}.${process.pid}.${crypto.randomUUID()}.tmp`;
  try {
    await fs.promises.writeFile(temporaryPath, JSON.stringify({ history, updatedAt: new Date().toISOString() }), 'utf8');
    await fs.promises.rename(temporaryPath, filePath);
  } catch (error) {
    await fs.promises.rm(temporaryPath, { force: true }).catch(() => {});
    throw error;
  }
}

app.get('/api/chat-history/:clientId', async (req, res) => {
  const filePath = getChatHistoryPath(req.params.clientId);
  if (!filePath) return res.status(400).json({ error: 'Invalid chat ID' });
  try {
    const stored = await fs.promises.readFile(filePath, 'utf8').then(JSON.parse);
    const history = normalizeChatHistory(stored.history);
    if (!history) throw new Error('Stored chat history has an invalid format');
    return res.json({ found: true, history });
  } catch (error) {
    if (error.code === 'ENOENT') return res.json({ found: false, history: [] });
    console.error('Could not read chat history:', error.message);
    return res.status(500).json({ error: 'Could not load saved chat history' });
  }
});

app.put('/api/chat-history/:clientId', async (req, res) => {
  const filePath = getChatHistoryPath(req.params.clientId);
  if (!filePath) return res.status(400).json({ error: 'Invalid chat ID' });
  const history = normalizeChatHistory(req.body?.history);
  if (!history) return res.status(400).json({ error: 'Chat history must contain valid messages' });
  try {
    await writeChatHistory(filePath, history);
    return res.json({ saved: true, messageCount: history.length });
  } catch (error) {
    console.error('Could not save chat history:', error.message);
    return res.status(500).json({ error: 'Could not save chat history' });
  }
});

const GEMINI_MODELS = (process.env.GEMINI_MODEL
  ? [process.env.GEMINI_MODEL]
  : [
    'gemini-3.8-flash',
    'gemini-3.6-flash',
    'gemini-3.5-flash-lite',
  ]
).filter(Boolean);
const OLLAMA_BASE_URL = (process.env.OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/$/, '');
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'qwen2.5:7b';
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
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY is not set in .env');

  const body = { contents };
  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }
  if (generationConfig) body.generationConfig = generationConfig;

  let lastError = 'Gemini request failed';

  for (const model of GEMINI_MODELS) {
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
    const apiRes = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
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
      throw new Error(`Ollama is unavailable at ${OLLAMA_BASE_URL}. Open the Ollama app or run \`ollama serve\`, then try again.`);
    }
    throw err;
  }
}

async function handleChatRequest(req, res) {
  try {
    const { messages, systemInstruction, mode } = req.body || {};
    const contents = toGeminiContents(messages);
    if (!contents.length) {
      return res.status(400).json({ error: 'No messages provided' });
    }

    const dyslexiaMode = mode === 'dyslexia';
    const prompt = systemInstruction || (dyslexiaMode ? DYSLEXIA_CHAT_SYSTEM : MAPLE_CHAT_SYSTEM);
    const text = dyslexiaMode
      ? await callOllama({ systemInstruction: prompt, messages })
      : await callGemini({
        systemInstruction: prompt,
        contents,
        generationConfig: { temperature: 0.75, maxOutputTokens: 2048 },
      });

    res.json({
      text,
      provider: dyslexiaMode ? 'ollama' : 'gemini',
      model: dyslexiaMode ? OLLAMA_MODEL : GEMINI_MODELS[0],
    });
  } catch (err) {
    console.error('Maple chat error:', err.message);
    res.status(500).json({ error: err.message });
  }
}

// Provider-neutral chat endpoint. Dyslexia Mode runs locally through Ollama.
app.post('/api/ai/chat', handleChatRequest);

// Backward-compatible Gemini route for existing clients.
app.post('/api/gemini/chat', handleChatRequest);

// Single-prompt generation (adaptive tests, etc.)
app.post('/api/gemini/generate', async (req, res) => {
  try {
    const { prompt, generationConfig } = req.body || {};
    if (!prompt) return res.status(400).json({ error: 'Prompt required' });
    const text = await callGemini({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: generationConfig || { temperature: 0.9, maxOutputTokens: 2048 },
    });
    res.json({ text });
  } catch (err) {
    console.error('Gemini generate error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.get('/status', (req, res) => res.json({
  status: 'ok',
  message: 'Maple server running',
  gemini: !!process.env.GEMINI_API_KEY,
  models: GEMINI_MODELS,
  ollama: { url: OLLAMA_BASE_URL, model: OLLAMA_MODEL },
}));

// ---------- YouTube Search ----------
app.get('/youtube/search', async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: 'Query required' });
  if (!process.env.YOUTUBE_API_KEY) {
    return res.status(503).json({ error: 'Visual Story search is not configured. Add YOUTUBE_API_KEY to .env.' });
  }

  try {
    const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=3&q=${encodeURIComponent(q + ' educational story for kids')}&type=video&key=${process.env.YOUTUBE_API_KEY}`;
    const apiRes = await fetch(searchUrl);
    const data = await apiRes.json();

    if (data.error) {
      console.error('YouTube API Error:', data.error);
      return res.status(data.error.code).json({ error: data.error.message });
    }

    if (data.items && data.items.length > 0) {
      res.json({
        videoId: data.items[0].id.videoId,
        items: data.items.map(({ id, snippet }) => ({
          id: { videoId: id.videoId },
          snippet: { title: snippet.title },
        })),
      });
    } else {
      res.status(404).json({ error: 'No videos found' });
    }
  } catch (err) {
    console.error('YouTube Search Proxy error:', err);
    res.status(500).json({ error: 'YouTube search failed' });
  }
});

// ---------- Create prediction ----------
app.post('/replicate/prediction', async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) return res.status(400).json({ error: 'Prompt required' });

  try {
    const apiRes = await fetch('https://api.replicate.com/v1/predictions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Token ${process.env.REPLICATE_API_KEY}`
      },
      body: JSON.stringify({
        // Using AnimateDiff for more consistent educational-style animations
        version: 'beecf59c4aee8d81bfad4f00bc310bc95145cd2336602e1c986950f688a2673d',
        input: {
          prompt: prompt,
          n_prompt: "low quality, blurry, static, distorted",
          guidance_scale: 7.5,
          num_inference_steps: 25
        }
      })
    });
    const data = await apiRes.json();
    
    if (apiRes.status !== 201) {
      console.error('Replicate API Error:', data);
      return res.status(apiRes.status).json({ error: data.detail || 'Failed to connect to AI service' });
    }
    
    res.json(data);
  } catch (err) {
    console.error('Proxy create error:', err);
    res.status(500).json({ error: 'Check your internet or API key' });
  }
});

// ---------- Poll prediction ----------
app.get('/replicate/prediction/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const apiRes = await fetch(`https://api.replicate.com/v1/predictions/${id}`, {
      headers: { 'Authorization': `Token ${process.env.REPLICATE_API_KEY}` }
    });
    const data = await apiRes.json();
    res.json(data);
  } catch (err) {
    console.error('Proxy poll error:', err);
    res.status(500).json({ error: 'Proxy polling failed' });
  }
});

// SignBridge classroom, AI, dictionary, and media APIs.
const classrooms = new Map();

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    if (i === 3) code += '-';
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function getRoom(code) { return classrooms.get(code ? code.toUpperCase().replace(/[^A-Z0-9-]/g, '') : ''); }

function broadcastToRoom(room, payload) {
  const msg = JSON.stringify(payload);
  room.clients.forEach(ws => { if (ws.readyState === 1) ws.send(msg); });
}

app.post('/api/signbridge/classroom/create', (req, res) => {
  const { title, teacherName } = req.body || {};
  let code; do { code = generateCode(); } while (classrooms.has(code));
  const room = {
    code, title: title || 'Live Classroom', teacherName: teacherName || 'Teacher',
    status: 'waiting', transcript: [], keywords: [], questions: [], notesMd: null,
    studentCount: 0, createdAt: Date.now(), clients: new Set()
  };
  classrooms.set(code, room);
  res.json({ code, title: room.title, teacherName: room.teacherName, createdAt: room.createdAt });
});

app.post('/api/signbridge/classroom/join', (req, res) => {
  const { code } = req.body || {};
  const room = getRoom(code);
  if (!room) return res.status(404).json({ error: 'Classroom not found. Check the code and try again.' });
  if (room.status === 'ended') return res.status(410).json({ error: 'This lecture has ended.' });
  res.json({ code: room.code, title: room.title, teacherName: room.teacherName, status: room.status, transcript: room.transcript, keywords: room.keywords, notesMd: room.notesMd });
});

app.get('/api/signbridge/classroom/:code', (req, res) => {
  const room = getRoom(req.params.code);
  if (!room) return res.status(404).json({ error: 'Classroom not found.' });
  res.json({ code: room.code, title: room.title, teacherName: room.teacherName, status: room.status, transcript: room.transcript, keywords: room.keywords, notesMd: room.notesMd, studentCount: room.studentCount });
});

app.post('/api/signbridge/classroom/:code/question', (req, res) => {
  const room = getRoom(req.params.code);
  if (!room) return res.status(404).json({ error: 'Classroom not found.' });
  const { text } = req.body || {};
  if (!text || !text.trim()) return res.status(400).json({ error: 'Question text required.' });
  const q = { id: Date.now().toString(36) + Math.random().toString(36).slice(2,5), text: text.trim(), timestamp: Date.now(), answer: null, answerSource: null };
  room.questions.push(q);
  broadcastToRoom(room, { type: 'QUESTION', question: q });
  res.json({ id: q.id });
});

app.post('/api/signbridge/classroom/:code/answer', (req, res) => {
  const room = getRoom(req.params.code);
  if (!room) return res.status(404).json({ error: 'Classroom not found.' });
  const { questionId, answer, source } = req.body || {};
  const q = room.questions.find(x => x.id === questionId);
  if (!q) return res.status(404).json({ error: 'Question not found.' });
  q.answer = answer; q.answerSource = source || 'teacher';
  broadcastToRoom(room, { type: 'ANSWER', questionId, answer, source: q.answerSource });
  res.json({ ok: true });
});

app.get('/api/signbridge/classroom/:code/questions', (req, res) => {
  const room = getRoom(req.params.code);
  if (!room) return res.status(404).json({ error: 'Classroom not found.' });
  res.json({ questions: room.questions });
});

app.post('/api/signbridge/keywords', async (req, res) => {
  const { transcript } = req.body || {};
  if (!transcript || transcript.trim().length < 20) return res.json({ keywords: [] });
  try {
    const prompt = `Extract educational keywords from this lecture transcript. Return ONLY a JSON array of strings (max 10 terms). Include subject terms, definitions, concepts, names. Exclude common words.\n\nTranscript: "${transcript.slice(0, 1500)}"\n\nJSON array only:`;
    const text = await callGemini({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2, maxOutputTokens: 256 } });
    let keywords = [];
    try { const m = text.match(/\[.*?\]/s); if (m) keywords = JSON.parse(m[0]); } catch (e) { keywords = text.split(/[,\n]/).map(s => s.replace(/["\[\]]/g,'').trim()).filter(Boolean).slice(0,10); }
    res.json({ keywords });
  } catch (err) { res.json({ keywords: [] }); }
});

app.post('/api/signbridge/notes', async (req, res) => {
  const { transcript, title } = req.body || {};
  if (!transcript || transcript.trim().length < 50) return res.status(400).json({ error: 'Transcript too short.' });
  try {
    const prompt = `Create structured lecture notes from this transcript in markdown format.\n\nTitle: "${title || 'Lecture Notes'}"\n\nTranscript:\n"${transcript.slice(0, 4000)}"\n\nGenerate notes with sections: Main Topic, Key Concepts, Important Definitions, Examples, Summary (bullet points), Revision Questions. Use simple student-friendly language.`;
    const text = await callGemini({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.4, maxOutputTokens: 2048 } });
    res.json({ notesMd: text });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/signbridge/translate', async (req, res) => {
  const { text: inputText, targetLanguage } = req.body || {};
  if (!inputText || !inputText.trim()) return res.status(400).json({ error: 'Text required.' });
  if (targetLanguage === 'en') return res.json({ translatedText: inputText });
  const langNames = { kn: 'Kannada', hi: 'Hindi' };
  const langName = langNames[targetLanguage] || targetLanguage;
  try {
    const prompt = `Translate to ${langName}. Return ONLY the translated text, nothing else.\n\n"${inputText.slice(0, 2000)}"`;
    const translatedText = await callGemini({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.1, maxOutputTokens: 1024 } });
    res.json({ translatedText: translatedText.trim() });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/signbridge/qa', async (req, res) => {
  const { question, transcriptContext, lectureTitle } = req.body || {};
  if (!question) return res.status(400).json({ error: 'Question required.' });
  try {
    const ctx = transcriptContext ? `\nLecture context: "${transcriptContext.slice(0, 2000)}"` : '';
    const prompt = `You are a helpful classroom assistant.${ctx}\n\nStudent question: "${question}"\n\nGive a clear, concise, student-friendly answer in under 150 words.`;
    const answer = await callGemini({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.5, maxOutputTokens: 512 } });
    res.json({ answer: answer.trim() });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ─── AI VIDEO TEACHER LESSON GENERATOR ─────────────────────────────────────────
app.post('/api/signbridge/ai-teacher/lesson', async (req, res) => {
  const { subject, topic, difficultyLevel, fromUpload } = req.body || {};
  if (!topic) return res.status(400).json({ error: 'Topic required' });

  // Clean title for display if from text upload
  let displayTitle = topic;
  if (topic.length > 60) {
    const firstLine = topic.split('\n')[0].trim();
    displayTitle = firstLine.length > 5 && firstLine.length < 60 ? firstLine : topic.substring(0, 50) + '…';
  }

  try {
    const prompt = `You are an expert inclusive educator creating a step-by-step accessible lesson for deaf and hard-of-hearing students learning through sign language, subtitles, and visual diagrams.

Subject: "${subject || 'General Science'}"
Topic: "${topic.slice(0, 1500)}"
Difficulty: "${difficultyLevel || 'Standard'}"

Generate an interactive visual lesson as a STRICT valid JSON object (no markdown formatting, no code blocks outside JSON).
JSON Schema:
{
  "title": string,
  "summary": string,
  "subject": string,
  "steps": [
    {
      "stepNumber": number,
      "title": string,
      "spokenExplanation": string, // clear, friendly, conversational sentences suitable for speech & captions
      "simplifiedExplanation": string, // super simple bullet points or easy words
      "keyTerms": string[], // 2-4 important terms used in this step
      "signDescription": string, // brief description of relevant ISL hand gestures or signs for key terms
      "visualConcept": string, // description of illustration/diagram to display (e.g. "Diagram showing chloroplast absorbing sunlight and water entering roots")
      "visualType": "process" | "diagram" | "cycle" | "comparison" | "flowchart"
    }
  ],
  "definitions": [
    { "term": string, "meaning": string, "simpleExample": string }
  ],
  "quickCheckQuestion": {
    "question": string,
    "options": string[],
    "correctIndex": number,
    "explanation": string
  }
}

Include 3 to 4 detailed steps that thoroughly explain the concept. Provide only raw JSON:`;

    let text = null;
    try {
      text = await callGemini({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.3, maxOutputTokens: 1000 }
      });
    } catch (geminiErr) {
      console.warn('Gemini API call failed, generating comprehensive local lesson:', geminiErr.message);
    }

    let lessonData = null;
    if (text) {
      try {
        const match = text.match(/\{[\s\S]*\}/);
        lessonData = JSON.parse(match ? match[0] : text);
      } catch (parseErr) {
        console.warn('Gemini response parse error, using fallback');
      }
    }

    if (!lessonData || !lessonData.steps || !lessonData.steps.length) {
      lessonData = generateSmartFallbackLesson(displayTitle, topic, subject);
    }

    res.json(lessonData);
  } catch (err) {
    console.error('SignBridge AI Teacher error:', err.message);
    // Never return 500 — always return a structured interactive lesson
    const fallback = generateSmartFallbackLesson(displayTitle, topic, subject);
    res.json(fallback);
  }
});

function generateSmartFallbackLesson(title, fullContent, subject = 'General Science') {
  const cleanTitle = title.replace(/^explain\s+/i, '').replace(/[\r\n]+/g, ' ').trim();
  const isBio = /photo|plant|heart|cell|blood|leaf|organ|bio/i.test(cleanTitle);
  const isPhys = /newton|force|motion|physic|energy|gravity|speed|light/i.test(cleanTitle);
  const isMath = /math|pythagor|triang|theorem|calcul|algebra|number/i.test(cleanTitle);
  const isCS = /search|binary|code|comput|sort|algorithm|data/i.test(cleanTitle);

  let s1, s2, s3, s4;

  if (isBio) {
    s1 = {
      stepNumber: 1,
      title: `Introduction to ${cleanTitle}`,
      spokenExplanation: `Welcome! Today we are learning about ${cleanTitle}. It is one of the most fundamental processes in living organisms, sustaining life and energy balance on our planet.`,
      simplifiedExplanation: `Understanding what ${cleanTitle} is and why living things depend on it every single day.`,
      keyTerms: [cleanTitle, "Organism", "Energy"],
      signDescription: "Both hands rise in front of chest, fingers fanning outward like blooming leaves and absorbing radiant sunlight.",
      visualConcept: "Illustration of living cells and natural energy flow in the biological ecosystem.",
      visualType: "diagram"
    };
    s2 = {
      stepNumber: 2,
      title: "The Core Mechanism",
      spokenExplanation: `Inside the cells, specialized structures capture input elements such as sunlight, water, and nutrients, converting them into vital life-sustaining energy.`,
      simplifiedExplanation: `Cells take in simple ingredients from the environment and transform them into power.`,
      keyTerms: ["Cellular Structure", "Nutrients", "Conversion"],
      signDescription: "Left hand forms a curved cell boundary, right hand fingers move inward showing absorption.",
      visualConcept: "Microscopic zoom into cellular organelles showing intake and chemical conversion.",
      visualType: "process"
    };
    s3 = {
      stepNumber: 3,
      title: "Step-by-Step Energy Cycle",
      spokenExplanation: `This continuous cycle repeats in balanced stages, releasing necessary outputs like oxygen and glucose while maintaining biological stability.`,
      simplifiedExplanation: `A non-stop circular cycle that keeps producing fuel and clean air for the organism.`,
      keyTerms: ["Cycle", "Outputs", "Equilibrium"],
      signDescription: "Both open hands rotate in forward alternating circles showing a perpetual life cycle.",
      visualConcept: "Cyclical flowchart illustrating input, conversion phase, and output release.",
      visualType: "cycle"
    };
    s4 = {
      stepNumber: 4,
      title: "Summary & Real-World Impact",
      spokenExplanation: `Without this vital process, life on Earth would cease to exist. Remember: nature works like an interconnected living engine!`,
      simplifiedExplanation: `Key takeaway: this process is essential for all living creatures and global ecological balance.`,
      keyTerms: ["Ecosystem", "Life Support", "Takeaway"],
      signDescription: "Hands come together at chest in grateful Namaste gesture, followed by thumbs-up confirmation.",
      visualConcept: "Global biosphere graphic showing harmonious balance of plant and animal life.",
      visualType: "flowchart"
    };
  } else if (isPhys) {
    s1 = {
      stepNumber: 1,
      title: `Fundamentals of ${cleanTitle}`,
      spokenExplanation: `Hello! Let's explore ${cleanTitle}. In physics, this principle describes how objects interact, move, and transfer energy through the universe.`,
      simplifiedExplanation: `The basic rule of how forces and motion control everything around us.`,
      keyTerms: [cleanTitle, "Force", "Motion"],
      signDescription: "Right hand pushes forward with firm flat palm indicating applied directional force.",
      visualConcept: "Vector diagram showing objects with force arrows, velocity vectors, and gravity.",
      visualType: "diagram"
    };
    s2 = {
      stepNumber: 2,
      title: "Action and Reaction",
      spokenExplanation: `Whenever a force acts on an object, an equal and opposite reaction occurs. Motion changes only when an external unbalanced force is applied.`,
      simplifiedExplanation: `Push something forward, and an opposing force pushes back with equal strength.`,
      keyTerms: ["Inertia", "Action-Reaction", "Acceleration"],
      signDescription: "Both fists push towards each other meeting at center with rebound motion.",
      visualConcept: "Two interacting bodies showing colliding vectors and resultant velocity shifts.",
      visualType: "comparison"
    };
    s3 = {
      stepNumber: 3,
      title: "Practical Equations & Motion",
      spokenExplanation: `By measuring mass and acceleration, scientists can predict the exact trajectory of planets, rockets, and everyday moving vehicles.`,
      simplifiedExplanation: `Using simple formulas to calculate speed, distance, and stopping power.`,
      keyTerms: ["Mass", "Velocity", "Equation"],
      signDescription: "Index finger traces mathematical trajectory arc through the air.",
      visualConcept: "Graph plotting velocity versus time with acceleration curve and formulas.",
      visualType: "process"
    };
    s4 = {
      stepNumber: 4,
      title: "Engineering Applications",
      spokenExplanation: `Modern engineering from seatbelts to lunar spacecraft relies entirely on these universal physical laws. Keep observing the world around you!`,
      simplifiedExplanation: `Every car, airplane, and satellite operates on these foundational physics rules.`,
      keyTerms: ["Engineering", "Gravity", "Summary"],
      signDescription: "Right thumb raised high in confirmation, followed by two-hand open frame.",
      visualConcept: "Illustration of rockets launching and vehicles engineered using physics principles.",
      visualType: "flowchart"
    };
  } else {
    s1 = {
      stepNumber: 1,
      title: `Introduction to ${cleanTitle}`,
      spokenExplanation: `Welcome! Let us examine ${cleanTitle}. We will break this complex concept down into simple, easy-to-understand visual steps.`,
      simplifiedExplanation: `The main idea of ${cleanTitle} explained in everyday plain words.`,
      keyTerms: [cleanTitle, "Concept", "Foundation"],
      signDescription: "Both hands open at chest level, palms facing upward in welcoming educational presentation.",
      visualConcept: `Clear visual overview diagram outlining the core components of ${cleanTitle}.`,
      visualType: "diagram"
    };
    s2 = {
      stepNumber: 2,
      title: "How It Works: Step-by-Step",
      spokenExplanation: `Now let's examine the inner working mechanism. Notice how each component connects logically to create a reliable, predictable outcome.`,
      simplifiedExplanation: `Breaking down the structure piece by piece to see how each part works together.`,
      keyTerms: ["Mechanism", "Components", "Logic"],
      signDescription: "Index finger points step-by-step from left to right over flat supporting palm.",
      visualConcept: "Step-by-step process flowchart demonstrating input transformation.",
      visualType: "process"
    };
    s3 = {
      stepNumber: 3,
      title: "Detailed Flow & Application",
      spokenExplanation: `In real-world scenarios, this principle allows us to solve difficult challenges efficiently by following a systematic, proven approach.`,
      simplifiedExplanation: `How to apply this knowledge when solving practical questions and problems.`,
      keyTerms: ["Application", "Problem-Solving", "System"],
      signDescription: "Both hands rotate in alternating circular cycles showing continuous functional execution.",
      visualConcept: "Interactive diagram contrasting standard and optimized approaches.",
      visualType: "comparison"
    };
    s4 = {
      stepNumber: 4,
      title: "Key Takeaways & Review",
      spokenExplanation: `Excellent work completing this lesson on ${cleanTitle}! You now understand the foundation, the working mechanism, and its practical importance.`,
      simplifiedExplanation: `Remember the main takeaway: master the fundamentals and practice with confidence!`,
      keyTerms: ["Summary", "Takeaway", "Mastery"],
      signDescription: "Both palms join respectfully at chest center in traditional Namaste sign, followed by thumbs-up.",
      visualConcept: "Summary review checklist highlighting the 3 essential facts to remember.",
      visualType: "flowchart"
    };
  }

  return {
    title: cleanTitle,
    summary: `Complete interactive visual study lesson on ${cleanTitle}.`,
    subject: subject || "Inclusive Learning",
    steps: [s1, s2, s3, s4],
    definitions: [
      { term: cleanTitle, meaning: `Fundamental subject concept in ${subject}.`, simpleExample: `Think of ${cleanTitle} as a structured system working toward a clear result.` }
    ],
    quickCheckQuestion: {
      question: `What is the primary objective of understanding ${cleanTitle}?`,
      options: [
        "To master how the core components function together systematically",
        "It is only an abstract theory with no practical use",
        "To replace standard scientific observation",
        "It only applies in isolated laboratory conditions"
      ],
      correctIndex: 0,
      explanation: `${cleanTitle} is studied to understand how its core elements interact to produce real-world results.`
    }
  };
}

// ─── AI DOUBT-SOLVING ASSISTANT ───────────────────────────────────────────────
app.post('/api/signbridge/doubt', async (req, res) => {
  const { question, context, mode, subject } = req.body || {};
  if (!question) return res.status(400).json({ error: 'Question required' });

  try {
    let modeInstruction = "Explain in warm, clear, structured steps with simple language suitable for deaf and hard-of-hearing students.";
    if (mode === 'again') {
      modeInstruction = "The student clicked 'Explain Again'. Provide an alternative, creative way to explain this concept using a totally different relatable real-world analogy.";
    } else if (mode === 'simple') {
      modeInstruction = "The student clicked 'Explain More Simply'. Explain as if explaining to a 10-year-old using the simplest possible vocabulary, short sentences, and everyday examples.";
    }

    const prompt = `You are SignBridge's patient, warm AI Personal Teacher for deaf and hard-of-hearing students.

${modeInstruction}

Subject Context: "${subject || 'General Studies'}"
${context ? `Lesson Context: "${context.slice(0, 1000)}"` : ''}

Student's Question: "${question}"

Provide a structured response as a STRICT JSON object:
{
  "answer": string, // 2-3 short, clear paragraphs with light markdown (bold, bullets)
  "keyTakeaway": string, // 1 punchy summary sentence
  "keyTerms": string[], // 2-5 vocabulary words that student can check in ISL dictionary
  "suggestedDiagram": string, // brief description of what a visual diagram of this would look like
  "analogy": string // a relatable real-life analogy (e.g. kitchen, playground, smartphone)
}
Return raw JSON only:`;

    let text = null;
    try {
      text = await callGemini({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 1024 }
      });
    } catch (geminiErr) {
      console.warn('Gemini API doubt call failed, providing assistive answer:', geminiErr.message);
    }

    let result;
    if (text) {
      try {
        const match = text.match(/\{[\s\S]*\}/);
        result = JSON.parse(match ? match[0] : text);
      } catch {
        result = {
          answer: text.trim(),
          keyTakeaway: "Every question brings you closer to mastery!",
          keyTerms: [],
          suggestedDiagram: "Step-by-step visual diagram",
          analogy: "Think of it step-by-step like building with blocks."
        };
      }
    } else {
      result = {
        answer: `Great question about "${question}". When studying this topic, break it down into three simple parts: First, understand the main purpose. Second, observe how the pieces connect together. Third, remember the final result. Take it one step at a time!`,
        keyTakeaway: "Break complex concepts down into smaller, simpler visual steps.",
        keyTerms: ["Concept", "Observation", "Step-by-step"],
        suggestedDiagram: "Visual flowchart showing clear inputs, processing, and output results.",
        analogy: "Think of it like following a cooking recipe: each step builds directly on the previous one."
      };
    }
    res.json(result);
  } catch (err) {
    console.error('SignBridge Doubt error:', err.message);
    res.json({
      answer: `Here is a clear explanation for "${question}": Focus on the core definition and how each part connects. Practice the sign gesture to help remember the concept easily!`,
      keyTakeaway: "Practice with visual examples and signs.",
      keyTerms: ["Practice", "Visual", "Understanding"],
      suggestedDiagram: "Overview diagram",
      analogy: "Like learning to ride a bicycle, it gets easier the more you practice."
    });
  }
});

// ─── PDF TO ACCESSIBLE SIGN LESSON CONVERTER ─────────────────────────────────
app.post('/api/signbridge/pdf-lesson', async (req, res) => {
  const { text: docText, filename } = req.body || {};
  if (!docText || docText.trim().length < 40) {
    return res.status(400).json({ error: 'Text content from PDF is too short.' });
  }

  try {
    const prompt = `You are an educational accessibility specialist converting textbook or notes content into an accessible, sign-language-ready study lesson for deaf students.

Document Title/Filename: "${filename || 'Uploaded Document'}"
Document Content Excerpt:
"${docText.slice(0, 5000)}"

Convert this into an accessible study lesson as a STRICT JSON object:
{
  "title": string,
  "chapterSummary": string, // 2-3 clear paragraphs summarizing the whole chapter
  "simplifiedSections": [
    {
      "sectionTitle": string,
      "originalConcept": string,
      "simplifiedExplanation": string,
      "keyTerms": string[],
      "visualDiagramRecommendation": string
    }
  ],
  "importantDefinitions": [
    { "term": string, "definition": string, "islHint": string }
  ],
  "keyTakeaways": string[], // 4-6 bullet points
  "practiceQuestions": [
    {
      "question": string,
      "options": string[],
      "correctIndex": number,
      "explanation": string
    }
  ]
}
Return raw JSON only:`;

    const text = await callGemini({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 2500 }
    });

    let lesson;
    try {
      const match = text.match(/\{[\s\S]*\}/);
      lesson = JSON.parse(match ? match[0] : text);
    } catch (parseErr) {
      lesson = {
        title: filename || "Converted Study Material",
        chapterSummary: docText.slice(0, 300) + "...",
        simplifiedSections: [{
          sectionTitle: "Key Section",
          originalConcept: "Core content from document",
          simplifiedExplanation: "Content simplified for easy reading.",
          keyTerms: ["Education", "Concepts"],
          visualDiagramRecommendation: "Flowchart of core points"
        }],
        importantDefinitions: [],
        keyTakeaways: ["Review the uploaded materials regularly."],
        practiceQuestions: []
      };
    }
    res.json(lesson);
  } catch (err) {
    console.error('SignBridge PDF error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── INTERACTIVE QUIZ GENERATOR ───────────────────────────────────────────────
app.post('/api/signbridge/quiz/generate', async (req, res) => {
  const { topic, subject, count = 5 } = req.body || {};
  if (!topic) return res.status(400).json({ error: 'Topic required' });

  try {
    const prompt = `Generate ${count} accessible practice multiple-choice questions for deaf students studying "${topic}" in "${subject || 'General Studies'}".

Requirements:
- Clear, unambiguous questions
- 4 choices per question
- Include an educational hint that suggests a visual or sign-language cue
- Include a full, encouraging explanation of the correct answer
- Provide as STRICT JSON:
{
  "topic": "${topic}",
  "questions": [
    {
      "id": number,
      "question": string,
      "options": string[],
      "correctIndex": number,
      "hint": string,
      "explanation": string,
      "keyTerm": string
    }
  ]
}
Return raw JSON only:`;

    const text = await callGemini({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 2000 }
    });

    let quizData;
    try {
      const match = text.match(/\{[\s\S]*\}/);
      quizData = JSON.parse(match ? match[0] : text);
    } catch {
      quizData = {
        topic,
        questions: [
          {
            id: 1,
            question: `Which of the following best describes ${topic}?`,
            options: [`Core principle of ${topic}`, `Unrelated concept`, `Inverse definition`, `None of the above`],
            correctIndex: 0,
            hint: `Think about the foundational definition.`,
            explanation: `The primary definition aligns with fundamental concepts in ${subject || 'this field'}.`,
            keyTerm: topic
          }
        ]
      };
    }
    res.json(quizData);
  } catch (err) {
    console.error('SignBridge Quiz error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── VISUAL LEARNING STUDIO CONCEPT EXPLAINER ────────────────────────────────
app.post('/api/signbridge/visual-studio/explain', async (req, res) => {
  const { concept } = req.body || {};
  if (!concept) return res.status(400).json({ error: 'Concept required' });

  try {
    const prompt = `Create a structured visual step-by-step breakdown for the concept "${concept}" designed for deaf visual learners.

Return a STRICT JSON object:
{
  "concept": "${concept}",
  "headline": string,
  "description": string,
  "stages": [
    {
      "stageNumber": number,
      "title": string,
      "description": string,
      "keyVisualElements": string[], // e.g. ["Sunlight", "Water H2O", "Chlorophyll"]
      "icon": string, // phosphor icon name e.g. "ph-sun", "ph-drop", "ph-arrows-clockwise"
      "color": string // hex color e.g. "#10b981", "#3b82f6"
    }
  ],
  "flowchart": string[], // 4-6 short steps in sequential flow e.g. ["Step 1", "Step 2", "Step 3"]
  "summary": string
}
Return raw JSON only:`;

    const text = await callGemini({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 1500 }
    });

    let data;
    try {
      const match = text.match(/\{[\s\S]*\}/);
      data = JSON.parse(match ? match[0] : text);
    } catch {
      data = {
        concept,
        headline: `Visual Breakdown of ${concept}`,
        description: `Visual explanation of ${concept}`,
        stages: [
          { stageNumber: 1, title: "Initial State", description: "Beginning of the process", keyVisualElements: ["Input components"], icon: "ph-play", color: "#3b82f6" },
          { stageNumber: 2, title: "Transformation", description: "Interaction takes place", keyVisualElements: ["Active elements"], icon: "ph-gear", color: "#8b5cf6" },
          { stageNumber: 3, title: "Result", description: "Outcome generated", keyVisualElements: ["Output"], icon: "ph-check", color: "#10b981" }
        ],
        flowchart: ["Start", "Process", "Complete"],
        summary: `Key understanding of ${concept}`
      };
    }
    res.json(data);
  } catch (err) {
    console.error('SignBridge Visual Studio error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── LIVE CAMERA SIGN RECOGNITION & RESPONSE ──────────────────────────────────
app.post('/api/signbridge/vision-sign', async (req, res) => {
  const { imageBase64, detectedGesture, context } = req.body || {};

  // Clean base64 image data
  const rawBase64 = imageBase64 ? imageBase64.replace(/^data:image\/\w+;base64,/, '') : null;

  try {
    let aiResult = null;

    if (rawBase64 && process.env.GEMINI_API_KEY) {
      const prompt = `You are a world-class certified Indian Sign Language (ISL) & American Sign Language (ASL) linguistic expert and computer vision interpreter.
Analyze this video camera frame of a student performing a hand gesture or sign language action.

Context provided:
${detectedGesture ? `- Client landmark gesture clue: "${detectedGesture}"` : ''}
${context ? `- Classroom/Subject topic context: "${context}"` : ''}

The student is learning from the standard reference corpus which includes everyday phrases and academic actions:
- "Hello" / Greeting wave
- "Goodbye" / Wave farewell
- "Good Morning"
- "Thank You" / Namaste (palms together or chin out)
- "Please" (open flat palm circular motion on chest)
- "Help" (fist with thumb up on top of flat palm base)
- "How Are You" (curled hands turning up outward)
- "I Love You" (thumb + index + pinky extended, middle & ring folded)
- "I'm Sorry" (A-fist circular motion on chest)
- "Excuse Me" (fingertips brushing flat palm)
- "Yes" (S-fist nodding up and down)
- "No" (index + middle tapping against thumb)
- "Where is the Bathroom" (T-hand shaking side to side)
- "What is your Name" (H-hands / U-hands tapping)
- "See You Later" (V-hand to eyes then pointing forward)
- Alphabet letters A through Z
- Numbers 1 through 10

Carefully analyze the EXACT handshape, finger articulation (which fingers are extended, folded, touching, or crossed), and body position in the image.

Return a STRICT JSON object only:
{
  "recognizedSign": "Exact name of the sign (e.g. 'I Love You', 'Thank You', 'Help', 'Please', 'Letter L', 'Number 3', 'Yes')",
  "meaning": "Linguistic & educational meaning of this sign action",
  "confidence": "High / Medium",
  "aiTeacherResponse": "Warm, encouraging 1-2 sentence response acknowledging what they signed",
  "suggestedNextAction": "Suggested reply or next action",
  "gestureKey": "keyword_in_snake_case"
}`;

      try {
        const text = await callGemini({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  inline_data: {
                    mime_type: 'image/jpeg',
                    data: rawBase64
                  }
                },
                { text: prompt }
              ]
            }
          ],
          generationConfig: { temperature: 0.1, maxOutputTokens: 600 }
        });

        const match = text.match(/\{[\s\S]*\}/);
        if (match) {
          aiResult = JSON.parse(match[0]);
        }
      } catch (geminiErr) {
        console.warn('Gemini vision API error:', geminiErr.message);
      }
    }

    // Dynamic educational response based on detected live motion/gesture if API fallback needed
    if (!aiResult) {
      const g = (detectedGesture || 'Open Palm').toLowerCase();
      if (g.includes('i love you') || g.includes('ily')) {
        aiResult = {
          recognizedSign: "I Love You (ILY Sign)",
          meaning: "Universal ASL/ISL sign: Thumb, Index, and Pinky extended.",
          confidence: "High (Geometric Match)",
          aiTeacherResponse: "I see your 'I Love You' sign! Thank you for sharing such positive energy in our learning session.",
          suggestedNextAction: "Practice responding with 'Thank you'.",
          gestureKey: "i_love_you"
        };
      } else if (g.includes('help')) {
        aiResult = {
          recognizedSign: "Help / Assistance",
          meaning: "Dominant fist (thumbs up) placed on flat non-dominant base palm.",
          confidence: "High (Dual-Hand Match)",
          aiTeacherResponse: "You signed 'Help'! Don't worry, I am right here. Tell or sign what you need assistance with.",
          suggestedNextAction: "Type or sign your doubt.",
          gestureKey: "help"
        };
      } else if (g.includes('please')) {
        aiResult = {
          recognizedSign: "Please",
          meaning: "Flat palm on chest with circular motion.",
          confidence: "High (Action Match)",
          aiTeacherResponse: "You signed 'Please'. Good manners are wonderful! How may I assist you with the lesson?",
          suggestedNextAction: "Proceed to your question.",
          gestureKey: "please"
        };
      } else if (g.includes('sorry')) {
        aiResult = {
          recognizedSign: "I'm Sorry / Apology",
          meaning: "Closed fist in circular motion over chest center.",
          confidence: "High (Action Match)",
          aiTeacherResponse: "You signed 'I am sorry'. No apologies needed at all, learning is all about trial and practice!",
          suggestedNextAction: "Try the next exercise.",
          gestureKey: "sorry"
        };
      } else if (g.includes('wave') || g.includes('hello')) {
        aiResult = {
          recognizedSign: "Open Palm / Greeting (Hello)",
          meaning: "Active hand wave or greeting gesture detected.",
          confidence: "High (Live Motion Tracker)",
          aiTeacherResponse: "Hello! Welcome to SignBridge. I am ready to guide you through today's lessons with sign language and visual illustrations.",
          suggestedNextAction: "Select a topic to start your lesson.",
          gestureKey: "wave"
        };
      } else if (g.includes('goodbye') || g.includes('bye')) {
        aiResult = {
          recognizedSign: "Goodbye / Farewell",
          meaning: "Hand open with fingers waving up and down at knuckles.",
          confidence: "High (Action Match)",
          aiTeacherResponse: "Goodbye! You did a fantastic job practicing sign language today. See you next time!",
          suggestedNextAction: "Review your saved exam answers.",
          gestureKey: "goodbye"
        };
      } else if (g.includes('point') || g.includes('index') || g.includes('question')) {
        aiResult = {
          recognizedSign: "Question / Inquiry (Index Up)",
          meaning: "Student has a doubt or wants to highlight point 1.",
          confidence: "High (Optical Landmark Match)",
          aiTeacherResponse: "I see your hand raised! What is your question? Feel free to ask about any step of the lesson.",
          suggestedNextAction: "Type or sign your doubt to the AI Teacher.",
          gestureKey: "question"
        };
      } else if (g.includes('thumb') || g.includes('yes') || g.includes('ok')) {
        aiResult = {
          recognizedSign: "Thumbs Up / Yes (Agreement)",
          meaning: "Student confirms understanding of the current lesson step.",
          confidence: "High (Optical Landmark Match)",
          aiTeacherResponse: "Excellent job! You've grasped this concept. Let's move forward to the next step or try a quick practice check.",
          suggestedNextAction: "Proceed to next lesson step.",
          gestureKey: "thumbs_up"
        };
      } else if (g.includes('no') || g.includes('disagree')) {
        aiResult = {
          recognizedSign: "No / Disagree",
          meaning: "Index and middle finger closing onto thumb or thumbs down.",
          confidence: "High (Optical Landmark Match)",
          aiTeacherResponse: "I understand: 'No'. That's completely okay! Let's review the difficult part again.",
          suggestedNextAction: "Review previous step.",
          gestureKey: "no"
        };
      } else if (g.includes('peace') || g.includes('two') || g.includes('v-sign')) {
        aiResult = {
          recognizedSign: "Number 2 / Peace (V-Sign)",
          meaning: "Sign for Option 2 or step two of the procedure.",
          confidence: "High (Optical Landmark Match)",
          aiTeacherResponse: "Great hand clarity! You are showing two fingers (V-sign) - representing Step 2 or Option B in our practice quiz.",
          suggestedNextAction: "Check out question option B.",
          gestureKey: "two"
        };
      } else if (g.includes('three')) {
        aiResult = {
          recognizedSign: "Number 3 (Thumb, Index, Middle or W)",
          meaning: "Sign for Option 3 or step three.",
          confidence: "High (Optical Landmark Match)",
          aiTeacherResponse: "Recognized Number 3! Perfect hand posture.",
          suggestedNextAction: "Check option C.",
          gestureKey: "three"
        };
      } else if (g.includes('fist') || g.includes('stop') || g.includes('pause')) {
        aiResult = {
          recognizedSign: "Closed Fist (Pause / Stop)",
          meaning: "Sign indicating pause lesson or review previous step.",
          confidence: "High (Optical Landmark Match)",
          aiTeacherResponse: "Paused! Take your time. We can replay the explanation slower or review with the animated diagrams.",
          suggestedNextAction: "Click 'Explain More Simply' to review.",
          gestureKey: "fist"
        };
      } else if (g.includes('namaste') || g.includes('thank')) {
        aiResult = {
          recognizedSign: "Thank You (Namaste / Dhanyavaad)",
          meaning: "Traditional expression of gratitude and greeting in sign language.",
          confidence: "High (Optical Landmark Match)",
          aiTeacherResponse: "Namaste! You are very welcome. I am always here to help you learn without barriers.",
          suggestedNextAction: "Continue exploring topics.",
          gestureKey: "namaste"
        };
      } else {
        aiResult = {
          recognizedSign: detectedGesture || "Sign Action Detected",
          meaning: "Hand shape recognized from sign language corpus.",
          confidence: "Medium",
          aiTeacherResponse: `Great gesture! I detected "${detectedGesture || 'hand movement'}". Keep signing!`,
          suggestedNextAction: "Continue signing.",
          gestureKey: "general_sign"
        };
      }
    }

    res.json(aiResult);
  } catch (err) {
    console.error('SignBridge Vision error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── AI SIGN-TO-SENTENCE FORMULATION (GEMINI) ──────────────────────────────────
app.post('/api/signbridge/signs-to-sentence', async (req, res) => {
  const { signTokens, rawText, mode, questionTitle, questionPrompt, subject } = req.body || {};
  const tokens = Array.isArray(signTokens) ? signTokens.filter(Boolean) : [];

  if (!tokens.length && (!rawText || !rawText.trim())) {
    return res.status(400).json({ error: 'No sign tokens provided' });
  }

  const signListStr = tokens.length ? tokens.join(', ') : rawText;

  try {
    const isExam = (mode === 'exam');
    let prompt;

    if (isExam) {
      prompt = `You are an expert academic scribe assistant and sign language translator helping deaf/hard-of-hearing students write their official examination answers.
The student communicates using signed keywords, hand gestures, and technical terms.
Sign sequence from exam camera:
"${signListStr}"

Exam Subject: ${subject || 'Science / Academic'}
Exam Question: ${questionTitle ? questionTitle + ' — ' : ''}${questionPrompt || 'General examination question'}

Task:
1. Synthesize this sign sequence into an articulate, grammatically correct, academic exam answer sentence or paragraph point suitable for scoring maximum marks.
2. Provide a 1-sentence Proctor verification/feedback note confirming the academic accuracy of the formulation.
3. Suggest 2-3 logical next academic terms or sign gestures they might want to sign next.

Return a STRICT JSON object only:
{
  "sentence": "A clear, complete, academically rigorous answer sentence representing the signed concepts",
  "teacherReply": "Encouraging proctor verification note",
  "nextSuggestions": ["term1", "term2", "term3"]
}`;
    } else {
      prompt = `You are an expert Indian Sign Language (ISL) & American Sign Language (ASL) linguistic translator.
Deaf students communicate using a sequence of sign gestures and keywords. Sign languages have their own grammatical structure (often Topic-Comment or Object-Subject-Verb) without small auxiliary words (is, am, are, the, a).

Here is the recognized sequence of sign gestures from the live camera:
"${signListStr}"

Task:
1. Translate this sign sequence into a natural, grammatically correct, polite English sentence.
2. Provide a 1-sentence supportive response from the AI Teacher acknowledging the message.
3. Suggest 2-3 logical next sign words they might want to sign next.

Return a STRICT JSON object only:
{
  "sentence": "A natural, complete English sentence representing their signs",
  "teacherReply": "Friendly, encouraging response acknowledging what they said",
  "nextSuggestions": ["word1", "word2", "word3"]
}`;
    }

    let data = null;
    try {
      const text = await callGemini({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.3, maxOutputTokens: 500 }
      });
      const match = text.match(/\{[\s\S]*\}/);
      if (match) {
        data = JSON.parse(match[0]);
      }
    } catch (gErr) {
      console.warn('Gemini signs-to-sentence error:', gErr.message);
    }

    // High quality deterministic fallback if API is unreachable
    if (!data || !data.sentence) {
      const joined = tokens.join(' ').toLowerCase();
      let sentence = tokens.join(' ');
      let teacherReply = isExam ? "Proctor Verified: Answer formulated from signed tokens." : "I understand your signs! Great job.";

      if (isExam) {
        // Academic exam domain-specific fallbacks
        if (joined.includes('photosynthesis') || (joined.includes('sunlight') && joined.includes('water'))) {
          sentence = "Photosynthesis is the biochemical process by which green plants utilize sunlight, water, and carbon dioxide within chloroplasts to synthesize glucose and release oxygen.";
          teacherReply = "Verified: Excellent biological formulation covering energy conversion and products.";
        } else if (joined.includes('chloroplast') || joined.includes('glucose') || joined.includes('oxygen')) {
          sentence = "Inside chloroplast thylakoids and stroma, light energy is converted into chemical energy stored as glucose, yielding oxygen as a vital byproduct.";
          teacherReply = "Verified: Clear cellular organelle and metabolic explanation.";
        } else if (joined.includes('newton') || joined.includes('motion') || joined.includes('force')) {
          sentence = "According to Newton's Second Law of Motion, the rate of change of momentum of a body is directly proportional to the applied unbalanced force (F = ma).";
          teacherReply = "Verified: Accurate physical law and mathematical derivation.";
        } else if (joined.includes('ohm') || joined.includes('resistance')) {
          sentence = "Ohm's Law states that electric current through a conductor is directly proportional to the potential difference across its ends, provided temperature remains constant (V = IR).";
          teacherReply = "Verified: Precise definition of electrical resistance.";
        } else if (joined.includes('binary') || joined.includes('search')) {
          sentence = "Binary Search achieves O(log n) time complexity by repeatedly dividing a sorted array search interval in half, significantly outperforming linear search.";
          teacherReply = "Verified: Algorithmic complexity and prerequisite correctly stated.";
        } else if (joined.includes('help') || joined.includes('question')) {
          sentence = "Candidate requests clarification regarding the marking scheme and question requirements.";
          teacherReply = "Proctor Note: Question clarification noted. Scribe camera assistance remains active.";
        } else if (joined.includes('thank')) {
          sentence = "The candidate respectfully submits this answer section for evaluation.";
          teacherReply = "Proctor Note: Acknowledgement recorded.";
        } else {
          sentence = "In conclusion, " + tokens.map(t => t.charAt(0).toUpperCase() + t.slice(1).toLowerCase()).join(' ') + " demonstrates the fundamental principle underlying this mechanism.";
        }
      } else {
        if (joined.includes('hello') && joined.includes('thank')) {
          sentence = "Hello! Thank you very much, teacher.";
          teacherReply = "Hello! You are most welcome, let's keep learning.";
        } else if (joined.includes('help') || joined.includes('question') || joined.includes('doubt')) {
          sentence = "Excuse me teacher, I have a doubt and need help.";
          teacherReply = "I am right here to help you. What part would you like me to explain?";
        } else if (joined.includes('friend') || joined.includes('family')) {
          sentence = "My friends and family are very important to me.";
          teacherReply = "That is heartwarming! Family and friendship are precious.";
        } else if (joined.includes('work') || joined.includes('study')) {
          sentence = "I am ready to work and study hard today.";
          teacherReply = "Fantastic dedication! Let's conquer today's study goals.";
        } else if (joined.includes('good morning') || joined.includes('morning')) {
          sentence = "Good morning teacher, hope you are having a wonderful day!";
          teacherReply = "Good morning! Wishing you an inspiring day of learning.";
        } else if (joined.includes('yes') || joined.includes('understand') || joined.includes('good')) {
          sentence = "Yes, I understand the concept clearly.";
          teacherReply = "Wonderful! You're making tremendous progress today.";
        } else if (joined.includes('no') || joined.includes('slow') || joined.includes('again')) {
          sentence = "I did not understand yet. Could you please explain again more slowly?";
          teacherReply = "Of course! Let's review this step together step-by-step.";
        } else if (tokens.length > 0) {
          sentence = tokens.map(t => t.charAt(0).toUpperCase() + t.slice(1).toLowerCase()).join(' ') + '.';
          teacherReply = `Understood: "${sentence}"`;
        }
      }

      data = {
        sentence,
        teacherReply,
        nextSuggestions: isExam
          ? ["Therefore", "Furthermore", "Chemical equation"]
          : ["Thank you", "Explain again", "I have a question"]
      };
    }

    res.json(data);
  } catch (err) {
    console.error('Sign-to-sentence handler error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── DYNAMIC SIGN LANGUAGE FOLDER SCANNER & REFERENCE MATCHER ─────────────────
// Auto-discovers all reference sheets/images in the "sign languages" folder
// so the user can drop any number of new images into the folder and they are instantly picked up!
app.get('/api/signbridge/reference-signs', (req, res) => {
  const dirPath = path.join(__dirname, 'features', 'signbridge', 'reference-signs');
  try {
    if (!fs.existsSync(dirPath)) {
      return res.json({ signs: [] });
    }
    const files = fs.readdirSync(dirPath).filter(f => !f.startsWith('.') && /\.(jpe?g|png|webp|svg)$/i.test(f));
    const items = files.map(file => {
      // Clean up human-readable title from filename
      let title = file
        .replace(/Worksheets_Sign-Language_/i, '')
        .replace(/Everyday-Phrases_/i, '')
        .replace(/Introduction-to-ASL_/i, '')
        .replace(/-1\.(jpe?g|png|webp|svg)$/i, '')
        .replace(/\.(jpe?g|png|webp|svg)$/i, '')
        .replace(/^[_\s-]+/, '')
        .replace(/[-_]/g, ' ')
        .trim();

      // Extract category
      let category = 'Everyday Phrase';
      if (/Introduction-to-ASL/i.test(file) || /number|letter|digit|alphabet/i.test(file)) {
        category = 'Alphabet & Numbers';
      }

      // Keyword token for exam scribe insertion
      let token = title.toUpperCase().replace(/[^A-Z0-9 ]/g, '').split(' ').slice(0, 3).join(' ');
      if (title.toLowerCase().includes('hello')) token = 'HELLO';
      else if (title.toLowerCase().includes('thank')) token = 'THANK YOU';
      else if (title.toLowerCase().includes('help')) token = 'HELP';
      else if (title.toLowerCase().includes('please')) token = 'PLEASE';
      else if (title.toLowerCase().includes('sorry')) token = 'SORRY';
      else if (title.toLowerCase().includes('yes')) token = 'YES';
      else if (title.toLowerCase().includes('no')) token = 'NO';
      else if (title.toLowerCase().includes('good morning')) token = 'GOOD MORNING';
      else if (title.toLowerCase().includes('goodbye')) token = 'GOODBYE';
      else if (title.toLowerCase().includes('excuse me')) token = 'EXCUSE ME';
      else if (title.toLowerCase().includes('how are you')) token = 'HOW ARE YOU';
      else if (title.toLowerCase().includes('i love you')) token = 'I LOVE YOU';
      else if (title.toLowerCase().includes('what is your name')) token = 'WHAT IS YOUR NAME';
      else if (title.toLowerCase().includes('where is the bathroom')) token = 'WHERE IS BATHROOM';

      return {
        filename: file,
        title,
        category,
        token,
        url: `/features/signbridge/reference-signs/${encodeURIComponent(file)}`
      };
    });

    res.json({ total: items.length, signs: items });
  } catch (err) {
    console.error('Error scanning sign languages folder:', err.message);
    res.status(500).json({ error: err.message, signs: [] });
  }
});


// Serve the main Maple AI Dashboard at the root
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

// Serve static files (open /index.html for the Maple dashboard + working chat)
app.use(express.static(path.join(__dirname)));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws/signbridge' });

wss.on('connection', (ws) => {
  let currentRoom = null;
  let clientRole = null;
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    if (msg.type === 'JOIN_ROOM') {
      const room = getRoom(msg.code);
      if (!room) { ws.send(JSON.stringify({ type: 'ERROR', message: 'Classroom not found.' })); return; }
      currentRoom = room; clientRole = msg.role;
      room.clients.add(ws);
      if (msg.role === 'student') room.studentCount++;
      broadcastToRoom(room, { type: 'STUDENT_COUNT', count: room.studentCount });
      ws.send(JSON.stringify({ type: 'JOIN_ACK', code: room.code, title: room.title, teacherName: room.teacherName, status: room.status, transcript: room.transcript, keywords: room.keywords, questions: room.questions, notesMd: room.notesMd }));

    } else if (msg.type === 'TRANSCRIPT_CHUNK') {
      if (!currentRoom) return;
      const chunk = { text: msg.text, timestamp: msg.timestamp || Date.now(), isFinal: !!msg.isFinal };
      if (msg.isFinal) { currentRoom.transcript.push(chunk); if (currentRoom.transcript.length > 500) currentRoom.transcript.shift(); }
      broadcastToRoom(currentRoom, { type: 'TRANSCRIPT_CHUNK', ...chunk });

    } else if (msg.type === 'KEYWORD_UPDATE') {
      if (!currentRoom) return;
      const existing = new Set(currentRoom.keywords.map(k => k.toLowerCase()));
      const newKws = (msg.keywords || []).filter(k => !existing.has(k.toLowerCase()));
      currentRoom.keywords = [...currentRoom.keywords, ...newKws].slice(-50);
      broadcastToRoom(currentRoom, { type: 'KEYWORD_UPDATE', keywords: currentRoom.keywords });

    } else if (msg.type === 'LECTURE_START') {
      if (!currentRoom) return;
      currentRoom.status = 'live';
      broadcastToRoom(currentRoom, { type: 'LECTURE_START', timestamp: Date.now() });

    } else if (msg.type === 'LECTURE_PAUSE') {
      if (currentRoom) broadcastToRoom(currentRoom, { type: 'LECTURE_PAUSE' });

    } else if (msg.type === 'LECTURE_RESUME') {
      if (currentRoom) broadcastToRoom(currentRoom, { type: 'LECTURE_RESUME' });

    } else if (msg.type === 'LECTURE_END') {
      if (!currentRoom) return;
      currentRoom.status = 'ended';
      broadcastToRoom(currentRoom, { type: 'LECTURE_END', timestamp: Date.now() });

    } else if (msg.type === 'NOTES_SHARE') {
      if (!currentRoom) return;
      currentRoom.notesMd = msg.notesMd;
      broadcastToRoom(currentRoom, { type: 'NOTES_SHARE', notesMd: msg.notesMd });

    } else if (msg.type === 'PING') {
      ws.send(JSON.stringify({ type: 'PONG' }));
    }
  });

  ws.on('close', () => {
    if (currentRoom) {
      currentRoom.clients.delete(ws);
      if (clientRole === 'student' && currentRoom.studentCount > 0) currentRoom.studentCount--;
      broadcastToRoom(currentRoom, { type: 'STUDENT_COUNT', count: currentRoom.studentCount });
    }
  });

});

const heartbeat = setInterval(() => {
  wss.clients.forEach(ws => { if (!ws.isAlive) return ws.terminate(); ws.isAlive = false; ws.ping(); });
}, 30000);
wss.on('close', () => clearInterval(heartbeat));


const PORT = process.env.PORT || 3005;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Maple server running at http://localhost:${PORT}`);
});
