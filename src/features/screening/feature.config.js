'use strict';
module.exports = {
  id: 'screening', name: 'Reading Check-in', icon: 'ph ph-sparkle', enabled: true, order: 20, dependencies: [],
  routes: [
    { path: '/screen', page: 'pages/screen.html', baseHref: '/@features/screening/pages/', legacyPaths: ['/screening'] },
    { path: '/login', page: 'pages/login.html', baseHref: '/@features/screening/pages/', legacyPaths: ['/login.html'] },
    { path: '/signup', page: 'pages/signup.html', baseHref: '/@features/screening/pages/' },
    { path: '/consent', page: 'pages/consent.html', baseHref: '/@features/screening/pages/' },
    { path: '/tasks', page: 'pages/tasks.html', baseHref: '/@features/screening/pages/', legacyPaths: ['/my-tasks'] },
  ],
  apiRouter: 'api/routes.js', dbMigrations: './db/migrations',
};
