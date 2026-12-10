import { Link } from 'react-router-dom';
import { ResourceFeedback } from '../components/feedback.jsx';
import { formatDate } from '../date.js';
import { useResource } from '../use-resource.js';

function UpcomingEvents({ events }) {
  return (
    <section className="panel dashboard-section" aria-labelledby="upcoming-events">
      <h2 id="upcoming-events">Upcoming events</h2>
      {events.length ? (
        <ul className="dashboard-list">
          {events.map((event) => (
            <li key={event._id}>
              <div className="dashboard-row-title">
                <h3><Link to={`/events/${event._id}`}>{event.name}</Link></h3>
                <span className="status">{event.status}</span>
              </div>
              <time dateTime={event.startsAt}>{formatDate(event.startsAt)}</time>
              <Link className="dashboard-detail" to={`/events/${event._id}/participants`}>
                {event.registrationCount} of {event.limit} registered
              </Link>
            </li>
          ))}
        </ul>
      ) : <p>No upcoming events.</p>}
      <Link to="/events">View all events</Link>
    </section>
  );
}

function RecentSignups({ registrations }) {
  return (
    <section className="panel dashboard-section" aria-labelledby="recent-signups">
      <h2 id="recent-signups">Recent signups</h2>
      {registrations.length ? (
        <ul className="dashboard-list">
          {registrations.map((entry) => (
            <li key={entry._id}>
              <h3>{entry.name}</h3>
              <p className="dashboard-detail">
                {entry.event && <><Link to={`/events/${entry.event._id}/participants`}>{entry.event.name}</Link> · </>}
                {entry.ticketName}
              </p>
              <time dateTime={entry.createdAt}>{formatDate(entry.createdAt)}</time>
            </li>
          ))}
        </ul>
      ) : <p>No registrations yet.</p>}
    </section>
  );
}

export function DashboardPage() {
  const resource = useResource('/dashboard');
  const dashboard = resource.data;

  return (
    <section>
      <div className="page-heading">
        <h1>Organizer dashboard</h1>
        <Link className="button" to="/events/new">Create event</Link>
      </div>
      <ResourceFeedback resource={resource} />
      {dashboard && (
        <>
          <dl className="dashboard-totals" aria-label="Event totals">
            <div className="panel"><dt>Registrations</dt><dd>{dashboard.totalRegistrations}</dd></div>
            <div className="panel"><dt>Active published events</dt><dd>{dashboard.activeEvents}</dd></div>
            <div className="panel"><dt>Total events</dt><dd>{dashboard.totalEvents}</dd></div>
          </dl>
          <div className="dashboard-columns">
            <UpcomingEvents events={dashboard.upcoming} />
            <RecentSignups registrations={dashboard.recent} />
          </div>
        </>
      )}
    </section>
  );
}
