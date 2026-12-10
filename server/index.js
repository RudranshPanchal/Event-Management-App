import mongoose from 'mongoose';
import { createApp } from './app.js';
import { Event } from './models/event.model.js';
import { Organization } from './models/organization.model.js';
import { Registration } from './models/registration.model.js';

const port = Number(process.env.PORT || 4000);
const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27018/fieldnote?replicaSet=rs0';
if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32 ||
    process.env.SESSION_SECRET === 'replace-with-at-least-32-random-characters') {
  throw new Error('Set SESSION_SECRET to a random value of at least 32 characters in .env.');
}

const app = createApp();
await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 6000 });
await Promise.all([Organization.init(), Event.init(), Registration.init()]);
const server = app.listen(port, process.env.HOST || '127.0.0.1', () => console.log(`Fieldnote API listening on port ${port}`));
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  }));
}
