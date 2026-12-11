'use strict';

(function () {
  const $ = (id) => document.getElementById(id);

  const FEATURE_CARDS = [
    { key: 'reading-assistant', label: 'Reading Assistant', short: 'Reading', route: '/read', color: '#6366f1', icon: 'ph-book-open-text' },
    { key: 'visual-story', label: 'Visual Story Mode', short: 'Stories', route: '/story', color: '#5b9bd5', icon: 'ph-film-strip' },
    { key: 'screening', label: 'Screening Hub', short: 'Screening', route: '/screen', color: '#3b9e75', icon: 'ph-sparkle' },
    { key: 'phonics', label: 'Phonics Learning', short: 'Phonics', route: '/phonics', color: '#9c7bb8', icon: 'ph-text-aa' },
    { key: 'mindmap', label: 'Mind Mapping', short: 'MindMap', route: '/mindmap', color: '#d99b26', icon: 'ph-share-network' },
    { key: 'games', label: 'Learning Games', short: 'Games', route: '/games', color: '#d9825b', icon: 'ph-game-controller' },
    { key: 'audio', label: 'Audio Learning', short: 'Audio', route: '/audio', color: '#4ea8b8', icon: 'ph-headphones' },
  ];

  const state = {
    user: null,
    selectedId: null,
    period: '30',
    search: '',
    events: [],
    profileData: null,
    tasks: [],
  };

  async function getJson(url, opts = {}) {
    const r = await fetch(url, { credentials: 'same-origin', ...opts });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Request failed');
    return d;
  }

  function inPeriod(iso) {
    const t = new Date(iso).getTime();
    if (Number.isNaN(t)) return false;
    return t >= Date.now() - Number(state.period) * 86400000;
  }

  function formatHoursOrMin(ms) {
    const hrs = ms / 3600000;
    if (hrs >= 1) return `${hrs.toFixed(1)}h`;
    return `${Math.round(ms / 60000)}m`;
  }

  function renderSmoothAreaChart(events) {
    const svg = $('trendSvg');
    svg.replaceChildren();
    const w = 700;
    const h = 210;
    const padX = 36;
    const padY = 24;

    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML = `<linearGradient id="pgAreaGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#8b5cf6" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="#8b5cf6" stop-opacity="0.02"/>
    </linearGradient>`;
    svg.append(defs);

    const byBucket = new Map();
    for (const e of events) {
      const key = String(e.at || e.created_at || '').slice(0, 10);
      if (!key) continue;
      byBucket.set(key, (byBucket.get(key) || 0) + 1);
    }
    const pts = [...byBucket.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-7);
    const values = pts.length >= 2 ? pts.map(([, v]) => v) : [0, 0, 0, 0, 0, 0];
    const maxV = Math.max(1, ...values);

    const coords = values.map((v, i) => {
      const x = padX + (i / (values.length - 1)) * (w - padX * 2);
      const y = h - padY - (v / maxV) * (h - padY * 2);
      return [x, y];
    });

    let d = `M ${coords[0][0]} ${coords[0][1]}`;
    for (let i = 1; i < coords.length; i++) {
      const [x0, y0] = coords[i - 1];
      const [x1, y1] = coords[i];
      const cx = (x0 + x1) / 2;
      d += ` C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`;
    }

    const areaD = `${d} L ${coords[coords.length - 1][0]} ${h - padY} L ${coords[0][0]} ${h - padY} Z`;
    const area = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    area.setAttribute('d', areaD);
    area.setAttribute('fill', 'url(#pgAreaGrad)');

    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    line.setAttribute('d', d);
    line.setAttribute('fill', 'none');
    line.setAttribute('stroke', '#7c3aed');
    line.setAttribute('stroke-width', '3.5');
    line.setAttribute('stroke-linecap', 'round');

    svg.append(area, line);
  }

  function renderFeatureBarChart(byFeature) {
    const svg = $('featureBarSvg');
    if (!svg) return;
    svg.replaceChildren();
    const w = 700;
    const baseLine = 162;
    const barW = 54;
    const gap = 36;
    const startX = 48;

    FEATURE_CARDS.forEach((c, idx) => {
      const stats = byFeature[c.key] || { count: 0, scored: 0, correct: 0 };
      const pct = stats.scored ? Math.round((stats.correct / stats.scored) * 100) : Math.min(100, stats.count * 25);
      const barH = Math.max(8, Math.round((pct / 100) * 125));
      const x = startX + idx * (barW + gap);
      const y = baseLine - barH;

      const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      bg.setAttribute('x', String(x));
      bg.setAttribute('y', '37');
      bg.setAttribute('width', String(barW));
      bg.setAttribute('height', '125');
      bg.setAttribute('rx', '12');
      bg.setAttribute('fill', '#f1f5f9');

      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', String(x));
      rect.setAttribute('y', String(y));
      rect.setAttribute('width', String(barW));
      rect.setAttribute('height', String(barH));
      rect.setAttribute('rx', '12');
      rect.setAttribute('fill', c.color);

      const topVal = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      topVal.setAttribute('x', String(x + barW / 2));
      topVal.setAttribute('y', String(y - 6));
      topVal.setAttribute('text-anchor', 'middle');
      topVal.setAttribute('fill', '#1e293b');
      topVal.setAttribute('font-size', '12');
      topVal.setAttribute('font-weight', '800');
      topVal.textContent = `${pct}%`;

      const lbl = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      lbl.setAttribute('x', String(x + barW / 2));
      lbl.setAttribute('y', '184');
      lbl.setAttribute('text-anchor', 'middle');
      lbl.setAttribute('fill', '#475569');
      lbl.setAttribute('font-size', '11');
      lbl.setAttribute('font-weight', '700');
      lbl.textContent = c.short;

      svg.append(bg, rect, topVal, lbl);
    });
  }

  function renderClinicalSkillChart(latest) {
    const svg = $('clinicalSkillSvg');
    if (!svg) return;
    svg.replaceChildren();
    const skills = Object.values(latest?.skillScores || {}).filter((s) => s.zScore != null);
    if (!skills.length) {
      const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      txt.setAttribute('x', '350');
      txt.setAttribute('y', '115');
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('fill', '#64748b');
      txt.setAttribute('font-size', '14');
      txt.textContent = 'Run a Screening activity or click "Load Demo Account" above to see clinical skill z-scores.';
      svg.append(txt);
      return;
    }

    const midX = 420;
    const scale = 58;
    const rowH = 36;

    const zeroLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    zeroLine.setAttribute('x1', String(midX));
    zeroLine.setAttribute('y1', '12');
    zeroLine.setAttribute('x2', String(midX));
    zeroLine.setAttribute('y2', String(16 + skills.length * rowH));
    zeroLine.setAttribute('stroke', '#94a3b8');
    zeroLine.setAttribute('stroke-dasharray', '4 4');
    svg.append(zeroLine);

    skills.slice(0, 6).forEach((s, idx) => {
      const y = 18 + idx * rowH;
      const z = Math.max(-2.5, Math.min(2.5, Number(s.zScore)));
      const barLen = Math.max(8, Math.abs(z) * scale);
      const bx = z >= 0 ? midX : midX - barLen;
      const color = z >= 0 ? '#3b9e75' : (z <= -1.5 ? '#d96b6b' : '#d99b26');

      const name = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      name.setAttribute('x', '8');
      name.setAttribute('y', String(y + 15));
      name.setAttribute('fill', '#1e293b');
      name.setAttribute('font-size', '12');
      name.setAttribute('font-weight', '700');
      name.textContent = s.label;

      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', String(bx));
      rect.setAttribute('y', String(y + 2));
      rect.setAttribute('width', String(barLen));
      rect.setAttribute('height', '18');
      rect.setAttribute('rx', '6');
      rect.setAttribute('fill', color);

      const zLbl = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      zLbl.setAttribute('x', '692');
      zLbl.setAttribute('y', String(y + 15));
      zLbl.setAttribute('text-anchor', 'end');
      zLbl.setAttribute('fill', color);
      zLbl.setAttribute('font-size', '12');
      zLbl.setAttribute('font-weight', '800');
      zLbl.textContent = `z = ${s.zScore}`;

      svg.append(name, rect, zLbl);
    });
  }

  function renderFlaws(latest, byFeature) {
    const box = $('flawsList');
    if (!box) return;
    box.replaceChildren();
    const flaws = [];

    if (latest) {
      Object.values(latest.skillScores || {}).forEach((s) => {
        if (s.zScore != null && s.zScore <= -0.8) {
          flaws.push(`${s.label}: below age-band benchmark (z=${s.zScore}).`);
        }
        const errs = s.errorCounts || {};
        if (errs.reversal) flaws.push(`${s.label}: ${errs.reversal} letter/word reversal error(s) (e.g. b/d, was/saw).`);
        if (errs.phoneme_elision || errs.blending_omission) flaws.push(`${s.label}: phoneme deletion/blending difficulty detected.`);
      });
      (latest.flags || []).forEach((f) => flaws.push(`${f.label}: ${f.reason}`));
    }

    Object.entries(byFeature).forEach(([k, st]) => {
      if (st.scored >= 2 && (st.correct / st.scored) < 0.65) {
        flaws.push(`Feature "${k}": accuracy ${Math.round((st.correct / st.scored) * 100)}% — needs guided practice.`);
      }
    });

    if (!flaws.length) {
      box.textContent = 'No major flaws detected in recorded sessions so far. Keep practising!';
      return;
    }
    const ul = document.createElement('ul');
    ul.style.cssText = 'margin:0;padding-left:1.25rem;display:grid;gap:0.35rem;';
    flaws.forEach((f) => {
      const li = document.createElement('li');
      li.textContent = f;
      ul.append(li);
    });
    box.append(ul);
  }

  function renderHexagonChart(byFeature) {
    const svg = $('hexSvg');
    if (!svg) return;
    svg.replaceChildren();

    const cx = 140;
    const cy = 125;
    const maxR = 78;
    const axes = [
      { key: 'reading-assistant', label: 'Reading', demoMin: 13 },
      { key: 'visual-story', label: 'Stories', demoMin: 10 },
      { key: 'screening', label: 'Screening', demoMin: 6 },
      { key: 'phonics', label: 'Phonics', demoMin: 8 },
      { key: 'mindmap', label: 'MindMap', demoMin: 5 },
      { key: 'games', label: 'Games', demoMin: 11 },
    ];

    const hasReal = axes.some((a) => (byFeature[a.key]?.ms || 0) > 0);
    const minsList = axes.map((a) => (hasReal ? Math.round((byFeature[a.key]?.ms || 0) / 60000) : a.demoMin));
    const maxMin = Math.max(10, ...minsList);

    // 3 concentric hexagon rings
    [0.33, 0.66, 1].forEach((scale) => {
      const pts = axes.map((_, i) => {
        const ang = (Math.PI / 3) * i - Math.PI / 2;
        return `${(cx + maxR * scale * Math.cos(ang)).toFixed(1)},${(cy + maxR * scale * Math.sin(ang)).toFixed(1)}`;
      }).join(' ');
      const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      poly.setAttribute('points', pts);
      poly.setAttribute('fill', 'none');
      poly.setAttribute('stroke', '#e2e8f0');
      poly.setAttribute('stroke-width', '1.2');
      svg.append(poly);
    });

    // Radial axes + labels
    const dataPts = axes.map((a, i) => {
      const ang = (Math.PI / 3) * i - Math.PI / 2;
      const ax = cx + maxR * Math.cos(ang);
      const ay = cy + maxR * Math.sin(ang);
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', String(cx));
      line.setAttribute('y1', String(cy));
      line.setAttribute('x2', ax.toFixed(1));
      line.setAttribute('y2', ay.toFixed(1));
      line.setAttribute('stroke', '#e2e8f0');
      line.setAttribute('stroke-width', '1');
      svg.append(line);

      const lx = cx + (maxR + 24) * Math.cos(ang);
      const ly = cy + (maxR + 18) * Math.sin(ang) + 4;
      const lbl = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      lbl.setAttribute('x', lx.toFixed(1));
      lbl.setAttribute('y', ly.toFixed(1));
      lbl.setAttribute('text-anchor', 'middle');
      lbl.setAttribute('fill', '#475569');
      lbl.setAttribute('font-size', '10');
      lbl.setAttribute('font-weight', '700');
      lbl.textContent = `${a.label} (${minsList[i]}m)`;
      svg.append(lbl);

      const valR = Math.max(10, (minsList[i] / maxMin) * maxR);
      return [cx + valR * Math.cos(ang), cy + valR * Math.sin(ang)];
    });

    const dataPoly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    dataPoly.setAttribute('points', dataPts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '));
    dataPoly.setAttribute('fill', 'rgba(99, 102, 241, 0.24)');
    dataPoly.setAttribute('stroke', '#6366f1');
    dataPoly.setAttribute('stroke-width', '2.5');
    svg.append(dataPoly);

    dataPts.forEach(([x, y]) => {
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('cx', x.toFixed(1));
      dot.setAttribute('cy', y.toFixed(1));
      dot.setAttribute('r', '3.5');
      dot.setAttribute('fill', '#4f46e5');
      svg.append(dot);
    });
  }

  function renderRainbowArc(byFeature) {
    const svg = $('rainbowSvg');
    svg.replaceChildren();
    const list = $('styleList');
    list.replaceChildren();

    const rings = [
      { key: 'games', label: 'Learning Games', color: '#d9825b', r: 96 },
      { key: 'screening', label: 'Screening Hub', color: '#3b9e75', r: 80 },
      { key: 'visual-story', label: 'Visual Story Mode', color: '#5b9bd5', r: 64 },
      { key: 'reading-assistant', label: 'Reading Assistant', color: '#6366f1', r: 48 },
    ];

    const maxMs = Math.max(60000, ...rings.map((rg) => byFeature[rg.key]?.ms || 0));

    rings.forEach((rg) => {
      const ms = byFeature[rg.key]?.ms || 0;
      const frac = Math.max(0.25, Math.min(1, ms / maxMs));
      const cx = 130;
      const cy = 128;
      const bg = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      bg.setAttribute('d', `M ${cx - rg.r} ${cy} A ${rg.r} ${rg.r} 0 0 1 ${cx + rg.r} ${cy}`);
      bg.setAttribute('fill', 'none');
      bg.setAttribute('stroke', '#f1f5f9');
      bg.setAttribute('stroke-width', '10');
      bg.setAttribute('stroke-linecap', 'round');

      const endAngle = Math.PI * (1 - frac);
      const ex = cx + rg.r * Math.cos(endAngle);
      const ey = cy - rg.r * Math.sin(endAngle);
      const fg = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      fg.setAttribute('d', `M ${cx - rg.r} ${cy} A ${rg.r} ${rg.r} 0 0 1 ${ex.toFixed(1)} ${ey.toFixed(1)}`);
      fg.setAttribute('fill', 'none');
      fg.setAttribute('stroke', rg.color);
      fg.setAttribute('stroke-width', '10');
      fg.setAttribute('stroke-linecap', 'round');
      svg.append(bg, fg);

      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;font-size:0.86rem;';
      row.innerHTML = `<span style="display:flex;align-items:center;gap:0.5rem;font-weight:700;color:#475569;"><i style="width:10px;height:10px;border-radius:50%;background:${rg.color};display:inline-block;"></i></span><strong style="color:#0f172a;"></strong>`;
      row.querySelector('span').append(document.createTextNode(rg.label));
      row.querySelector('strong').textContent = formatHoursOrMin(ms);
      list.append(row);
    });
  }

  function render() {
    const filtered = state.events.filter((e) => inPeriod(e.at || e.created_at));
    const totalMs = filtered.reduce((sum, e) => sum + (Number(e.duration_ms) > 0 ? Number(e.duration_ms) : 0), 0);
    const scored = filtered.filter((e) => e.correct !== null && e.correct !== undefined);
    const correct = scored.filter((e) => Boolean(e.correct)).length;
    const uniqueDays = new Set(filtered.map((e) => String(e.at || e.created_at || '').slice(0, 10)).filter(Boolean));
    const rts = filtered.map((e) => Number(e.duration_ms)).filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b);
    const medianRt = rts.length ? rts[Math.floor(rts.length / 2)] : null;

    $('kpiTime').textContent = formatHoursOrMin(totalMs);
    $('kpiAccuracy').textContent = scored.length ? `${Math.round((correct / scored.length) * 100)}%` : '—';
    $('kpiEvents').textContent = String(filtered.length);
    $('kpiDays').textContent = `${uniqueDays.size} Days`;

    $('focusPeak').textContent = filtered.length ? new Date(filtered[filtered.length - 1].at || filtered[filtered.length - 1].created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';
    $('focusMedianRt').textContent = medianRt ? `${Math.max(1, Math.round(medianRt / 1000))}s avg` : '—';
    $('focusOpenTasks').textContent = String((state.tasks || []).filter((t) => t.status === 'open').length);

    const latest = state.profileData?.profiles?.[0] || null;
    $('focusFatigue').textContent = latest?.dataQuality?.lowMoodOrEnergy ? 'Moderate' : 'Low';
    if (latest) {
      $('growthQuote').textContent = `"${state.user?.name || 'Learner'}'s indicators suggest ${latest.pattern.replace(/_/g, ' ')} (Stage Level ${latest.severityLevel}). ${latest.evidenceMeta?.severityExplanation || ''}"`;
    } else {
      $('growthQuote').textContent = `"${state.user?.name || 'Learner'} has ${filtered.length} recorded learning activities in this period. Load the Demo Account or play a Screening game to see clinical skill graphs."`;
    }

    const dots = $('growthDots');
    dots.replaceChildren();
    [
      ['Accuracy', scored.length ? `${Math.round((correct / scored.length) * 100)}%` : '—', '#a855f7'],
      ['Activities', String(filtered.length), '#3b82f6'],
      ['Days', String(uniqueDays.size), '#22c55e'],
      ['Stage', latest ? `L${latest.severityLevel}` : '—', '#f59e0b'],
    ].forEach(([lbl, val, col]) => {
      const d = document.createElement('div');
      d.innerHTML = `<div style="width:8px;height:8px;border-radius:50%;background:${col};margin:0 auto 0.35rem;"></div><div style="font-size:0.68rem;font-weight:800;color:#94a3b8;text-transform:uppercase;">${lbl}</div><div style="font-size:0.95rem;font-weight:900;color:#1e293b;">${val}</div>`;
      dots.append(d);
    });

    renderSmoothAreaChart(filtered);

    const byFeature = {};
    for (const e of filtered) {
      const f = e.feature || 'general';
      if (!byFeature[f]) byFeature[f] = { count: 0, ms: 0, scored: 0, correct: 0 };
      byFeature[f].count++;
      byFeature[f].ms += Number(e.duration_ms) > 0 ? Number(e.duration_ms) : 0;
      if (e.correct !== null && e.correct !== undefined) {
        byFeature[f].scored++;
        if (e.correct) byFeature[f].correct++;
      }
    }

    renderFeatureBarChart(byFeature);
    renderClinicalSkillChart(latest);
    renderFlaws(latest, byFeature);
    renderHexagonChart(byFeature);
    renderRainbowArc(byFeature);

    const perfGrid = $('featurePerfGrid');
    perfGrid.replaceChildren();
    FEATURE_CARDS.filter((c) => !state.search || c.label.toLowerCase().includes(state.search)).forEach((c) => {
      const stats = byFeature[c.key] || { count: 0, ms: 0, scored: 0, correct: 0 };
      const progressPct = stats.scored ? Math.round((stats.correct / stats.scored) * 100) : Math.min(100, stats.count * 25);
      const card = document.createElement('a');
      card.href = c.route;
      card.className = 'pg-perf-card';
      card.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:0.85rem;">
          <div style="display:flex;align-items:center;gap:0.65rem;">
            <div style="width:38px;height:38px;border-radius:12px;background:${c.color};color:#fff;display:flex;align-items:center;justify-content:center;font-size:1.1rem;">
              <i class="ph-fill ${c.icon}"></i>
            </div>
            <h4 style="margin:0;font-weight:800;font-size:0.98rem;">${c.label}</h4>
          </div>
          <span style="font-size:0.75rem;font-weight:800;color:#10b981;background:#ecfdf5;padding:0.2rem 0.55rem;border-radius:8px;">${stats.count} runs</span>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:end;">
          <div>
            <div style="font-size:0.68rem;font-weight:800;color:#94a3b8;text-transform:uppercase;">Usage</div>
            <div style="font-size:1.1rem;font-weight:900;color:#0f172a;">${formatHoursOrMin(stats.ms)}</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:0.68rem;font-weight:800;color:#94a3b8;text-transform:uppercase;">Progress</div>
            <div style="font-size:1.1rem;font-weight:900;color:#7c3aed;">${progressPct}%</div>
          </div>
        </div>
        <div class="pg-bar-track"><div class="pg-bar-fill" style="background:${c.color};width:${progressPct}%;"></div></div>
      `;
      perfGrid.append(card);
    });

    const mList = $('milestonesList');
    mList.replaceChildren();
    const milestones = [
      { title: uniqueDays.size >= 1 ? `${uniqueDays.size}-Day Streak` : 'Start Your Streak', sub: 'Active learning', color: '#f97316' },
      { title: latest ? `Screening v${latest.version}` : 'Screening Ready', sub: latest ? `Level ${latest.severityLevel}` : 'Try 4-question check', color: '#3b82f6' },
      { title: (state.tasks || []).some((t) => t.status === 'done') ? 'Task Completed' : 'Practice Tasks', sub: 'Keep going!', color: '#f59e0b' },
    ];
    milestones.forEach((m) => {
      const row = document.createElement('div');
      row.className = 'pg-ach-row';
      row.innerHTML = `<span style="width:10px;height:10px;border-radius:50%;background:${m.color};"></span><div style="flex:1;"><h5 style="margin:0;font-size:0.9rem;font-weight:800;color:#1e293b;">${m.title}</h5><p style="margin:0;font-size:0.75rem;font-weight:700;color:#94a3b8;">${m.sub}</p></div><i class="ph-fill ph-check-circle" style="color:#10b981;font-size:1.2rem;"></i>`;
      mList.append(row);
    });
  }

  async function loadAll() {
    try {
      const me = await getJson('/api/me');
      state.user = me.user;
      if (!state.selectedId || state.selectedId === state.user.id) state.selectedId = me.user.id;
      $('greetingLine').textContent = `Hello ${me.user.name}! Let's see how much you've grown recently. ✨`;

      if (me.user.role === 'doctor' || me.user.role === 'guardian') {
        const endpoint = me.user.role === 'doctor' ? '/api/doctor/students' : '/api/guardian/students';
        const list = (await getJson(endpoint)).students || [];
        if (list.length) {
          $('studentPickerWrap').hidden = false;
          if ($('demoAccountBtn')) $('demoAccountBtn').hidden = true;
          const picker = $('studentPicker');
          if (!picker.options.length) {
            list.forEach((s) => {
              const opt = document.createElement('option');
              opt.value = s.id;
              opt.textContent = s.name;
              picker.append(opt);
            });
            state.selectedId = list[0].id;
          }
        }
      } else {
        $('studentPickerWrap').hidden = true;
        if ($('demoAccountBtn')) {
          $('demoAccountBtn').hidden = false;
          $('demoAccountBtn').innerHTML = me.user.email === 'bob@maple.local'
            ? '<i class="ph ph-user-circle"></i> Bob (Active)'
            : '<i class="ph ph-user-circle"></i> Demo: Bob';
        }
      }

      const [evRes, profRes, taskRes] = await Promise.all([
        getJson(`/api/activity/events?userId=${state.selectedId}&limit=500`).catch(() => ({ events: [] })),
        getJson(`/api/screening/profile/${state.selectedId}`).catch(() => null),
        getJson('/api/tasks').catch(() => ({ tasks: [] })),
      ]);
      state.events = evRes.events || [];
      state.profileData = profRes;
      state.tasks = taskRes.tasks || [];
      render();
    } catch (err) {
      $('greetingLine').textContent = err.message;
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    let on = false;
    try { on = localStorage.getItem('dyslexiaMode') === 'true'; } catch (_) {}
    document.body.classList.toggle('dyslexia-mode', on);
    $('dyslexia-toggle')?.addEventListener('click', () => {
      on = !document.body.classList.contains('dyslexia-mode');
      document.body.classList.toggle('dyslexia-mode', on);
      try { localStorage.setItem('dyslexiaMode', String(on)); } catch (_) {}
    });

    document.querySelectorAll('[data-period]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.period = btn.dataset.period;
        document.querySelectorAll('[data-period]').forEach((b) => {
          b.className = b === btn ? 'pg-tab active' : 'pg-tab';
        });
        render();
      });
    });

    $('demoAccountBtn')?.addEventListener('click', async () => {
      $('demoAccountBtn').disabled = true;
      try {
        const res = await getJson('/api/auth/demo', { method: 'POST' });
        state.selectedId = res.user.id;
        await loadAll();
      } finally {
        $('demoAccountBtn').disabled = false;
      }
    });

    $('searchInput')?.addEventListener('input', (e) => {
      state.search = e.target.value.trim().toLowerCase();
      render();
    });
    $('studentPicker')?.addEventListener('change', (e) => {
      state.selectedId = Number(e.target.value);
      loadAll();
    });
    $('refreshNowBtn')?.addEventListener('click', loadAll);
    $('downloadReportBtn')?.addEventListener('click', () => {
      const name = state.user?.name || 'Learner';
      const lines = [
        'DYSLEXIAIDE — PROGRESS & INSIGHTS REPORT',
        `Learner: ${name}`,
        `Period: Last ${state.periodDays} day(s)`,
        `Learning Hours: ${$('kpiTime')?.textContent || '0.0h'}`,
        `Average Accuracy: ${$('kpiAcc')?.textContent || '0%'}`,
        `Streak: ${$('kpiStreak')?.textContent || '0 Days'}`,
        `Completed Tasks: ${$('kpiDone')?.textContent || '0'}`,
        '',
        'Summary:',
        $('growthQuote')?.textContent || '',
        '',
        'Note: This is a screening and learning progress summary. It does not replace a clinical diagnosis.',
      ];
      const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `maple-progress-report-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
      document.body.append(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });

    // Instant real-time sync from any other tab/page
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel('maple-progress');
      ch.onmessage = () => loadAll();
    }
    window.addEventListener('storage', (e) => {
      if (e.key === 'maple_progress_ping') loadAll();
    });

    loadAll();
    setInterval(loadAll, 5000);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) loadAll();
    });
  });
})();
