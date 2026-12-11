"use strict";

module.exports = {
  "id": "dyslexia-aide",
  "name": "Dyslexia Mode",
  "icon": "ph ph-book-open-text",
  "enabled": true,
  "order": 110,
  "routes": [
    {
      "path": "/home",
      "page": "home/index.html",
      "baseHref": "/features/dyslexia-aide/home/",
      "legacyPaths": [
        "/features/dyslexia-aide/home/",
        "/features/dyslexia-aide/home/index.html",
        "/dyslexia-dashboard.html"
      ]
    },
    {
      "path": "/read",
      "page": "reading-assistant/index.html",
      "baseHref": "/features/dyslexia-aide/reading-assistant/",
      "legacyPaths": [
        "/features/dyslexia-aide/reading-assistant/",
        "/features/dyslexia-aide/reading-assistant/index.html",
        "/reading-assistant.html"
      ]
    },
    {
      "path": "/story",
      "page": "visual-story/index.html",
      "baseHref": "/features/dyslexia-aide/visual-story/",
      "legacyPaths": [
        "/features/dyslexia-aide/visual-story/",
        "/features/dyslexia-aide/visual-story/index.html",
        "/visual-story.html"
      ]
    },
    {
      "path": "/mindmap",
      "page": "mind-mapping/index.html",
      "baseHref": "/features/dyslexia-aide/mind-mapping/",
      "legacyPaths": [
        "/features/dyslexia-aide/mind-mapping/",
        "/features/dyslexia-aide/mind-mapping/index.html",
        "/mind-mapping.html"
      ]
    },
    {
      "path": "/phonics",
      "page": "phonics-learning/index.html",
      "baseHref": "/features/dyslexia-aide/phonics-learning/",
      "legacyPaths": [
        "/features/dyslexia-aide/phonics-learning/",
        "/features/dyslexia-aide/phonics-learning/index.html",
        "/phonics-learning.html"
      ]
    },
    {
      "path": "/audio",
      "page": "audio-learning/index.html",
      "baseHref": "/features/dyslexia-aide/audio-learning/",
      "legacyPaths": [
        "/features/dyslexia-aide/audio-learning/",
        "/features/dyslexia-aide/audio-learning/index.html",
        "/audiobooks.html"
      ]
    },
    {
      "path": "/games",
      "page": "games/index.html",
      "baseHref": "/features/dyslexia-aide/games/",
      "legacyPaths": [
        "/features/dyslexia-aide/games/",
        "/features/dyslexia-aide/games/index.html",
        "/games.html"
      ]
    },
    {
      "path": "/speak",
      "page": "text-to-speech/index.html",
      "baseHref": "/features/dyslexia-aide/text-to-speech/",
      "legacyPaths": [
        "/features/dyslexia-aide/text-to-speech/",
        "/features/dyslexia-aide/text-to-speech/index.html",
        "/text-to-speech.html"
      ]
    },
    {
      "path": "/write",
      "page": "writing-helper/index.html",
      "baseHref": "/features/dyslexia-aide/writing-helper/",
      "legacyPaths": [
        "/features/dyslexia-aide/writing-helper/",
        "/features/dyslexia-aide/writing-helper/index.html",
        "/writing-helper.html"
      ]
    },
    {
      "path": "/settings",
      "page": "settings/index.html",
      "baseHref": "/features/dyslexia-aide/settings/",
      "legacyPaths": [
        "/features/dyslexia-aide/settings/",
        "/features/dyslexia-aide/settings/index.html",
        "/settings.html"
      ]
    },
    {
      "path": "/neuro",
      "page": "pages/neurolens.html",
      "baseHref": "/",
      "legacyPaths": [
        "/neurolens.html",
        "/neurolens"
      ]
    }
  ],
  "navItem": null,
  "topBarToggle": {
    "id": "dyslexiaModeLink",
    "label": "Dyslexia Mode",
    "path": "/home",
    "icon": "ph ph-book-open-text"
  },
  "apiPrefix": "/youtube",
  "apiRouter": "./api/routes.js",
  "dbMigrations": "./db/migrations",
  "requiredEnv": [
    "YOUTUBE_API_KEY"
  ],
  "dependencies": [],
  "staticMounts": [
    {
      "urlPath": "/features/dyslexia-aide",
      "localDir": "."
    },
    {
      "urlPath": "/games",
      "localDir": "games-worlds"
    },
    {
      "urlPath": "/script.js",
      "localDir": "shared/script.js"
    }
  ]
};
