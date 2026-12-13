document.addEventListener('DOMContentLoaded', () => {

    // --- Dyslexia & Accessibilty Settings ---
    const headerDyslexiaToggle = document.getElementById('header-dyslexia-toggle');
    const fontToggle = document.getElementById('font-toggle');
    let savedDyslexiaMode = false;
    try { savedDyslexiaMode = localStorage.getItem('dyslexiaMode') === 'true'; } catch (_) {}
    document.body.classList.toggle('dyslexia-mode', savedDyslexiaMode);
    document.body.classList.toggle('dyslexic-font', savedDyslexiaMode);
    if (fontToggle) fontToggle.checked = savedDyslexiaMode;
    if (headerDyslexiaToggle) headerDyslexiaToggle.setAttribute('aria-pressed', String(savedDyslexiaMode));
    const motionToggle = document.getElementById('motion-toggle');
    const overlayBtns = document.querySelectorAll('.overlay-btn');
    const colorOverlay = document.getElementById('color-overlay');

    function toggleDyslexiaFont() {
        const isDyslexic = !(document.body.classList.contains('dyslexia-mode') || document.body.classList.contains('dyslexic-font'));
        document.body.classList.toggle('dyslexia-mode', isDyslexic);
        document.body.classList.toggle('dyslexic-font', isDyslexic);
        try { localStorage.setItem('dyslexiaMode', String(isDyslexic)); } catch (_) {}
        if(fontToggle) fontToggle.checked = isDyslexic;
        if(headerDyslexiaToggle) headerDyslexiaToggle.setAttribute('aria-pressed', String(isDyslexic));
    }

    if(headerDyslexiaToggle) headerDyslexiaToggle.addEventListener('click', toggleDyslexiaFont);
    if(fontToggle) fontToggle.addEventListener('change', toggleDyslexiaFont);

    if(motionToggle) {
        motionToggle.addEventListener('change', (e) => {
            if (e.target.checked) document.body.classList.add('reduce-motion');
            else document.body.classList.remove('reduce-motion');
        });
    }

    overlayBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            overlayBtns.forEach(b => b.classList.remove('ring-2', 'ring-primary'));
            btn.classList.add('ring-2', 'ring-primary');
            const color = btn.getAttribute('data-color');
            const mainEl = document.querySelector('main');
            if (color === 'transparent') {
                if (colorOverlay) colorOverlay.style.opacity = '0';
                document.body.style.removeProperty('background-color');
                if (mainEl) mainEl.style.removeProperty('background-color');
            } else {
                if (colorOverlay) {
                    colorOverlay.style.backgroundColor = color;
                    colorOverlay.style.opacity = '1';
                }
                document.body.style.backgroundColor = color;
                if (mainEl) mainEl.style.backgroundColor = color;
            }
        });
    });

    // --- Interactive Map Logic & Data Models ---
    
    const mapContainer = document.getElementById('map-container');
    const nodesLayer = document.getElementById('nodes-layer');
    const connectionsLayer = document.getElementById('connections-layer');
    const canvasTitle = document.getElementById('canvas-title');
    
    const btnPlayMap = document.getElementById('btn-play-map');
    const btnStopMap = document.getElementById('btn-stop-map');
    const speedSlider = document.getElementById('map-speed');

    // Speech Synthesis
    let synth = window.speechSynthesis;
    let utterance = null;
    let isPlaying = false;

    // Node Dragging State
    let isDragging = false;
    let dragNode = null;
    let startX = 0, startY = 0;

    // Pan & Zoom State
    let scale = 1;
    let panX = 0, panY = 0;
    let isPanning = false;
    let panStartX = 0, panStartY = 0;

    // Active Map State
    let activeNodes = [];
    let activeLinks = [];
    let currentMapData = null;

    const allMapData = {
        'tablet-schedule': {
            title: 'Taking Tablets Safely',
            storyTitle: '💊 ⏰',
            storyHeadline: 'One clear step at a time for every tablet.',
            storyText: 'Check the time, read the label slowly, take with water after food if needed, and tick off your dose.',
            nodes: [
                { id: 'center', text: 'Taking Tablets Safely. Follow a calm daily routine so you never mix up doses.', label: 'Taking Tablets Safely', icon: '💊', style: 'bg-white dark:bg-slate-800 border-4 border-sky-400 p-4 rounded-2xl shadow-xl w-48 text-center', textClass: 'text-lg', iconClass: 'text-4xl mb-2', x: 50, y: 45 },
                { id: 'n1', text: 'Morning Dose. Take after breakfast with a full glass of water.', label: 'Morning (8 AM)', icon: '🌅', style: 'bg-amber-50 dark:bg-slate-800 border-2 border-amber-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 20, y: 20 },
                { id: 'n2', text: 'Afternoon Dose. Check if this tablet needs food first.', label: 'Afternoon (1 PM)', icon: '☀️', style: 'bg-sky-50 dark:bg-slate-800 border-2 border-sky-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 80, y: 20 },
                { id: 'n3', text: 'Night Dose. Keep beside your bed and tick your daily chart.', label: 'Night (9 PM)', icon: '🌙', style: 'bg-indigo-50 dark:bg-slate-800 border-2 border-indigo-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 80, y: 75 },
                { id: 'n4', text: 'Never Double Dose. If you miss a tablet, ask your doctor or pharmacist.', label: 'Safety Rule', icon: '🛡️', style: 'bg-teal-50 dark:bg-slate-800 border-2 border-teal-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 20, y: 75 }
            ],
            links: [ { from: 'center', to: 'n1' }, { from: 'center', to: 'n2' }, { from: 'center', to: 'n3' }, { from: 'center', to: 'n4' } ]
        },
        'prescription-guide': {
            title: 'Reading Prescription Labels',
            storyTitle: '📋 🔍',
            storyHeadline: 'Break every medicine label into 4 easy parts!',
            storyText: 'Look for the medicine name, how many tablets, when to take them, and the expiry date.',
            nodes: [
                { id: 'center', text: 'Reading Prescription Labels. Simple step-by-step label reading.', label: 'Prescription Label', icon: '📋', style: 'bg-white dark:bg-slate-800 border-4 border-green-400 p-4 rounded-2xl shadow-xl w-48 text-center', textClass: 'text-lg', iconClass: 'text-4xl mb-2', x: 50, y: 50 },
                { id: 'n1', text: 'Medicine Name. Match the exact spelling on the box and strip.', label: 'Medicine Name', icon: '🏷️', style: 'bg-amber-50 dark:bg-slate-800 border-2 border-amber-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 50, y: 15 },
                { id: 'n2', text: 'Dosage. Check 1 tablet vs half tablet and mg strength.', label: 'How Much (mg)', icon: '⚖️', style: 'bg-blue-50 dark:bg-slate-800 border-2 border-blue-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 20, y: 30 },
                { id: 'n3', text: 'Timing. Before food or after food makes a big difference.', label: 'Food & Timing', icon: '🍽️', style: 'bg-green-50 dark:bg-slate-800 border-2 border-green-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 80, y: 30 },
                { id: 'n4', text: 'Expiry Date. Never use tablets past their expiry month.', label: 'Expiry Date', icon: '📅', style: 'bg-rose-50 dark:bg-slate-800 border-2 border-rose-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 20, y: 80 },
                { id: 'n5', text: 'Audio Read-Along. Use Reading Assistant if text looks crowded.', label: 'Listen Aloud', icon: '🔊', style: 'bg-purple-50 dark:bg-slate-800 border-2 border-purple-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 80, y: 80 }
            ],
            links: [ { from: 'center', to: 'n1' }, { from: 'center', to: 'n2' }, { from: 'center', to: 'n3' }, { from: 'center', to: 'n4' }, { from: 'center', to: 'n5' } ]
        },
        'doctor-visit': {
            title: 'Doctor Visit Checklist',
            storyTitle: '🩺 📝',
            storyHeadline: 'Feel calm and prepared at every appointment.',
            storyText: 'Bring your current tablet list, share how you feel, and ask for clear written instructions.',
            nodes: [
                { id: 'center', text: 'Doctor Visit Checklist. Organize your questions before you go.', label: 'Doctor Visit', icon: '🩺', style: 'bg-white dark:bg-slate-800 border-4 border-rose-400 p-4 rounded-2xl shadow-xl w-48 text-center', textClass: 'text-lg', iconClass: 'text-4xl mb-2', x: 50, y: 50 },
                { id: 'n1', text: 'Current Tablets. Bring photos or boxes of every medicine you take.', label: 'Current Tablets', icon: '💊', style: 'bg-pink-50 dark:bg-slate-800 border-2 border-pink-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 50, y: 15 },
                { id: 'n2', text: 'Symptoms. Note when they started and what helps.', label: 'How You Feel', icon: '💬', style: 'bg-sky-50 dark:bg-slate-800 border-2 border-sky-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 20, y: 45 },
                { id: 'n3', text: 'Allergies. Mention any past reactions to medicines or food.', label: 'Allergies', icon: '⚠️', style: 'bg-amber-50 dark:bg-slate-800 border-2 border-amber-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 80, y: 45 },
                { id: 'n4', text: 'Written Plan. Ask for simple bullet points you can scan later.', label: 'Simple Summary', icon: '📄', style: 'bg-teal-50 dark:bg-slate-800 border-2 border-teal-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 50, y: 85 }
            ],
            links: [ { from: 'center', to: 'n1' }, { from: 'center', to: 'n2' }, { from: 'center', to: 'n3' }, { from: 'center', to: 'n4' } ]
        }
    };

    function loadMap(mapId) {
        if(!allMapData[mapId]) return;
        currentMapData = allMapData[mapId];

        // Reset canvas UI
        scale = 1;
        panX = 0; panY = 0;
        updateTransform();
        synth.cancel();

        // Update Title
        if(canvasTitle) {
            canvasTitle.innerHTML = `<i class="ph-fill ph-projector-screen text-primary"></i> Canvas: ${currentMapData.title}`;
        }

        // Clear nodes layer
        nodesLayer.innerHTML = '';
        connectionsLayer.innerHTML = '';

        // Generate Nodes
        currentMapData.nodes.forEach(nData => {
            const el = document.createElement('div');
            el.className = `map-node absolute -translate-x-1/2 -translate-y-1/2 z-10 ${nData.style}`;
            el.style.left = nData.x + '%';
            el.style.top = nData.y + '%';
            el.setAttribute('data-id', nData.id);
            el.setAttribute('data-text', nData.text);
            
            el.innerHTML = `
                <div class="${nData.iconClass}">${nData.icon}</div>
                <h4 class="font-bold text-slate-800 dark:text-white ${nData.textClass}">${nData.label}</h4>
            `;
            
            nodesLayer.appendChild(el);

            // Bind drag events directly to the new node
            el.addEventListener('mousedown', (e) => {
                e.stopPropagation();
                isDragging = true;
                dragNode = el;
                
                startX = e.clientX;
                startY = e.clientY;

                document.querySelectorAll('.map-node').forEach(n => n.style.zIndex = '10');
                el.style.zIndex = '20';
                
                playNodeVoice(el);
            });
        });

        activeNodes = document.querySelectorAll('.map-node');
        activeLinks = currentMapData.links;
        
        // Use a tiny timeout to ensure elements are in DOM before calculating SVG paths
        setTimeout(drawConnections, 50);
        
        // Scroll to map
        mapContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // Connect Explore Topic Buttons
    document.querySelectorAll('.topic-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const topicId = e.target.getAttribute('data-topic');
            loadMap(topicId);
        });
    });

    function drawConnections() {
        connectionsLayer.innerHTML = '';
        
        if(!activeLinks || activeLinks.length === 0) return;

        activeLinks.forEach(link => {
            const fromNode = document.querySelector(`.map-node[data-id="${link.from}"]`);
            const toNode = document.querySelector(`.map-node[data-id="${link.to}"]`);
            
            if(!fromNode || !toNode) return;

            const fromRect = fromNode.getBoundingClientRect();
            const toRect = toNode.getBoundingClientRect();
            const layerRect = nodesLayer.getBoundingClientRect();

            const x1 = (fromRect.left + fromRect.width / 2 - layerRect.left) / scale;
            const y1 = (fromRect.top + fromRect.height / 2 - layerRect.top) / scale;
            const x2 = (toRect.left + toRect.width / 2 - layerRect.left) / scale;
            const y2 = (toRect.top + toRect.height / 2 - layerRect.top) / scale;

            const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
            const dx = x2 - x1;
            const dy = y2 - y1;
            const d = `M ${x1} ${y1} C ${x1 + dx*0.5} ${y1}, ${x2 - dx*0.5} ${y2}, ${x2} ${y2}`;

            path.setAttribute("d", d);
            path.setAttribute("fill", "none");
            path.setAttribute("stroke", "#94A3B8");
            path.setAttribute("stroke-width", "4");
            path.setAttribute("class", "map-connection transition-colors duration-300");

            if(fromNode.classList.contains('playing') || toNode.classList.contains('playing')) {
                path.setAttribute("stroke", "#7C3AED");
                path.setAttribute("stroke-width", "6");
            }

            connectionsLayer.appendChild(path);
        });
    }

    // Resize observer
    const resizeObserver = new ResizeObserver(() => drawConnections());
    resizeObserver.observe(mapContainer);

    // --- Drag Nodes Global Handlers ---

    document.addEventListener('mousemove', (e) => {
        if (isDragging && dragNode) {
            const dx = (e.clientX - startX) / scale;
            const dy = (e.clientY - startY) / scale;
            
            const containerRect = nodesLayer.getBoundingClientRect();
            
            if(dragNode.style.left.includes('%')) {
                const pxLeft = (parseFloat(dragNode.style.left) / 100) * (containerRect.width / scale);
                const pxTop = (parseFloat(dragNode.style.top) / 100) * (containerRect.height / scale);
                dragNode.style.left = pxLeft + 'px';
                dragNode.style.top = pxTop + 'px';
            }

            const currentLeft = parseFloat(dragNode.style.left) || 0;
            const currentTop = parseFloat(dragNode.style.top) || 0;

            dragNode.style.left = (currentLeft + dx) + 'px';
            dragNode.style.top = (currentTop + dy) + 'px';
            
            startX = e.clientX;
            startY = e.clientY;
            
            drawConnections();
        }

        if (isPanning) {
            const dx = e.clientX - panStartX;
            const dy = e.clientY - panStartY;
            panX += dx;
            panY += dy;
            updateTransform();
            
            panStartX = e.clientX;
            panStartY = e.clientY;
        }
    });

    document.addEventListener('mouseup', () => {
        isDragging = false;
        dragNode = null;
        isPanning = false;
        mapContainer.style.cursor = 'default';
    });

    // --- Pan and Zoom Global Handlers ---

    mapContainer.addEventListener('mousedown', (e) => {
        if(e.target === mapContainer || e.target === connectionsLayer || e.target === nodesLayer) {
            isPanning = true;
            panStartX = e.clientX;
            panStartY = e.clientY;
            mapContainer.style.cursor = 'grabbing';
        }
    });

    function updateTransform() {
        nodesLayer.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
        connectionsLayer.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
    }

    document.getElementById('zoom-in').addEventListener('click', () => {
        scale = Math.min(scale + 0.1, 2);
        updateTransform();
    });

    document.getElementById('zoom-out').addEventListener('click', () => {
        scale = Math.max(scale - 0.1, 0.5);
        updateTransform();
    });

    document.getElementById('zoom-fit').addEventListener('click', () => {
        scale = 1; panX = 0; panY = 0;
        updateTransform();
    });

    mapContainer.addEventListener('wheel', (e) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.1 : 0.1;
        scale = Math.max(0.5, Math.min(2, scale + delta));
        updateTransform();
    });

    // --- Voice Narration & TTS ---

    function playNodeVoice(node) {
        if (synth.speaking) synth.cancel();
        
        activeNodes.forEach(n => n.classList.remove('playing'));
        node.classList.add('playing');
        drawConnections();

        const text = node.getAttribute('data-text');
        if(!text) return;

        utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = parseFloat(speedSlider?.value || 1);
        
        const voices = synth.getVoices();
        const goodVoice = voices.find(v => v.lang.includes('en') && v.name.includes('Google')) || voices[0];
        if (goodVoice) utterance.voice = goodVoice;

        utterance.onend = () => {
            node.classList.remove('playing');
            drawConnections();
            isPlaying = false;
        };

        synth.speak(utterance);
        isPlaying = true;
    }

    btnPlayMap?.addEventListener('click', () => {
        const centerNode = document.querySelector('.map-node[data-id="center"]');
        if(centerNode) playNodeVoice(centerNode);
    });

    btnStopMap?.addEventListener('click', () => {
        synth.cancel();
        activeNodes.forEach(n => n.classList.remove('playing'));
        drawConnections();
        isPlaying = false;
    });

    // --- Story Mode ---
    
    const storyToggle = document.getElementById('story-mode-toggle');
    const storyOverlay = document.getElementById('story-overlay');
    const closeStory = document.getElementById('close-story');
    const storyBubble1 = document.getElementById('story-bubble-1');

    storyToggle?.addEventListener('change', (e) => {
        if(e.target.checked) {
            storyOverlay.classList.remove('hidden');
            storyOverlay.classList.add('flex');
            
            // Populate Story UI dynamically based on loaded map
            if(currentMapData) {
                storyBubble1.innerHTML = `
                    <div class="text-6xl mb-6 animate-bounce">${currentMapData.storyTitle}</div>
                    <h3 class="text-3xl font-black text-slate-800 dark:text-white mb-4 leading-tight">${currentMapData.storyHeadline}</h3>
                    <p class="text-xl text-slate-600 dark:text-slate-300 font-medium">${currentMapData.storyText}</p>
                `;
            }
            
            setTimeout(() => {
                storyBubble1.classList.add('visible');
                
                if(synth.speaking) synth.cancel();
                if(currentMapData) {
                    const text = currentMapData.storyHeadline + ". " + currentMapData.storyText;
                    const u = new SpeechSynthesisUtterance(text);
                    u.rate = 0.9;
                    synth.speak(u);
                }
            }, 100);
        } else {
            storyOverlay.classList.add('hidden');
            storyOverlay.classList.remove('flex');
            storyBubble1.classList.remove('visible');
            synth.cancel();
        }
    });

    closeStory?.addEventListener('click', () => {
        storyToggle.checked = false;
        storyToggle.dispatchEvent(new Event('change'));
    });

    // Flow line animation setup
    setTimeout(() => {
        const flowProgress = document.getElementById('flow-progress');
        if(flowProgress) flowProgress.style.width = '100%';
    }, 1000);

    // load voices and initialize the default map
    if (speechSynthesis.onvoiceschanged !== undefined) {
      speechSynthesis.onvoiceschanged = () => synth.getVoices();
    }
    
    // Initial Load
    loadMap('tablet-schedule');

    // --- Voice Command Support ---
    const voiceCmdBtn = document.getElementById('btn-voice-cmd');
    const voiceCmdStatus = document.getElementById('voice-cmd-status');
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (voiceCmdBtn) {
        voiceCmdBtn.addEventListener('click', () => {
            if (!SpeechRec) {
                if (voiceCmdStatus) voiceCmdStatus.textContent = 'Voice recognition is not supported in this browser; use Play/Stop buttons.';
                return;
            }
            const rec = new SpeechRec();
            rec.lang = 'en-IN';
            rec.interimResults = false;
            if (voiceCmdStatus) voiceCmdStatus.textContent = 'Listening… say "play", "stop", "tablet", "prescription", or "doctor".';
            rec.onresult = (ev) => {
                const said = String(ev.results?.[0]?.[0]?.transcript || '').toLowerCase();
                if (voiceCmdStatus) voiceCmdStatus.textContent = `Heard: "${said}"`;
                if (said.includes('play') || said.includes('read')) btnPlayMap?.click();
                else if (said.includes('stop')) btnStopMap?.click();
                else if (said.includes('tablet')) loadMap('tablet-schedule');
                else if (said.includes('prescription') || said.includes('label')) loadMap('prescription-guide');
                else if (said.includes('doctor')) loadMap('doctor-visit');
            };
            rec.onerror = () => { if (voiceCmdStatus) voiceCmdStatus.textContent = 'Could not hear clearly. Try again.'; };
            rec.start();
        });
    }

    // --- Indian Doctor Prescription Drop, Spelling Correction & Mind Map Generator ---
    const RX_MEDS = [
        { name: 'Dolo 650 (Paracetamol 650mg)', aliases: ['dolo', 'dlo', 'dolo650', 'paracetamol', 'paracetmol', 'pcm'], use: 'Fever & body pain relief' },
        { name: 'Azithral 500 (Azithromycin)', aliases: ['azithral', 'azithrl', 'azithromycin', 'azithro', 'azee'], use: 'Bacterial throat/chest infection (complete full course)' },
        { name: 'Augmentin 625 (Amoxicillin + Clavulanate)', aliases: ['augmentin', 'augmntin', 'amoxyclav', 'amoxycillin', 'clav'], use: 'Antibiotic — take after food' },
        { name: 'Pan-D (Pantoprazole + Domperidone)', aliases: ['pan-d', 'pand', 'pan d', 'pantoprazole', 'pan40', 'pan'], use: 'Acidity & stomach protection — take 30 mins before breakfast' },
        { name: 'Montair LC (Montelukast + Levocetirizine)', aliases: ['montair', 'montir', 'montelukast', 'levocetirizine', 'montek'], use: 'Allergy, sneezing & nighttime breathing' },
        { name: 'Allegra 120 (Fexofenadine)', aliases: ['allegra', 'alegra', 'fexofenadine'], use: 'Non-drowsy allergy relief' },
        { name: 'Calpol 500 / Crocin', aliases: ['calpol', 'calpl', 'crocin', 'crosin'], use: 'Mild fever & headache relief' },
        { name: 'Combiflam (Ibuprofen + Paracetamol)', aliases: ['combiflam', 'combflam', 'ibuprofen'], use: 'Pain & swelling — take strictly after food' },
        { name: 'Omez 20 (Omeprazole)', aliases: ['omez', 'omz', 'omeprazole'], use: 'Acidity relief — before breakfast' },
        { name: 'Shelcal 500 (Calcium + Vitamin D3)', aliases: ['shelcal', 'shelcl', 'calcium'], use: 'Bone & joint strength — after lunch' },
        { name: 'Becosules (B-Complex + Vitamin C)', aliases: ['becosules', 'becosuls', 'bcomplex'], use: 'Energy & mouth-ulcer recovery' },
        { name: 'Metformin 500', aliases: ['metformin', 'metfrmn', 'glycomet'], use: 'Blood sugar control — take with meals' },
    ];

    function editDist(a, b) {
        const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
        for (let j = 0; j <= b.length; j++) dp[0][j] = j;
        for (let i = 1; i <= a.length; i++) {
            for (let j = 1; j <= b.length; j++) {
                dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            }
        }
        return dp[a.length][b.length];
    }

    function decodeTiming(line) {
        const l = line.toLowerCase();
        const food = /\bac\b|before food|empty stomach/.test(l) ? 'Before food' : /\bpc\b|after food|after meal/.test(l) ? 'After food' : 'With water';
        if (/1\s*-\s*1\s*-\s*1|\btds\b|\btid\b/.test(l)) return `Morning, Afternoon & Night (3x/day) · ${food}`;
        if (/1\s*-\s*0\s*-\s*1|\bbd\b|\bbid\b/.test(l)) return `Morning & Night (2x/day) · ${food}`;
        if (/1\s*-\s*0\s*-\s*0|\bod\b/.test(l)) return `Morning only (1x/day) · ${food}`;
        if (/0\s*-\s*0\s*-\s*1|\bhs\b|night|bedtime/.test(l)) return `Night at bedtime (1x/day) · ${food}`;
        if (/\bsos\b|needed|pain|fever/.test(l)) return `Only when needed (SOS) · ${food}`;
        return `1x daily as advised · ${food}`;
    }

    function correctIndianRx(raw) {
        const lines = raw.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean);
        const items = [];
        lines.forEach((line) => {
            const words = line.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter((w) => w.length >= 3);
            let bestMed = null;
            let bestScore = 99;
            for (const med of RX_MEDS) {
                for (const alias of med.aliases) {
                    if (line.toLowerCase().includes(alias)) { bestMed = med; bestScore = 0; break; }
                    for (const w of words) {
                        const d = editDist(w, alias);
                        if (d <= 2 && d < bestScore) { bestScore = d; bestMed = med; }
                    }
                }
                if (bestScore === 0) break;
            }
            if (bestMed) {
                items.push({ raw: line, corrected: bestMed.name, use: bestMed.use, schedule: decodeTiming(line) });
            } else if (line.length > 3) {
                items.push({ raw: line, corrected: line.replace(/\b(tab|cap|syp)\b/gi, (m) => m.toUpperCase()), use: 'Follow doctor instructions', schedule: decodeTiming(line) });
            }
        });
        return items;
    }

    function loadCustomRxMap(items) {
        const pos = [
            { x: 20, y: 20, style: 'bg-amber-50 dark:bg-slate-800 border-2 border-amber-300 p-3 rounded-2xl shadow-lg w-44 text-center' },
            { x: 80, y: 20, style: 'bg-sky-50 dark:bg-slate-800 border-2 border-sky-300 p-3 rounded-2xl shadow-lg w-44 text-center' },
            { x: 80, y: 78, style: 'bg-indigo-50 dark:bg-slate-800 border-2 border-indigo-300 p-3 rounded-2xl shadow-lg w-44 text-center' },
            { x: 20, y: 78, style: 'bg-teal-50 dark:bg-slate-800 border-2 border-teal-300 p-3 rounded-2xl shadow-lg w-44 text-center' },
        ];
        const nodes = [
            {
                id: 'center',
                text: `Your Prescription Map with ${items.length} medicines.`,
                label: 'My Tablet Plan',
                icon: '💊',
                style: 'bg-white dark:bg-slate-800 border-4 border-violet-400 p-4 rounded-2xl shadow-xl w-48 text-center',
                textClass: 'text-lg',
                iconClass: 'text-4xl mb-2',
                x: 50,
                y: 48,
            },
            ...items.slice(0, 4).map((it, idx) => ({
                id: `rx_${idx}`,
                text: `${it.corrected}. ${it.schedule}. Used for ${it.use}.`,
                label: it.corrected.split('(')[0].trim(),
                icon: '📋',
                style: pos[idx].style,
                textClass: 'text-sm',
                iconClass: 'text-2xl mb-1',
                x: pos[idx].x,
                y: pos[idx].y,
            })),
        ];
        allMapData['custom-rx'] = {
            title: 'Your Prescription Map',
            storyTitle: '💊 📋',
            storyHeadline: 'Your prescription simplified step by step.',
            storyText: items.map((i) => `${i.corrected}: ${i.schedule}`).join(' | '),
            nodes,
            links: nodes.slice(1).map((n) => ({ from: 'center', to: n.id })),
        };
        loadMap('custom-rx');
    }

    const rxDropZone = document.getElementById('rxDropZone');
    const rxFileInput = document.getElementById('rxFileInput');
    const rxTextInput = document.getElementById('rxTextInput');
    const rxAnalyzeBtn = document.getElementById('rxAnalyzeBtn');
    const rxSampleBtn = document.getElementById('rxSampleBtn');
    const rxOcrStatus = document.getElementById('rxOcrStatus');
    const rxResultBox = document.getElementById('rxResultBox');
    const rxResultList = document.getElementById('rxResultList');
    const rxSpeakBtn = document.getElementById('rxSpeakBtn');

    let lastRxSpeech = '';

    function runRxAnalysis() {
        const text = (rxTextInput?.value || '').trim();
        if (!text) return;
        const items = correctIndianRx(text);
        if (!items.length) return;
        rxResultBox?.classList.remove('hidden');
        if (rxResultList) {
            rxResultList.innerHTML = '';
            items.forEach((it) => {
                const div = document.createElement('div');
                div.className = 'p-4 rounded-2xl bg-white dark:bg-slate-800 border border-emerald-200 dark:border-slate-700';
                div.innerHTML = `
                  <div class="text-xs font-bold text-slate-400">Input: ${it.raw.replace(/</g, '&lt;')}</div>
                  <div class="text-base font-black text-slate-800 dark:text-white mt-0.5">✓ ${it.corrected}</div>
                  <div class="text-sm font-bold text-violet-700 dark:text-violet-300 mt-1">⏰ ${it.schedule}</div>
                  <div class="text-xs text-slate-600 dark:text-slate-300 mt-0.5">💡 ${it.use}</div>
                `;
                rxResultList.appendChild(div);
            });
        }
        lastRxSpeech = items.map((i) => `${i.corrected}. Take ${i.schedule}. ${i.use}.`).join(' ');
        loadCustomRxMap(items);
        document.getElementById('canvas-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    rxSampleBtn?.addEventListener('click', () => {
        if (rxTextInput) rxTextInput.value = 'Cap Pan-D 1-0-0 AC\nTab Dlo 650 1-0-1 PC\nTab Azithrl 500 OD PC\nTab Montir LC 0-0-1 HS';
        runRxAnalysis();
    });

    rxAnalyzeBtn?.addEventListener('click', runRxAnalysis);
    rxSpeakBtn?.addEventListener('click', () => {
        if (!lastRxSpeech || !window.speechSynthesis) return;
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(lastRxSpeech);
        u.rate = 0.9;
        window.speechSynthesis.speak(u);
    });

    async function handleRxFile(file) {
        if (!file) return;
        if (file.type.startsWith('text/')) {
            if (rxTextInput) rxTextInput.value = await file.text();
            runRxAnalysis();
            return;
        }
        if (rxOcrStatus) rxOcrStatus.textContent = 'Reading prescription image (OCR)…';
        try {
            if (!window.Tesseract) {
                await new Promise((res, rej) => {
                    const s = document.createElement('script');
                    s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
                    s.onload = res;
                    s.onerror = rej;
                    document.head.appendChild(s);
                });
            }
            const result = await window.Tesseract.recognize(file, 'eng');
            const extracted = (result?.data?.text || '').trim();
            if (rxTextInput) rxTextInput.value = extracted || 'Tab Dolo 650 1-0-1 PC';
            if (rxOcrStatus) rxOcrStatus.textContent = extracted ? 'Prescription text extracted & corrected!' : 'Could not read handwriting clearly — please edit text on the right.';
            runRxAnalysis();
        } catch (_) {
            if (rxOcrStatus) rxOcrStatus.textContent = 'Offline OCR unavailable — paste or type medicine names on the right.';
        }
    }

    if (rxDropZone && rxFileInput) {
        rxDropZone.addEventListener('click', () => rxFileInput.click());
        rxDropZone.addEventListener('dragover', (e) => { e.preventDefault(); rxDropZone.classList.add('border-primary'); });
        rxDropZone.addEventListener('dragleave', () => rxDropZone.classList.remove('border-primary'));
        rxDropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            rxDropZone.classList.remove('border-primary');
            handleRxFile(e.dataTransfer?.files?.[0]);
        });
        rxFileInput.addEventListener('change', (e) => handleRxFile(e.target.files?.[0]));
    }
});
