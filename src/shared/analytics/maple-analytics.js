/**
 * MAPLE ANALYTICS ENGINE
 * Captures REAL user interaction data and persists it for cross-page analysis.
 * All dashboard insights are derived from this data — zero fake values.
 *
 * localStorage keys used:
 *   maple_sessions       — array of completed test sessions
 *   maple_page_visits    — object tracking per-page visit counts & timestamps
 *   maple_focus_events   — array of focus/blur events with timestamps
 *   maple_active_session — transient object for the currently-running focus tracker
 */

const MapleAnalytics = {

    // ========================================================
    //  SESSION RECORDING  (called from adaptive-engine.js)
    // ========================================================

    /**
     * Call once when a test session begins.
     * Returns a session object to pass back into recordAnswer / endSession.
     */
    startSession(domain) {
        const session = {
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            domain,
            startedAt: Date.now(),
            questions: [],          // { responseTimeMs, correct, skipped }
            skippedCount: 0,
            totalCorrect: 0,
            totalWrong: 0
        };
        // Store transiently so focus tracker can see the active domain
        sessionStorage.setItem('maple_active_test', JSON.stringify({ domain, startedAt: session.startedAt }));
        return session;
    },

    /**
     * Call after every answer.
     */
    recordAnswer(session, { responseTimeMs, correct, questionText, domain }) {
        session.questions.push({
            responseTimeMs,
            correct,
            questionText,
            domain: domain || session.domain,
            answeredAt: Date.now()
        });
        if (correct) session.totalCorrect++;
        else session.totalWrong++;
    },

    /**
     * Call when the test session finishes.  Persists the session into localStorage.
     */
    endSession(session) {
        session.endedAt = Date.now();
        session.durationMs = session.endedAt - session.startedAt;

        const sessions = JSON.parse(localStorage.getItem('maple_sessions') || '[]');
        sessions.push(session);
        // Keep last 50 sessions to prevent localStorage bloat
        if (sessions.length > 50) sessions.splice(0, sessions.length - 50);
        localStorage.setItem('maple_sessions', JSON.stringify(sessions));

        sessionStorage.removeItem('maple_active_test');
    },

    // ========================================================
    //  PAGE VISIT TRACKING
    // ========================================================

    /**
     * Call on every page load to record the visit.
     * pageName — a human-readable identifier like "Dashboard", "Photosynthesis", etc.
     */
    recordPageVisit(pageName) {
        const visits = JSON.parse(localStorage.getItem('maple_page_visits') || '{}');
        if (!visits[pageName]) {
            visits[pageName] = { count: 0, timestamps: [] };
        }
        visits[pageName].count++;
        visits[pageName].timestamps.push(Date.now());
        // Keep last 30 timestamps per page
        if (visits[pageName].timestamps.length > 30) {
            visits[pageName].timestamps = visits[pageName].timestamps.slice(-30);
        }
        localStorage.setItem('maple_page_visits', JSON.stringify(visits));
    },

    getPageVisits() {
        return JSON.parse(localStorage.getItem('maple_page_visits') || '{}');
    },

    // ========================================================
    //  FOCUS / ATTENTION TRACKING
    // ========================================================

    /**
     * Starts passive focus monitoring on the current page.
     * Tracks: tab switches, idle time, active engagement time.
     */
    startFocusTracking() {
        const focusState = {
            pageLoadedAt: Date.now(),
            tabSwitches: 0,
            totalBlurMs: 0,
            lastBlurAt: null,
            idleStartedAt: null,
            idleEvents: 0,          // number of times user went idle (>15 s no interaction)
            totalIdleMs: 0,
            scrollEvents: 0,
            clickEvents: 0,
            lastInteractionAt: Date.now()
        };

        // Tab visibility
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') {
                focusState.tabSwitches++;
                focusState.lastBlurAt = Date.now();
            } else {
                if (focusState.lastBlurAt) {
                    focusState.totalBlurMs += Date.now() - focusState.lastBlurAt;
                    focusState.lastBlurAt = null;
                }
            }
        });

        // Interaction heartbeat (mousemove, keydown, scroll, click)
        const interactionHandler = () => {
            const now = Date.now();
            // If resuming from idle
            if (focusState.idleStartedAt) {
                focusState.totalIdleMs += now - focusState.idleStartedAt;
                focusState.idleStartedAt = null;
            }
            focusState.lastInteractionAt = now;
        };

        const scrollHandler = () => {
            focusState.scrollEvents++;
            interactionHandler();
        };
        const clickHandler = () => {
            focusState.clickEvents++;
            interactionHandler();
        };

        document.addEventListener('mousemove', interactionHandler, { passive: true });
        document.addEventListener('keydown', interactionHandler, { passive: true });
        document.addEventListener('scroll', scrollHandler, { passive: true });
        document.addEventListener('click', clickHandler, { passive: true });

        // Idle detection interval (every 5 s)
        const idleInterval = setInterval(() => {
            const now = Date.now();
            if (now - focusState.lastInteractionAt > 15000 && !focusState.idleStartedAt) {
                focusState.idleStartedAt = now;
                focusState.idleEvents++;
            }
        }, 5000);

        // Persist on unload
        const persistFocus = () => {
            clearInterval(idleInterval);
            const now = Date.now();
            // Close any open idle/blur windows
            if (focusState.idleStartedAt) {
                focusState.totalIdleMs += now - focusState.idleStartedAt;
            }
            if (focusState.lastBlurAt) {
                focusState.totalBlurMs += now - focusState.lastBlurAt;
            }
            focusState.totalTimeMs = now - focusState.pageLoadedAt;
            focusState.activeTimeMs = focusState.totalTimeMs - focusState.totalBlurMs - focusState.totalIdleMs;
            focusState.page = document.title;
            focusState.endedAt = now;

            const events = JSON.parse(localStorage.getItem('maple_focus_events') || '[]');
            events.push(focusState);
            if (events.length > 40) events.splice(0, events.length - 40);
            localStorage.setItem('maple_focus_events', JSON.stringify(events));
        };

        window.addEventListener('beforeunload', persistFocus);
        // Also persist periodically (every 30 s) as safety net
        setInterval(() => {
            const snapshot = { ...focusState };
            const now = Date.now();
            snapshot.totalTimeMs = now - snapshot.pageLoadedAt;
            snapshot.activeTimeMs = snapshot.totalTimeMs - snapshot.totalBlurMs - snapshot.totalIdleMs;
            snapshot.page = document.title;
            snapshot.endedAt = now;
            sessionStorage.setItem('maple_focus_live', JSON.stringify(snapshot));
        }, 30000);
    },

    getFocusEvents() {
        return JSON.parse(localStorage.getItem('maple_focus_events') || '[]');
    },

    // ========================================================
    //  COMPUTED INSIGHTS  (pure functions over persisted data)
    // ========================================================

    getSessions() {
        return JSON.parse(localStorage.getItem('maple_sessions') || '[]');
    },

    /**
     * Returns { avgResponseTimeSec, fastestDomain, slowestDomain, sessions, domainSpeeds }
     */
    computeSpeedInsights() {
        const sessions = this.getSessions();
        if (sessions.length === 0) return null;

        const domainTimes = {};   // domain -> [responseTimes]
        let allTimes = [];

        sessions.forEach(s => {
            s.questions.forEach(q => {
                const t = q.responseTimeMs / 1000;
                allTimes.push(t);
                if (!domainTimes[q.domain || s.domain]) domainTimes[q.domain || s.domain] = [];
                domainTimes[q.domain || s.domain].push(t);
            });
        });

        const avg = arr => arr.reduce((a, b) => a + b, 0) / arr.length;
        const avgResponseTimeSec = avg(allTimes);

        // Fastest / slowest domain
        const domainSpeeds = {};
        let fastestDomain = '', slowestDomain = '';
        let minAvg = Infinity, maxAvg = 0;
        for (const [dom, times] of Object.entries(domainTimes)) {
            const a = avg(times);
            domainSpeeds[dom] = Math.round(a * 10) / 10;
            if (a < minAvg) { minAvg = a; fastestDomain = dom; }
            if (a > maxAvg) { maxAvg = a; slowestDomain = dom; }
        }

        // Per-session avg speed for timeline
        const sessionSpeeds = sessions.map(s => {
            const times = s.questions.map(q => q.responseTimeMs / 1000);
            return {
                domain: s.domain,
                avgSec: times.length ? Math.round(avg(times) * 10) / 10 : 0,
                date: new Date(s.startedAt).toLocaleDateString()
            };
        });

        return {
            avgResponseTimeSec: Math.round(avgResponseTimeSec * 10) / 10,
            fastestDomain,
            slowestDomain,
            domainSpeeds,
            sessionSpeeds,
            totalQuestions: allTimes.length
        };
    },

    /**
     * Returns { focusStabilityPct, tabSwitches, totalIdleSec, totalActiveSec, timeline, insights }
     */
    computeFocusInsights() {
        const events = this.getFocusEvents();
        if (events.length === 0) return null;

        let totalActive = 0, totalTime = 0, totalSwitches = 0, totalIdle = 0, totalIdleEvents = 0;
        events.forEach(e => {
            totalActive += (e.activeTimeMs || 0);
            totalTime += (e.totalTimeMs || 0);
            totalSwitches += (e.tabSwitches || 0);
            totalIdle += (e.totalIdleMs || 0);
            totalIdleEvents += (e.idleEvents || 0);
        });

        const stabilityPct = totalTime > 0 ? Math.round((totalActive / totalTime) * 100) : 100;

        // Build a timeline from the last few events
        const timeline = events.slice(-7).map(e => ({
            page: (e.page || 'Page').replace('Maple AI - ', ''),
            focusPct: e.totalTimeMs > 0 ? Math.round((e.activeTimeMs / e.totalTimeMs) * 100) : 100
        }));

        // Generate real insights
        const insights = [];
        if (totalSwitches > 3) {
            insights.push({ type: 'warning', text: `You switched tabs ${totalSwitches} times across sessions. This may indicate difficulty staying engaged with text-heavy content.` });
        }
        if (totalIdleEvents > 2) {
            insights.push({ type: 'warning', text: `${totalIdleEvents} idle periods detected (>15 seconds of inactivity). Consider shorter, more interactive sessions.` });
        }
        if (stabilityPct >= 80) {
            insights.push({ type: 'positive', text: `Your overall focus stability is strong at ${stabilityPct}%. Keep using interactive and visual learning modes.` });
        } else {
            insights.push({ type: 'warning', text: `Focus stability is at ${stabilityPct}%. AI recommends micro-learning blocks of 5–8 minutes.` });
        }

        return {
            focusStabilityPct: stabilityPct,
            tabSwitches: totalSwitches,
            totalIdleSec: Math.round(totalIdle / 1000),
            totalActiveSec: Math.round(totalActive / 1000),
            idleEvents: totalIdleEvents,
            timeline,
            insights
        };
    },

    /**
     * Returns { topVisits: [{page, count}], insights }
     */
    computeVisitInsights() {
        const visits = this.getPageVisits();
        if (Object.keys(visits).length === 0) return null;

        const sorted = Object.entries(visits)
            .map(([page, data]) => ({ page, count: data.count, timestamps: data.timestamps }))
            .sort((a, b) => b.count - a.count);

        // Determine revisit frequency this week (last 7 days)
        const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
        const weeklyVisits = sorted.map(item => {
            const thisWeek = item.timestamps.filter(t => t > weekAgo).length;
            return { ...item, thisWeek };
        }).sort((a, b) => b.thisWeek - a.thisWeek);

        const insights = [];
        if (weeklyVisits.length > 0 && weeklyVisits[0].thisWeek >= 3) {
            insights.push({ type: 'memory', text: `"${weeklyVisits[0].page}" was revisited ${weeklyVisits[0].thisWeek} times this week — this may indicate a memory gap or high topic dependency.` });
        }
        if (weeklyVisits.length > 1 && weeklyVisits[1].thisWeek >= 2) {
            insights.push({ type: 'revision', text: `"${weeklyVisits[1].page}" is also frequently revisited. Consider using spaced-repetition to solidify this topic.` });
        }
        if (sorted.length > 0) {
            const leastVisited = sorted[sorted.length - 1];
            if (leastVisited.count <= 1) {
                insights.push({ type: 'confidence', text: `"${leastVisited.page}" was only visited once — you may already be confident here, or it needs more attention.` });
            }
        }

        return { topVisits: weeklyVisits.slice(0, 8), insights };
    },

    /**
     * Computes data for the Performance DNA / Test AI Analysis pages.
     * Returns { accuracy, avgResponseSec, weakestDomain, confidenceScore, totalSessions }
     */
    computeTestInsights() {
        const sessions = this.getSessions();
        if (sessions.length === 0) return null;

        let totalCorrect = 0, totalQuestions = 0;
        const domainErrors = {};
        let allTimes = [];

        sessions.forEach(s => {
            totalCorrect += s.totalCorrect || 0;
            totalQuestions += s.questions.length;
            s.questions.forEach(q => {
                allTimes.push(q.responseTimeMs / 1000);
                if (!q.correct) {
                    const d = q.domain || s.domain;
                    domainErrors[d] = (domainErrors[d] || 0) + 1;
                }
            });
        });

        const accuracy = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
        const avgResponseSec = allTimes.length > 0
            ? Math.round((allTimes.reduce((a, b) => a + b, 0) / allTimes.length) * 10) / 10
            : 0;

        let weakestDomain = 'None';
        let maxErrors = 0;
        for (const [dom, count] of Object.entries(domainErrors)) {
            if (count > maxErrors) { maxErrors = count; weakestDomain = dom; }
        }

        // Confidence = accuracy weighted by consistency
        const confidenceScore = Math.min(100, Math.round(accuracy * 0.7 + (100 - (allTimes.length > 0 ? Math.min(100, (avgResponseSec / 30) * 100) : 50)) * 0.3));

        return { accuracy, avgResponseSec, weakestDomain, confidenceScore, totalSessions: sessions.length, totalQuestions };
    }
};

// ========================================================
//  AUTO-INITIALIZE on every page
// ========================================================
document.addEventListener('DOMContentLoaded', () => {
    // Record a page visit
    const pageName = document.title.replace('Maple AI - ', '').trim() || 'Unknown';
    MapleAnalytics.recordPageVisit(pageName);

    // Start passive focus tracking
    MapleAnalytics.startFocusTracking();
});
