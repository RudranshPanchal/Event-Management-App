import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api.js';
import { ErrorMessage, ResourceFeedback } from '../components/feedback.jsx';
import { formatDate } from '../date.js';
import { useResource } from '../use-resource.js';

function CustomField({ field }) {
  const { id, type, label, options, required } = field;
  if (type === 'radio' || type === 'checkbox') {
    return (
      <fieldset className="choices">
        <legend>{label}{required && ' (required)'}</legend>
        {options.map((option) => (
          <label className="choice" key={option}>
            <input type={type} name={id} value={option} required={type === 'radio' && required} />{option}
          </label>
        ))}
      </fieldset>
    );
  }
  return (
    <label>{label}
      {type === 'textarea' ? <textarea name={id} required={required} maxLength={5000} /> : type === 'select' ? (
        <select name={id} required={required} defaultValue="">
          <option value="">Choose an option</option>
          {options.map((option) => <option key={option}>{option}</option>)}
        </select>
      ) : <input name={id} type={type === 'phone' ? 'tel' : type} step={type === 'number' ? 'any' : undefined} required={required} />}
    </label>
  );
}

function RegistrationForm({ event }) {
  const [error, setError] = useState(null);
  const [booking, setBooking] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(formEvent) {
    formEvent.preventDefault();
    const form = new FormData(formEvent.currentTarget);
    const answers = {};
    for (const field of event.fields) {
      const value = field.type === 'checkbox' ? form.getAll(field.id) : form.get(field.id);
      answers[field.id] = field.type === 'number' && value !== '' ? Number(value) : value;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await api(`/public/events/${encodeURIComponent(event.slug)}/registrations`, {
        method: 'POST',
        body: { name: form.get('name'), email: form.get('email'), phone: form.get('phone'), ticketId: form.get('ticketId'), answers },
      });
      setBooking(result);
    } catch (failure) {
      setError(failure);
    } finally {
      setBusy(false);
    }
  }

  if (booking) {
    return <div className="notice success" role="status">
      <h2>Registration confirmed</h2>
      <p>Ticket {booking.ticketName}</p>
      <p>Confirmation code <strong>{booking.code}</strong></p>
      {booking.emailStatus === 'sent' && <p>A confirmation email was sent.</p>}
    </div>;
  }
  if (!event.availability.open) return <p className="notice">{event.availability.message}</p>;
  return (
    <form onSubmit={submit}>
      <label>Full name<input name="name" autoComplete="name" maxLength={120} required /></label>
      <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
      <label>Phone (optional)<input name="phone" type="tel" autoComplete="tel" maxLength={25} /></label>
      <label>Ticket<select name="ticketId" defaultValue="" required>
        <option value="" disabled>Choose a ticket</option>
        {event.tickets.map((ticket) => (
          <option key={ticket.id} value={ticket.id} disabled={ticket.remaining === 0}>
            {ticket.name} · {ticket.remaining ? `${ticket.remaining} available` : 'Sold out'}
          </option>
        ))}
      </select></label>
      {event.fields.map((field) => <CustomField key={field.id} field={field} />)}
      <ErrorMessage error={error} />
      <button disabled={busy}>{busy ? 'Registering…' : 'Register'}</button>
    </form>
  );
}

export function PublicEventPage() {
  const { slug } = useParams();
  const resource = useResource(`/public/events/${encodeURIComponent(slug)}`);
  if (!resource.data) return <ResourceFeedback resource={resource} />;
  const event = resource.data;
  const banner = event.page?.banner || event.banner;
  return (
    <article className="public-event">
      <div className="public-details">
        {banner && <img className="event-banner" src={banner} alt="" />}
        <p className="status">{event.category}</p>
        <h1>{event.page?.heading || event.name}</h1>
        <p>{event.page?.intro || event.description}</p>
        <dl>
          <dt>Starts</dt><dd>{formatDate(event.startsAt)}</dd>
          <dt>Ends</dt><dd>{formatDate(event.endsAt)}</dd>
          <dt>{event.mode === 'online' ? 'Online' : 'Venue'}</dt><dd>{event.location}</dd>
          <dt>Organizer</dt><dd>{event.organizer}</dd>
          <dt>Contact</dt><dd>{event.contact}</dd>
        </dl>
      </div>
      <section className="panel registration-panel">
        <h2>Registration</h2>
        <RegistrationForm key={slug} event={event} />
      </section>
    </article>
  );
}
