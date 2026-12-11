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
            if (color === 'transparent') colorOverlay.style.opacity = '0';
            else {
                colorOverlay.style.backgroundColor = color;
                colorOverlay.style.opacity = '1';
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
        'water-cycle': {
            title: 'Water Cycle',
            storyTitle: '☀️ 🌊',
            storyHeadline: 'The sun acts like a giant heater.',
            storyText: 'It warms the ocean water, turning it into invisible steam that floats up into the sky!',
            nodes: [
                { id: 'center', text: 'Water Cycle. The journey water takes as it moves from land to sky and back again.', label: 'Water Cycle', icon: '🌍', style: 'bg-white dark:bg-slate-800 border-4 border-sky-400 p-4 rounded-2xl shadow-xl w-48 text-center', textClass: 'text-lg', iconClass: 'text-4xl mb-2', x: 50, y: 40 },
                { id: 'n1', text: 'Evaporation. The sun heats up water and turns it into vapor.', label: 'Evaporation', icon: '☀️', style: 'bg-amber-50 dark:bg-slate-800 border-2 border-amber-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 20, y: 20 },
                { id: 'n2', text: 'Condensation. Water vapor gets cold and changes back into clouds.', label: 'Condensation', icon: '☁️', style: 'bg-slate-50 dark:bg-slate-800 border-2 border-slate-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 80, y: 20 },
                { id: 'n3', text: 'Precipitation. Rain or snow falls from the clouds.', label: 'Precipitation', icon: '🌧️', style: 'bg-blue-50 dark:bg-slate-800 border-2 border-blue-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 80, y: 70 },
                { id: 'n4', text: 'Collection. Water collects in oceans, lakes, or rivers.', label: 'Collection', icon: '🌊', style: 'bg-teal-50 dark:bg-slate-800 border-2 border-teal-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 20, y: 70 }
            ],
            links: [ { from: 'center', to: 'n1' }, { from: 'center', to: 'n2' }, { from: 'center', to: 'n3' }, { from: 'center', to: 'n4' } ]
        },
        'photosynthesis': {
            title: 'Photosynthesis',
            storyTitle: '🌱 ☀️',
            storyHeadline: 'Plants cook food using sunlight!',
            storyText: 'Like tiny green chefs, plants grab sunlight, drink water from their roots, and breathe in air to cook their own sweet food.',
            nodes: [
                { id: 'center', text: 'Photosynthesis. How plants make their own food.', label: 'Photosynthesis', icon: '🌱', style: 'bg-white dark:bg-slate-800 border-4 border-green-400 p-4 rounded-2xl shadow-xl w-48 text-center', textClass: 'text-lg', iconClass: 'text-4xl mb-2', x: 50, y: 50 },
                { id: 'n1', text: 'Sunlight. Plants absorb energy from the sun.', label: 'Sunlight', icon: '☀️', style: 'bg-amber-50 dark:bg-slate-800 border-2 border-amber-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 50, y: 15 },
                { id: 'n2', text: 'Water. Travels up through the roots from the soil.', label: 'Water', icon: '💧', style: 'bg-blue-50 dark:bg-slate-800 border-2 border-blue-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 20, y: 80 },
                { id: 'n3', text: 'Carbon Dioxide. The plant breathes this in from the air.', label: 'Carbon Dioxide', icon: '🌬️', style: 'bg-slate-50 dark:bg-slate-800 border-2 border-slate-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 20, y: 25 },
                { id: 'n4', text: 'Chlorophyll. Makes leaves green and catches sunlight.', label: 'Chlorophyll', icon: '🍃', style: 'bg-green-50 dark:bg-slate-800 border-2 border-green-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 80, y: 25 },
                { id: 'n5', text: 'Oxygen. Released into the air for us to breathe.', label: 'Oxygen', icon: '💨', style: 'bg-cyan-50 dark:bg-slate-800 border-2 border-cyan-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 80, y: 80 },
                { id: 'n6', text: 'Glucose. The sweet food the plant makes for energy.', label: 'Glucose', icon: '🍬', style: 'bg-pink-50 dark:bg-slate-800 border-2 border-pink-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 50, y: 85 }
            ],
            links: [ { from: 'center', to: 'n1' }, { from: 'center', to: 'n2' }, { from: 'center', to: 'n3' }, { from: 'center', to: 'n4' }, { from: 'center', to: 'n5' }, { from: 'center', to: 'n6' } ]
        },
        'human-body': {
            title: 'Human Body',
            storyTitle: '🧠 ❤️',
            storyHeadline: 'Your heart is like a super pump!',
            storyText: 'It sends energy everywhere so you can run, jump, and play all day long.',
            nodes: [
                { id: 'center', text: 'Human Body. How our organs work together to keep us alive.', label: 'Human Body', icon: '🚶', style: 'bg-white dark:bg-slate-800 border-4 border-rose-400 p-4 rounded-2xl shadow-xl w-48 text-center', textClass: 'text-lg', iconClass: 'text-4xl mb-2', x: 50, y: 50 },
                { id: 'n1', text: 'Brain. The boss that controls everything you do.', label: 'Brain', icon: '🧠', style: 'bg-pink-50 dark:bg-slate-800 border-2 border-pink-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 50, y: 15 },
                { id: 'n2', text: 'Heart. Pumps blood around your body.', label: 'Heart', icon: '🫀', style: 'bg-red-50 dark:bg-slate-800 border-2 border-red-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 20, y: 40 },
                { id: 'n3', text: 'Lungs. Helps you breathe in oxygen.', label: 'Lungs', icon: '🫁', style: 'bg-sky-50 dark:bg-slate-800 border-2 border-sky-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 80, y: 40 },
                { id: 'n4', text: 'Stomach. Breaks down the food you eat.', label: 'Stomach', icon: '<svg viewBox="0 0 64 64" class="w-10 h-10 mx-auto drop-shadow-sm" xmlns="http://www.w3.org/2000/svg"><path d="M 28 8 C 28 8, 28 16, 26 20 C 22 28, 12 32, 16 46 C 18 54, 28 56, 38 52 C 48 48, 54 36, 48 26 C 44 18, 36 20, 36 20 C 36 20, 34 10, 34 8 C 34 4, 28 4, 28 8 Z" fill="#fca5a5" stroke="#ef4444" stroke-width="2" stroke-linejoin="round"/></svg>', style: 'bg-amber-50 dark:bg-slate-800 border-2 border-amber-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'mb-1 flex justify-center', x: 20, y: 80 },
                { id: 'n5', text: 'Bones. The strong frame that holds you up.', label: 'Bones', icon: '🦴', style: 'bg-slate-50 dark:bg-slate-800 border-2 border-slate-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 80, y: 80 }
            ],
            links: [ { from: 'center', to: 'n1' }, { from: 'center', to: 'n2' }, { from: 'center', to: 'n3' }, { from: 'center', to: 'n4' }, { from: 'center', to: 'n5' } ]
        },
        'fractions': {
            title: 'Fractions',
            storyTitle: '🍕 🍫',
            storyHeadline: 'Fractions are just sharing fairly.',
            storyText: 'If you share a pizza equally with a friend, each gets one-half! It’s that simple.',
            nodes: [
                { id: 'center', text: 'Fractions. Visualizing math using pieces of a whole.', label: 'Fractions', icon: '🍕', style: 'bg-white dark:bg-slate-800 border-4 border-amber-400 p-4 rounded-2xl shadow-xl w-48 text-center', textClass: 'text-lg', iconClass: 'text-4xl mb-2', x: 50, y: 50 },
                { id: 'n1', text: 'One Half. Splitting a pizza into 2 equal slices.', label: '1/2', icon: '🌗', style: 'bg-orange-50 dark:bg-slate-800 border-2 border-orange-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 20, y: 20 },
                { id: 'n2', text: 'One Quarter. Sharing a pie with 4 friends.', label: '1/4', icon: '🥧', style: 'bg-amber-50 dark:bg-slate-800 border-2 border-amber-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 80, y: 20 },
                { id: 'n3', text: 'Three Quarters. Three slices out of four.', label: '3/4', icon: '🌔', style: 'bg-yellow-50 dark:bg-slate-800 border-2 border-yellow-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 20, y: 80 },
                { id: 'n4', text: 'One Third. Breaking a chocolate bar into 3 pieces.', label: '1/3', icon: '🍫', style: 'bg-orange-50 dark:bg-slate-800 border-2 border-orange-300 p-3 rounded-2xl shadow-lg w-40 text-center', textClass: 'text-base', iconClass: 'text-3xl mb-1', x: 80, y: 80 }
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
    loadMap('water-cycle');
});
