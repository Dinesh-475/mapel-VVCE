'use strict';

const $ = (id) => document.getElementById(id);
const state = { user: null, students: [], selectedId: null, events: [], screening: { sessions: [], scores: [] }, period: 30 };
const TEST_NAMES = { phonological: 'Phonological awareness', nonword: 'Nonword reading', ran: 'Rapid naming', orthographic: 'Orthographic choice', spelling: 'Spelling', passage: 'Passage reading', working_memory: 'Working memory', visual_motor_number: 'Visual motor / number' };
const FEATURE_NAMES = { 'reading-assistant': 'Reading assistant', phonics: 'Phonics', games: 'Learning games', audio: 'Audio learning', 'visual-story': 'Visual story', mindmap: 'Mind mapping', 'adhd-focus-buddy': 'Focus practice' };

function setNotice(message, type = '') { const node = $('notice'); node.textContent = message; node.className = `notice visible${type ? ` ${type}` : ''}`; }
function clearNotice() { $('notice').className = 'notice'; }
function safeDate(value) { const date = new Date(value); return Number.isNaN(date.getTime()) ? null : date; }
function prettyDate(value) { const d = safeDate(value); return d ? new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(d) : '—'; }
function pct(value) { return `${Math.round(value * 100)}%`; }
function mins(value) { const m = Math.round(value / 60000); return m < 60 ? `${m} min` : `${(m / 60).toFixed(1)} h`; }
function eventDate(e) { return safeDate(e.at || e.created_at); }
function inRange(date) { if (!date || state.period === 'all') return true; return date.getTime() >= Date.now() - Number(state.period) * 86400000; }
function eventDuration(e) { const n = Number(e.duration_ms); return Number.isFinite(n) && n > 0 ? n : 0; }
function readMeta(e) { if (e.meta && typeof e.meta === 'object') return e.meta; try { return JSON.parse(e.meta_json || '{}'); } catch (_) { return {}; } }

async function getJson(url) {
  const response = await fetch(url, { credentials: 'same-origin', headers: { Accept: 'application/json' } });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || `Request failed (${response.status})`);
  return payload;
}

async function init() {
  $('generated-date').textContent = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date());
  $('period-select').addEventListener('change', () => { state.period = $('period-select').value === 'all' ? 'all' : Number($('period-select').value); render(); });
  $('student-picker').addEventListener('change', async (event) => { state.selectedId = Number(event.target.value); await loadLearner(); });
  $('download-report').addEventListener('click', () => window.print());
  try {
    const me = await getJson('/api/me');
    state.user = me.user;
    if (!state.user || state.user.guest) {
      $('learner-name').textContent = 'Guest learner';
      $('account-link').textContent = 'Sign in to save';
      setNotice('You are viewing an empty guest record. Sign in and save activity to build a progress report.');
      render(); return;
    }
    $('account-link').textContent = 'Home';
    $('account-link').href = '/home';
    if (state.user.role === 'doctor') {
      const data = await getJson('/api/doctor/students'); state.students = data.students || [];
      preparePicker(state.students);
      if (!state.students.length) { $('learner-name').textContent = state.user.name; setNotice('No approved learner records are linked to this clinician account.'); render(); return; }
    } else if (state.user.role === 'guardian') {
      const data = await getJson('/api/guardian/students'); state.students = data.students || [];
      preparePicker(state.students);
      if (!state.students.length) { $('learner-name').textContent = state.user.name; setNotice('No learner records are linked to this guardian account.'); render(); return; }
    } else state.selectedId = state.user.id;
    await loadLearner();
  } catch (error) {
    $('learner-name').textContent = 'Unavailable';
    setNotice(`${error.message}. Sign in or refresh the page to load authorized learner records.`, 'error');
    render();
  }
}

function preparePicker(students) {
  const wrap = $('student-picker-wrap');
  wrap.hidden = false;
  const picker = $('student-picker'); picker.replaceChildren();
  students.forEach((student) => { const option = document.createElement('option'); option.value = student.id; option.textContent = student.name; picker.append(option); });
  if (students.length) { state.selectedId = Number(students[0].id); picker.value = String(state.selectedId); }
}

