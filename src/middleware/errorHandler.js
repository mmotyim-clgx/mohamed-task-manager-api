'use strict';

const { ZodError } = require('zod');

class NotFoundError extends Error {
  constructor(message = 'Resource not found') {
    super(message);
    this.name = 'NotFoundError';
    this.statusCode = 404;
  }
}

function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation failed',
      details: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }

  if (err instanceof NotFoundError || err.statusCode === 404) {
    return res.status(404).json({ error: err.message });
  }

  console.error(err);
  return res.status(err.statusCode || 500).json({
    error: err.message || 'Internal Server Error',
  });
}

module.exports = { errorHandler, NotFoundError };
