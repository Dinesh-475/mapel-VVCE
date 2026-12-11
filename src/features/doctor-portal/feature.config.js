'use strict';
module.exports = { id:'doctor-portal',name:'Doctor Portal',icon:'ph ph-stethoscope',enabled:true,order:30,dependencies:[],routes:[{path:'/doctor',page:'pages/index.html',baseHref:'/@features/doctor-portal/pages/'}],apiRouter:'api/routes.js',dbMigrations:'./db/migrations' };