async function loadLearner() {
  try {
    setNotice('Loading recorded learning and screening measures…');
    const student = state.students.find((item) => Number(item.id) === Number(state.selectedId)) || state.user;
    $('learner-name').textContent = student?.name || 'Learner';
    const [activity, screening] = await Promise.all([
      getJson(`/api/activity/events?userId=${encodeURIComponent(state.selectedId)}&limit=1000`),
      getJson(`/api/screening/history/${encodeURIComponent(state.selectedId)}`),
    ]);
    state.events = activity.events || [];
    state.screening = screening;
    clearNotice();
    if (state.events.length >= 1000 || (screening.sessions || []).length >= 100) setNotice('Showing the most recent 1,000 learning events and up to 100 screening sessions. Older records may not appear in this report.');
    else if (!state.events.length && !(screening.scores || []).length) setNotice('No saved activity in this record yet. Measures will appear after learning or screening activity is completed.');
    render();
  } catch (error) {
    state.events = []; state.screening = { sessions: [], scores: [] };
    setNotice(`${error.message}. This account may not have approved access to the selected learner.`, 'error');
    render();
  }
}

function filteredData() {
  const events = state.events.filter((e) => inRange(eventDate(e)));
  const sessions = (state.screening.sessions || []).filter((s) => inRange(s.started_at && safeDate(s.started_at)));
  const allowed = new Set(sessions.map((s) => Number(s.id)));
  const scores = (state.screening.scores || []).filter((s) => allowed.has(Number(s.session_id)));
  return { events, sessions, scores };
}

function completedLearningDurations(events) {
  const endings = events.filter((e) => e.event_type === 'session_end');
  const special = events.filter((e) => ['reading_complete', 'audio_end'].includes(e.event_type));
  let total = endings.reduce((sum, e) => sum + eventDuration(e), 0);
  let distinct = endings.length;
  special.forEach((e) => {
    const date = eventDate(e)?.getTime() || 0;
    const matched = endings.some((end) => end.feature === e.feature && Math.abs((eventDate(end)?.getTime() || 0) - date) < 10 * 60000);
    if (!matched) { total += eventDuration(e); distinct++; }
  });
  return { total, distinct };
}

function render() {
  const { events, sessions, scores } = filteredData();
  const days = state.period === 'all' ? null : Number(state.period);
  $('report-period').textContent = days ? `Last ${days} days` : 'All recorded';
  const answers = events.filter((e) => e.event_type === 'answer' && e.correct !== null && e.correct !== undefined);
  const correct = answers.filter((e) => e.correct === true || Number(e.correct) === 1).length;
  const duration = completedLearningDurations(events);
  const reads = events.filter((e) => e.event_type === 'reading_complete');
  let words = 0; let readMs = 0;
  reads.forEach((event) => { const n = Number(readMeta(event).wordsRead); if (Number.isFinite(n) && n > 0) words += n; readMs += eventDuration(event); });
  $('practice-time').textContent = mins(duration.total);
  $('practice-detail').textContent = duration.total ? `${duration.distinct} completed learning sessions · elapsed time may include pauses` : 'No completed learning duration saved';
  $('session-count').textContent = String(duration.distinct + sessions.filter((s) => s.status === 'completed').length);
  $('session-detail').textContent = `${duration.distinct} learning · ${sessions.filter((s) => s.status === 'completed').length} screening`;
  $('answer-accuracy').textContent = answers.length ? pct(correct / answers.length) : '—';
  $('accuracy-detail').textContent = answers.length ? `${correct} correct of ${answers.length} scored answers` : 'No scored practice answers recorded';
  $('reading-rate').textContent = words && readMs ? `${Math.round(words / (readMs / 60000))} wpm` : '—';
  $('reading-detail').textContent = words && readMs ? `${words} words across ${reads.length} completed reads` : 'Needs words and duration on a completed read';
  $('event-count').textContent = `${events.length} ${events.length === 1 ? 'event' : 'events'}`;
  $('screening-count').textContent = `${scores.length} ${scores.length === 1 ? 'measure' : 'measures'}`;
  renderChart(events, days);
  renderDomains(answers);
  renderReading(reads, words, readMs);
  renderScreening(scores, sessions);
  renderReview(answers, duration, reads, sessions, scores);
  document.title = `Progress report - ${$('learner-name').textContent} - DyslexiAide`;
}

