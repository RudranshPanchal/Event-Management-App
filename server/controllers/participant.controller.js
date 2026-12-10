import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { Registration } from '../models/registration.model.js';
import { findOwnedEvent } from '../services/event.service.js';
import { parse } from '../utils/http.js';
import { participantFilterSchema } from '../validators/participant.validator.js';

const day = 24 * 60 * 60 * 1000;

function participantFilter(event, filter) {
  const query = { event: event._id };
  if (filter.search) {
    const escapedSearch = filter.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const search = new RegExp(escapedSearch, 'i');
    query.$or = [{ name: search }, { email: search }, { phone: search }];
  }
  if (filter.ticket) query.ticketId = filter.ticket;
  if (filter.from || filter.to) {
    query.createdAt = {};
    if (filter.from) query.createdAt.$gte = new Date(filter.from);
    if (filter.to) query.createdAt.$lt = new Date(Date.parse(filter.to) + day);
  }
  return query;
}

export async function listParticipants(req, res) {
  const event = await findOwnedEvent(req.params.id, req.organization._id);
  const filter = parse(participantFilterSchema, req.query);
  const query = participantFilter(event, filter);
  const pageSize = 20;
  const [participants, total] = await Promise.all([
    Registration.find(query).sort({ createdAt: -1, _id: -1 }).skip((filter.page - 1) * pageSize).limit(pageSize),
    Registration.countDocuments(query),
  ]);
  res.json({ participants, total, pageSize });
}

function csvLine(cells) {
  return cells.map((value) => {
    let text = Array.isArray(value) ? value.join(' | ') : String(value ?? '');
    if (typeof value !== 'number' && /^[\s\uFEFF]*[=+\-@\t\r\n]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  }).join(',') + '\r\n';
}

export async function exportParticipants(req, res) {
  const event = await findOwnedEvent(req.params.id, req.organization._id);
  const query = participantFilter(event, parse(participantFilterSchema, req.query));
  const historicalLabels = await Registration.distinct('answers.label', query);
  const labels = [...new Set([...event.fields.map(({ label }) => label), ...historicalLabels])];
  async function* rows() {
    yield '\uFEFF' + csvLine(['Registration ID', 'Name', 'Email', 'Phone', 'Ticket', 'Registered at (UTC)', ...labels.map((label) => `Form: ${label}`)]);
    const cursor = Registration.find(query).sort({ createdAt: -1, _id: -1 }).lean().cursor();
    try {
      for await (const record of cursor) {
        const answers = new Map();
        for (const { label, value } of record.answers) {
          const values = answers.get(label) ?? [];
          answers.set(label, values.concat(value));
        }
        yield csvLine([record.code, record.name, record.email, record.phone, record.ticketName,
          record.createdAt.toISOString(), ...labels.map((label) => answers.get(label))]);
      }
    } finally {
      await cursor.close();
    }
  }
  res.type('text/csv').attachment(`${event.slug}-participants.csv`);
  await pipeline(Readable.from(rows()), res);
}
