/**
 * MAPLE FOCUSBUDDY — AI ASSISTANT & CONTEXTUAL EDUCATIONAL SUPPORT
 * Provides contextual executive function scaffolding, task decomposition,
 * and cognitive regulation strategies for ADHD neurotypes.
 * Tagline: "One Little Step at a Time."
 */

(function (global) {
  'use strict';

  // ADHD Task Breakdown Heuristic Templates
  const DECOMPOSITION_TEMPLATES = {
    math: [
      { title: 'Clear workspace & open notebook with formula sheet', minutes: 3 },
      { title: 'Review the first sample problem and identify knowns/unknowns', minutes: 5 },
      { title: 'Solve problems 1–3 step-by-step on scratch paper', minutes: 12 },
      { title: 'Quick 2-minute stretch & water sip', minutes: 2 },
      { title: 'Solve the remaining practice problems', minutes: 15 },
      { title: 'Verify calculations and check odd-numbered answer key', minutes: 5 }
    ],
    science: [
      { title: 'Skim chapter headings, diagrams, and highlighted vocabulary', minutes: 5 },
      { title: 'Read the core section once without writing anything down', minutes: 10 },
      { title: 'Sketch a quick visual diagram or concept map of the main phenomenon', minutes: 8 },
      { title: 'Jot down 3 surprising facts or definitions in your own words', minutes: 7 },
      { title: 'Answer 2 end-of-section review questions', minutes: 8 }
    ],
    reading: [
      { title: 'Adjust screen font, activate OpenDyslexic or line ruler', minutes: 2 },
      { title: 'Read pages at a comfortable pace for 10 minutes without rushing', minutes: 10 },
      { title: 'Pause and ask: "What was the main action that just happened?"', minutes: 3 },
      { title: 'Read next segment for 10 minutes', minutes: 10 },
      { title: 'Write a 2-sentence summary of the chapter', minutes: 5 }
    ],
    writing: [
      { title: 'Brain dump every raw thought on paper — spelling doesn’t matter', minutes: 7 },
      { title: 'Group related points into 3 simple bullet sections', minutes: 5 },
      { title: 'Draft the opening sentence that states your main thought', minutes: 5 },
      { title: 'Write 1 short paragraph for each of your 3 points', minutes: 15 },
      { title: 'Sensory breather: look out a window, shake out hands', minutes: 3 },
      { title: 'Read aloud once to catch awkward sentences or typos', minutes: 5 }
    ],
    history: [
      { title: 'Locate the time period and main historical figure involved', minutes: 4 },
      { title: 'Identify the "Cause" and the "Effect" of the key event', minutes: 8 },
      { title: 'Summarize why this event mattered in 3 bullet points', minutes: 8 },
      { title: 'Review dates and terminology with flashcard recall', minutes: 6 }
    ],
    general: [
      { title: 'Gather all required materials (pens, notes, portal open)', minutes: 3 },
      { title: 'Set a friendly 10-minute focus burst timer', minutes: 2 },
      { title: 'Complete the very first easiest step to build momentum', minutes: 8 },
      { title: '1-minute deep breathing & stretch check-in', minutes: 2 },
      { title: 'Tackle the central activity for 15 minutes', minutes: 15 },
      { title: 'Mark the step complete and celebrate progress', minutes: 2 }
    ]
  };

  // ADHD Stuck-Buster Strategies
  const STUCK_STRATEGIES = [
    {
      title: 'The 2-Minute Kickstart',
      category: 'Initiation Paralysis',
      icon: 'ph-hourglass-simple-medium',
      body: 'Tell yourself: "I am only going to do this for exactly 2 minutes. After 2 minutes, I am 100% allowed to stop." Starting is the hardest part for ADHD brains — lowering the stakes tricks your brain past friction.'
    },
    {
      title: 'The Dopamine Menu',
      category: 'Sensory Energy',
      icon: 'ph-sparkle',
      body: 'Low stimulation? Pick one quick item: drink cold ice water, do 10 jumping jacks, put on lo-fi audio, chew mint gum, or change your study lighting. Your brain needs stimulation to focus.'
    },
    {
      title: 'Virtual Body Doubling',
      category: 'Accountability',
      icon: 'ph-users-three',
      body: 'Having another presence nearby grounds attention. I am sitting right here with you! Keep this tab open beside your work, and let’s work together in parallel.'
    },
    {
      title: 'Brain Dump & Sort',
      category: 'Overwhelm & Fog',
      icon: 'ph-broom',
      body: 'When your head feels loud with 20 tasks, open a scratchpad and write EVERYTHING down in one unstructured list. Once it is on paper, your brain no longer has to stress about forgetting it.'
    }
  ];

  const FocusBuddyAI = {
    isOpen: false,
    history: [],

    init: function () {
      this.injectWidgetDOM();
      this.bindEvents();
    },

    bindEvents: function () {
      // Keyboard shortcut Alt+A to toggle AI Assistant
      document.addEventListener('keydown', (e) => {
        if (e.altKey && (e.key === 'a' || e.key === 'A')) {
          e.preventDefault();
          this.toggleDialog();
        }
      });
    },

    injectWidgetDOM: function () {
      if (document.getElementById('fbAiWidgetContainer')) return;

      const container = document.createElement('div');
      container.id = 'fbAiWidgetContainer';
      container.className = 'fb-ai-widget-wrap';
      container.innerHTML = `
        <!-- Floating FAB Button -->
        <button id="fbAiFabBtn" class="fb-ai-fab" type="button" aria-haspopup="dialog" aria-expanded="false" title="Open FocusBuddy AI Assistant (Alt+A)" onclick="FocusBuddyAI.toggleDialog()">
          <div class="fb-ai-fab-icon">
            <svg viewBox="0 0 100 100" width="32" height="32" fill="none">
              <path d="M50 12C55 30 70 30 82 42C92 52 86 72 72 82C58 92 42 92 28 82C14 72 8 52 18 42C30 30 45 30 50 12Z" fill="#B8A2FF"/>
              <ellipse cx="40" cy="52" rx="4" ry="5" fill="#25324A"/>
              <ellipse cx="60" cy="52" rx="4" ry="5" fill="#25324A"/>
              <circle cx="41" cy="50" r="1.5" fill="#FFFFFF"/>
              <circle cx="61" cy="50" r="1.5" fill="#FFFFFF"/>
              <path d="M44 62C46 66 54 66 56 62" stroke="#25324A" stroke-width="2.5" stroke-linecap="round"/>
              <path d="M50 14C50 8 46 2 42 4C38 6 40 14 48 14Z" fill="#58CC76"/>
            </svg>
          </div>
          <span class="fb-ai-fab-label">AI Buddy</span>
        </button>

        <!-- Floating AI Dialog Panel -->
        <div id="fbAiDialog" class="fb-ai-panel" role="dialog" aria-modal="false" aria-labelledby="fbAiTitle">
          <!-- Panel Header -->
          <div class="fb-ai-header">
            <div style="display:flex; align-items:center; gap:10px;">
              <div class="fb-ai-avatar">
                <i class="ph-fill ph-brain"></i>
              </div>
              <div>
                <h3 id="fbAiTitle" class="fb-ai-title">FocusBuddy AI</h3>
                <span class="fb-ai-subtitle">Contextual Educational Assistant</span>
              </div>
            </div>
            <button type="button" class="fb-ai-close-btn" aria-label="Close assistant" onclick="FocusBuddyAI.toggleDialog()">
              <i class="ph-bold ph-x"></i>
            </button>
          </div>

          <!-- Quick Action Chips -->
          <div class="fb-ai-chips-scroll" role="toolbar" aria-label="Suggested Prompts">
            <button type="button" class="fb-ai-chip" onclick="FocusBuddyAI.promptDecompose()">
              <i class="ph-bold ph-tree-structure"></i> Break Down a Task
            </button>
            <button type="button" class="fb-ai-chip" onclick="FocusBuddyAI.promptStuck()">
              <i class="ph-bold ph-lightning"></i> I Feel Stuck
            </button>
            <button type="button" class="fb-ai-chip" onclick="FocusBuddyAI.promptDopamine()">
              <i class="ph-bold ph-sparkle"></i> Dopamine Menu
            </button>
            <button type="button" class="fb-ai-chip" onclick="FocusBuddyAI.promptSubjectHint()">
              <i class="ph-bold ph-book-open"></i> Study Strategy
            </button>
          </div>

          <!-- Conversation Message Stream -->
          <div id="fbAiStream" class="fb-ai-stream" role="log" aria-live="polite">
            <div class="fb-ai-msg fb-ai-msg--ai">
              <div class="fb-ai-msg-bubble">
                <p>Hey there! I am your contextual focus buddy. Whether you are facing a massive homework task, feeling executive initiation friction, or need a calming step-by-step roadmap, I’m right here with you.</p>
                <p style="margin-top:6px; font-size:0.88rem; color:var(--fb-text-muted);">Pick an option above or type what you are trying to work on!</p>
              </div>
            </div>
          </div>

          <!-- Panel Input Bar -->
          <form class="fb-ai-input-bar" onsubmit="FocusBuddyAI.handleUserSubmit(event)">
            <input type="text" id="fbAiUserInput" class="fb-ai-input" placeholder="e.g. Break down my 3-page science report..." aria-label="Ask FocusBuddy AI">
            <button type="submit" class="fb-ai-send-btn" aria-label="Send message">
              <i class="ph-bold ph-paper-plane-right"></i>
            </button>
          </form>
        </div>
      `;

      document.body.appendChild(container);
    },

    toggleDialog: function () {
      this.isOpen = !this.isOpen;
      const dialog = document.getElementById('fbAiDialog');
      const fab = document.getElementById('fbAiFabBtn');

      if (dialog && fab) {
        dialog.classList.toggle('is-open', this.isOpen);
        fab.setAttribute('aria-expanded', this.isOpen ? 'true' : 'false');
        if (this.isOpen) {
          const input = document.getElementById('fbAiUserInput');
          if (input) setTimeout(() => input.focus(), 150);
        }
      }
    },

    appendMessage: function (sender, contentHtml) {
      const stream = document.getElementById('fbAiStream');
      if (!stream) return;

      const msgDiv = document.createElement('div');
      msgDiv.className = `fb-ai-msg fb-ai-msg--${sender}`;
      msgDiv.innerHTML = `<div class="fb-ai-msg-bubble">${contentHtml}</div>`;
      stream.appendChild(msgDiv);
      stream.scrollTop = stream.scrollHeight;
    },

    handleUserSubmit: function (e) {
      if (e) e.preventDefault();
      const input = document.getElementById('fbAiUserInput');
      if (!input) return;

      const text = input.value.trim();
      if (!text) return;

      // User bubble
      this.appendMessage('user', `<p>${this.escapeHtml(text)}</p>`);
      input.value = '';

      // Analyze intent & generate contextual reply
      this.processQuery(text);
    },

    processQuery: function (query) {
      const q = query.toLowerCase();

      // Show typing indicator
      const typingId = 'aiTypingIndicator_' + Date.now();
      const stream = document.getElementById('fbAiStream');
      if (stream) {
        const typingDiv = document.createElement('div');
        typingDiv.id = typingId;
        typingDiv.className = 'fb-ai-msg fb-ai-msg--ai';
        typingDiv.innerHTML = `<div class="fb-ai-msg-bubble fb-ai-typing"><span class="dot"></span><span class="dot"></span><span class="dot"></span></div>`;
        stream.appendChild(typingDiv);
        stream.scrollTop = stream.scrollHeight;
      }

      setTimeout(() => {
        const typingEl = document.getElementById(typingId);
        if (typingEl) typingEl.remove();

        if (q.includes('stuck') || q.includes('overwhelm') || q.includes('start') || q.includes('can\'t')) {
          this.respondStuck();
        } else if (q.includes('break') || q.includes('step') || q.includes('homework') || q.includes('essay') || q.includes('chapter')) {
          this.generateBreakdown(query);
        } else if (q.includes('dopamine') || q.includes('tired') || q.includes('bored')) {
          this.respondDopamine();
        } else if (q.includes('math') || q.includes('science') || q.includes('read') || q.includes('write')) {
          this.respondSubject(q);
        } else {
          // General breakdown generator for arbitrary user goal
          this.generateBreakdown(query);
        }
      }, 450);
    },

    promptDecompose: function () {
      this.appendMessage('user', '<p>Can you break down a study task into micro-steps for me?</p>');
      setTimeout(() => {
        this.appendMessage('ai', `
          <p><strong>Absolutely! That is my favorite superpower.</strong></p>
          <p>Tell me what subject or assignment you have (for example: <em>"Math fraction worksheet"</em> or <em>"History presentation"</em>). I'll turn it into 3-to-5 minute bite-sized pieces so starting feels effortless.</p>
        `);
      }, 300);
    },

    promptStuck: function () {
      this.appendMessage('user', '<p>I feel stuck and having trouble getting started.</p>');
      setTimeout(() => this.respondStuck(), 300);
    },

    respondStuck: function () {
      const strat = STUCK_STRATEGIES[Math.floor(Math.random() * STUCK_STRATEGIES.length)];
      this.appendMessage('ai', `
        <div class="fb-ai-card-content">
          <span class="fb-badge fb-badge--lavender" style="margin-bottom:6px;"><i class="ph-bold ${strat.icon}"></i> ${strat.category}</span>
          <h4 style="margin:4px 0 6px; font-size:1.1rem; color:var(--fb-text-primary);">${strat.title}</h4>
          <p style="margin:0 0 10px; font-size:0.95rem; line-height:1.5; color:var(--fb-text-secondary);">${strat.body}</p>
          <button type="button" class="fb-btn fb-btn--primary fb-btn--sm" onclick="FocusBuddyAI.injectKickstartTask('${strat.title}')">
            <i class="ph-bold ph-plus"></i> Set 2-Minute Kickstart
          </button>
        </div>
      `);
    },

    promptDopamine: function () {
      this.appendMessage('user', '<p>What is on the Dopamine Menu for focus?</p>');
      setTimeout(() => this.respondDopamine(), 300);
    },

    respondDopamine: function () {
      this.appendMessage('ai', `
        <div class="fb-ai-card-content">
          <span class="fb-badge fb-badge--mint" style="margin-bottom:6px;"><i class="ph-fill ph-sparkle"></i> Sensory Refresh</span>
          <h4 style="margin:4px 0 8px; font-size:1.1rem;">Quick Dopamine Appetizers (Pick 1):</h4>
          <ul style="margin:0 0 12px 18px; padding:0; font-size:0.92rem; line-height:1.6; color:var(--fb-text-secondary);">
            <li>❄️ <strong>Cold water reset:</strong> Splash cold water on your wrists or face.</li>
            <li>🎧 <strong>Audio change:</strong> Turn on binaural focus tones or lo-fi beats in Study Mode.</li>
            <li>🤸 <strong>Proprioceptive shake:</strong> 15-second wall push-up or big shoulder roll.</li>
            <li>💡 <strong>Lighting shift:</strong> Switch to Calm Mode or adjust your lamp.</li>
          </ul>
          <a href="study.html" class="fb-btn fb-btn--mint fb-btn--sm">
            <i class="ph-bold ph-timer"></i> Open Study Space & Audio
          </a>
        </div>
      `);
    },

    promptSubjectHint: function () {
      this.appendMessage('user', '<p>What is the best study strategy for ADHD brains?</p>');
      setTimeout(() => {
        this.appendMessage('ai', `
          <div class="fb-ai-card-content">
            <span class="fb-badge fb-badge--blue" style="margin-bottom:6px;"><i class="ph-fill ph-lightbulb"></i> Evidence-Based Strategy</span>
            <h4 style="margin:4px 0 6px; font-size:1.1rem;">The "Interleaved Micro-Pacing" Rule</h4>
            <p style="font-size:0.92rem; line-height:1.5; margin:0 0 10px; color:var(--fb-text-secondary);">
              ADHD brains deplete working memory quickly during marathon study blocks. Instead of 2 hours straight, do <strong>three 15-minute sprints</strong> with a 3-minute sensory reset between each. Your retention actually jumps by over 40%!
            </p>
            <button type="button" class="fb-btn fb-btn--primary fb-btn--sm" onclick="FocusBuddyAI.promptDecompose()">
              <i class="ph-bold ph-tree-structure"></i> Break a Goal into Sprints
            </button>
          </div>
        `);
      }, 300);
    },

    respondSubject: function (query) {
      let key = 'general';
      if (query.includes('math')) key = 'math';
      else if (query.includes('science')) key = 'science';
      else if (query.includes('read')) key = 'reading';
      else if (query.includes('write') || query.includes('essay')) key = 'writing';

      const steps = DECOMPOSITION_TEMPLATES[key];
      this.renderBreakdownResponse(`Suggested Workflow for ${key.toUpperCase()}`, steps, key);
    },

    generateBreakdown: function (taskTitle) {
      let key = 'general';
      const q = taskTitle.toLowerCase();
      if (q.includes('math') || q.includes('fraction') || q.includes('algebra') || q.includes('calculus')) key = 'math';
      else if (q.includes('science') || q.includes('biology') || q.includes('chemistry') || q.includes('physics')) key = 'science';
      else if (q.includes('read') || q.includes('book') || q.includes('novel')) key = 'reading';
      else if (q.includes('write') || q.includes('essay') || q.includes('paper') || q.includes('paragraph')) key = 'writing';
      else if (q.includes('history') || q.includes('social') || q.includes('civics')) key = 'history';

      const steps = DECOMPOSITION_TEMPLATES[key];
      this.renderBreakdownResponse(taskTitle, steps, key);
    },

    renderBreakdownResponse: function (title, steps, subjectKey) {
      const stepItemsHtml = steps.map((s, idx) => `
        <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px; font-size:0.9rem;">
          <span style="width:20px; height:20px; border-radius:50%; background:var(--fb-lavender); color:#25324A; font-weight:800; font-size:0.75rem; display:flex; align-items:center; justify-content:center; flex-shrink:0;">${idx + 1}</span>
          <span style="flex:1; color:var(--fb-text-primary); font-weight:600;">${s.title}</span>
          <span style="font-size:0.78rem; color:var(--fb-text-muted); font-weight:700;">${s.minutes}m</span>
        </div>
      `).join('');

      const serializedSteps = encodeURIComponent(JSON.stringify(steps.map(s => s.title)));
      const escapedTitle = encodeURIComponent(title);
      const subjectName = subjectKey.charAt(0).toUpperCase() + subjectKey.slice(1);

      this.appendMessage('ai', `
        <div class="fb-ai-card-content">
          <span class="fb-badge fb-badge--lavender" style="margin-bottom:6px;"><i class="ph-fill ph-tree-structure"></i> AI Task Decomposition</span>
          <h4 style="margin:4px 0 10px; font-size:1.1rem; color:var(--fb-text-primary);">Plan for: "${this.escapeHtml(title)}"</h4>
          <div style="background:var(--fb-surface); border-radius:var(--fb-radius-md); padding:10px 12px; border:1px solid var(--fb-border); margin-bottom:12px;">
            ${stepItemsHtml}
          </div>
          <button type="button" class="fb-btn fb-btn--primary fb-btn--sm" onclick="FocusBuddyAI.addStepsToStudyPlan('${escapedTitle}', '${subjectName}', '${serializedSteps}')">
            <i class="ph-bold ph-plus-circle"></i> Add All Steps to My Study Plan
          </button>
        </div>
      `);
    },

    addStepsToStudyPlan: function (encodedTitle, subject, encodedSteps) {
      try {
        const title = decodeURIComponent(encodedTitle);
        const stepsArr = JSON.parse(decodeURIComponent(encodedSteps));

        if (typeof FocusBuddyStorage !== 'undefined') {
          const newTask = FocusBuddyStorage.addTask({
            title: title,
            subject: subject,
            priority: 'medium',
            subtasks: stepsArr.map(s => ({ title: s }))
          });

          if (typeof FocusBuddyPlanner !== 'undefined' && typeof FocusBuddyPlanner.renderAll === 'function') {
            FocusBuddyPlanner.renderAll();
          }

          this.appendMessage('ai', `
            <p>🎉 <strong>Added to your plan!</strong> I created <strong>"${this.escapeHtml(title)}"</strong> with ${stepsArr.length} micro-steps. You can check it out in My Study Plan below or dive right into Focus Mode!</p>
          `);
        }
      } catch (err) {
        console.error('Error adding AI task:', err);
      }
    },

    injectKickstartTask: function (strategyTitle) {
      if (typeof FocusBuddyStorage !== 'undefined') {
        FocusBuddyStorage.addTask({
          title: `2-Minute Kickstart: ${strategyTitle}`,
          subject: 'Focus',
          priority: 'high',
          subtasks: [
            { title: 'Open work and read the very first prompt' },
            { title: 'Spend 2 minutes with no pressure to continue' }
          ]
        });

        if (typeof FocusBuddyPlanner !== 'undefined' && typeof FocusBuddyPlanner.renderAll === 'function') {
          FocusBuddyPlanner.renderAll();
        }

        this.appendMessage('ai', `<p>✅ Created a <strong>2-Minute Kickstart</strong> task for you in My Study Plan. Take a deep breath — let's knock out step 1!</p>`);
      }
    },

    escapeHtml: function (str) {
      return (str || '').replace(/[&<>"']/g, function (m) {
        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m];
      });
    },

    getSubjectSteps: function (key) {
      return DECOMPOSITION_TEMPLATES[key] || DECOMPOSITION_TEMPLATES['general'];
    },

    getStuckStrategies: function () {
      return STUCK_STRATEGIES;
    },

    addDecomposedTaskToPlan: function (title, subjectKey) {
      const steps = this.getSubjectSteps(subjectKey);
      const subjectName = subjectKey.charAt(0).toUpperCase() + subjectKey.slice(1);
      if (typeof FocusBuddyStorage !== 'undefined') {
        return FocusBuddyStorage.addTask({
          title: title,
          subject: subjectName,
          priority: 'medium',
          subtasks: steps.map(s => ({ title: s.title }))
        });
      }
      return null;
    }
  };

  // Export & Auto-init
  global.FocusBuddyAI = FocusBuddyAI;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => FocusBuddyAI.init());
    } else {
      FocusBuddyAI.init();
    }
  }

})(typeof window !== 'undefined' ? window : global);
