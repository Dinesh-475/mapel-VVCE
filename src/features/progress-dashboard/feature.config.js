"use strict";

module.exports = {
  "id": "progress-dashboard",
  "name": "Progress Dashboard",
  "icon": "ph ph-chart-bar",
  "enabled": true,
  "order": 140,
  "routes": [
    {
      "path": "/progress",
      "page": "index.html",
      "baseHref": "/progress-dashboard/",
      "legacyPaths": [
        "/progress-dashboard/index.html",
        "/progress-dashboard/"
      ]
    }
  ],
  "navItem": null,
  "topBarToggle": null,
  "apiPrefix": null,
  "apiRouter": null,
  "dbMigrations": "./db/migrations",
  "requiredEnv": [],
  "dependencies": [],
  "staticMounts": [
    {
      "urlPath": "/progress-dashboard",
      "localDir": "."
    }
  ]
};
