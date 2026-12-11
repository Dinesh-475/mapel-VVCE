/**
 * MAPLE FOCUSBUDDY — SMART STUDY PLANNER & DATA PERSISTENCE
 * Manages study tasks, subtask chunking, "One Next Step" tracking, and real progress metrics.
 * Scoped to localStorage key: 'maple_focusbuddy_tasks'
 */

(function (global) {
  'use strict';

  const STORAGE_KEY = 'maple_focusbuddy_tasks';

  // --------------------------------------------------------------------------
  // 1. DATA PERSISTENCE LAYER
  // --------------------------------------------------------------------------
  const FocusBuddyStorage = {
    // Generate unique ID
    createId: function (prefix = 'task') {
      return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    },

    // Check if a date string is today
    isToday: function (isoDateString) {
      if (!isoDateString) return false;
      try {
        const d = new Date(isoDateString);
        const today = new Date();
        return (
          d.getDate() === today.getDate() &&
          d.getMonth() === today.getMonth() &&
          d.getFullYear() === today.getFullYear()
        );
      } catch (e) {
        return false;
      }
    },

    // Default seed tasks for first-time onboarding
    getDefaultTasks: function () {
      const now = new Date();
      const inTwoDays = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const tomorrow = new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      return [
        {
          id: this.createId('task'),
          title: 'Solar System Planetary Notes',
          subject: 'Science',
          description: 'Review chapter 4 and write down the core characteristics of the inner planets.',
          priority: 'medium',
          dueDate: inTwoDays,
          completed: false,
          completedAt: null,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
          order: 0,
          subtasks: [
            {
              id: this.createId('step'),
              title: 'Read textbook pages 42–45 on Mercury and Venus',
              completed: false,
              completedAt: null,
              order: 0
            },
            {
              id: this.createId('step'),
              title: 'Write 3 facts about Mars atmosphere in study notebook',
              completed: false,
              completedAt: null,
              order: 1
            },
            {
              id: this.createId('step'),
              title: 'Review key vocabulary definitions',
              completed: false,
              completedAt: null,
              order: 2
            }
          ]
        },
        {
          id: this.createId('task'),
          title: 'Fractions & Decimals Practice',
          subject: 'Math',
          description: 'Solve the odd-numbered practice questions on page 78.',
          priority: 'high',
          dueDate: tomorrow,
          completed: false,
          completedAt: null,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
          order: 1,
          subtasks: [
            {
              id: this.createId('step'),
              title: 'Work on problems 1 to 5 on scratch paper',
              completed: false,
              completedAt: null,
              order: 0
            },
            {
              id: this.createId('step'),
              title: 'Double check denominator conversions',
              completed: false,
              completedAt: null,
              order: 1
            }
          ]
        },
        {
          id: this.createId('task'),
          title: '15-Minute Mindful Reading',
          subject: 'Reading',
          description: 'Read a book of your choice at a calm, relaxed pace.',
          priority: 'low',
          dueDate: '',
          completed: true,
          completedAt: now.toISOString(),
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
          order: 2,
          subtasks: [
            {
              id: this.createId('step'),
              title: 'Find a comfortable, quiet learning spot',
              completed: true,
              completedAt: now.toISOString(),
              order: 0
            },
            {
              id: this.createId('step'),
              title: 'Enjoy reading chapter 2',
              completed: true,
              completedAt: now.toISOString(),
              order: 1
            }
          ]
        }
      ];
    },

    // Retrieve all tasks
    getTasks: function () {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored === null) {
          const defaults = this.getDefaultTasks();
          this.saveTasks(defaults);
          return defaults;
        }
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return parsed.sort((a, b) => (a.order || 0) - (b.order || 0));
        }
        return [];
      } catch (err) {
        console.warn('[FocusBuddy] Storage read error, using memory fallback:', err);
        return [];
      }
    },

    // Save tasks array
    saveTasks: function (tasks) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      } catch (err) {
        console.warn('[FocusBuddy] Storage write error:', err);
      }
    },

    // Add a new task
    addTask: function (data) {
      const tasks = this.getTasks();
      const now = new Date().toISOString();
      const maxOrder = tasks.length > 0 ? Math.max(...tasks.map(t => t.order || 0)) : -1;

      const subtasks = (data.subtasks || []).map((sub, idx) => ({
        id: sub.id || this.createId('step'),
        title: sub.title || sub,
        completed: !!sub.completed,
        completedAt: sub.completedAt || null,
        order: idx
      }));

      const newTask = {
        id: this.createId('task'),
        title: (data.title || 'Untitled Task').trim(),
        subject: (data.subject || 'General').trim(),
        description: (data.description || '').trim(),
        priority: ['low', 'medium', 'high'].includes(data.priority) ? data.priority : 'medium',
        dueDate: data.dueDate || '',
        completed: false,
        completedAt: null,
        createdAt: now,
        updatedAt: now,
        order: maxOrder + 1,
        subtasks: subtasks
      };

      tasks.push(newTask);
      this.saveTasks(tasks);
      return newTask;
    },

    // Update an existing task
    updateTask: function (taskId, updates) {
      const tasks = this.getTasks();
      const idx = tasks.findIndex(t => t.id === taskId);
      if (idx === -1) return null;

      const task = tasks[idx];
      Object.assign(task, updates, { updatedAt: new Date().toISOString() });
      tasks[idx] = task;
      this.saveTasks(tasks);
      return task;
    },

    // Delete a task
    deleteTask: function (taskId) {
      let tasks = this.getTasks();
      tasks = tasks.filter(t => t.id !== taskId);
      // Re-index orders
      tasks.forEach((t, i) => { t.order = i; });
      this.saveTasks(tasks);
      return true;
    },

    // Reorder task up or down
    reorderTask: function (taskId, direction) {
      const tasks = this.getTasks();
      const idx = tasks.findIndex(t => t.id === taskId);
      if (idx === -1) return false;

      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= tasks.length) return false;

      const temp = tasks[idx];
      tasks[idx] = tasks[targetIdx];
      tasks[targetIdx] = temp;

      tasks.forEach((t, i) => { t.order = i; });
      this.saveTasks(tasks);
      return true;
    },

    // Toggle task complete status
    toggleTask: function (taskId) {
      const tasks = this.getTasks();
      const task = tasks.find(t => t.id === taskId);
      if (!task) return null;

      const now = new Date().toISOString();
      task.completed = !task.completed;
      task.completedAt = task.completed ? now : null;
      task.updatedAt = now;

      // When marking task complete, mark all subtasks complete as well
      if (task.completed && Array.isArray(task.subtasks)) {
        task.subtasks.forEach(s => {
          s.completed = true;
          s.completedAt = now;
        });
      } else if (!task.completed && Array.isArray(task.subtasks)) {
        // If unchecking, uncheck subtasks
        task.subtasks.forEach(s => {
          s.completed = false;
          s.completedAt = null;
        });
      }

      this.saveTasks(tasks);
      return task;
    },

    // Subtask Operations
    addSubtask: function (taskId, title) {
      if (!title || !title.trim()) return null;
      const tasks = this.getTasks();
      const task = tasks.find(t => t.id === taskId);
      if (!task) return null;

      if (!Array.isArray(task.subtasks)) task.subtasks = [];
      const newStep = {
        id: this.createId('step'),
        title: title.trim(),
        completed: false,
        completedAt: null,
        order: task.subtasks.length
      };

      task.subtasks.push(newStep);
      task.updatedAt = new Date().toISOString();
      this.saveTasks(tasks);
      return newStep;
    },

    updateSubtask: function (taskId, subtaskId, updates) {
      const tasks = this.getTasks();
      const task = tasks.find(t => t.id === taskId);
      if (!task || !Array.isArray(task.subtasks)) return null;

      const sub = task.subtasks.find(s => s.id === subtaskId);
      if (!sub) return null;

      Object.assign(sub, updates);
      task.updatedAt = new Date().toISOString();
      this.saveTasks(tasks);
      return sub;
    },

    deleteSubtask: function (taskId, subtaskId) {
      const tasks = this.getTasks();
      const task = tasks.find(t => t.id === taskId);
      if (!task || !Array.isArray(task.subtasks)) return false;

      task.subtasks = task.subtasks.filter(s => s.id !== subtaskId);
      task.subtasks.forEach((s, idx) => { s.order = idx; });
      task.updatedAt = new Date().toISOString();
      this.saveTasks(tasks);
      return true;
    },

    reorderSubtask: function (taskId, subtaskId, direction) {
      const tasks = this.getTasks();
      const task = tasks.find(t => t.id === taskId);
      if (!task || !Array.isArray(task.subtasks)) return false;

      const idx = task.subtasks.findIndex(s => s.id === subtaskId);
      if (idx === -1) return false;

      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= task.subtasks.length) return false;

      const temp = task.subtasks[idx];
      task.subtasks[idx] = task.subtasks[targetIdx];
      task.subtasks[targetIdx] = temp;

      task.subtasks.forEach((s, i) => { s.order = i; });
      task.updatedAt = new Date().toISOString();
      this.saveTasks(tasks);
      return true;
    },

    toggleSubtask: function (taskId, subtaskId) {
      const tasks = this.getTasks();
      const task = tasks.find(t => t.id === taskId);
      if (!task || !Array.isArray(task.subtasks)) return null;

      const sub = task.subtasks.find(s => s.id === subtaskId);
      if (!sub) return null;

      const now = new Date().toISOString();
      sub.completed = !sub.completed;
      sub.completedAt = sub.completed ? now : null;

      // If all subtasks are complete, mark parent task complete
      const allDone = task.subtasks.length > 0 && task.subtasks.every(s => s.completed);
      task.completed = allDone;
      task.completedAt = allDone ? now : null;
      task.updatedAt = now;

      this.saveTasks(tasks);
      return { task, subtask: sub };
    },

    // Retrieve the single "Next Little Step"
    getNextLittleStep: function () {
      const tasks = this.getTasks();
      // Look for first incomplete task
      for (const task of tasks) {
        if (!task.completed) {
          // If task has subtasks, find first incomplete subtask
          if (Array.isArray(task.subtasks) && task.subtasks.length > 0) {
            const nextStep = task.subtasks.find(s => !s.completed);
            if (nextStep) {
              return {
                task: task,
                subtask: nextStep,
                isSubtask: true
              };
            }
          }
          // If task has no subtasks or all subtasks were done, this task itself is next
          return {
            task: task,
            subtask: null,
            isSubtask: false
          };
        }
      }
      return null;
    },

    // Progress metrics calculation
    getProgressMetrics: function () {
      const tasks = this.getTasks();
      const totalTasks = tasks.length;
      const completedTasks = tasks.filter(t => t.completed).length;

      let totalSubtasks = 0;
      let completedSubtasks = 0;
      let todayActivities = 0;

      tasks.forEach(t => {
        if (t.completed && this.isToday(t.completedAt)) {
          todayActivities++;
        }
        if (Array.isArray(t.subtasks)) {
          totalSubtasks += t.subtasks.length;
          t.subtasks.forEach(s => {
            if (s.completed) {
              completedSubtasks++;
              if (this.isToday(s.completedAt)) {
                todayActivities++;
              }
            }
          });
        }
      });

      // Overall completion ratio based on subtasks or tasks
      let percentage = 0;
      if (totalSubtasks > 0) {
        percentage = Math.round((completedSubtasks / totalSubtasks) * 100);
      } else if (totalTasks > 0) {
        percentage = Math.round((completedTasks / totalTasks) * 100);
      }

      return {
        totalTasks,
        completedTasks,
        totalSubtasks,
        completedSubtasks,
        todayActivities,
        percentage
      };
    }
  };

  // --------------------------------------------------------------------------
  // 2. UI PLANNER CONTROLLER
  // --------------------------------------------------------------------------
  const FocusBuddyPlanner = {
    currentFilter: 'all', // all, in-progress, completed
    pendingDeleteTaskId: null,
    editingTaskId: null,

    init: function () {
      this.bindEvents();
      this.renderAll();
    },

    bindEvents: function () {
      // Escape key handler for open modals
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          this.closeAllModals();
        }
      });
    },

    closeAllModals: function () {
      document.querySelectorAll('.fb-dialog-overlay.is-open').forEach(el => {
        el.classList.remove('is-open');
      });
      document.body.style.overflow = '';
    },

    // Render all dashboard sections
    renderAll: function () {
      this.renderProgressBanner();
      this.renderNextStepCard();
      this.renderTasksList();
    },

    // ------------------------------------------------------------------------
    // Progress Indicators Banner
    // ------------------------------------------------------------------------
    renderProgressBanner: function () {
      const container = document.getElementById('fbProgressStatsContainer');
      if (!container) return;

      const m = FocusBuddyStorage.getProgressMetrics();

      container.innerHTML = `
        <div class="fb-progress-stats-grid">
          <div class="fb-stat-card fb-stat-card--lavender">
            <div class="fb-stat-icon-wrap"><i class="ph-fill ph-check-circle"></i></div>
            <div class="fb-stat-info">
              <span class="fb-stat-number">${m.completedTasks} / ${m.totalTasks}</span>
              <span class="fb-stat-label">Tasks Completed</span>
            </div>
          </div>

          <div class="fb-stat-card fb-stat-card--mint">
            <div class="fb-stat-icon-wrap"><i class="ph-fill ph-footprints"></i></div>
            <div class="fb-stat-info">
              <span class="fb-stat-number">${m.completedSubtasks} / ${m.totalSubtasks}</span>
              <span class="fb-stat-label">Micro-Steps Completed</span>
            </div>
          </div>

          <div class="fb-stat-card fb-stat-card--yellow">
            <div class="fb-stat-icon-wrap"><i class="ph-fill ph-sparkle"></i></div>
            <div class="fb-stat-info">
              <span class="fb-stat-number">${m.todayActivities}</span>
              <span class="fb-stat-label">Completed Today</span>
            </div>
          </div>
        </div>

        <div style="margin-top: 16px;">
          <div class="fb-progress-track" role="progressbar" aria-valuenow="${m.percentage}" aria-valuemin="0" aria-valuemax="100" aria-label="Overall Study Plan Progress">
            <div class="fb-progress-fill" style="width: ${m.percentage}%;"></div>
          </div>
          <div class="fb-progress-meta">
            <span>Overall Study Plan Momentum</span>
            <span><strong>${m.percentage}%</strong> Completed</span>
          </div>
        </div>
      `;
    },

    // ------------------------------------------------------------------------
    // "Your Next Little Step" Spotlight Card
    // ------------------------------------------------------------------------
    renderNextStepCard: function () {
      const container = document.getElementById('fbNextStepContainer');
      if (!container) return;

      const next = FocusBuddyStorage.getNextLittleStep();

      if (!next) {
        const tasks = FocusBuddyStorage.getTasks();
        if (tasks.length === 0) {
          container.innerHTML = `
            <div class="fb-card fb-card--lavender fb-next-step-card" role="region" aria-label="Your Next Little Step">
              <div class="fb-next-step-empty">
                <div class="fb-next-step-empty-icon"><i class="ph-fill ph-plant"></i></div>
                <h3 style="font-size: 1.4rem; font-weight: 800; margin: 0 0 8px;">Your plan is empty. Add something you'd like to work on.</h3>
                <p style="font-size: 1.05rem; color: var(--fb-text-secondary); margin: 0 0 20px;">
                  We'll help you tackle it one little step at a time without stress or pressure.
                </p>
                <button type="button" class="fb-btn fb-btn--primary" onclick="FocusBuddyPlanner.openAddTaskModal()">
                  <i class="ph-bold ph-plus-circle"></i>
                  <span>Add Your First Task</span>
                </button>
              </div>
            </div>
          `;
        } else {
          // All tasks are completed!
          container.innerHTML = `
            <div class="fb-card fb-card--mint fb-next-step-card" role="region" aria-label="All Steps Completed">
              <div class="fb-next-step-empty">
                <div class="fb-next-step-empty-icon" style="color: var(--fb-mint-accessible); background: var(--fb-mint-light);"><i class="ph-fill ph-confetti"></i></div>
                <h3 style="font-size: 1.4rem; font-weight: 800; margin: 0 0 8px;">All tasks completed for now!</h3>
                <p style="font-size: 1.05rem; color: var(--fb-text-secondary); margin: 0 0 20px;">
                  You made fantastic progress today. Take a refreshing sensory breather or add a new goal when ready.
                </p>
                <button type="button" class="fb-btn fb-btn--primary" onclick="FocusBuddyPlanner.openAddTaskModal()">
                  <i class="ph-bold ph-plus-circle"></i>
                  <span>Plan Another Task</span>
                </button>
              </div>
            </div>
          `;
        }
        return;
      }

      const { task, subtask, isSubtask } = next;
      const stepTitle = isSubtask ? subtask.title : task.title;
      const stepContext = isSubtask ? `Part of: <strong>${task.title}</strong>` : (task.description || 'Single-step learning activity');

      const subjectBadgeColor = this.getSubjectBadgeClass(task.subject);

      container.innerHTML = `
        <div class="fb-card fb-card--lavender fb-next-step-card" role="region" aria-label="Your Next Little Step">
          <div class="fb-next-step-spotlight-inner">
            <div class="fb-next-step-badge-row">
              <span class="fb-badge fb-badge--lavender"><i class="ph-fill ph-lightning"></i> Your Next Little Step</span>
              <span class="fb-badge ${subjectBadgeColor}">${task.subject}</span>
              ${task.priority === 'high' ? '<span class="fb-badge fb-badge--high"><i class="ph-fill ph-warning"></i> High Priority</span>' : ''}
            </div>

            <h3 class="fb-next-step-title">${stepTitle}</h3>
            <p class="fb-next-step-context">${stepContext}</p>

            <div class="fb-next-step-actions">
              <a href="study.html?taskId=${encodeURIComponent(task.id)}${isSubtask ? `&stepId=${encodeURIComponent(subtask.id)}` : ''}" class="fb-btn fb-btn--primary fb-btn--lg">
                <i class="ph-bold ph-play-circle"></i>
                <span>Start This Step</span>
              </a>

              <button type="button" class="fb-btn fb-btn--mint fb-btn--lg" onclick="FocusBuddyPlanner.markNextStepComplete('${task.id}', ${isSubtask ? `'${subtask.id}'` : 'null'})">
                <i class="ph-bold ph-check-fat"></i>
                <span>Mark Complete</span>
              </button>

              <button type="button" class="fb-btn fb-btn--secondary" onclick="FocusBuddyPlanner.scrollToTask('${task.id}')">
                <i class="ph-bold ph-list-bullets"></i>
                <span>View Full Plan</span>
              </button>
            </div>
          </div>
        </div>
      `;
    },

    // ------------------------------------------------------------------------
    // Study Plan Section & Task List
    // ------------------------------------------------------------------------
    setFilter: function (filter) {
      this.currentFilter = filter;
      document.querySelectorAll('.fb-filter-btn').forEach(btn => {
        const matches = btn.getAttribute('data-filter') === filter;
        btn.classList.toggle('active', matches);
        btn.setAttribute('aria-pressed', matches ? 'true' : 'false');
      });
      this.renderTasksList();
    },

    renderTasksList: function () {
      const container = document.getElementById('fbTasksListContainer');
      if (!container) return;

      let tasks = FocusBuddyStorage.getTasks();

      if (this.currentFilter === 'in-progress') {
        tasks = tasks.filter(t => !t.completed);
      } else if (this.currentFilter === 'completed') {
        tasks = tasks.filter(t => t.completed);
      }

      if (tasks.length === 0) {
        container.innerHTML = `
          <div class="fb-empty-state" style="padding: 40px 20px;">
            <div class="fb-empty-icon-wrap" style="width: 70px; height: 70px; font-size: 32px;"><i class="ph-fill ph-clipboard-text"></i></div>
            <h4 style="font-size: 1.3rem; margin: 0 0 6px;">No tasks found in this view</h4>
            <p style="color: var(--fb-text-secondary); font-size: 0.95rem; margin: 0 0 16px;">
              ${this.currentFilter === 'completed' ? 'Tasks you mark completed will appear here.' : 'Add your first study task to get started.'}
            </p>
            ${this.currentFilter !== 'completed' ? `
              <button type="button" class="fb-btn fb-btn--primary fb-btn--sm" onclick="FocusBuddyPlanner.openAddTaskModal()">
                <i class="ph-bold ph-plus"></i> Add a Task
              </button>
            ` : ''}
          </div>
        `;
        return;
      }

      const tasksHtml = tasks.map((task, index) => {
        const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
        const completedCount = subtasks.filter(s => s.completed).length;
        const totalCount = subtasks.length;
        const subjectClass = this.getSubjectBadgeClass(task.subject);
        const isComplete = task.completed;

        return `
          <div id="taskCard_${task.id}" class="fb-task-card ${isComplete ? 'is-completed' : ''}" role="article" aria-label="${task.title}">
            <!-- Task Header Row -->
            <div class="fb-task-header-row">
              <div style="display: flex; align-items: flex-start; gap: 14px; flex: 1;">
                <!-- Accessible Checkbox -->
                <button type="button" class="fb-checkbox-btn ${isComplete ? 'is-checked' : ''}" aria-label="Mark task '${task.title}' ${isComplete ? 'incomplete' : 'complete'}" onclick="FocusBuddyPlanner.toggleTask('${task.id}')">
                  <i class="ph-bold ${isComplete ? 'ph-check' : 'ph-circle'}"></i>
                </button>

                <div style="flex: 1;">
                  <div class="fb-task-meta-row">
                    <span class="fb-badge ${subjectClass}">${task.subject}</span>
                    <span class="fb-badge fb-badge--priority-${task.priority}">${this.formatPriority(task.priority)}</span>
                    ${task.dueDate ? `<span class="fb-badge fb-badge--date"><i class="ph-bold ph-calendar-blank"></i> Due: ${task.dueDate}</span>` : ''}
                    ${totalCount > 0 ? `<span class="fb-badge fb-badge--subtask-progress"><i class="ph-bold ph-check"></i> ${completedCount}/${totalCount} steps</span>` : ''}
                  </div>

                  <h4 class="fb-task-title ${isComplete ? 'is-strikethrough' : ''}">${task.title}</h4>
                  ${task.description ? `<p class="fb-task-desc">${task.description}</p>` : ''}
                </div>
              </div>

              <!-- Accessible Task Controls -->
              <div class="fb-task-actions">
                <button type="button" class="fb-icon-tool-btn" title="Move task up" aria-label="Move task '${task.title}' up" ${index === 0 ? 'disabled' : ''} onclick="FocusBuddyPlanner.moveTask('${task.id}', 'up')">
                  <i class="ph-bold ph-arrow-up"></i>
                </button>
                <button type="button" class="fb-icon-tool-btn" title="Move task down" aria-label="Move task '${task.title}' down" ${index === tasks.length - 1 ? 'disabled' : ''} onclick="FocusBuddyPlanner.moveTask('${task.id}', 'down')">
                  <i class="ph-bold ph-arrow-down"></i>
                </button>
                <button type="button" class="fb-icon-tool-btn" title="Break into steps" aria-label="Break task '${task.title}' into steps" onclick="FocusBuddyPlanner.openBreakdownForTask('${task.id}')">
                  <i class="ph-bold ph-tree-structure"></i>
                </button>
                <button type="button" class="fb-icon-tool-btn" title="Edit task" aria-label="Edit task '${task.title}'" onclick="FocusBuddyPlanner.openEditTaskModal('${task.id}')">
                  <i class="ph-bold ph-pencil-simple"></i>
                </button>
                <button type="button" class="fb-icon-tool-btn fb-icon-tool-btn--danger" title="Delete task" aria-label="Delete task '${task.title}'" onclick="FocusBuddyPlanner.confirmDeleteTask('${task.id}')">
                  <i class="ph-bold ph-trash"></i>
                </button>
              </div>
            </div>

            <!-- Subtasks Container -->
            <div class="fb-subtasks-section" aria-label="Micro-steps for ${task.title}">
              <div class="fb-subtasks-header">
                <strong><i class="ph-fill ph-footprints"></i> Micro-Steps (${completedCount}/${totalCount})</strong>
                <button type="button" class="fb-btn fb-btn--secondary fb-btn--sm" style="min-height: 32px; padding: 4px 12px; font-size: 0.82rem;" onclick="FocusBuddyPlanner.openBreakdownForTask('${task.id}')">
                  <i class="ph-bold ph-plus"></i> Add Step
                </button>
              </div>

              <div class="fb-subtasks-list">
                ${subtasks.length === 0 ? `
                  <p style="font-size: 0.9rem; color: var(--fb-text-muted); margin: 6px 0;">No steps added yet. Breaking this task down makes it easier to start!</p>
                ` : subtasks.map((step, sIdx) => {
                  const isStepDone = step.completed;
                  return `
                    <div class="fb-subtask-item ${isStepDone ? 'is-completed' : ''}">
                      <button type="button" class="fb-subtask-checkbox ${isStepDone ? 'is-checked' : ''}" aria-label="Mark step '${step.title}' ${isStepDone ? 'incomplete' : 'complete'}" onclick="FocusBuddyPlanner.toggleSubtask('${task.id}', '${step.id}')">
                        <i class="ph-bold ${isStepDone ? 'ph-check' : 'ph-circle'}"></i>
                      </button>

                      <span class="fb-subtask-text ${isStepDone ? 'is-strikethrough' : ''}">${step.title}</span>

                      <div class="fb-subtask-tools">
                        <button type="button" class="fb-subtask-mini-btn" title="Move step up" aria-label="Move step up" ${sIdx === 0 ? 'disabled' : ''} onclick="FocusBuddyPlanner.moveSubtask('${task.id}', '${step.id}', 'up')">
                          <i class="ph-bold ph-arrow-up"></i>
                        </button>
                        <button type="button" class="fb-subtask-mini-btn" title="Move step down" aria-label="Move step down" ${sIdx === subtasks.length - 1 ? 'disabled' : ''} onclick="FocusBuddyPlanner.moveSubtask('${task.id}', '${step.id}', 'down')">
                          <i class="ph-bold ph-arrow-down"></i>
                        </button>
                        <button type="button" class="fb-subtask-mini-btn fb-subtask-mini-btn--danger" title="Delete step" aria-label="Delete step" onclick="FocusBuddyPlanner.deleteSubtask('${task.id}', '${step.id}')">
                          <i class="ph-bold ph-x"></i>
                        </button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>
        `;
      }).join('');

      container.innerHTML = tasksHtml;
    },

    // ------------------------------------------------------------------------
    // Action Handlers
    // ------------------------------------------------------------------------
    markNextStepComplete: function (taskId, subtaskId) {
      if (subtaskId) {
        FocusBuddyStorage.toggleSubtask(taskId, subtaskId);
      } else {
        FocusBuddyStorage.toggleTask(taskId);
      }
      this.announceA11y('Step marked completed! Great job.');
      this.renderAll();
    },

    toggleTask: function (taskId) {
      const updated = FocusBuddyStorage.toggleTask(taskId);
      if (updated) {
        this.announceA11y(updated.completed ? 'Task completed!' : 'Task uncompleted.');
        this.renderAll();
      }
    },

    toggleSubtask: function (taskId, subtaskId) {
      const res = FocusBuddyStorage.toggleSubtask(taskId, subtaskId);
      if (res) {
        this.announceA11y(res.subtask.completed ? 'Step completed!' : 'Step uncompleted.');
        this.renderAll();
      }
    },

    moveTask: function (taskId, direction) {
      FocusBuddyStorage.reorderTask(taskId, direction);
      this.announceA11y(`Task moved ${direction}`);
      this.renderAll();
    },

    moveSubtask: function (taskId, subtaskId, direction) {
      FocusBuddyStorage.reorderSubtask(taskId, subtaskId, direction);
      this.announceA11y(`Step moved ${direction}`);
      this.renderAll();
    },

    deleteSubtask: function (taskId, subtaskId) {
      FocusBuddyStorage.deleteSubtask(taskId, subtaskId);
      this.announceA11y('Step deleted.');
      this.renderAll();
    },

    scrollToTask: function (taskId) {
      const el = document.getElementById(`taskCard_${taskId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('fb-task-highlight');
        setTimeout(() => el.classList.remove('fb-task-highlight'), 2000);
      } else {
        const sec = document.getElementById('studyPlanSection');
        if (sec) sec.scrollIntoView({ behavior: 'smooth' });
      }
    },

    // ------------------------------------------------------------------------
    // Modals Management
    // ------------------------------------------------------------------------
    openAddTaskModal: function () {
      this.editingTaskId = null;
      document.getElementById('taskModalTitle').textContent = 'Add Study Task';
      document.getElementById('taskFormSubject').value = 'General';
      document.getElementById('taskFormTitle').value = '';
      document.getElementById('taskFormDesc').value = '';
      document.getElementById('taskFormPriority').value = 'medium';
      document.getElementById('taskFormDueDate').value = '';

      FocusBuddy.openDialog('taskModal');
      setTimeout(() => document.getElementById('taskFormTitle').focus(), 100);
    },

    openEditTaskModal: function (taskId) {
      const tasks = FocusBuddyStorage.getTasks();
      const task = tasks.find(t => t.id === taskId);
      if (!task) return;

      this.editingTaskId = taskId;
      document.getElementById('taskModalTitle').textContent = 'Edit Study Task';
      document.getElementById('taskFormSubject').value = task.subject || 'General';
      document.getElementById('taskFormTitle').value = task.title || '';
      document.getElementById('taskFormDesc').value = task.description || '';
      document.getElementById('taskFormPriority').value = task.priority || 'medium';
      document.getElementById('taskFormDueDate').value = task.dueDate || '';

      FocusBuddy.openDialog('taskModal');
      setTimeout(() => document.getElementById('taskFormTitle').focus(), 100);
    },

    saveTaskFromModal: function (e) {
      if (e) e.preventDefault();

      const title = document.getElementById('taskFormTitle').value.trim();
      if (!title) {
        alert('Please enter a task title.');
        document.getElementById('taskFormTitle').focus();
        return;
      }

      const taskData = {
        title: title,
        subject: document.getElementById('taskFormSubject').value.trim() || 'General',
        description: document.getElementById('taskFormDesc').value.trim(),
        priority: document.getElementById('taskFormPriority').value,
        dueDate: document.getElementById('taskFormDueDate').value
      };

      if (this.editingTaskId) {
        FocusBuddyStorage.updateTask(this.editingTaskId, taskData);
        this.announceA11y('Task updated successfully.');
      } else {
        FocusBuddyStorage.addTask(taskData);
        this.announceA11y('New task added.');
      }

      FocusBuddy.closeDialog('taskModal');
      this.renderAll();
    },

    // Delete Confirmation
    confirmDeleteTask: function (taskId) {
      const tasks = FocusBuddyStorage.getTasks();
      const task = tasks.find(t => t.id === taskId);
      if (!task) return;

      this.pendingDeleteTaskId = taskId;
      document.getElementById('deleteTaskPromptTitle').textContent = `Delete "${task.title}"?`;
      FocusBuddy.openDialog('deleteTaskConfirmModal');
    },

    executeDeleteTask: function () {
      if (this.pendingDeleteTaskId) {
        FocusBuddyStorage.deleteTask(this.pendingDeleteTaskId);
        this.announceA11y('Task deleted.');
        this.pendingDeleteTaskId = null;
        FocusBuddy.closeDialog('deleteTaskConfirmModal');
        this.renderAll();
      }
    },

    // Step Breakdown Modal
    openBreakdownForTask: function (taskId) {
      const tasks = FocusBuddyStorage.getTasks();
      const task = tasks.find(t => t.id === taskId);
      if (!task) return;

      this.currentBreakdownTaskId = taskId;
      document.getElementById('breakdownModalTaskTitle').textContent = task.title;
      this.renderBreakdownStepsList();

      FocusBuddy.openDialog('breakdownModal');
      setTimeout(() => document.getElementById('newStepInput').focus(), 100);
    },

    openBreakdownModal: function () {
      const next = FocusBuddyStorage.getNextLittleStep();
      if (next && next.task) {
        this.openBreakdownForTask(next.task.id);
      } else {
        const tasks = FocusBuddyStorage.getTasks();
        if (tasks.length > 0) {
          this.openBreakdownForTask(tasks[0].id);
        } else {
          this.openAddTaskModal();
        }
      }
    },

    renderBreakdownStepsList: function () {
      const listEl = document.getElementById('breakdownStepsList');
      if (!listEl || !this.currentBreakdownTaskId) return;

      const tasks = FocusBuddyStorage.getTasks();
      const task = tasks.find(t => t.id === this.currentBreakdownTaskId);
      if (!task || !Array.isArray(task.subtasks) || task.subtasks.length === 0) {
        listEl.innerHTML = `
          <p style="font-size: 0.95rem; color: var(--fb-text-muted); text-align: center; padding: 20px 0;">
            No steps created yet. Type a small step below and press Add.
          </p>
        `;
        return;
      }

      listEl.innerHTML = task.subtasks.map((step, idx) => `
        <div class="fb-breakdown-step-row">
          <span class="fb-step-number-chip">${idx + 1}</span>
          <span style="flex:1; font-weight:700; ${step.completed ? 'text-decoration:line-through; opacity:0.6;' : ''}">${step.title}</span>
          <div style="display:flex; gap:6px;">
            <button type="button" class="fb-subtask-mini-btn" title="Move up" ${idx === 0 ? 'disabled' : ''} onclick="FocusBuddyPlanner.moveSubtaskInBreakdown('${step.id}', 'up')">
              <i class="ph-bold ph-arrow-up"></i>
            </button>
            <button type="button" class="fb-subtask-mini-btn" title="Move down" ${idx === task.subtasks.length - 1 ? 'disabled' : ''} onclick="FocusBuddyPlanner.moveSubtaskInBreakdown('${step.id}', 'down')">
              <i class="ph-bold ph-arrow-down"></i>
            </button>
            <button type="button" class="fb-subtask-mini-btn fb-subtask-mini-btn--danger" title="Remove step" onclick="FocusBuddyPlanner.deleteSubtaskInBreakdown('${step.id}')">
              <i class="ph-bold ph-trash"></i>
            </button>
          </div>
        </div>
      `).join('');
    },

    addStepInBreakdown: function () {
      const input = document.getElementById('newStepInput');
      const text = input ? input.value.trim() : '';
      if (!text || !this.currentBreakdownTaskId) return;

      FocusBuddyStorage.addSubtask(this.currentBreakdownTaskId, text);
      input.value = '';
      input.focus();
      this.renderBreakdownStepsList();
      this.renderAll();
    },

    moveSubtaskInBreakdown: function (subtaskId, direction) {
      if (!this.currentBreakdownTaskId) return;
      FocusBuddyStorage.reorderSubtask(this.currentBreakdownTaskId, subtaskId, direction);
      this.renderBreakdownStepsList();
      this.renderAll();
    },

    deleteSubtaskInBreakdown: function (subtaskId) {
      if (!this.currentBreakdownTaskId) return;
      FocusBuddyStorage.deleteSubtask(this.currentBreakdownTaskId, subtaskId);
      this.renderBreakdownStepsList();
      this.renderAll();
    },

    // ------------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------------
    getSubjectBadgeClass: function (subject) {
      const s = (subject || '').toLowerCase();
      if (s.includes('math')) return 'fb-badge--blue';
      if (s.includes('science')) return 'fb-badge--mint';
      if (s.includes('read') || s.includes('english')) return 'fb-badge--lavender';
      if (s.includes('writ')) return 'fb-badge--yellow';
      return 'fb-badge--lavender';
    },

    formatPriority: function (p) {
      if (p === 'high') return 'High Priority';
      if (p === 'low') return 'Low Priority';
      return 'Medium Priority';
    },

    announceA11y: function (msg) {
      const el = document.getElementById('fbA11yAnnouncer');
      if (el) {
        el.textContent = '';
        setTimeout(() => { el.textContent = msg; }, 50);
      }
    }
  };

  // Export to global scope
  global.FocusBuddyStorage = FocusBuddyStorage;
  global.FocusBuddyPlanner = FocusBuddyPlanner;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      FocusBuddyStorage,
      FocusBuddyPlanner
    };
  }

  // Auto-init when document is ready
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => FocusBuddyPlanner.init());
    } else {
      FocusBuddyPlanner.init();
    }
  }

})(typeof window !== 'undefined' ? window : global);
