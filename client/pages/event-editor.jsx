import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { EventLifecycle } from '../components/event-lifecycle.jsx';
import { ErrorMessage, ResourceFeedback } from '../components/feedback.jsx';
import { QuestionEditor, TicketEditor } from '../components/registration-editor.jsx';
import { useResource } from '../use-resource.js';

const defaultPage = {
  heading: '', intro: '', highlights: [], color: '#1a584a', background: '#f7f7f2',
  font: 'sans', layout: 'editorial', banner: '', sections: [],
};

function localDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function questionDraft({ options, ...field }) {
  return { ...field, options, optionText: options.join('\n') };
}

function EventForm({ organization, initialEvent, registrationOptions }) {
  const [event, setEvent] = useState(initialEvent);
  const [tickets, setTickets] = useState(() => initialEvent?.tickets ?? [
    { id: crypto.randomUUID(), name: 'General admission', quantity: 50 },
  ]);
  const [questions, setQuestions] = useState(() => initialEvent?.fields.map(questionDraft) ?? []);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const navigate = useNavigate();
  const editingDisabled = busy || event?.status === 'cancelled';

  async function run(operation) {
    setBusy(true);
    setError(null);
    setNotice('');
    try {
      await operation();
    } catch (failure) {
      setError(failure);
    } finally {
      setBusy(false);
    }
  }

  function applySavedEvent(saved, message) {
    setEvent(saved);
    setTickets(saved.tickets);
    setQuestions(saved.fields.map(questionDraft));
    setDirty(false);
    setNotice(message);
  }

  function save(formEvent) {
    formEvent.preventDefault();
    const form = Object.fromEntries(new FormData(formEvent.currentTarget));
    const normalizeDate = (name) => {
      const previous = event?.[name];
      return previous && form[name] === localDateTime(previous) ? previous : new Date(form[name]).toISOString();
    };
    return run(async () => {
      const fields = questions.map(({ id, label, type, required, optionText, options = [] }) => {
        if (!registrationOptions.choiceTypes.includes(type)) return { id, label, type, required, options: [] };
        const choices = optionText === options.join('\n') ? options
          : optionText.split(/\r?\n/).map((option) => option.trim()).filter(Boolean);
        return { id, label, type, required, options: choices };
      });
      const saved = await api(event ? `/events/${event._id}` : '/events', {
        method: event ? 'PUT' : 'POST',
        body: {
          name: form.name, description: form.description, category: form.category,
          location: form.location, mode: form.mode, organizer: form.organizer, contact: form.contact,
          startsAt: normalizeDate('startsAt'), endsAt: normalizeDate('endsAt'),
          registrationStart: normalizeDate('registrationStart'), registrationEnd: normalizeDate('registrationEnd'),
          logo: event?.logo ?? organization.logo ?? '', banner: event?.banner ?? '',
          page: event?.page ?? defaultPage, fields,
          tickets: tickets.map(({ id, name, quantity }) => ({ id, name, quantity: Number(quantity) })),
          limit: Number(form.limit), revision: event?.revision,
        },
      });
      if (event) {
        applySavedEvent(saved, 'Changes saved.');
      } else {
        navigate(`/events/${saved._id}`, { replace: true });
      }
    });
  }

  function changeStatus(action, message) {
    return run(async () => {
      const saved = await api(`/events/${event._id}/status`, { method: 'PATCH', body: { action } });
      applySavedEvent(saved, message);
    });
  }

  return (
    <section>
      <Link className="back-link" to="/events">← Your events</Link>
      <div className="page-heading">
        <h1>{event?.status === 'cancelled' ? 'Cancelled event' : event ? 'Edit event' : 'Create event'}</h1>
        {event && (
          <div className="actions">
            <Link className="button secondary" to={`/events/${event._id}/participants`}>Participants</Link>
            {(event.status === 'published' || event.publiclyCancelled) &&
              <Link className="button" to={`/e/${event.slug}`}>View public event</Link>}
          </div>
        )}
      </div>
      <ErrorMessage error={error} />
      {notice && <p className="notice success" role="status">{notice}</p>}
      {event && <EventLifecycle event={event} busy={busy} dirty={dirty} onAction={changeStatus} />}
      <form key={event?.revision} className="panel editor" onSubmit={save} onChange={() => setDirty(true)}>
        <fieldset disabled={editingDisabled}>
          <legend>Event details</legend>
          <div className="form-grid">
            <label>Event name<input name="name" defaultValue={event?.name} maxLength={120} required /></label>
            <label>Category<input name="category" defaultValue={event?.category} maxLength={80} required /></label>
            <label className="full-width">Description<textarea name="description" defaultValue={event?.description} rows={4} maxLength={2500} required /></label>
            <label>Mode<select name="mode" defaultValue={event?.mode ?? 'offline'}><option value="offline">In person</option><option value="online">Online</option></select></label>
            <label>Venue or meeting URL<input name="location" defaultValue={event?.location} maxLength={500} required /></label>
            <label>Organizer<input name="organizer" defaultValue={event?.organizer ?? organization.name} maxLength={120} required /></label>
            <label>Contact<input name="contact" defaultValue={event?.contact ?? organization.email} maxLength={250} required /></label>
            <label>Event starts<input name="startsAt" type="datetime-local" defaultValue={localDateTime(event?.startsAt)} required /></label>
            <label>Event ends<input name="endsAt" type="datetime-local" defaultValue={localDateTime(event?.endsAt)} required /></label>
          </div>
        </fieldset>
        <fieldset disabled={editingDisabled}>
          <legend>Registration</legend>
          <div className="form-grid">
            <label>Registration opens<input name="registrationStart" type="datetime-local" defaultValue={localDateTime(event?.registrationStart)} required /></label>
            <label>Registration closes<input name="registrationEnd" type="datetime-local" defaultValue={localDateTime(event?.registrationEnd)} required /></label>
            <label>Overall capacity<input name="limit" type="number" defaultValue={event?.limit ?? 50} min={Math.max(event?.registrationCount ?? 0, 1)} max={1000000} required /></label>
          </div>
        </fieldset>
        <TicketEditor tickets={tickets} disabled={editingDisabled} maximum={registrationOptions.limits.ticketCategories}
          onChange={(value) => { setTickets(value); setDirty(true); }} />
        <QuestionEditor questions={questions} disabled={editingDisabled} options={registrationOptions}
          onChange={(value) => { setQuestions(value); setDirty(true); }} />
        {event?.status !== 'cancelled' && <button disabled={busy}>{busy ? 'Please wait…' : event ? 'Save changes' : 'Create draft'}</button>}
      </form>
    </section>
  );
}

export function NewEventPage({ organization }) {
  const options = useResource('/event-options');
  if (!options.data) return <ResourceFeedback resource={options} />;
  return <EventForm organization={organization} registrationOptions={options.data} />;
}

export function EditEventPage({ organization }) {
  const { id } = useParams();
  const resource = useResource(`/events/${id}`);
  const options = useResource('/event-options');
  if (!resource.data) return <ResourceFeedback resource={resource} />;
  if (!options.data) return <ResourceFeedback resource={options} />;
  return <EventForm key={id} organization={organization} initialEvent={resource.data} registrationOptions={options.data} />;
}
