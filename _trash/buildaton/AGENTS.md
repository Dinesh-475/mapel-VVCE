# AGENTS.MD — Development & Collaboration Guidelines
## ADAPT: Learning Without Barriers (BUILDATHON 2.0 2K26)

### 1. Fundamental Principles
1. **Never break working features**: Preserve all existing JavaScript logic, routes, local storage profile persistence, AI models (OCR, Tesseract, ML5, adaptive algorithms), and audio synthesis engines.
2. **Execute in strict stage order**: Only work on the stage requested by the user. Do not implement future stages in advance.
3. **Accessibility is paramount**: Every visual change must meet or exceed WCAG 2.2 AA. Always provide keyboard access, ARIA semantics, visible focus rings, and high-contrast fallbacks.
4. **Original identity**: ADAPT has its own original brand identity. Never copy proprietary logos, trademarked mascots, or exact clone layouts. ADDI is an original friendly clay star-sprout character.

---

### 2. Styling Rules
- Use CSS variables declared in `clay-design-system.css`.
- Do NOT use hardcoded colors or arbitrary random shadows.
- Ensure all interactive buttons have explicit `:hover`, `:active` (pressed down), `:focus-visible`, and `:disabled` states.
- Respect `prefers-reduced-motion: reduce` by disabling non-essential transitions and animations.
- Maintain both **Playful Mode** and **Calm Mode** support in every component.

---

### 3. File & Route Preservation Matrix
- `index.html`: Landing & All-in-One Experience
- `dyslexia-dashboard.html`: Gamified Learner Dashboard
- `reading-assistant.html`: Reading Support Studio
- `phonics-learning.html`: Phonics & Audio Engine
- `mind-mapping.html`: Visual Diagrams & Node Studio
- `adaptive-assessment.html`: Adaptive Quiz & Diagnostic Engine
- `adaptive-engine.js`: Dynamic Question Generation & Behavior Tracker
- `global-profile.js`: User state persistence & synchronization
- `style.css`: Base layout and backwards-compatible definitions
- `clay-design-system.css`: Core 3D Claymorphism tokens and components
- `design-system.html`: Live verification and testing showcase

---

### 4. Stage A Quality Gate
Before concluding Stage A:
1. All design tokens (palette, typography, shadows, borders) must be declared and active.
2. All 11 core Clay components must be authored and functional.
3. ADDI mascot vector engine must be available.
4. Playful vs Calm mode toggle must work seamlessly.
5. Verification page (`design-system.html`) must load and render without console errors.