function renderDomains(answers) {
  const container = $('domain-list'); container.replaceChildren();
  if (!answers.length) { container.innerHTML = '<p class="empty-inline">No scored answers in this period.</p>'; return; }
  const groups = new Map();
  answers.forEach((event) => { const meta = readMeta(event); const key = String(meta.domain || FEATURE_NAMES[event.feature] || event.feature || 'Other').replaceAll('-', ' '); const item = groups.get(key) || { total: 0, correct: 0 }; item.total++; if (event.correct === true || Number(event.correct) === 1) item.correct++; groups.set(key, item); });
  [...groups.entries()].sort((a, b) => (b[1].total - a[1].total) || a[0].localeCompare(b[0])).forEach(([name, data]) => {
    const row = document.createElement('div'); row.className = 'domain-row';
    const label = document.createElement('div'); label.className = 'domain-label'; label.textContent = name;
    const track = document.createElement('div'); track.className = 'bar-track'; const fill = document.createElement('div'); fill.className = 'bar-fill'; fill.style.width = `${data.correct / data.total * 100}%`; track.append(fill);
    const value = document.createElement('div'); value.className = 'domain-value'; value.textContent = pct(data.correct / data.total);
    const detail = document.createElement('div'); detail.className = 'domain-sub'; detail.textContent = `${data.correct} correct of ${data.total} scored answers`;
    row.append(label, track, value, detail); container.append(row);
  });
}

function renderReading(reads, words, readMs) {
  const target = $('reading-summary'); target.replaceChildren();
  if (!reads.length || !words || !readMs) { target.innerHTML = '<p class="empty-inline">No completed reading sessions with both word count and duration were recorded in this period.</p>'; return; }
  const rates = reads.map((event) => ({ words: Number(readMeta(event).wordsRead) || 0, ms: eventDuration(event) })).filter((item) => item.words > 0 && item.ms > 0).map((item) => item.words / (item.ms / 60000));
  const avg = words / (readMs / 60000);
  const sorted = [...rates].sort((a, b) => a - b); const middle = Math.floor(sorted.length / 2); const median = sorted.length ? sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2 : 0;
  const first = reads[0]; const latest = reads[reads.length - 1];
  [['Mean rate', `${Math.round(avg)} wpm`], ['Median session', `${Math.round(median)} wpm`], ['Recorded reads', String(reads.length)]].forEach(([label, value]) => {
    const item = document.createElement('div'); item.className = 'reading-stat'; const l = document.createElement('span'); l.textContent = label; const v = document.createElement('strong'); v.textContent = value; item.append(l, v); target.append(item);
  });
  const note = document.createElement('p'); note.className = 'reading-note'; note.textContent = `Rates use only completed reads where words read and elapsed time were saved. Earliest: ${prettyDate(first.at)} · Latest: ${prettyDate(latest.at)}. This measure does not assess reading comprehension or age-based norms.`; target.append(note);
}

function renderScreening(scores, sessions) {
  const body = $('screening-rows'); body.replaceChildren();
  if (!scores.length) { const row = document.createElement('tr'); const cell = document.createElement('td'); cell.colSpan = 7; cell.className = 'empty-cell'; cell.textContent = 'No screening measures recorded in this period.'; row.append(cell); body.append(row); return; }
  const sessionById = new Map(sessions.map((s) => [Number(s.id), s]));
  scores.sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at))).forEach((score) => {
    const session = sessionById.get(Number(score.session_id)); const row = document.createElement('tr');
    const values = [prettyDate(session?.started_at || score.updated_at), TEST_NAMES[score.test_key] || score.test_key.replaceAll('_', ' '), Number(score.n_items) || 0, Number.isFinite(Number(score.accuracy)) ? pct(Number(score.accuracy)) : '—', Number(score.median_response_ms) > 0 ? `${(Number(score.median_response_ms) / 1000).toFixed(1)} s` : '—', Number(score.incorrect_items) || 0, Number(score.completed) === 1 ? 'Complete' : 'Partial'];
    values.forEach((value) => { const cell = document.createElement('td'); cell.textContent = String(value); row.append(cell); }); body.append(row);
  });
}

