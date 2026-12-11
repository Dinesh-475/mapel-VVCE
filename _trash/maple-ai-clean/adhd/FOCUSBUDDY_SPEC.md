# MAPLE FocusBuddy — Feature Specification & Architecture
## Module: MAPLE FocusBuddy | ADHD-Friendly Learning Support
**Tagline:** *One Little Step at a Time.*  
**Status:** Stage 2 of 8 Complete (Claymorphism Dashboard & Smart Study Planner)

---

### 1. Feature Goals & Core Vision

MAPLE FocusBuddy is an ADHD-friendly educational module integrated within the MAPLE inclusive learning platform. Students who experience attention regulation differences, executive dysfunction, or cognitive overload often struggle with intimidating, multi-step assignments and rigid timer pressures.

FocusBuddy exists to provide:
1. **Executive Scaffolding:** Breaking large, multi-faceted learning tasks into manageable, bite-sized micro-steps.
2. **Stress-Free Micro-Pacing:** Replacing countdown anxiety with comfortable, learner-regulated focus intervals and guided sensory breathers.
3. **Sensory Safety:** Seamless toggles between rich tactile 3D Claymorphism and minimal, distraction-free Calm Mode.
4. **Positive Reinforcement:** Celebrating every piece of effort and consistency without streaks lost or shame metrics.
5. **Universal Accessibility:** Universal Design for Learning (UDL) without requiring clinical disclosures, disability labels, or medical proof.

---

### 2. Route Map & Navigation Structure

All routes strictly follow the project's native file and URL conventions:

| Route Path | File Target | Purpose & State |
| :--- | :--- | :--- |
| `/focusbuddy` | `focusbuddy/index.html` (or `focusbuddy.html`) | **Active (Stage 1)**: Welcome Hub, core pillars, component showcase, roadmap. |
| `/focusbuddy/study` | `focusbuddy/study.html` | **Planned (Stage 2)**: Bite-sized study workspace, interval pacing, sensory breaks. |
| `/focusbuddy/games` | `focusbuddy/games.html` | **Planned (Stage 4)**: Gamified executive function skill-mastery challenges. |
| `/focusbuddy/history` | `focusbuddy/history.html` | **Planned (Stage 5)**: Milestone journal, calm session records, streak-free wins. |
| `/focusbuddy/settings`| `focusbuddy/settings.html` | **Active (Stage 1)**: Sensory preferences, theme toggle, OpenDyslexic typography. |

Every FocusBuddy view provides:
- **"Back to MAPLE"**: Direct one-click return to the MAPLE portal (`../index.html`).
- **Module Branding**: Lavender brain icon with title and tagline.
- **Top Accessibility Controls**: Live Playful vs Calm Mode switcher, OpenDyslexic font toggle, and user profile hydration.
- **Predictable Sub-Navigation Tabs**: Uniform across all 5 child routes.

---

### 3. Normal Theme Design System

FocusBuddy introduces a refined, high-contrast Claymorphism visual identity scoped under `.focusbuddy-scope` to prevent CSS bleed into existing MAPLE modules.

#### Palette Tokens
- **Lavender (Primary Accent):** `#B8A2FF` (Dark: `#8E6FEB`, Light: `#F4F0FF`, Shadow: `rgba(142, 111, 235, 0.35)`)
- **Mint Green (Success & Energy):** `#58CC76` (Dark: `#3DAF5B`, Light: `#EBFBF0`, Shadow: `rgba(61, 175, 91, 0.35)`)
- **Sky Blue (Focus & Calm):** `#75C8F7` (Dark: `#4AAFE6`, Light: `#EFF8FF`, Shadow: `rgba(74, 175, 230, 0.35)`)
- **Warm Yellow (Celebration):** `#FFD76A` (Dark: `#D9A620`, Light: `#FFF9E6`, Shadow: `rgba(217, 166, 32, 0.35)`)
- **Background:** `#FFFDF7`
- **Surface:** `#FFFFFF`
- **Primary Text:** `#25324A` (Contrast on `#FFFDF7`: 11.2:1 — WCAG AAA)
- **Secondary Text:** `#586B88`
- **Muted Text:** `#8E9DB5`
- **Border Card:** `#E8EEF5`

