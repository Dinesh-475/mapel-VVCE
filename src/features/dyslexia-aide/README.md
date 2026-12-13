# DyslexiaAide

DyslexiaAide is split into one folder per learning mode. Each folder has an `index.html`; feature-specific JavaScript and CSS sit beside the page. This keeps related files together without changing how people navigate between features.

| Folder | Page | Feature-specific files |
| --- | --- | --- |
| `home/` | Home dashboard | `index.html` |
| `reading-assistant/` | Reading Assistant | `index.html`, `reading-assistant.js` |
| `visual-story/` | Visual Story Mode | `index.html` |
| `mind-mapping/` | Mind Mapping | `index.html`, `mind-mapping.js` |
| `phonics-learning/` | Phonics Learning | `index.html`, `phonics-learning.js` |
| `games/` | Learning Games | `index.html`; shared game systems are in `/games/` |
| `audio-learning/` | Audio Learning | `index.html`, `audio-learning.js`, `audio-learning.css` |
| `text-to-speech/` | Text to Speech | `index.html` |
| `writing-helper/` | Writing Helper | `index.html` |
| `settings/` | Accessibility and account settings | `index.html` |
| `shared/` | Sidebar and responsive navigation | `sidebar.js`, `sidebar.css` |
| `assets/` | Artwork used by these pages | Student illustration PNGs |

## Shared sidebar

Every DyslexiaAide page uses `shared/sidebar.js` and `shared/sidebar.css`. Keep the navigation order, active-page state, accessibility labels, mobile navigation, and Dyslexia Mode font synchronization in this shared component. Do not copy a separate sidebar into a page.

## Existing URLs

The dashboard and feature links use the canonical folder routes, such as `/read`. Root-level `.html` files remain as redirect aliases for bookmarks and older pages.

## Screening and support portals

The screening and support portals use the short routes `/screen`, `/doctor`, `/guardian`, `/login`, and `/tasks`. Run `npm run migrate` before first use. Bootstrap the first doctor account with `DOCTOR_EMAIL`, `DOCTOR_PASSWORD` (10 or more characters), optional `DOCTOR_NAME`, then run `node scripts/seed-doctor.js`. Doctors create one-time invite codes for students and guardians.