function renderReview(answers, duration, reads, sessions, scores) {
  const list = $('review-points'); list.replaceChildren(); const points = [];
  if (state.events.length >= 1000 || (state.screening.sessions || []).length >= 100) points.push('Data coverage is capped to the most recent 1,000 learning events and up to 100 screening sessions; older records may be missing from this report.');
  points.push(answers.length ? `Practice accuracy is ${pct(answers.filter((e) => e.correct === true || Number(e.correct) === 1).length / answers.length)} across ${answers.length} scored answers in this period.` : 'No scored practice answers are available for this period; accuracy cannot be calculated.');
  points.push(duration.total ? `${mins(duration.total)} of saved completed practice time across ${duration.distinct} learning sessions.` : 'Completed learning time is not available because no supported duration records were found.');
  if (reads.length) points.push(`${reads.length} completed reading ${reads.length === 1 ? 'session was' : 'sessions were'} recorded; the displayed rate uses word counts and elapsed times only.`);
  points.push(scores.length ? `${scores.length} screening measure records across ${sessions.length} sessions are listed above. Compare repeated observations in context; no diagnostic threshold is applied here.` : 'No completed screening measures are available in the selected period.');
  const sessionById = new Map(sessions.map((session) => [Number(session.id), session]));
  const repeated = new Map();
  scores.filter((score) => Number(score.completed) === 1 && Number(score.n_items) >= 5).forEach((score) => {
    const session = sessionById.get(Number(score.session_id)); if (!session) return;
    const key = `${score.test_key}:${session.age_band}`; const rows = repeated.get(key) || [];
    rows.push({ score, session }); repeated.set(key, rows);
  });
  for (const rows of repeated.values()) {
    rows.sort((a, b) => String(a.session.started_at).localeCompare(String(b.session.started_at)));
    if (rows.length < 2) continue;
    const earlier = rows[0]; const later = rows[rows.length - 1];
    const delta = (Number(later.score.accuracy) - Number(earlier.score.accuracy)) * 100;
    const direction = delta > 0 ? 'higher' : delta < 0 ? 'lower' : 'unchanged';
    points.push(`${TEST_NAMES[later.score.test_key] || later.score.test_key}: recorded accuracy was ${Math.abs(delta).toFixed(0)} percentage points ${direction} across ${earlier.score.n_items} and ${later.score.n_items} items (${prettyDate(earlier.session.started_at)} to ${prettyDate(later.session.started_at)}). This is a raw descriptive comparison, not a standardized change score.`);
  }
  points.forEach((point) => { const li = document.createElement('li'); li.textContent = point; list.append(li); });
}

