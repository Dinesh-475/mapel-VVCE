/* MapleAnalytics keeps its established public API while storing activity on the
 * server. An in-memory view supports the existing synchronous insight helpers;
 * a short-lived sessionStorage queue retries consented events while offline. */
const MapleAnalytics = (() => {
  const QUEUE_KEY = 'maple_activity_retry_queue';
  const CONSENT_KEY = 'maple_activity_consent';
  const state = { allowed: false, permissionReady: false, pending: [], queue: [], sessions: [], visits: {}, focusEvents: [], activeSession: null, flushPromise: null };
  let pageSession = null;

  let permissionPromise = null;
  let initialized = false;
  function safeSessionGet(key, fallback) {
    try { return sessionStorage.getItem(key) ?? fallback; } catch (_) { return fallback; }
  }
  function loadQueue() { try { const value = JSON.parse(safeSessionGet(QUEUE_KEY, '[]')); return Array.isArray(value) ? value : []; } catch (_) { return []; } }
  function saveQueue() {
    try { sessionStorage.setItem(QUEUE_KEY, JSON.stringify(state.queue.slice(-100))); } catch (_) {}
  }
  function eventId() {
    return globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 18)}`;
  }
  function featureName() {
    const path = location.pathname;
    if (path.startsWith('/read')) return 'reading-assistant';
    if (path.startsWith('/phonics')) return 'phonics';
    if (path.startsWith('/games')) return 'games';
    if (path.startsWith('/audio')) return 'audio';
    if (path.startsWith('/write')) return 'writing';
    if (path.startsWith('/screen')) return 'screening';
    if (path.startsWith('/story')) return 'visual-story';
    if (path.startsWith('/mindmap')) return 'mind-mapping';
    if (path.startsWith('/speak')) return 'text-to-speech';
    if (path.startsWith('/tasks')) return 'tasks';
    return 'home';
  }
  async function jsonFetch(url, options = {}) {
    const response = await fetch(url, { credentials: 'same-origin', ...options });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) { const error = new Error(data.error || `Request failed (${response.status})`); error.status = response.status; throw error; }
    return data;
  }
  function checkPermission() {
    if (permissionPromise) return permissionPromise;
    permissionPromise = (async () => {
    try {
      const { user } = await jsonFetch('/api/me');
      const consent = await jsonFetch('/api/consent/status');
      state.allowed = Boolean(user && !user.guest && user.role === 'student' && consent.accepted);
      if (state.allowed) {
        try { sessionStorage.setItem(CONSENT_KEY, 'yes'); } catch (_) {}
        state.queue = loadQueue();
        await hydrate();
      } else {
        state.queue = []; state.pending = [];
        try { sessionStorage.removeItem(QUEUE_KEY); sessionStorage.removeItem(CONSENT_KEY); } catch (_) {}
      }
    } catch (_) {
      state.allowed = safeSessionGet(CONSENT_KEY, '') === 'yes';
      state.queue = state.allowed ? loadQueue() : [];
    }
    state.permissionReady = true;
    if (state.allowed) {
      for (const item of state.pending.splice(0)) enqueue(item);
      flushQueue();
    }
    return state.allowed;
    })();
    return permissionPromise;
  }
  function createEvent(type, fields = {}) {
    return { eventId: eventId(), feature: fields.feature || featureName(), eventType: type, durationMs: fields.durationMs ?? null, correct: fields.correct ?? null, meta: fields.meta || {} };
  }
  function track(type, fields = {}, options = {}) {
    const item = createEvent(type, fields);
    if (!state.permissionReady) state.pending.push({ item, beacon: options.beacon === true });
    else if (state.allowed) enqueue({ item, beacon: options.beacon === true });
    return item.eventId;
  }
  function enqueue(queued) {
    if (!state.allowed) return;
    state.queue.push(queued);
    if (state.queue.length > 100) state.queue.splice(0, state.queue.length - 100);
    saveQueue();
    flushQueue();
  }
  async function flushQueue() {
    if (state.flushPromise || !state.allowed || !state.queue.length) return state.flushPromise;
    state.flushPromise = (async () => {
      while (state.allowed && state.queue.length && navigator.onLine !== false) {
        const queued = state.queue[0];
        if (queued.beacon && navigator.sendBeacon) {
          const sent = navigator.sendBeacon('/api/activity/events', new Blob([JSON.stringify(queued.item)], { type: 'application/json' }));
          if (sent) { state.queue.shift(); saveQueue(); continue; }
        }
        try {
          await jsonFetch('/api/activity/events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(queued.item), keepalive: queued.beacon });
          state.queue.shift(); saveQueue();
          try {
            if (typeof BroadcastChannel !== 'undefined') new BroadcastChannel('maple-progress').postMessage({ at: Date.now() });
            localStorage.setItem('maple_progress_ping', String(Date.now()));
          } catch (_) {}
        } catch (error) {
          if (error.status && error.status < 500 && error.status !== 429) {
            state.queue.shift(); saveQueue();
            if (error.status === 401 || error.status === 403) { state.allowed = false; state.queue = []; saveQueue(); break; }
            continue;
          }
          break;
        }
      }
    })().finally(() => { state.flushPromise = null; });
    return state.flushPromise;
  }
  function hydrateFrom(events) {
    state.sessions = []; state.visits = {}; state.focusEvents = [];
    const sessions = new Map();
    for (const event of events) {
      const meta = event.meta || {};
      if (event.event_type === 'session_start') {
        const session = { id: meta.sessionId, domain: meta.domain || event.feature, startedAt: Date.parse(event.at), questions: [], skippedCount: 0, totalCorrect: 0, totalWrong: 0 };
        sessions.set(session.id, session);
      } else if (event.event_type === 'answer') {
        const session = sessions.get(meta.sessionId);
        if (session) { session.questions.push({ responseTimeMs: event.duration_ms || 0, correct: Boolean(event.correct), domain: meta.domain || session.domain, answeredAt: Date.parse(event.at) }); if (event.correct) session.totalCorrect++; else session.totalWrong++; }
      } else if (event.event_type === 'session_end') {
        const session = sessions.get(meta.sessionId) || { id: meta.sessionId, domain: event.feature, startedAt: Date.parse(event.at), questions: [], totalCorrect: 0, totalWrong: 0 };
        session.endedAt = Date.parse(event.at); session.durationMs = event.duration_ms || 0; session.totalCorrect = Number(meta.totalCorrect ?? session.totalCorrect); session.totalWrong = Number(meta.totalWrong ?? session.totalWrong); state.sessions.push(session);
      } else if (event.event_type === 'page_visit') {
        const page = meta.page || event.feature; const visit = state.visits[page] ||= { count: 0, timestamps: [] }; visit.count++; visit.timestamps.push(Date.parse(event.at));
      } else if (event.event_type === 'focus_session') state.focusEvents.push(meta);
    }
    state.sessions.sort((a, b) => a.startedAt - b.startedAt);
  }
  async function hydrate() {
    try { const { events } = await jsonFetch('/api/activity/events?limit=1000'); hydrateFrom(events); } catch (_) {}
  }

  function startSession(domain) {
    const session = { id: eventId(), domain, startedAt: Date.now(), questions: [], skippedCount: 0, totalCorrect: 0, totalWrong: 0 };
    track('session_start', { feature: featureName(), meta: { sessionId: session.id, domain, startedAt: session.startedAt } });
    state.activeSession = session;
    return session;
  }
  function recordAnswer(session, { responseTimeMs = 0, correct = false, domain } = {}) {
    const answeredAt = Date.now();
    const answer = { responseTimeMs: Math.max(0, Number(responseTimeMs) || 0), correct: Boolean(correct), domain: domain || session.domain, answeredAt };
    session.questions.push(answer);
    if (answer.correct) session.totalCorrect++; else session.totalWrong++;
    track('answer', { feature: featureName(), durationMs: answer.responseTimeMs, correct: answer.correct, meta: { sessionId: session.id, domain: answer.domain } });
  }
  function endSession(session) {
    if (!session || session.endedAt) return;
    session.endedAt = Date.now(); session.durationMs = Math.max(0, session.endedAt - session.startedAt);
    state.sessions.push(session);
    track('session_end', { feature: featureName(), durationMs: session.durationMs, correct: session.totalCorrect, meta: { sessionId: session.id, totalCorrect: session.totalCorrect, totalWrong: session.totalWrong, questionCount: session.questions.length } });
    if (state.activeSession?.id === session.id) state.activeSession = null;
  }
  function recordOutcome(correct, details = {}) {
    if (!state.activeSession) state.activeSession = startSession(details.domain || featureName());
    recordAnswer(state.activeSession, { responseTimeMs: details.responseTimeMs ?? (Date.now() - (details.startedAt || Date.now())), correct, domain: details.domain });
  }
  function recordPageVisit(pageName) {
    const page = String(pageName || document.title || 'Unknown').replace(/^Maple AI - /, '').trim();
    const visit = state.visits[page] ||= { count: 0, timestamps: [] }; visit.count++; visit.timestamps.push(Date.now());
    track('page_visit', { feature: 'attendance', meta: { page, path: location.pathname } });
  }

  function startFocusTracking() {
    const pageLoadedAt = Date.now();
    const focus = { page: document.title, pageLoadedAt, tabSwitches: 0, totalBlurMs: 0, totalIdleMs: 0, idleEvents: 0, lastBlurAt: null, idleStartedAt: null, lastInteractionAt: Date.now(), scrollEvents: 0, clickEvents: 0 };
    const interact = () => { const now = Date.now(); if (focus.idleStartedAt) { focus.totalIdleMs += now - focus.idleStartedAt; focus.idleStartedAt = null; } focus.lastInteractionAt = now; };
    const visibility = () => { if (document.visibilityState === 'hidden') { focus.tabSwitches++; focus.lastBlurAt = Date.now(); } else if (focus.lastBlurAt) { focus.totalBlurMs += Date.now() - focus.lastBlurAt; focus.lastBlurAt = null; } };
    const scroll = () => { focus.scrollEvents++; interact(); }; const click = () => { focus.clickEvents++; interact(); };
    const idleTimer = setInterval(() => { if (Date.now() - focus.lastInteractionAt > 15000 && !focus.idleStartedAt) { focus.idleStartedAt = Date.now(); focus.idleEvents++; } }, 5000);
    let stopped = false;
    const finish = () => {
      if (stopped) return; stopped = true; clearInterval(idleTimer);
      const now = Date.now(); if (focus.idleStartedAt) focus.totalIdleMs += now - focus.idleStartedAt; if (focus.lastBlurAt) focus.totalBlurMs += now - focus.lastBlurAt;
      focus.totalTimeMs = now - pageLoadedAt; focus.activeTimeMs = Math.max(0, focus.totalTimeMs - focus.totalBlurMs - focus.totalIdleMs); focus.endedAt = now;
      state.focusEvents.push(focus);
      track('focus_session', { feature: featureName(), durationMs: focus.activeTimeMs, meta: focus }, { beacon: true });
      if (pageSession) endSession(pageSession);
      if (state.activeSession && state.activeSession !== pageSession) endSession(state.activeSession);
      document.removeEventListener('visibilitychange', visibility); document.removeEventListener('mousemove', interact); document.removeEventListener('keydown', interact); document.removeEventListener('scroll', scroll); document.removeEventListener('click', click); window.removeEventListener('pagehide', finish);
    };
    document.addEventListener('visibilitychange', visibility); document.addEventListener('mousemove', interact, { passive: true }); document.addEventListener('keydown', interact, { passive: true }); document.addEventListener('scroll', scroll, { passive: true }); document.addEventListener('click', click, { passive: true }); window.addEventListener('pagehide', finish, { once: true });
    pageSession = startSession(featureName());
    return finish;
  }

  function computeSpeedInsights() {
    const sessions = getSessions(); if (!sessions.length) return null;
    const values = {}; const all = [];
    sessions.forEach((session) => session.questions.forEach((q) => { const sec = q.responseTimeMs / 1000; all.push(sec); (values[q.domain || session.domain] ||= []).push(sec); }));
    if (!all.length) return null;
    const avg = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
    const domainSpeeds = {}; let fastestDomain = ''; let slowestDomain = ''; let min = Infinity; let max = 0;
    for (const [domain, times] of Object.entries(values)) { const value = avg(times); domainSpeeds[domain] = Math.round(value * 10) / 10; if (value < min) { min = value; fastestDomain = domain; } if (value > max) { max = value; slowestDomain = domain; } }
    return { avgResponseTimeSec: Math.round(avg(all) * 10) / 10, fastestDomain, slowestDomain, domainSpeeds, sessionSpeeds: sessions.map((s) => ({ domain: s.domain, avgSec: s.questions.length ? Math.round(avg(s.questions.map((q) => q.responseTimeMs / 1000)) * 10) / 10 : 0, date: new Date(s.startedAt).toLocaleDateString() })), totalQuestions: all.length };
  }
  function computeFocusInsights() {
    const events = getFocusEvents(); if (!events.length) return null;
    const total = events.reduce((sum, e) => ({ active: sum.active + (e.activeTimeMs || 0), time: sum.time + (e.totalTimeMs || 0), switches: sum.switches + (e.tabSwitches || 0), idle: sum.idle + (e.totalIdleMs || 0), idleEvents: sum.idleEvents + (e.idleEvents || 0) }), { active: 0, time: 0, switches: 0, idle: 0, idleEvents: 0 });
    const pct = total.time ? Math.round(total.active / total.time * 100) : 100;
    const insights = [];
    if (total.switches > 3) insights.push({ type: 'warning', text: `You switched tabs ${total.switches} times across sessions.` });
    if (total.idleEvents > 2) insights.push({ type: 'warning', text: `${total.idleEvents} idle periods were detected. Consider shorter sessions.` });
    insights.push(pct >= 80 ? { type: 'positive', text: `Your overall focus stability is strong at ${pct}%.` } : { type: 'warning', text: `Focus stability is at ${pct}%. Consider shorter learning blocks.` });
    return { focusStabilityPct: pct, tabSwitches: total.switches, totalIdleSec: Math.round(total.idle / 1000), totalActiveSec: Math.round(total.active / 1000), idleEvents: total.idleEvents, timeline: events.slice(-7).map((e) => ({ page: (e.page || 'Page').replace('Maple AI - ', ''), focusPct: e.totalTimeMs ? Math.round(e.activeTimeMs / e.totalTimeMs * 100) : 100 })), insights };
  }
  function computeVisitInsights() {
    const visits = getPageVisits(); const sorted = Object.entries(visits).map(([page, data]) => ({ page, count: data.count, timestamps: data.timestamps })).sort((a, b) => b.count - a.count);
    if (!sorted.length) return null;
    const weekAgo = Date.now() - 7 * 86400000;
    const weekly = sorted.map((item) => ({ ...item, thisWeek: item.timestamps.filter((time) => time > weekAgo).length })).sort((a, b) => b.thisWeek - a.thisWeek);
    const insights = [];
    if (weekly[0]?.thisWeek >= 3) insights.push({ type: 'memory', text: `${weekly[0].page} was revisited ${weekly[0].thisWeek} times this week.` });
    if (weekly[1]?.thisWeek >= 2) insights.push({ type: 'revision', text: `${weekly[1].page} is also frequently revisited.` });
    return { topVisits: weekly.slice(0, 8), insights };
  }
  function computeTestInsights() {
    const sessions = getSessions(); if (!sessions.length) return null;
    let correct = 0; let total = 0; const errors = {}; const times = [];
    sessions.forEach((s) => { correct += s.totalCorrect || 0; total += s.questions.length; s.questions.forEach((q) => { times.push(q.responseTimeMs / 1000); if (!q.correct) errors[q.domain || s.domain] = (errors[q.domain || s.domain] || 0) + 1; }); });
    if (!total) return null;
    const accuracy = Math.round(correct / total * 100); const avgResponseSec = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length * 10) / 10 : 0;
    const weakestDomain = Object.entries(errors).sort((a, b) => b[1] - a[1])[0]?.[0] || 'None';
    const confidenceScore = Math.min(100, Math.round(accuracy * 0.7 + (100 - (times.length ? Math.min(100, avgResponseSec / 30 * 100) : 50)) * 0.3));
    return { accuracy, avgResponseSec, weakestDomain, confidenceScore, totalSessions: sessions.length, totalQuestions: total };
  }

  async function initialize() {
    if (initialized) return;
    initialized = true;
    const allowed = await checkPermission();
    if (!allowed) return;
    recordPageVisit(document.title.replace('Maple AI - ', '').trim() || 'Unknown');
    startFocusTracking();
  }
  window.addEventListener('online', flushQueue);
  document.addEventListener('DOMContentLoaded', initialize, { once: true });

  return {
    ready: () => state.permissionReady ? Promise.resolve(state.allowed) : checkPermission(),
    track,
    startSession,
    recordAnswer,
    recordOutcome,
    endSession,
    recordPageVisit,
    getPageVisits: () => JSON.parse(JSON.stringify(state.visits)),
    getFocusEvents: () => state.focusEvents.slice(),
    getSessions: () => state.sessions.slice(),
    startFocusTracking,
    computeSpeedInsights,
    computeFocusInsights,
    computeVisitInsights,
    computeTestInsights,
  };
})();
window.MapleAnalytics = MapleAnalytics;
