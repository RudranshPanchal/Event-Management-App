import { Router } from 'express';
import { getProfile, login, logout, signup } from '../controllers/auth.controller.js';
import { rateLimit } from '../middleware/rate-limit.js';
import { requireOrganization } from '../middleware/session.js';

export const authRoutes = Router();
const limit = rateLimit(25, 15 * 60 * 1000);

authRoutes.post('/signup', limit, signup);
authRoutes.post('/login', limit, login);
authRoutes.post('/logout', logout);
authRoutes.get('/me', requireOrganization, getProfile);
