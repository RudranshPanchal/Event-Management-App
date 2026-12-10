import { Link } from 'react-router-dom';
import { ResourceFeedback } from '../components/feedback.jsx';
import { formatDate } from '../date.js';
import { useResource } from '../use-resource.js';

export function EventsPage() {
  const events = useResource('/events');
  return (
    <section>
      <div className="page-heading">
        <h1>Your events</h1>
        <Link className="button" to="/events/new">Create event</Link>
      </div>
      <ResourceFeedback resource={events} />
      {events.data?.length === 0 && <p className="panel">Your events will appear here after you create one.</p>}
      <div className="card-list">
        {events.data?.map((event) => (
          <article className="panel event-card" key={event._id}>
            <p className="status">{event.status}</p>
            <h2><Link to={`/events/${event._id}`}>{event.name}</Link></h2>
            <p>{formatDate(event.startsAt)}</p>
            <Link to={`/events/${event._id}/participants`}>{event.registrationCount} of {event.limit} registered</Link>
          </article>
        ))}
      </div>
    </section>
  );
}