function renderChart(events, days) {
  const svg = $('trend-chart'); svg.replaceChildren();
  const buckets = new Map(); const now = new Date();
  const start = days === 7 ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6) : days ? new Date(now.getTime() - days * 86400000) : null;
  const usable = events.filter((e) => eventDate(e));
  if (days === 7) {
    for (let i = 0; i < 7; i++) { const date = new Date(start); date.setDate(date.getDate() + i); buckets.set(date.toISOString().slice(0, 10), { label: new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(date), minutes: 0, correct: 0, total: 0 }); }
  } else if (days === null) {
    const dates = usable.map(eventDate).sort((a, b) => a - b);
    let cursor = dates[0] ? new Date(dates[0].getFullYear(), dates[0].getMonth(), 1) : null;
    while (cursor && cursor <= now) {
      const key = cursor.toISOString().slice(0, 10);
      buckets.set(key, { label: new Intl.DateTimeFormat(undefined, { month: 'short', year: '2-digit' }).format(cursor), minutes: 0, correct: 0, total: 0 });
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
    }
  } else {
    const dates = usable.map(eventDate).sort((a, b) => a - b);
    let cursor = start ? new Date(start) : dates[0] ? new Date(dates[0]) : null;
    if (cursor) { cursor.setHours(0, 0, 0, 0); cursor.setDate(cursor.getDate() - (cursor.getDay() + 6) % 7); while (cursor <= now) { const key = cursor.toISOString().slice(0, 10); buckets.set(key, { label: new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(cursor), minutes: 0, correct: 0, total: 0 }); cursor = new Date(cursor); cursor.setDate(cursor.getDate() + 7); } }
  }
  const ends = completedLearningDurationsPerEvent(usable);
  usable.forEach((event) => {
    const date = eventDate(event); if (start && date < start) return;
    const keyDate = new Date(date); keyDate.setHours(0, 0, 0, 0);
    if (days === null) keyDate.setDate(1);
    else if (days !== 7) keyDate.setDate(keyDate.getDate() - (keyDate.getDay() + 6) % 7);
    const bucket = buckets.get(keyDate.toISOString().slice(0, 10)); if (!bucket) return;
    if (ends.has(event)) bucket.minutes += eventDuration(event) / 60000;
    if (event.event_type === 'answer' && event.correct !== null && event.correct !== undefined) { bucket.total++; if (event.correct === true || Number(event.correct) === 1) bucket.correct++; }
  });
  const list = [...buckets.values()]; const width = 760, left = 45, right = 18, top = 18, bottom = 32, plotW = width - left - right, plotH = 175;
  if (!list.length || !list.some((bucket) => bucket.total || bucket.minutes)) { const t = svgEl('text', { x: width / 2, y: 112, 'text-anchor': 'middle', class: 'chart-empty' }); t.textContent = 'No recorded activity for this period'; svg.append(t); return; }
  [0, .5, 1].forEach((fraction) => { const y = top + plotH * fraction; svg.append(svgEl('line', { x1: left, y1: y, x2: width - right, y2: y, class: 'chart-grid' })); const label = svgEl('text', { x: 5, y: y + 4, class: 'chart-label' }); label.textContent = `${Math.round((1 - fraction) * 100)}%`; svg.append(label); });
  const maxMins = Math.max(5, ...list.map((item) => item.minutes));
  const xAt = (index) => left + (list.length <= 1 ? plotW / 2 : index * plotW / (list.length - 1));
  const yPct = (index) => top + plotH * (1 - (list[index].total ? list[index].correct / list[index].total : 0));
  const yMins = (index) => top + plotH * (1 - list[index].minutes / maxMins);
  let accuracyPoints = ''; let open = false;
  list.forEach((item, index) => { if (!item.total) { open = false; return; } accuracyPoints += `${open ? ' L' : ' M'} ${xAt(index)} ${yPct(index)}`; open = true; });
  const minutePoints = list.map((_, index) => `${xAt(index)},${yMins(index)}`).join(' ');
  svg.append(svgEl('polyline', { points: minutePoints, class: 'chart-line-a' }), svgEl('path', { d: accuracyPoints, class: 'chart-line-b' }));
  list.forEach((item, index) => { if (index % Math.max(1, Math.ceil(list.length / 8)) === 0 || index === list.length - 1) { const label = svgEl('text', { x: xAt(index), y: 218, 'text-anchor': 'middle', class: 'chart-label' }); label.textContent = item.label; svg.append(label); } });
}

function completedLearningDurationsPerEvent(events) {
  const endings = events.filter((e) => e.event_type === 'session_end'); const selected = new Set(endings);
  events.filter((e) => ['reading_complete', 'audio_end'].includes(e.event_type)).forEach((e) => { const time = eventDate(e)?.getTime() || 0; if (!endings.some((end) => end.feature === e.feature && Math.abs((eventDate(end)?.getTime() || 0) - time) < 10 * 60000)) selected.add(e); });
  return selected;
}
function svgEl(tag, attrs) { const element = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.entries(attrs).forEach(([key, value]) => element.setAttribute(key, String(value))); return element; }

init();
