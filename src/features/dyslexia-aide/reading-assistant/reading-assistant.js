document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Elements ---
    
    // Inputs
    const dropZone = document.getElementById('drop-zone');
    const fileUpload = document.getElementById('file-upload');
    const imageUpload = document.getElementById('image-upload');
    const btnPaste = document.getElementById('btn-paste');
    const pasteArea = document.getElementById('text-paste-area');
    const pasteActions = document.getElementById('paste-actions');
    const btnReadPasted = document.getElementById('btn-read-pasted');
    const processingUi = document.getElementById('processing-ui');
    const processingProgress = document.getElementById('processing-progress');
    const processingText = document.getElementById('processing-text');
    const imageDescription = document.getElementById('image-description');
    
    // Reading Area
    const readingSection = document.getElementById('reading-section');
    const emptyState = document.getElementById('empty-state');
    const readingContentContainer = document.getElementById('reading-content-container');
    const readingText = document.getElementById('reading-text');
    const readingToolbar = document.getElementById('reading-toolbar');
    
    // AI Vision Box
    const aiDescriptionBox = document.getElementById('ai-description-box');
    const aiDescriptionText = document.getElementById('ai-description-text');
    
    // Toolbar Buttons
    const btnPlay = document.getElementById('btn-play');
    const btnPause = document.getElementById('btn-pause');
    const btnStop = document.getElementById('btn-stop');
    const speedSlider = document.getElementById('speed-slider');
    const speedValue = document.getElementById('speed-value');
    const btnFocusStrip = document.getElementById('btn-focus-strip');
    const btnRuler = document.getElementById('btn-ruler');
    const btnHighlight = document.getElementById('btn-highlight');
    
    // Settings & Overlays
    const settingFontSize = document.getElementById('setting-font-size');
    const valFontSize = document.getElementById('val-font-size');
    const settingLineSpacing = document.getElementById('setting-line-spacing');
    const valLineSpacing = document.getElementById('val-line-spacing');
    const settingLetterSpacing = document.getElementById('setting-letter-spacing');
    const valLetterSpacing = document.getElementById('val-letter-spacing');
    
    const overlayBtns = document.querySelectorAll('.overlay-btn');
    const colorOverlay = document.getElementById('color-overlay');
    const readingRuler = document.getElementById('reading-ruler');
    
    const toggleFont = document.getElementById('toggle-font');
    const toggleDark = document.getElementById('toggle-dark');
    const toggleAnimations = document.getElementById('toggle-animations');
    const headerDyslexiaToggle = document.getElementById('header-dyslexia-toggle');
    const savedDyslexiaMode = (() => {
        try { return localStorage.getItem('dyslexiaMode') === 'true'; }
        catch (_) { return false; }
    })();
    document.body.classList.toggle('dyslexia-mode', savedDyslexiaMode);
    document.body.classList.toggle('dyslexic-font', savedDyslexiaMode);
    if (toggleFont) toggleFont.checked = savedDyslexiaMode;
    if (headerDyslexiaToggle) headerDyslexiaToggle.setAttribute('aria-pressed', String(savedDyslexiaMode));
    
    const toggleConfusing = document.getElementById('toggle-confusing');
    const toggleAutoPause = document.getElementById('toggle-auto-pause');
    
    // Stats
    const statSpeed = document.getElementById('stat-speed');
    const statTime = document.getElementById('stat-time');
    
    // --- State ---
    let currentText = "";
    let analyticsSession = null;
    let isPlaying = false;
    let isPaused = false;
    let utterance = null;
    let synth = window.speechSynthesis;
    let words = [];
    let currentWordIndex = 0;
    
    let isFocusStripOn = false;
    let isRulerOn = false;
    let isHighlightOn = true;
    let highlightConfusing = false;
    let autoPause = true;
    
    let startTime = null;
    let timeInterval = null;
    let totalWordsRead = 0;
    let difficultWordsCount = 0;
    let totalWordCount = 0;
    
    // ml5 Image Classifier
    let classifier;
    try {
        classifier = ml5.imageClassifier('MobileNet');
    } catch(e) { classifier = null; }

    // --- Input Handling ---

    // Paste Toggle
    btnPaste.addEventListener('click', () => {
        pasteArea.classList.toggle('hidden');
        pasteActions.classList.toggle('hidden');
        if (!pasteArea.classList.contains('hidden')) {
            pasteArea.focus();
        }
    });

    // Read Pasted
    btnReadPasted.addEventListener('click', () => {
        const text = pasteArea.value.trim();
        if (text) {
            loadText(text);
            pasteArea.value = '';
            pasteArea.classList.add('hidden');
            pasteActions.classList.add('hidden');
        }
    });

    // Drag and Drop
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => {
            dropZone.classList.add('drop-zone-active');
        }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => {
            dropZone.classList.remove('drop-zone-active');
        }, false);
    });

    dropZone.addEventListener('drop', handleDrop, false);

    function handleDrop(e) {
        const dt = e.dataTransfer;
        const files = dt.files;
        handleFiles(files);
    }

    // File Input change
    fileUpload.addEventListener('change', function() { handleFiles(this.files); });
    imageUpload.addEventListener('change', function() { handleFiles(this.files); });

    function handleFiles(files) {
        if (files.length === 0) return;
        const file = files[0];
        
        if (file.type.startsWith('image/')) {
            processImage(file);
        } else if (file.type === 'text/plain') {
            const reader = new FileReader();
            reader.onload = (e) => loadText(e.target.result);
            reader.readAsText(file);
        } else {
            alert('Currently supporting Images and Text files. PDF support coming soon!');
        }
    }

    async function processImage(file) {
        processingUi.classList.remove('hidden');
        processingText.innerText = "Initializing OCR & AI Vision...";
        processingProgress.style.width = "10%";
        imageDescription.innerText = "";
        
        try {
            // Get Image Description using ml5
            aiDescriptionBox.classList.add('hidden');
            const img = new Image();
            img.src = URL.createObjectURL(file);
            img.onload = () => {
                if(classifier) {
                    classifier.classify(img, (err, results) => {
                        if (err) return;
                        if(results && results.length > 0) {
                            const label = results[0].label.split(',')[0];
                            const conf = Math.round(results[0].confidence * 100);
                            imageDescription.innerText = `Analyzing vision: ${label}...`;
                            aiDescriptionText.innerText = `I can see a ${label} in this image (Confidence: ${conf}%).`;
                            aiDescriptionBox.classList.remove('hidden');
                        }
                    });
                }
            };

            const result = await Tesseract.recognize(file, 'eng', {
                logger: m => {
                    if (m.status === 'recognizing text') {
                        processingText.innerText = "Extracting text...";
                        processingProgress.style.width = Math.max(10, m.progress * 100) + "%";
                    }
                }
            });
            
            setTimeout(() => {
                loadText(result.data.text);
                processingUi.classList.add('hidden');
                processingProgress.style.width = "0%";
            }, 1500); // give time to read description
            
        } catch (error) {
            alert("Error extracting text. Please try again.");
            console.error(error);
            processingUi.classList.add('hidden');
            processingProgress.style.width = "0%";
        }
    }

    // --- Text Rendering and Reading logic ---

    function formatConfusingLetters(word) {
        if (!highlightConfusing) return word;
        
        let result = '';
        for (let i = 0; i < word.length; i++) {
            const char = word[i];
            const lowerChar = char.toLowerCase();
            if (lowerChar === 'b') result += `<span class="confuse-b">${char}</span>`;
            else if (lowerChar === 'd') result += `<span class="confuse-d">${char}</span>`;
            else if (lowerChar === 'p') result += `<span class="confuse-p">${char}</span>`;
            else if (lowerChar === 'q') result += `<span class="confuse-q">${char}</span>`;
            else if (lowerChar === 'm') result += `<span class="confuse-b" style="color:#8B5CF6; background:#EDE9FE;">${char}</span>`;
            else if (lowerChar === 'w') result += `<span class="confuse-d" style="color:#D946EF; background:#FAE8FF;">${char}</span>`;
            else result += char;
        }
        return result;
    }

    function calculateDifficultWords(paragraphs) {
        difficultWordsCount = 0;
        totalWordCount = 0;
        paragraphs.forEach(p => {
            const pWords = p.split(/\s+/).filter(w => w.trim() !== '');
            totalWordCount += pWords.length;
            pWords.forEach(w => {
                // A simplistic metric for difficult words: length > 7 or complex characters
                if (w.replace(/[^a-zA-Z]/g, '').length > 7) {
                    difficultWordsCount++;
                }
            });
        });
        document.getElementById('stat-difficult').innerText = difficultWordsCount;
    }

    function loadText(text) {
        currentText = text;
        stopReading();
        
        // Hide empty state, show reading area
        emptyState.classList.add('hidden');
        readingContentContainer.classList.remove('hidden');
        
        // Show Toolbar smoothly
        readingToolbar.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-4');
        readingToolbar.classList.add('opacity-100');

        renderText();
        
        totalWordsRead = 0;
        startTimer();
    }

    function renderText() {
        if (!currentText) return;
        
        readingText.innerHTML = '';
        
        const paragraphs = currentText.split('\n').filter(p => p.trim() !== '');
        calculateDifficultWords(paragraphs);
        
        let globalWordIdx = 0;
        words = [];

        paragraphs.forEach(p => {
            const pEl = document.createElement('p');
            pEl.className = "mb-4 reading-line transition-all duration-300";
            
            const pWords = p.split(/\s+/);
            
            pWords.forEach(w => {
                if(!w.trim()) return;
                const span = document.createElement('span');
                // Use inline and just space instead of inline-block with margins, so line-height works properly
                span.className = "inline rounded transition-colors duration-200";
                span.id = `word-${globalWordIdx}`;
                span.innerHTML = formatConfusingLetters(w) + ' ';
                
                pEl.appendChild(span);
                words.push({ word: w, element: span, paragraph: pEl });
                globalWordIdx++;
            });
            
            readingText.appendChild(pEl);
        });
        
        applyTextStyles();
        updateFocusStrip();
    }
    
    function applyTextStyles() {
        const ls = settingLineSpacing.value;
        const les = settingLetterSpacing.value + 'px';
        const fs = settingFontSize.value + 'px';
        
        readingText.style.fontSize = fs;
        
        document.querySelectorAll('.reading-line').forEach(p => {
            p.style.lineHeight = ls;
            p.style.letterSpacing = les;
        });
    }

    // --- Speech Synthesis ---

    btnPlay.addEventListener('click', () => {
        if (!currentText) return;
        
        if (isPaused) {
            synth.resume();
            isPaused = false;
            isPlaying = true;
            updatePlayPauseUI();
        } else {
            startReading();
        }
    });

    btnPause.addEventListener('click', () => {
        if (synth.speaking) {
            synth.pause();
            isPaused = true;
            isPlaying = false;
            updatePlayPauseUI();
        }
    });

    btnStop.addEventListener('click', stopReading);

    function updatePlayPauseUI() {
        if (isPlaying) {
            btnPlay.classList.add('hidden');
            btnPause.classList.remove('hidden');
        } else {
            btnPlay.classList.remove('hidden');
            btnPause.classList.add('hidden');
        }
    }

    function startReading() {
        if (synth.speaking) synth.cancel();
        
        clearHighlights();
        currentWordIndex = 0;
        
        utterance = new SpeechSynthesisUtterance(currentText);
        utterance.rate = parseFloat(speedSlider.value);
        
        // Try to find a good voice
        const voices = synth.getVoices();
        const goodVoice = voices.find(v => v.lang.includes('en') && v.name.includes('Google')) || voices[0];
        if (goodVoice) utterance.voice = goodVoice;

        utterance.onboundary = (event) => {
            if (event.name === 'word') {
                highlightWord(event.charIndex);
            }
        };

        analyticsSession = analyticsSession || window.MapleAnalytics?.startSession('reading-assistant');
        utterance.onend = () => {
            isPlaying = false;
            isPaused = false;
            updatePlayPauseUI();
            clearHighlights();
            window.MapleAnalytics?.track('reading_complete', { feature: 'reading-assistant', durationMs: Date.now() - (analyticsSession?.startedAt || Date.now()), meta: { wordsRead: totalWordsRead, wordCount: words.length } });
            if (analyticsSession) { window.MapleAnalytics?.endSession(analyticsSession); analyticsSession = null; }
        };

        synth.speak(utterance);
        isPlaying = true;
        isPaused = false;
        updatePlayPauseUI();
    }

    function stopReading() {
        synth.cancel();
        if (analyticsSession) { window.MapleAnalytics?.endSession(analyticsSession); analyticsSession = null; }
        isPlaying = false;
        isPaused = false;
        updatePlayPauseUI();
        clearHighlights();
    }

    speedSlider.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value).toFixed(1);
        speedValue.innerText = val + 'x';
        
        // Update reading speed stat
        statSpeed.innerHTML = `${Math.round(150 * val)} <span class="text-sm font-normal text-slate-400">wpm</span>`;
        
        if (isPlaying) {
            // Restart with new speed
            stopReading();
            startReading();
        }
    });

    // Approximate word mapping based on charIndex (since SpeechSynthesis API isn't perfect)
    function highlightWord(charIndex) {
        if (!isHighlightOn) return;
        
        let charCount = 0;
        let targetIdx = 0;
        
        for (let i = 0; i < words.length; i++) {
            charCount += words[i].word.length + 1; // +1 for space
            if (charCount > charIndex) {
                targetIdx = i;
                break;
            }
        }
        
        clearHighlights();
        currentWordIndex = targetIdx;
        totalWordsRead = targetIdx + 1;
        
        const targetElement = words[targetIdx].element;
        targetElement.classList.add('word-highlight');
        
        // Auto scroll
        targetElement.scrollIntoView({ behavior: 'smooth', block: 'center' });

        // Update focus strip
        updateFocusStrip();
    }

    function clearHighlights() {
        document.querySelectorAll('.word-highlight').forEach(el => el.classList.remove('word-highlight'));
    }

    // --- Reading Tools ---

    btnFocusStrip.addEventListener('click', () => {
        isFocusStripOn = !isFocusStripOn;
        btnFocusStrip.classList.toggle('text-primary');
        btnFocusStrip.classList.toggle('bg-primary-light');
        btnFocusStrip.classList.toggle('rounded-lg');
        
        if (isFocusStripOn) {
            readingText.classList.add('focus-strip-active');
            updateFocusStrip();
        } else {
            readingText.classList.remove('focus-strip-active');
            document.querySelectorAll('.reading-line.is-focus').forEach(el => el.classList.remove('is-focus'));
        }
    });

    function updateFocusStrip() {
        if (!isFocusStripOn || words.length === 0) return;
        
        document.querySelectorAll('.reading-line.is-focus').forEach(el => el.classList.remove('is-focus'));
        
        if (words[currentWordIndex]) {
            words[currentWordIndex].paragraph.classList.add('is-focus');
        } else {
            words[0].paragraph.classList.add('is-focus');
        }
    }

    // Reading Ruler
    btnRuler.addEventListener('click', () => {
        isRulerOn = !isRulerOn;
        btnRuler.classList.toggle('text-primary');
        btnRuler.classList.toggle('bg-primary-light');
        btnRuler.classList.toggle('rounded-lg');
        
        if (isRulerOn) {
            readingRuler.style.display = 'block';
        } else {
            readingRuler.style.display = 'none';
        }
    });

    document.addEventListener('mousemove', (e) => {
        if (isRulerOn) {
            // Keep ruler centered on mouse Y
            readingRuler.style.top = (e.clientY - 30) + 'px';
        }
    });

    btnHighlight.addEventListener('click', () => {
        isHighlightOn = !isHighlightOn;
        btnHighlight.classList.toggle('text-primary');
        btnHighlight.classList.toggle('bg-primary-light');
        btnHighlight.classList.toggle('rounded-lg');
        
        if (!isHighlightOn) {
            clearHighlights();
        } else if (isPlaying) {
            // Re-highlight current word
            if (words[currentWordIndex]) {
                words[currentWordIndex].element.classList.add('word-highlight');
            }
        }
    });

    // Initialize toggle states UI
    btnHighlight.classList.add('text-primary', 'bg-primary-light', 'rounded-lg');

    // --- Settings Panel ---

    settingFontSize.addEventListener('input', (e) => {
        let label = "Medium";
        if (e.target.value > 24) label = "Large";
        if (e.target.value < 18) label = "Small";
        valFontSize.innerText = label;
        applyTextStyles();
    });

    settingLineSpacing.addEventListener('input', (e) => {
        valLineSpacing.innerText = e.target.value + 'x';
        applyTextStyles();
    });

    settingLetterSpacing.addEventListener('input', (e) => {
        valLetterSpacing.innerText = e.target.value + 'px';
        applyTextStyles();
    });

    // Overlays
    overlayBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active state
            overlayBtns.forEach(b => b.classList.remove('ring-2', 'ring-primary'));
            
            // Add active state
            btn.classList.add('ring-2', 'ring-primary');
            
            const color = btn.getAttribute('data-color');
            if (color === 'transparent') {
                colorOverlay.style.opacity = '0';
            } else {
                colorOverlay.style.backgroundColor = color;
                colorOverlay.style.opacity = '1';
            }
        });
    });

    // Toggles
    function toggleDyslexicFont() {
        const isChecked = !(document.body.classList.contains('dyslexia-mode') || document.body.classList.contains('dyslexic-font'));
        document.body.classList.toggle('dyslexia-mode', isChecked);
        document.body.classList.toggle('dyslexic-font', isChecked);
        try { localStorage.setItem('dyslexiaMode', String(isChecked)); } catch (_) {}
        toggleFont.checked = isChecked;
        if (headerDyslexiaToggle) headerDyslexiaToggle.setAttribute('aria-pressed', String(isChecked));
    }

    toggleFont.addEventListener('change', toggleDyslexicFont);
    headerDyslexiaToggle.addEventListener('click', toggleDyslexicFont);

    toggleDark.addEventListener('change', (e) => {
        if (e.target.checked) {
            document.documentElement.classList.add('dark');
            document.body.classList.add('dark-mode');
        } else {
            document.documentElement.classList.remove('dark');
            document.body.classList.remove('dark-mode');
        }
    });

    toggleAnimations.addEventListener('change', (e) => {
        if (e.target.checked) {
            document.body.classList.add('reduce-animation');
        } else {
            document.body.classList.remove('reduce-animation');
        }
    });

    // Smart Assist Toggles
    toggleConfusing.addEventListener('click', () => {
        highlightConfusing = !highlightConfusing;
        const indicator = toggleConfusing.querySelector('.check-indicator');
        
        if (highlightConfusing) {
            indicator.classList.add('bg-primary', 'border-primary');
            toggleConfusing.classList.add('border-primary');
        } else {
            indicator.classList.remove('bg-primary', 'border-primary');
            toggleConfusing.classList.remove('border-primary');
        }
        
        // Re-render text if loaded
        if (currentText) renderText();
    });

    toggleAutoPause.addEventListener('click', () => {
        autoPause = !autoPause;
        const indicator = toggleAutoPause.querySelector('.check-indicator');
        
        if (autoPause) {
            indicator.classList.add('bg-primary', 'border-primary');
            toggleAutoPause.classList.add('border-primary');
        } else {
            indicator.classList.remove('bg-primary', 'border-primary');
            toggleAutoPause.classList.remove('border-primary');
        }
    });

    // Stats Timer
    function startTimer() {
        if (timeInterval) clearInterval(timeInterval);
        startTime = Date.now();
        
        timeInterval = setInterval(() => {
            if (!currentText) return; 
            
            const secondsTotal = Math.floor((Date.now() - startTime) / 1000);
            const m = Math.floor(secondsTotal / 60);
            const s = secondsTotal % 60;
            statTime.innerText = `${m}m ${s}s`;
            
            // Calculate real speed based on actual words read and time spent (if reading)
            // or just use words generated vs total time.
            if (isPlaying && secondsTotal > 0) {
                let speed = Math.round((totalWordsRead / secondsTotal) * 60);
                if(speed > 0) {
                    statSpeed.innerHTML = `${speed} <span class="text-sm font-normal text-slate-400">wpm</span>`;
                }
            }
            
            // Focus score logic: Starts at 100, drops slowly if paused or idle
            let focusScore = 100 - (isPaused ? Math.floor(secondsTotal / 30) : 0);
            focusScore = Math.max(0, Math.min(100, focusScore));
            document.querySelector('.text-green-600').innerText = `${focusScore}%`;
            
        }, 1000);
    }
    
    // Prevent default voices load issue in Chrome
    if (speechSynthesis.onvoiceschanged !== undefined) {
      speechSynthesis.onvoiceschanged = () => {
          // pre-load voices
          synth.getVoices();
      };
    }
});
