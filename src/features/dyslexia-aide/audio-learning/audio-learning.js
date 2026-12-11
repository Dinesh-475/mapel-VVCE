/**
 * Audio Learning — carousel UI, school progress, AI upload, and Web Speech narration
 * with a warm, pleasant English voice where the browser allows.
 */
(function () {
    const STORAGE_KEY = 'dyslexiaideAudioLearning';

    function loadState() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
        } catch {
            return {};
        }
    }

    function saveState(partial) {
        const next = { ...loadState(), ...partial };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }

    /* ─── Pleasant voice (device voices vary) ─── */
    let cachedVoice = null;

    function scoreVoice(v) {
        if (!v.lang || !String(v.lang).toLowerCase().startsWith('en')) return -1;
        const n = `${v.name} ${v.lang}`.toLowerCase();
        let s = 5;
        const boosts = [
            ['samantha', 42],
            ['victoria', 38],
            ['karen', 36],
            ['moira', 34],
            ['tessa', 34],
            ['fiona', 34],
            ['serena', 32],
            ['google uk english female', 40],
            ['google us english', 18],
            ['microsoft zira', 36],
            ['microsoft aria', 34],
            ['microsoft jenny', 34],
            ['microsoft sonia', 32],
            ['female', 12],
            ['susan', 28],
            ['ava', 26],
            ['allison', 26],
            ['samantha', 40],
            ['daniel', -8],
            ['fred', -10],
            ['male', -6],
        ];
        for (const [kw, add] of boosts) {
            if (n.includes(kw)) s += add;
        }
        return s;
    }

    function pickPleasantVoice() {
        const voices = window.speechSynthesis ? speechSynthesis.getVoices() : [];
        if (!voices.length) return null;
        if (cachedVoice) {
            const still = voices.find((v) => v.name === cachedVoice.name && v.lang === cachedVoice.lang);
            if (still) return still;
        }
        let best = null;
        let bestScore = -999;
        voices.forEach((v) => {
            const sc = scoreVoice(v);
            if (sc > bestScore) {
                bestScore = sc;
                best = v;
            }
        });
        cachedVoice = best || voices.find((v) => String(v.lang).toLowerCase().startsWith('en')) || voices[0];
        return cachedVoice;
    }

    if (window.speechSynthesis) {
        speechSynthesis.addEventListener('voiceschanged', () => {
            cachedVoice = null;
            pickPleasantVoice();
        });
        pickPleasantVoice();
    }

    /** Base speaking rate; multiplied by user speed on school lessons */
    const BASE_RATE = 0.88;
    const BASE_PITCH = 1.02;

    let activeKey = null;
    let activeUtterance = null;
    let schoolScrubRaf = null;
    let schoolScrubAllowed = false;

    function stopAllSpeech() {
        schoolScrubAllowed = false;
        if (window.speechSynthesis) speechSynthesis.cancel();
        activeKey = null;
        activeUtterance = null;
        if (schoolScrubRaf) cancelAnimationFrame(schoolScrubRaf);
        schoolScrubRaf = null;
    }

    function resetStoryAndChipUI() {
        document.querySelectorAll('.story-carousel-card, .story-card').forEach((el) => {
            el.classList.remove('is-speaking');
            const circ = el.querySelector('.play-btn-circle i');
            if (circ) circ.className = 'ph-fill ph-play';
        });
        document.querySelectorAll('.audio-chip-card').forEach((el) => {
            el.classList.remove('is-speaking');
        });
        document.querySelectorAll('.continue-card').forEach((el) => {
            el.classList.remove('is-speaking');
            const b = el.querySelector('.btn-play i');
            if (b) b.className = 'ph-fill ph-play';
        });
        document.querySelectorAll('.revision-audio-card').forEach((el) => {
            el.classList.remove('is-playing');
        });
    }

    function resetSchoolWaves() {
        document.querySelectorAll('.school-chapter-card').forEach((card) => {
            const w = card.querySelector('.waveform');
            const pb = card.querySelector('[data-school-play]');
            if (w) w.classList.add('is-paused');
            if (pb) pb.innerHTML = '<i class="ph-fill ph-play"></i>';
        });
    }

    function estimateSpeechMs(text, rateMul) {
        const words = text.trim().split(/\s+/).filter(Boolean).length;
        const wps = 2.15 * (rateMul || 1);
        return Math.max(4500, (words / wps) * 1000);
    }

    function speakText(text, key, opts = {}) {
        if (!window.speechSynthesis) {
            window.alert('Speech is not available in this browser. Try Chrome or Safari on a computer.');
            return false;
        }
        stopAllSpeech();
        resetStoryAndChipUI();
        if (!opts.skipSchoolUiReset) {
            resetSchoolWaves();
        }

        const analyticsStartedAt = Date.now();
        window.MapleAnalytics?.track('audio_start', { feature: 'audio', meta: { mode: 'narration' } });
        const u = new SpeechSynthesisUtterance(text);
        const voice = pickPleasantVoice();
        if (voice) u.voice = voice;
        u.rate = typeof opts.rate === 'number' ? opts.rate : BASE_RATE;
        u.pitch = typeof opts.pitch === 'number' ? opts.pitch : BASE_PITCH;
        u.lang = voice && voice.lang ? voice.lang : 'en-US';

        activeKey = key;
        activeUtterance = u;

        u.onend = () => {
            if (activeUtterance === u) {
                activeKey = null;
                activeUtterance = null;
            }
            window.MapleAnalytics?.track('audio_end', { feature: 'audio', durationMs: Date.now() - analyticsStartedAt, meta: { mode: 'narration' } });
            opts.onEnd && opts.onEnd();
        };
        u.onerror = () => {
            if (activeUtterance === u) {
                activeKey = null;
                activeUtterance = null;
            }
            window.MapleAnalytics?.track('audio_end', { feature: 'audio', durationMs: Date.now() - analyticsStartedAt, meta: { mode: 'narration', endedWithError: true } });
            opts.onEnd && opts.onEnd();
        };

        speechSynthesis.speak(u);
        return true;
    }

    function isSpeakingKey(key) {
        return (
            activeKey === key &&
            speechSynthesis.speaking &&
            !speechSynthesis.paused
        );
    }

    function isPausedKey(key) {
        return activeKey === key && speechSynthesis.speaking && speechSynthesis.paused;
    }

    /* ─── Narration scripts (calm, short sentences) ─── */
    const NARRATION = {
        starship:
            "Starship Sleepover. Chapter three. Joony whispers, welcome to our cozy bunk near the stars. " +
            'Tonight we drift past Saturn rings that look like silver ribbons. You are safe here. ' +
            'Breathe in slowly. Breathe out. The ship hums a soft lullaby. ' +
            'When you listen, your mind paints pictures. That is a superpower. ' +
            'Tomorrow we will map a tiny asteroid together. For now, rest your eyes. Let the story carry you. Goodnight, brave traveler.',
        meteor:
            'Meteor Chase. Joony says, buckle up for a gentle ride. Our friends spot a sparkling trail in the dark. ' +
            'It is not danger. It is wonder. They work as a team. One steers. One watches. One cheers everyone on. ' +
            'You can be any part of that team. Listening helps you hear what each voice needs. ' +
            'The meteors pass like fireworks made of ice. You did something brave today just by showing up. The belt says thank you.',
        ring:
            'The Ring Planet Mystery. Joony taps a glowing panel. Something does not match a pattern. That is okay. ' +
            'Science begins with a kind question. What if we look again, slower? Clues hide in plain sight. ' +
            'Rings are made of ice and dust dancing in time. You are learning to notice rhythm in the world. ' +
            'Take a sip of water. Stretch your fingers. The next clue will wait for you.',
        launch:
            'Launch Pad Dreams. First day at space camp feels big. Joony remembers feeling big feelings too. ' +
            'New sounds. New faces. Your heart might drum fast. That drum means you care. ' +
            'Try one small brave thing. Say hello. Ask where the snacks are. Laugh at a silly joke. ' +
            'You belong on this launch pad. The rocket is proud to carry someone as thoughtful as you.',
        'boy-stars':
            'The Boy Who Touched the Stars. Once there was a child who thought stars were too far away. Joony sat beside them on the hill. ' +
            'Joony said, you already touch light every time you wonder. Wonder travels faster than rockets. ' +
            'The boy smiled. The sky felt closer. Courage is not loud. Sometimes it is a quiet yes. ' +
            'Tonight, remember you are made of the same stuff as stars. Sleep well, dream wide.',
        'joony-comet':
            "Joony's Quiet Comet. High above the clouds, a comet draws a soft silver line. Joony hums a tune that sounds like home. " +
            'Friends learn to listen before they fix. Sometimes the best help is staying close. ' +
            'If your mind feels busy, match your breath to the comet glide. Slow. Smooth. Steady. ' +
            'You are doing something strong by resting on purpose. The clouds are proud of you.',
        safari:
            'Safari Stars. The savanna stretches wide and warm. Elephants move like gentle mountains. ' +
            'Joony points at constellations that look like animals in the sky. Earth and sky rhyme if you listen. ' +
            'New words are seeds. Say them softly. Orbit. Herd. Horizon. Each one grows when you use it. ' +
            'The lions nap. The breeze tells a story without rushing. You can learn at your own pace too.',
        'chip-cosmic':
            'Cosmic vocabulary with Joony. Orbit means a path around something bigger. A satellite hugs Earth in an orbit. ' +
            'Nebula is a cloud where baby stars are born. Gravity is the invisible hug that keeps moons near planets. ' +
            'Asteroids are rocky travelers. Meteors are streaks of light when they visit our sky. ' +
            'You just learned five big ideas. Say one out loud and let it sparkle.',
        'chip-confidence':
            'Confidence mini story. Joony says, small steps count. You do not have to be perfect to be brave. ' +
            'Try speaking to one friendly face. If words wobble, that is normal. Courage shakes sometimes. ' +
            'Ask for time. Use a breath. Your voice matters even when it is quiet. I am cheering for you right now.',
        'chip-winddown':
            'Wind down listen. Let your shoulders drop. Unclench your jaw. Picture a slow tide going out. ' +
            'Inhale for four. Hold for two. Exhale for six. Again. You finished a hard day. ' +
            'Sleep is not giving up. It is how your brain files the good parts. Sweet dreams.',
        mars:
            'Joony and the Red Planet. You left off at chapter three. The red dust swirls like cinnamon. ' +
            'Joony checks the map. We take one step, then pause. Mars likes patience. ' +
            'Your suit lights blink soft green. That means you are doing fine. Listen for the wind that is thinner than Earth. ' +
            'When you are ready, we will walk toward the canyon of crystals. Until then, breathe with me.',
        science:
            'Science, light and shadow. Light travels in straight lines until something blocks it. A shadow is the cool shape behind that block. ' +
            'Transparent means you can see through. Opaque means light stops. Translucent is in between, like frosted glass. ' +
            'The sun is our biggest lamp. The moon shines by bouncing sunlight. You are learning how the world shows itself.',
        notes:
            'AI explain, history notes. Joony reads your page gently. Empires rise when people share rivers, roads, and ideas. ' +
            'They fall when care fades. History is not a list of dates. It is a chain of choices. ' +
            'Ask, who had power? Who was heard? What changed for kids like you? ' +
            'You can hold one fact tonight and let the rest wait. You are already thinking like a historian.',
        'rev-area':
            'Quick revision, area. Rectangle area is length times width. Think of floor tiles. Square area is side times side. ' +
            'Triangle area is one half base times height. Picture a sandwich cut on a diagonal. ' +
            'You do not need to rush. Say the formulas slowly. Area helps us paint rooms and plant gardens.',
        'rev-fractions':
            'Fractions in one minute. A fraction is a part over a whole. The top is how many parts you have. The bottom is how many equal parts make one whole. ' +
            'One half plus one half makes one whole. Same denominators are easiest. Breathe. You can slice a pizza in your mind and it still counts.',
        'rev-water':
            'Water cycle sprint. Sun warms water. Water evaporates up. Clouds cool it. Rain falls. Rivers carry it home to the sea. ' +
            'Evaporation, condensation, precipitation. Say them like a gentle chant. The planet recycles a drink of water for every living thing.',
        'rev-exam':
            'Exam mindset reset. This feeling is temporary. You prepared what you could. One question at a time. ' +
            'If a word blurs, skip and return. If your heart races, name three colors in the room. ' +
            'You are more than a score. Finish kind to yourself. Breathe in hope. Breathe out pressure.',
        'recent-grammar':
            'Grammar, tenses quick clip. Present tense tells now. I walk. Past tense tells before. I walked. Future tells ahead. I will walk. ' +
            'Helping words like will and was are tiny signs. Listen for them. Your ear already knows more than you think.',
        'recent-starship':
            'Starship Sleepover, chapter two clip. The crew shares warm cocoa that tastes like vanilla moons. Joony tells a joke so soft it floats. ' +
            'Laughter makes gravity feel lighter. Friendship is part of the ship. You belong in this scene.',
        'recent-bio':
            'Photosynthesis, chapter one clip. Plants eat sunlight with a green helper named chlorophyll. They mix light, water, and air to make sugar food. ' +
            'They give us oxygen to breathe. Thank a leaf today. It worked quietly while you played.',
    };

    const SCHOOL_CHAPTERS = {
        bio: [
            'Chapter one, the big idea. Photosynthesis is how green plants make food from light. Think of leaves as tiny kitchens open to the sun.',
            'Chapter two, the steps. Water travels up from roots. Light hits the leaf. Chlorophyll catches the light. The plant mixes water and carbon dioxide from the air. Out comes sugar for the plant to grow and oxygen for us to breathe.',
            'Chapter three, quick check. Ask yourself, what three things does the plant need? Sunlight, water, and air. What two gifts does it give the world? Sugar inside itself and oxygen outside. You listened well.',
        ],
        hist: [
            'Chapter one, the Nile. Ancient Egypt hugged the Nile River. Floods left dark soil for farming. That gift fed cities and dreams.',
            'Chapter two, pharaohs. Pharaohs led with power and ceremony. Scribes wrote on papyrus. Trade brought gold, grain, and stories from neighbors.',
            'Chapter three, pyramids and beliefs. Pyramids honored rulers and pointed toward the sky. People hoped for balance in life and care after death. History keeps their voices echoing gently for us.',
        ],
        code: [
            'Chapter one, what is an algorithm? It is a clear recipe of steps that always runs in order. Like tying shoes or making toast. Computers follow algorithms exactly, so we write steps with care.',
            'Chapter two, loops in plain words. A loop repeats a step until a rule says stop. Think of brushing each tooth or clapping to a beat. Loops save work and time.',
        ],
    };

    const DEMO_SCRIPT =
        "Hi, I'm Joony. Here is a gentle summary of what you shared. " +
        'The big ideas are broken into short parts so you can picture them easily. ' +
        'Take a breath. You can replay this anytime. ' +
        'First, name the main topic in your own words. Second, link it to something you already know. ' +
        'Third, say one sentence out loud. You are doing great. Rest your eyes when you need to.';

    /* ─── Skeleton ─── */
    const skel = document.getElementById('audio-skeleton');
    const mainBlocks = document.querySelectorAll('[data-audio-main-block]');
    if (skel) {
        skel.classList.add('is-visible');
        mainBlocks.forEach((el) => {
            el.style.opacity = '0';
        });
        requestAnimationFrame(() => {
            setTimeout(() => {
                skel.classList.remove('is-visible');
                skel.style.display = 'none';
                mainBlocks.forEach((el) => {
                    el.style.transition = 'opacity 0.45s ease';
                    el.style.opacity = '1';
                });
            }, 420);
        });
    }

    /* ─── Carousel ─── */
    const track = document.getElementById('stories-track');
    const prevBtn = document.querySelector('[data-carousel-prev]');
    const nextBtn = document.querySelector('[data-carousel-next]');
    const indicators = document.querySelectorAll('[data-carousel-dot]');

    function scrollCarousel(dir) {
        if (!track) return;
        const card = track.querySelector('.story-carousel-card');
        const delta = card ? card.offsetWidth + 20 : 320;
        track.scrollBy({ left: dir * delta, behavior: 'smooth' });
    }

    if (prevBtn) prevBtn.addEventListener('click', () => scrollCarousel(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => scrollCarousel(1));

    function updateDots() {
        if (!track || !indicators.length) return;
        const maxScroll = track.scrollWidth - track.clientWidth;
        const ratio = maxScroll > 0 ? track.scrollLeft / maxScroll : 0;
        const idx = Math.round(ratio * (indicators.length - 1));
        indicators.forEach((dot, i) => {
            dot.classList.toggle('active', i === idx);
        });
    }

    if (track) {
        track.addEventListener('scroll', () => {
            window.requestAnimationFrame(updateDots);
        });
        updateDots();
    }

    /* ─── Toggle narration for stories, chips, continue ─── */
    function setCirclePlaying(article, playing) {
        article.classList.toggle('is-speaking', playing);
        const icon = article.querySelector('.play-btn-circle i');
        if (icon) icon.className = playing ? 'ph-fill ph-pause' : 'ph-fill ph-play';
    }

    function toggleByKey(narrationId, articleEl) {
        const key = `narr:${narrationId}`;
        if (isSpeakingKey(key)) {
            stopAllSpeech();
            resetStoryAndChipUI();
            resetSchoolWaves();
            return;
        }
        const text = NARRATION[narrationId];
        if (!text) return;
        stopAllSpeech();
        resetStoryAndChipUI();
        resetSchoolWaves();
        speakText(text, key, {
            rate: BASE_RATE,
            onEnd: () => {
                resetStoryAndChipUI();
                resetSchoolWaves();
            },
        });
        if (articleEl) {
            if (articleEl.classList.contains('story-carousel-card') || articleEl.classList.contains('story-card')) {
                setCirclePlaying(articleEl, true);
            }
            if (articleEl.classList.contains('audio-chip-card')) articleEl.classList.add('is-speaking');
            if (articleEl.classList.contains('continue-card')) {
                articleEl.classList.add('is-speaking');
                const bi = articleEl.querySelector('.btn-play i');
                if (bi) bi.className = 'ph-fill ph-pause';
            }
        }
    }

    const root = document.querySelector('[data-audio-main-block]');
    if (root) {
        root.addEventListener('click', (e) => {
            const playCirc = e.target.closest(
                '.story-carousel-card[data-narration-id] .play-btn-circle, .story-card[data-narration-id] .play-btn-circle'
            );
            if (playCirc) {
                const article = playCirc.closest('[data-narration-id]');
                const id = article && article.getAttribute('data-narration-id');
                if (id) toggleByKey(id, article);
                return;
            }

            const chip = e.target.closest('.audio-chip-card[data-narration-id]');
            if (chip) {
                const id = chip.getAttribute('data-narration-id');
                toggleByKey(id, chip);
                return;
            }

            const cont = e.target.closest('.continue-card[data-continue-id] .btn-play');
            if (cont) {
                const card = cont.closest('.continue-card');
                const id = card.getAttribute('data-continue-id');
                toggleByKey(id, card);
            }
        });

        root.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            const chip = e.target.closest('.audio-chip-card[data-narration-id]');
            if (chip) {
                e.preventDefault();
                const id = chip.getAttribute('data-narration-id');
                toggleByKey(id, chip);
            }
        });
    }

    document.querySelectorAll('.revision-audio-card[data-narration-id]').forEach((card) => {
        card.addEventListener('click', () => {
            const id = card.getAttribute('data-narration-id');
            const key = `narr:${id}`;
            if (isSpeakingKey(key)) {
                stopAllSpeech();
                resetStoryAndChipUI();
                resetSchoolWaves();
                card.classList.remove('is-playing');
                return;
            }
            resetStoryAndChipUI();
            resetSchoolWaves();
            document.querySelectorAll('.revision-audio-card').forEach((c) => c.classList.remove('is-playing'));
            speakText(NARRATION[id], key, {
                rate: BASE_RATE,
                onEnd: () => {
                    card.classList.remove('is-playing');
                },
            });
            if (NARRATION[id]) card.classList.add('is-playing');
        });
    });

    /* ─── School cards: speech + scrub sync ─── */
    const schoolCards = document.querySelectorAll('[data-school-card]');

    schoolCards.forEach((card) => {
        const id = card.getAttribute('data-school-card');
        const pills = card.querySelectorAll('.school-chapter-pill');
        const playBtn = card.querySelector('[data-school-play]');
        const wave = card.querySelector('.waveform');
        const scrub = card.querySelector('[data-scrub]');
        const timeEl = card.querySelector('[data-time]');
        const speedBtns = card.querySelectorAll('[data-speed]');
        const keyPoints = card.querySelectorAll('.key-point');
        const chapters = SCHOOL_CHAPTERS[id] || [];
        const duration = parseInt(card.getAttribute('data-duration-sec') || '420', 10);
        const nCh = Math.max(1, pills.length);

        let activeIdx = loadState()[`school_${id}_chapter`] || 0;
        let speed = parseFloat(loadState()[`school_${id}_speed`]) || 1;
        let pos = loadState()[`school_${id}_pos`] || 0;
        let kpTimer = null;
        const speechKey = `school:${id}`;

        function fmt(t) {
            const m = Math.floor(t / 60);
            const s = Math.floor(t % 60);
            return `${m}:${s.toString().padStart(2, '0')}`;
        }

        function applySpeedUI() {
            speedBtns.forEach((b) => {
                b.classList.toggle('is-on', parseFloat(b.getAttribute('data-speed')) === speed);
            });
        }

        function setChapter(i) {
            activeIdx = Math.max(0, Math.min(i, pills.length - 1));
            pills.forEach((p, j) => {
                p.classList.toggle('is-active', j === activeIdx);
            });
            saveState({ [`school_${id}_chapter`]: activeIdx });
        }

        function scrubUI() {
            if (scrub) scrub.value = String(Math.min(100, (pos / duration) * 100));
            if (timeEl) timeEl.textContent = `${fmt(pos)} / ${fmt(duration)}`;
        }

        pills.forEach((p, i) => {
            if (i === activeIdx) p.classList.add('is-active');
            p.addEventListener('click', () => {
                if (activeKey === speechKey && speechSynthesis.speaking) {
                    stopAllSpeech();
                }
                resetSchoolWaves();
                setChapter(i);
                pos = (duration / nCh) * i;
                scrubUI();
                saveState({ [`school_${id}_pos`]: pos });
            });
        });

        speedBtns.forEach((b) => {
            b.addEventListener('click', () => {
                speed = parseFloat(b.getAttribute('data-speed') || '1');
                saveState({ [`school_${id}_speed`]: speed });
                applySpeedUI();
                if (activeKey === speechKey && speechSynthesis.speaking) {
                    stopAllSpeech();
                    resetSchoolWaves();
                    startSchoolSpeech();
                }
            });
        });
        applySpeedUI();

        if (scrub) {
            scrub.addEventListener('input', () => {
                if (activeKey === speechKey && speechSynthesis.speaking) {
                    stopAllSpeech();
                    if (wave) wave.classList.add('is-paused');
                    if (playBtn) playBtn.innerHTML = '<i class="ph-fill ph-play"></i>';
                }
                pos = (parseFloat(scrub.value) / 100) * duration;
                saveState({ [`school_${id}_pos`]: pos });
                scrubUI();
            });
        }

        function chapterBounds() {
            const seg = duration / nCh;
            return { start: seg * activeIdx, end: seg * (activeIdx + 1), len: seg };
        }

        function startSchoolSpeech() {
            const text = chapters[activeIdx];
            if (!text) return;
            stopAllSpeech();
            resetStoryAndChipUI();
            resetSchoolWaves();

            const { start, end, len } = chapterBounds();
            const est = estimateSpeechMs(text, speed);
            const t0 = performance.now();

            if (wave) wave.classList.remove('is-paused');
            if (playBtn) playBtn.innerHTML = '<i class="ph-fill ph-pause"></i>';

            let ki = 0;
            if (kpTimer) clearInterval(kpTimer);
            kpTimer = setInterval(() => {
                keyPoints.forEach((kp) => kp.classList.remove('is-lit'));
                if (keyPoints.length) keyPoints[ki % keyPoints.length].classList.add('is-lit');
                ki++;
            }, 3200);

            schoolScrubAllowed = true;

            function stepScrub(now) {
                if (!schoolScrubAllowed || activeKey !== speechKey) return;
                if (speechSynthesis.speaking && !speechSynthesis.paused) {
                    const elapsed = now - t0;
                    const frac = Math.min(1, elapsed / est);
                    pos = start + frac * len;
                    scrubUI();
                    saveState({ [`school_${id}_pos`]: pos });
                }
                if (schoolScrubAllowed && activeKey === speechKey) {
                    schoolScrubRaf = requestAnimationFrame(stepScrub);
                }
            }
            schoolScrubRaf = requestAnimationFrame(stepScrub);

            speakText(text, speechKey, {
                skipSchoolUiReset: true,
                rate: BASE_RATE * speed,
                onEnd: () => {
                    schoolScrubAllowed = false;
                    if (kpTimer) clearInterval(kpTimer);
                    kpTimer = null;
                    keyPoints.forEach((kp) => kp.classList.remove('is-lit'));
                    pos = Math.min(end, duration);
                    scrubUI();
                    saveState({ [`school_${id}_pos`]: pos });
                    if (wave) wave.classList.add('is-paused');
                    if (playBtn) playBtn.innerHTML = '<i class="ph-fill ph-play"></i>';
                    if (schoolScrubRaf) cancelAnimationFrame(schoolScrubRaf);
                    schoolScrubRaf = null;
                },
            });
        }

        if (playBtn) {
            playBtn.addEventListener('click', () => {
                if (isSpeakingKey(speechKey)) {
                    speechSynthesis.pause();
                    if (wave) wave.classList.add('is-paused');
                    playBtn.innerHTML = '<i class="ph-fill ph-play"></i>';
                    return;
                }
                if (isPausedKey(speechKey)) {
                    speechSynthesis.resume();
                    if (wave) wave.classList.remove('is-paused');
                    playBtn.innerHTML = '<i class="ph-fill ph-pause"></i>';
                    return;
                }
                startSchoolSpeech();
            });
        }

        pos = loadState()[`school_${id}_pos`] || pos;
        scrubUI();
    });

    /* ─── Continue bar from storage ─── */
    document.querySelectorAll('[data-continue-id]').forEach((card) => {
        const cid = card.getAttribute('data-continue-id');
        const pct = loadState()[`continue_${cid}_pct`];
        const fill = card.querySelector('.progress-fill');
        if (pct != null && fill) fill.style.width = `${pct}%`;
    });

    /* ─── AI upload + shared voice for Joony demo ─── */
    const uploadArea = document.getElementById('ai-upload-area');
    const fileInput = document.getElementById('ai-file-input');
    const statePanel = document.getElementById('ai-state-panel');
    const stateTitle = document.getElementById('ai-state-title');
    const stateSub = document.getElementById('ai-state-sub');
    const progressFill = document.getElementById('ai-progress-fill');
    const listenBtn = document.getElementById('ai-listen-btn');
    const resetBtn = document.getElementById('ai-reset-btn');

    function setUploadState(cls) {
        if (!uploadArea) return;
        uploadArea.classList.remove('state-uploading');
        if (cls) uploadArea.classList.add(cls);
    }

    function runProgress(done) {
        let p = 0;
        const iv = setInterval(() => {
            p += 4 + Math.random() * 8;
            if (p >= 100) {
                p = 100;
                clearInterval(iv);
                if (progressFill) progressFill.style.width = '100%';
                done();
            } else if (progressFill) {
                progressFill.style.width = `${p}%`;
            }
        }, 160);
    }

    function showPanel(title, sub, showProgress) {
        if (!statePanel) return;
        statePanel.classList.add('is-visible');
        if (stateTitle) stateTitle.textContent = title;
        if (stateSub) stateSub.textContent = sub;
        if (progressFill) progressFill.style.width = showProgress ? '0%' : '100%';
        if (listenBtn) listenBtn.style.display = 'none';
        if (resetBtn) resetBtn.style.display = 'none';
    }

    if (uploadArea && fileInput) {
        uploadArea.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInput.click();
            }
        });

        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('is-drag');
        });
        uploadArea.addEventListener('dragleave', () => uploadArea.classList.remove('is-drag'));
        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('is-drag');
            if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
        });

        uploadArea.addEventListener('click', () => fileInput.click());

        fileInput.addEventListener('change', () => {
            const f = fileInput.files && fileInput.files[0];
            if (f) handleFile(f);
            fileInput.value = '';
        });

        function handleFile(file) {
            setUploadState('state-uploading');
            uploadArea.classList.add('is-busy');
            showPanel('Receiving your file…', file.name, false);
            setTimeout(() => {
                setUploadState('');
                uploadArea.classList.remove('state-uploading');
                showPanel('Joony is reading…', 'Turning notes into calm, simple audio.', true);
                runProgress(() => {
                    if (stateTitle) stateTitle.textContent = 'Ready to listen';
                    if (stateSub) stateSub.textContent = 'Joony prepared an easy spoken walkthrough.';
                    if (listenBtn) listenBtn.style.display = 'inline-flex';
                    if (resetBtn) resetBtn.style.display = 'inline-flex';
                    uploadArea.classList.remove('is-busy');
                });
            }, 900);
        }

        if (listenBtn) {
            listenBtn.addEventListener('click', () => {
                stopAllSpeech();
                resetStoryAndChipUI();
                resetSchoolWaves();
                speakText(DEMO_SCRIPT, 'ai:demo', { rate: BASE_RATE, skipSchoolUiReset: false });
            });
        }
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                stopAllSpeech();
                resetStoryAndChipUI();
                resetSchoolWaves();
                if (statePanel) statePanel.classList.remove('is-visible');
                if (progressFill) progressFill.style.width = '0%';
            });
        }
    }

})();
