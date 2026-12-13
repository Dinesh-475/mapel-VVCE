# Project guidance

- When the user types `/graphify`, use the `graphify` skill before other work.
- Keep app URLs short, clear, and memorable. Use concise canonical routes, update navigation to use them, and redirect existing URLs so bookmarks keep working.
- Before finishing app changes, check the build and internal links, and confirm the relevant pages, buttons, and actions still work. Avoid dead controls and broken links.
- DyslexiAide screening and support portals use concise canonical routes: `/screen`, `/doctor`, `/guardian`, `/login`, and `/tasks`; keep older URLs redirecting when routes change.
- Keep new portals as independent vanilla JS/Express feature folders; shared identity, relationships, tasks, accessibility, screening records, and activity data belong in numbered core migrations. Avoid cross-feature dependencies and new npm packages unless justified.
