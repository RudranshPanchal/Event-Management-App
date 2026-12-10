import { Router } from 'express';
import {
  addEvent, deleteEvent, getDashboard, getEvent, getRegistrationOptions, listEvents, updateEvent, updateEventStatus,
} from '../controllers/event.controller.js';
import { exportParticipants, listParticipants } from '../controllers/participant.controller.js';
import { requireOrganization } from '../middleware/session.js';

export const eventRoutes = Router();

eventRoutes.use(['/dashboard', '/event-options', '/events'], requireOrganization);
eventRoutes.get('/dashboard', getDashboard);
eventRoutes.get('/event-options', getRegistrationOptions);
eventRoutes.get('/events', listEvents);
eventRoutes.post('/events', addEvent);
eventRoutes.get('/events/:id', getEvent);
eventRoutes.put('/events/:id', updateEvent);
eventRoutes.patch('/events/:id/status', updateEventStatus);
eventRoutes.delete('/events/:id', deleteEvent);
eventRoutes.get('/events/:id/participants', listParticipants);
eventRoutes.get('/events/:id/participants.csv', exportParticipants);
