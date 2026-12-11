# ADAPT — Learning Without Barriers
## Technical & Design Specification (BUILDATHON 2.0 2K26)

### 1. Vision & Overview
**ADAPT** is an inclusive, AI-powered educational web platform designed to eliminate learning barriers for neurodivergent learners, students with dyslexia, ADHD, sensory sensitivities, and varied cognitive learning styles. 

Instead of looking like a sterile SaaS product or a medical portal, ADAPT embraces a **playful, Duolingo-inspired 3D Claymorphism** aesthetic. It feels like an inviting, world-class educational game that encourages curiosity, celebrates every milestone, and adapts in real-time to each learner's unique strengths.

---

### 2. Core Pillars

1. **Claymorphism Aesthetic**: Soft puffy surfaces, gentle highlights, layered depth, friendly rounded radii, and chunky tactile 3D buttons.
2. **Duolingo-Inspired Gamified UX**: Bite-sized interactive lessons, a visual learning path, meaningful milestone badges, celebration feedback, and emotional safety.
3. **ADDI — The Original Learning Buddy**: An original, friendly, soft 3D clay mascot that guides, encourages, and cheers for the learner without distraction.
4. **Dual Presentation Modes**:
   - **Playful Mode**: Full vibrant claymorphism, rich 3D depths, gentle microinteractions, and tactile animations.
   - **Calm Mode**: Streamlined interface with reduced decoration, minimal shadows, subdued sensory stimuli, high contrast, and reduced motion.
5. **Universal Accessibility (WCAG 2.2 AA Target)**:
   - Full keyboard navigation and visible focus rings.
   - Semantic HTML and screen-reader announcements.
   - OpenDyslexic & Nunito typography toggle.
   - Zero penalties for assistive tool usage and no forced timer anxiety.
   - Respects `prefers-reduced-motion`.

---

### 3. Design System Tokens

```css
:root {
  /* Playful Clay Palette */
  --clay-primary-green: #58CC76;
  --clay-primary-green-dark: #3DAF5B;
  --clay-primary-green-shadow: rgba(61, 175, 91, 0.35);

  --clay-secondary-blue: #75C8F7;
  --clay-secondary-blue-dark: #4AAFE6;
  --clay-secondary-blue-shadow: rgba(74, 175, 230, 0.35);

  --clay-purple: #B8A2FF;
  --clay-purple-dark: #8E6FEB;
  --clay-purple-shadow: rgba(142, 111, 235, 0.35);

  --clay-warm-yellow: #FFD76A;
  --clay-warm-yellow-dark: #D9A620;
  --clay-warm-yellow-shadow: rgba(217, 166, 32, 0.35);

  --clay-soft-pink: #FFB8CA;
  --clay-soft-pink-dark: #E07D97;
  --clay-soft-pink-shadow: rgba(224, 125, 151, 0.35);

  --clay-bg: #FFFDF7;
  --clay-surface: #FFFFFF;
  --clay-text-primary: #25324A;
  --clay-text-secondary: #586B88;
  --clay-text-muted: #8E9DB5;
  --clay-border: #E8EEF5;

  /* Typography */
  --clay-font-heading: 'Nunito', 'Segoe UI', system-ui, sans-serif;
  --clay-font-body: 'Nunito', 'Segoe UI', system-ui, sans-serif;
  --clay-font-dyslexic: 'OpenDyslexic', 'Lexend', sans-serif;

  /* Radii */
  --clay-radius-sm: 14px;
  --clay-radius-md: 20px;
  --clay-radius-lg: 28px;
  --clay-radius-xl: 36px;
  --clay-radius-pill: 9999px;

  /* Clay Depths */
  --clay-shadow-card: 0 10px 24px -4px rgba(37, 50, 74, 0.08), 
                      0 4px 8px -2px rgba(37, 50, 74, 0.04),
                      inset 0 3px 3px rgba(255, 255, 255, 0.9),
                      inset 0 -3px 4px rgba(0, 0, 0, 0.04);
}
```

---

### 4. Component Inventory

| Component | Purpose & Accessibility Behavior |
| :--- | :--- |
| **ClayCard** | Soft rounded puffy card with tactile border and gentle highlights. |
| **ClayButton** | Chunky 3D interactive button with pressed down active state. |
| **ClayIconButton** | Tactile circular/square icon button with hover lift. |
| **ClayProgressBar** | Rounded progress track with 3D gradient fill and ARIA progress attributes. |
| **ClayBadge** | Soft pill badge with status icon, count, or milestone marker. |
| **ClayModal** | Puffy dialog with accessible backdrop, ESC key trap, and focus management. |
| **ClayTooltip** | Speech-bubble style accessible helper popup. |
| **ClayLessonCard** | Learning journey node (Completed, Active with pulse, Locked). |
| **ClaySelectionCard** | Interactive multi/single select card for onboarding & questions. |
| **ClayAchievementCard** | Milestone badge showcase with star count and XP. |
| **ClayMascotContainer** | Expressive container framing ADDI with speech bubble dialogue. |

---

### 5. Multi-Stage Development Roadmap

- **Stage A**: Global theme, fonts, colors, shadows, and clay components. *(Current)*
- **Stage B**: Landing page transformation.
- **Stage C**: Interactive onboarding redesign.
- **Stage D**: Gamified learner dashboard.
- **Stage E**: Learning Studio redesign.
- **Stage F**: Gamified quizzes and progress.
- **Stage G**: Mascot illustrations and microinteractions.
- **Stage H**: Accessibility audit and visual refinement.
