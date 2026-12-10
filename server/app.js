import { existsSync } from 'node:fs';
import path from 'node:path';
import express from 'express';
import { uploadDir } from './config/paths.js';
import { errorHandler } from './middleware/error-handler.js';
import { authRoutes } from './routes/auth.routes.js';
import { eventRoutes } from './routes/event.routes.js';
import { mediaRoutes } from './routes/media.routes.js';
import { publicEventRoutes } from './routes/public-event.routes.js';
import { HttpError } from './utils/http.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY_HOPS) app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS));
  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'same-origin');
    res.set('X-Frame-Options', 'DENY');
    next();
  });
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const origin = req.get('origin');
    const allowedOrigin = process.env.PUBLIC_ORIGIN || `${req.protocol}://${req.get('host')}`;
    if (origin && !['GET', 'HEAD', 'OPTIONS'].includes(req.method) && origin !== allowedOrigin &&
        origin !== `${req.protocol}://${req.get('host')}`) {
      throw new HttpError(403, 'This request origin is not allowed.');
    }
    next();
  }, express.json({ limit: '350kb' }));
  app.use('/uploads', express.static(uploadDir, { dotfiles: 'deny', index: false, maxAge: '1d' }));
  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRoutes);
  app.use('/api/uploads', mediaRoutes);
  app.use('/api/public/events', publicEventRoutes);
  app.use('/api', eventRoutes);
  app.use('/api', (req, res) => res.status(404).json({ message: 'Endpoint not found.' }));

  const build = path.resolve('dist');
  if (existsSync(path.join(build, 'index.html'))) {
    app.use(express.static(build));
    app.get('/{*path}', (req, res) => res.sendFile(path.join(build, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
