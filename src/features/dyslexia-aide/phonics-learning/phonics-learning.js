document.addEventListener('DOMContentLoaded', () => {
    
    // --- Dyslexia & Accessibilty Settings ---
    const headerDyslexiaToggle = document.getElementById('header-dyslexia-toggle');
    let savedDyslexiaMode = false;
    try { savedDyslexiaMode = localStorage.getItem('dyslexiaMode') === 'true'; } catch (_) {}
    document.body.classList.toggle('dyslexia-mode', savedDyslexiaMode);
    document.body.classList.toggle('dyslexic-font', savedDyslexiaMode);
    if (headerDyslexiaToggle) headerDyslexiaToggle.setAttribute('aria-pressed', String(savedDyslexiaMode));

    if(headerDyslexiaToggle) {
        headerDyslexiaToggle.addEventListener('click', () => {
            const enabled = !(document.body.classList.contains('dyslexia-mode') || document.body.classList.contains('dyslexic-font'));
            document.body.classList.toggle('dyslexia-mode', enabled);
            document.body.classList.toggle('dyslexic-font', enabled);
            try { localStorage.setItem('dyslexiaMode', String(enabled)); } catch (_) {}
            headerDyslexiaToggle.setAttribute('aria-pressed', String(enabled));
        });
    }

    // --- State & DOM ---
    const startScreen = document.getElementById('start-screen');
    const learningContainer = document.getElementById('learning-container');
    const resultsScreen = document.getElementById('results-screen');
    const questionCanvas = document.getElementById('question-canvas');
    
    const btnStart = document.getElementById('btn-start');
    const btnRestart = document.getElementById('btn-restart');
    const btnReplayAudio = document.getElementById('btn-replay-audio');
    
    const progressBar = document.getElementById('progress-bar');
    const progressText = document.getElementById('progress-text');
    const timerText = document.getElementById('timer-text');
    
    const aiFeedback = document.getElementById('ai-feedback');
    const aiFeedbackText = document.getElementById('ai-feedback-text');

    let state = {
        currentQ: 0,
        startTime: 0,
        timerInterval: null,
        timeElapsed: 0,
        mistakes: { 'b_d': 0, 'p_q': 0 },
        adaptive: window.AdaptiveDifficulty?.create?.() || null,
        analyticsSession: null,
        isPlayingAudio: false
    };

    const synth = window.speechSynthesis;

    // --- Fixed 6 Questions (simple, clear, properly matched) ---
    const questions = [
        // Q1: Letter Identification
        {
            type: 'letter-id',
            question: "Which letter makes the 'buh' sound?",
            audioText: "Which letter makes the buh sound? Like in the word ball.",
            options: ['d', 'b', 'p'],
            correct: 'b',
            confusionPair: 'b_d'
        },
        // Q2: Image-Sound Match — Ball
        {
            type: 'image-sound',
            emoji: '\u26bd',
            emojiLabel: 'Ball',
            question: "This is a BALL. Which sound does BALL start with?",
            audioText: "This is a ball. Which sound does ball start with?",
            options: ['b', 'm', 's'],
            correct: 'b'
        },
        // Q3: Confusing Letters — b vs d
        {
            type: 'confusing-letter',
            question: "Find the letter 'd' — as in 'dog'.",
            audioText: "Find the letter d, as in dog. Take your time and look carefully.",
            options: ['b', 'd', 'p', 'q'],
            correct: 'd',
            confusionPair: 'b_d'
        },
        // Q4: Word Breakdown — CAT
        {
            type: 'word-breakdown',
            word: 'CAT',
            emoji: '\ud83d\udc31',
            emojiLabel: 'Cat',
            question: "What is the FIRST sound in CAT?",
            audioText: "Let's sound out the word CAT. Kuh... Ah... Tuh. What is the very first sound?",
            options: ['C', 'M', 'S'],
            correct: 'C'
        },
        // Q5: Pronunciation Match
        {
            type: 'pronunciation',
            audioText: "Listen carefully. Mmmmm. Which letter makes this sound?",
            question: "Listen to the sound. Which letter is it?",
            options: ['n', 'm', 'w'],
            correct: 'm'
        },
        // Q6: Visual Memory — Dog
        {
            type: 'visual-memory',
            emoji: '\ud83d\udc36',
            emojiLabel: 'Dog',
            question: "What sound did the picture start with?",
            audioText: "What sound did the picture you just saw start with?",
            options: ['d', 'b', 'g'],
            correct: 'd',
            hideImageAfter: 3000
        }
    ];

    // --- Audio Helper ---
    function speak(text, rate = 0.85) {
        if(synth.speaking) synth.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = rate; // calm, slow pace
        utterance.pitch = 1.1; // soft, slightly higher pitch for friendliness
        
        const voices = synth.getVoices();
        // Try to find a soft English female voice if available
        const preferredVoice = voices.find(v => v.lang.includes('en') && (v.name.includes('Google UK English Female') || v.name.includes('Samantha') || v.name.includes('Karen'))) || voices.find(v => v.lang.includes('en'));
        if(preferredVoice) utterance.voice = preferredVoice;

        utterance.onstart = () => { state.isPlayingAudio = true; };
        utterance.onend = () => { state.isPlayingAudio = false; };
        
        synth.speak(utterance);
    }

    btnReplayAudio.addEventListener('click', () => {
        const q = questions[state.currentQ];
        if(q && q.audioText) speak(q.audioText);
    });

    // --- Timer Logic ---
    function startTimer() {
        state.startTime = Date.now() - (state.timeElapsed * 1000);
        clearInterval(state.timerInterval);
        state.timerInterval = setInterval(() => {
            state.timeElapsed = (Date.now() - state.startTime) / 1000;
            timerText.innerText = state.timeElapsed.toFixed(1) + 's';
        }, 100);
    }

    function stopTimer() {
        clearInterval(state.timerInterval);
    }

    // --- Flow Controls ---
    btnStart.addEventListener('click', () => {
        state.analyticsSession = window.MapleAnalytics?.startSession('phonics');
        startScreen.classList.add('hidden');
        learningContainer.classList.remove('hidden');
        learningContainer.classList.add('flex');
        
        state.currentQ = 0;
        state.timeElapsed = 0;
        state.mistakes = { 'b_d': 0, 'p_q': 0 };
        
        loadQuestion(0);
    });

    btnRestart.addEventListener('click', () => {
        resultsScreen.classList.add('hidden');
        resultsScreen.classList.remove('flex');
        startScreen.classList.remove('hidden');
        startScreen.classList.add('flex');
        progressBar.style.width = '0%';
    });
    
    // --- Quit Modal Controls ---
    const btnQuit = document.getElementById('btn-quit');
    const quitModal = document.getElementById('quit-modal');
    const btnResume = document.getElementById('btn-resume');
    const btnConfirmQuit = document.getElementById('btn-confirm-quit');

    if(btnQuit) {
        btnQuit.addEventListener('click', () => {
            quitModal.classList.remove('hidden');
        });
    }

    if(btnResume) {
        btnResume.addEventListener('click', () => {
            quitModal.classList.add('hidden');
        });
    }

    if(btnConfirmQuit) {
        btnConfirmQuit.addEventListener('click', () => {
            quitModal.classList.add('hidden');
            learningContainer.classList.add('hidden');
            learningContainer.classList.remove('flex');
            startScreen.classList.remove('hidden');
            startScreen.classList.add('flex');
            stopTimer();
            if(synth.speaking) synth.cancel();
        });
    }

    function loadQuestion(index) {
        if (index >= questions.length) {
            finishLearning();
            return;
        }

        const q = questions[index];
        state.currentQ = index;
        
        // Reset state for new question
        aiFeedback.classList.add('hidden');
        questionCanvas.innerHTML = '';
        
        // Trigger reflow for entry animation
        questionCanvas.classList.remove('card-enter');
        void questionCanvas.offsetWidth;
        questionCanvas.classList.add('card-enter');
        
        // Update Header
        progressText.innerText = `Question ${index + 1} of ${questions.length}`;
        progressBar.style.width = `${((index) / questions.length) * 100}%`;

        // Render UI based on type
        renderQuestionUI(q);

        // Start interactions
        state.timeElapsed = 0;
        startTimer();
        
        // Small delay before speaking so UI settles
        setTimeout(() => speak(q.audioText), 500);
    }

    function renderQuestionUI(q) {
        // Question Text
        const titleEl = document.createElement('h3');
        titleEl.className = 'text-3xl md:text-4xl font-bold text-slate-800 dark:text-white mb-8 text-center px-4 leading-tight';
        titleEl.innerText = q.question;
        questionCanvas.appendChild(titleEl);

        // Emoji Visual (guaranteed to match the question)
        if(q.emoji) {
            const emojiContainer = document.createElement('div');
            emojiContainer.className = 'mb-10 w-48 h-48 rounded-3xl bg-gradient-to-br from-violet-50 to-sky-50 dark:from-slate-700 dark:to-slate-600 shadow-lg border-4 border-white dark:border-slate-600 flex flex-col items-center justify-center';
            emojiContainer.id = 'q-image-container';
            
            const emojiEl = document.createElement('div');
            emojiEl.className = 'text-8xl mb-2';
            emojiEl.innerText = q.emoji;
            emojiContainer.appendChild(emojiEl);

            if(q.emojiLabel) {
                const labelEl = document.createElement('p');
                labelEl.className = 'text-lg font-bold text-slate-600 dark:text-slate-200';
                labelEl.innerText = q.emojiLabel;
                emojiContainer.appendChild(labelEl);
            }
            
            questionCanvas.appendChild(emojiContainer);

            if(q.hideImageAfter) {
                setTimeout(() => {
                    emojiContainer.classList.add('opacity-0', 'scale-95', 'transition-all', 'duration-1000');
                    setTimeout(() => {
                        emojiContainer.classList.add('hidden');
                    }, 1000);
                    speak("Now, what sound did it start with?");
                }, q.hideImageAfter);
            }
        }

        // Word Breakdown visualization
        if(q.type === 'word-breakdown') {
            const wordContainer = document.createElement('div');
            wordContainer.className = 'flex gap-4 mb-12';
            q.word.split('').forEach((char, i) => {
                const charBox = document.createElement('div');
                charBox.className = `w-20 h-24 rounded-2xl flex items-center justify-center text-5xl font-black shadow-inner border-2 
                    ${i === 0 ? 'bg-amber-100 text-amber-600 border-amber-200 shadow-amber-200/50' : 'bg-slate-50 text-slate-400 border-slate-100 dark:bg-slate-700 dark:border-slate-600 dark:text-slate-300'}`;
                charBox.innerText = char;
                wordContainer.appendChild(charBox);
            });
            questionCanvas.appendChild(wordContainer);
        }

        // Options Grid
        const optionsGrid = document.createElement('div');
        optionsGrid.className = 'flex flex-wrap justify-center gap-6 mt-auto mb-8 w-full';
        
        q.options.forEach(opt => {
            const btn = document.createElement('button');
            btn.className = 'option-btn w-24 h-24 md:w-32 md:h-32 bg-white dark:bg-slate-700 border-4 border-slate-100 dark:border-slate-600 rounded-[2rem] flex items-center justify-center text-5xl md:text-6xl font-black text-slate-700 dark:text-white shadow-sm';
            btn.innerText = opt;
            
            btn.addEventListener('click', () => handleAnswer(opt, q, btn));
            optionsGrid.appendChild(btn);
        });

        questionCanvas.appendChild(optionsGrid);
    }

    function handleAnswer(selected, q, btnEl) {
        const isCorrect = selected === q.correct;
        if (state.analyticsSession) window.MapleAnalytics?.recordAnswer(state.analyticsSession, { responseTimeMs: state.timeElapsed * 1000, correct: isCorrect, domain: 'letter-sounds' });
        if (state.adaptive) {
            const change = window.AdaptiveDifficulty.update(state.adaptive, isCorrect);
            if (change.direction === 'down' && q.confusionPair) showAdaptiveSupport(q.confusionPair);
        }
        if(isCorrect) {
            // Correct!
            stopTimer();
            btnEl.classList.remove('border-slate-100', 'dark:border-slate-600');
            btnEl.classList.add('border-green-400', 'bg-green-50', 'text-green-600', 'dark:bg-green-900/30');
            
            // Soft success animation layer
            const checkIcon = document.createElement('div');
            checkIcon.className = 'absolute inset-0 flex items-center justify-center bg-white/80 dark:bg-slate-800/80 rounded-[32px] backdrop-blur-sm z-10 card-enter';
            checkIcon.innerHTML = `<div class="w-32 h-32 bg-green-100 text-green-500 rounded-full flex items-center justify-center text-6xl shadow-xl shadow-green-200 dark:shadow-none"><i class="ph-fill ph-check-circle"></i></div>`;
            questionCanvas.appendChild(checkIcon);

            speak("Great job! That's correct.", 0.9);

            setTimeout(() => {
                loadQuestion(state.currentQ + 1);
            }, 2500);

        } else {
            // Incorrect
            btnEl.classList.add('animate-pulse', 'border-rose-200', 'bg-rose-50', 'text-rose-500', 'dark:bg-rose-900/30', 'dark:border-rose-700');
            setTimeout(() => {
                btnEl.classList.remove('animate-pulse', 'border-rose-200', 'bg-rose-50', 'text-rose-500', 'dark:bg-rose-900/30', 'dark:border-rose-700');
            }, 1000);

            speak(`Not quite. The letter ${selected} makes a different sound. Let's try again.`, 0.85);

            // Track mistakes for AI Support
            if(q.confusionPair) {
                state.mistakes[q.confusionPair]++;
                if(state.mistakes[q.confusionPair] >= 2) {
                    showAdaptiveSupport(q.confusionPair);
                }
            }
        }
    }

    function showAdaptiveSupport(pair) {
        aiFeedback.classList.remove('hidden');
        if(pair === 'b_d') {
            aiFeedbackText.innerText = "We noticed 'b' and 'd' can be tricky! Remember: 'b' has a belly that points forward, and 'd' has a diaper that points backward.";
            speak("We noticed b and d can be tricky! Remember: b has a belly that points forward, and d has a diaper that points backward.", 0.8);
        }
    }

    function finishLearning() {
        stopTimer();
        if (state.analyticsSession) { window.MapleAnalytics?.endSession(state.analyticsSession); state.analyticsSession = null; }
        learningContainer.classList.add('hidden');
        learningContainer.classList.remove('flex');
        
        progressBar.style.width = '100%';
        
        resultsScreen.classList.remove('hidden');
        resultsScreen.classList.add('flex');
        speak("Amazing Job! You finished all 6 questions! You're getting so much better at recognizing sounds.");
    }

    // Initialize Speech Synthesis Voices to ensure they are loaded
    if (speechSynthesis.onvoiceschanged !== undefined) {
      speechSynthesis.onvoiceschanged = () => synth.getVoices();
    }
});
