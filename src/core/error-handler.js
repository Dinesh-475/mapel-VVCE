'use strict';

function errorHandler(err, req, res, _next) {
  const status = err.status || 500;
  console.error(`[Maple Error] ${req.method} ${req.originalUrl}:`, err.message);
  if (req.path.startsWith('/api/')) {
    return res.status(status).json({ error: err.message || 'Internal server error' });
  }
  return res.status(status).send(`<h1>Error ${status}</h1><p>${err.message || 'Something went wrong.'}</p>`);
}

module.exports = { errorHandler };