#### Accessible Interactive & Text Colors
Pastel accents are paired with high-contrast foreground shades to guarantee WCAG 2.2 AA (minimum 4.5:1) and AAA (minimum 7:1) compliance:
- Lavender Text/Interactive: `#5534B5` (Contrast on `#FFFDF7`: 7.4:1 — **WCAG AAA**)
- Mint Green Text: `#1A7436` (Contrast on `#FFFDF7`: 5.2:1 — **WCAG AA**)
- Sky Blue Text: `#156296` (Contrast on `#FFFDF7`: 5.3:1 — **WCAG AA**)
- Warm Yellow Text: `#7F5A00` (Contrast on `#FFFDF7`: 5.1:1 — **WCAG AA**)

#### Claymorphism Physicality
- **Puffy Rounded Cards:** `border-radius: 28px`, layered soft drop shadows (`0 10px 24px -4px rgba(37, 50, 74, 0.08)`), and top-left inner bevel highlights (`inset 0 3px 3px rgba(255, 255, 255, 0.95)`).
- **Tactile 3D Buttons:** Solid 4px bottom offset (`--fb-btn-lift: 4px`), pressed active state (`transform: translateY(3px)` with reduced shadow), explicit `:hover`, `:focus-visible`, and `:disabled` states.
- **Calm Mode:** When `[data-theme-mode="calm"]` or `theme-calm` is set, heavy drop shadows and 3D bevels are flattened to reduce visual fatigue.
- **Dark Mode:** Supports `.dark-mode` and `[data-theme="dark"]` with deep navy background (`#121826`) and luminous accents.

---

### 4. Game Theme Rule & Visual Reference

The future FocusBuddy educational games (Stage 4) will employ a distinct, dedicated visual treatment inspired by modern gamified skill-mastery experiences:

