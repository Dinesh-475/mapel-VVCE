'use strict';
module.exports = {
  id: 'screening',
  name: 'Screening',
  icon: 'ph ph-sparkle',
  enabled: true,
  order: 20,
  dependencies: [],
  routes: [
    { path: '/screen', page: 'pages/screen.html', baseHref: '/@features/screening/pages/', legacyPaths: ['/screening'] },
    { path: '/screen/comfort', page: 'pages/comfort.html', baseHref: '/@features/screening/pages/' },
    { path: '/screen/test/:key', page: 'pages/test.html', baseHref: '/@features/screening/pages/' },
    { path: '/screen/result', page: 'pages/result.html', baseHref: '/@features/screening/pages/' },
    { path: '/login', page: 'pages/login.html', baseHref: '/@features/screening/pages/', legacyPaths: ['/login.html'] },
    { path: '/signup', page: 'pages/signup.html', baseHref: '/@features/screening/pages/' },
    { path: '/consent', page: 'pages/consent.html', baseHref: '/@features/screening/pages/' },
    { path: '/tasks', page: 'pages/tasks.html', baseHref: '/@features/screening/pages/', legacyPaths: ['/my-tasks'] },
  ],
  apiRouter: 'api/routes.js',
  dbMigrations: './db/migrations',
};
