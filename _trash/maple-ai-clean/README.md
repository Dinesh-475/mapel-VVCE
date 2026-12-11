# Maple AI Studio — Standalone Copy

This directory is a self-contained copy of Maple AI Studio. Run it from this folder with `npm install` followed by `npm start`, or use the supplied `launch.command` on macOS. The copy has its own `server.js`, `css/`, `js/`, `assets/`, and `features/`.

## Feature layout

DyslexiaAide pages are organized under `features/dyslexia-aide/`, one folder per page, with the shared sidebar in `features/dyslexia-aide/shared/`. The folder-level [DyslexiaAide guide](features/dyslexia-aide/README.md) lists every page and module. Existing root `.html` links remain as redirects.

Other modules remain in `adhd/`, `features/signbridge/`, `games/`, and `progress-dashboard/`. This copy can run independently; the project-root [README](../README.md) describes the primary Node app.
