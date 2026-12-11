'use strict';
module.exports = { id:'guardian-portal',name:'Guardian Portal',icon:'ph ph-heart',enabled:true,order:40,dependencies:[],routes:[{path:'/guardian',page:'pages/index.html',baseHref:'/@features/guardian-portal/pages/'}],apiRouter:'api/routes.js',dbMigrations:'./db/migrations' };
