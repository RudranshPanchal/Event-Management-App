import { Router } from 'express';
import { getPublicEvent, registerAttendee } from '../controllers/public-event.controller.js';
import { rateLimit } from '../middleware/rate-limit.js';

export const publicEventRoutes = Router();

publicEventRoutes.get('/:slug', getPublicEvent);
publicEventRoutes.post('/:slug/registrations', rateLimit(60, 15 * 60 * 1000), registerAttendee);
