'use strict';

const auth = require('./portal-auth');

function requireAuth(req, res, next) {
  const user = auth.requireUser(req, res);
  if (!user) return;
  req.user = user;
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      const user = auth.requireUser(req, res);
      if (!user) return;
      req.user = user;
    }
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'This account does not have access to this page.' });
    next();
  };
}

module.exports = { requireAuth, requireRole };
