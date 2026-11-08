import { env } from '../config/env.js';

export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Some values are invalid.',
      issues: Object.values(err.errors).map((item) => ({
        path: item.path,
        message: item.message,
      })),
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({ message: 'That identifier is not valid.' });
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    return res.status(409).json({ message: `That ${field} is already in use.` });
  }

  const status = err.status || 500;
  if (status >= 500) {
    console.error('[api]', err);
  }

  return res.status(status).json({
    message: err.message || 'Something went wrong on the server.',
    ...(env.nodeEnv !== 'production' && status >= 500 ? { stack: err.stack } : {}),
  });
}
