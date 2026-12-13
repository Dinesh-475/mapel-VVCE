# Shared DyslexiaAide navigation

- `sidebar.js` renders the same desktop and mobile navigation on every feature page, selects the active route, loads profile details, and syncs Dyslexia Mode from local storage.
- `sidebar.css` defines the common visual layout, responsive breakpoints, active links, and reduced-motion behavior.

Feature pages load these files from `../shared/`. Update this implementation once for sidebar changes so the Home and feature screens stay aligned.
