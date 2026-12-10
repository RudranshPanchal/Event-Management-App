import mongoose from 'mongoose';
import { HttpError } from '../utils/http.js';

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof mongoose.Error.VersionError) {
    return res.status(409).json({ message: 'The event changed during this request. Please try again.' });
  }
  const status = error instanceof HttpError ? error.status :
    error.type === 'entity.too.large' ? 413 : error.type === 'entity.parse.failed' ? 400 : 500;
  if (status === 500) console.error(error);
  const message = status === 500 ? 'Something went wrong. Please try again.' :
    status === 413 ? 'This upload or request exceeds the size limit.' :
    error.type === 'entity.parse.failed' ? 'Send valid JSON.' : error.message;
  res.status(status).json({ message, fields: error.fields });
}