- **Reference Concept:** [Behance Gamified Learning App UI Skill Mastery Experience](https://www.behance.net/gallery/247273693/Gamified-Learning-App-UI-Skill-Mastery-Experience)
- **Visual Distinction from Normal Pages:**
  - Dimensional, illustrated game cards with layered terrain or topic levels.
  - Saturated quest pathway connecting progressive challenges.
  - Interactive skill-nodes with tactile milestone stars.
  - Original illustrative characters that celebrate progress without mocking hesitation.
  - Visual unlock ceremonies with confetti and soft chimes.
- **Crucial Rule:** No copying of proprietary third-party artwork, trademarked assets, or exact layouts. All game mechanics must follow non-punitive, ADHD-safe progression (no ticking countdown clocks or penalty heart reductions).

---

### 5. Accessibility Rules (WCAG 2.2 AA & Beyond)

1. **Non-Clinical Framing:** Universal accommodation principles apply. The platform never asks for medical documentation, diagnostic forms, or clinical labels.
2. **Keyboard Operability:** Every interactive element is reachable and operable via keyboard alone (`Tab`, `Shift+Tab`, `Enter`, `Space`, `Esc`).
3. **Focus Visibility:** Custom 3px visible focus indicator (`outline: 3px solid #5534B5; outline-offset: 3px;`) across all focusable elements.
4. **Contrast Compliance:** All text elements exceed WCAG AA (4.5:1 for normal text, 3:1 for large headings) and key labels achieve AAA (7:1).
5. **Reduced Motion:** Fully honors `prefers-reduced-motion: reduce` by zeroing out transitions and disabling animated transforms.
6. **Screen Reader Live Announcements:** Includes `#fbA11yAnnouncer` with `aria-live="polite"` and `role="status"` for dynamic mode and navigation changes.
7. **Consistent Layout:** Persistent top header, predictable breadcrumbs, and standardized navigation tabs.

---

### 6. Upcoming Features Roadmap (Stages 2 to 8)

- **Stage 2: Bite-Sized Focus Timer & Pacing Workspace**  
  Gentle interval study sessions with sensory breathers, tactile play/pause, zero countdown anxiety.
- **Stage 3: Step Breakdown Assistant**  
  Deconstructing dense homework assignments and multi-step study goals into 3-5 minute micro-actions.
- **Stage 4: Focus & Executive Function Skill Games**  
  Interactive challenge quests based on dimensional game cards, memory sorting, and dopamine-friendly reward loops.
- **Stage 5: Calm History & Consistency Journal**  
  Effort-based victory logs, milestone reflections, and streak-free progress indicators.
- **Stage 6: Sensory Soundscape & Audio Cues**  
  Binaural beats, ambient nature audio, soft synthesized sound effects for micro-accomplishments.
- **Stage 7: Adaptive Rest & Fatigue Detection**  
  Gentle screen breaks and posture check-ins synced with MAPLE PostureGuard.
- **Stage 8: Comprehensive End-to-End Polish & Verification**  
  Full accessibility review, performance profiling, and cross-browser regression testing.

---

### 7. Implementation Status (Stages 1–9 Complete)

| Requirement | Implementation Detail | Status |
| :--- | :--- | :--- |
| **Homepage Integration** | Added ADHD FocusBuddy card directly beside Dyslexia Mode in `index.html` with soft purple accent, brain icon, and "Start Focusing" CTA. | ✅ Complete |
| **Preserve Dyslexia Mode** | Existing Dyslexia Mode card remains 100% functional, linking directly to `dyslexia-dashboard.html`. | ✅ Complete |
| **FocusBuddy Design Tokens** | Defined scoped CSS variables in `focusbuddy/focusbuddy.css` with required lavender, mint, blue, yellow, and accessible contrast shades. | ✅ Complete |
| **Reusable Components** | Created `focusbuddy/focusbuddy-components.js` exporting `Card`, `Button`, `Progress`, `Header`, `Navigation`, `EmptyState`, and `Dialog`. | ✅ Complete |
| **Routing System** | Prepared `/focusbuddy`, `/focusbuddy/study`, `/focusbuddy/games`, `/focusbuddy/history`, and `/focusbuddy/settings` with Node server routing. | ✅ Complete |
| **Welcome Section & Companion** | Authored welcoming heading, description, and original soft 3D clay star-sprout companion "Sprout". | ✅ Complete |
| **4 Main Action Cards** | Implemented Start Focus, Break Down My Task, Play & Learn, and My Progress cards. | ✅ Complete |
| **Your Next Little Step** | Dynamic card identifying the next incomplete micro-step with "Start This Step", "Mark Complete", and "View Full Plan" controls. | ✅ Complete |
| **Functional Study Planner** | Full task CRUD, subject tags, priority levels, due dates, accessible reordering (up/down), and subtask creation/editing. | ✅ Complete |
| **Subtask Chunking** | Manual subtask creation, reordering, check-off, and auto-completion sync with parent task. | ✅ Complete |
| **Real Progress Indicators** | Real tasks completed, subtasks completed, and activities completed today without fabricated data. | ✅ Complete |
| **Scoped Persistence** | `FocusBuddyStorage` layer persisting tasks and subtasks to `maple_focusbuddy_tasks` with stable unique IDs. | ✅ Complete |
| **BrainBoost 6 Creative Games** | FocusMatch (memory matrix), TaskSorter (prioritization coach), ConceptChain (semantic radar), ImpulseInhibit (Go/No-Go reflex), HyperfocusMaze (spatial pathfinder), and DopamineRhythm (audio-visual beat synchronizer) with real XP, levels, and Web Audio chimes. | ✅ Complete |
| **Direct Onboarding Entry Flow** | Root `/` serves `onboarding.html` as the default entry point. Finishing or skipping onboarding routes directly to `focusbuddy/index.html`, bypassing the legacy homepage. | ✅ Complete |
| **Duolingo-Style Leveling Pathway** | Interactive skill tree with 6 progressive learning nodes and an unlockable milestone reward chest celebrating focus persistence. | ✅ Complete |
| **Theme & Color Customization** | Scoped Dark vs Light Mode switcher, Playful 3D vs Calm Flat mode, Font style switcher (Nunito, OpenDyslexic, Lexend), and 5 sensory accent color swatches. | ✅ Complete |
| **Interactive Mascot & System Playground** | ADDI companion with live emotion triggers (Cheer, Think, Hug), live typography preview, and sensory customization controls. | ✅ Complete |
| **FocusBuddy AI Assistant** | Floating contextual assistant with 6 subject-matter decomposition heuristics, 4 ADHD stuck-busters, and 1-click plan export. | ✅ Complete |
| **Focus Study Studio** | Gentle interval pacing (5m, 10m, 15m, 25m), Web Audio ambient sound synthesizer (Rain, Brown Noise, 40Hz Gamma), sensory breathers, and distraction scratchpad. | ✅ Complete |
| **Milestones & Session History** | Chronological log of study intervals and gaming challenges persisted to `maple_focusbuddy_history` without fabricated records. | ✅ Complete |
| **Smart Learning Resume** | Academic accommodations, cognitive strengths profile, verified activity evidence, and dedicated `@media print` layout. | ✅ Complete |
| **PostureGuard Removal** | PostureGuard cleanly hidden/removed from ADHD student flows ensuring zero intrusive distraction. | ✅ Complete |
| **End-to-End User Journey** | Homepage → Onboarding → Dashboard → Task Breakdown → Focus Mode → Learning Mission → Educational Game → Progress. | ✅ Complete |
