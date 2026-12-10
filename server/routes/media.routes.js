import express from 'express';
import { uploadImage } from '../controllers/media.controller.js';
import { rateLimit } from '../middleware/rate-limit.js';
import { requireOrganization } from '../middleware/session.js';

export const mediaRoutes = express.Router();

mediaRoutes.post('/', rateLimit(60, 15 * 60 * 1000), requireOrganization,
  express.raw({ type: 'image/*', limit: '2mb' }), uploadImage);
