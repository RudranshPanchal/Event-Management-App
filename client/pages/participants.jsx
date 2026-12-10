import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ResourceFeedback } from '../components/feedback.jsx';
import { formatDate } from '../date.js';
import { useResource } from '../use-resource.js';

export function ParticipantsPage() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const search = params.get('search') || '';
  const query = new URLSearchParams({ search, page: String(page) });
  const path = `/events/${id}/participants`;
  const resource = useResource(`${path}?${query}`);
  const { participants = [], total = 0, pageSize = 20 } = resource.data || {};

  function submit(event) {
    event.preventDefault();
    setParams({ search: new FormData(event.currentTarget).get('search').trim() });
  }

  return (
    <section>
      <Link className="back-link" to={`/events/${id}`}>← Event details</Link>
      <div className="page-heading">
        <h1>Participants</h1>
        <a className="button secondary" href={`/api${path}.csv?${new URLSearchParams({ search })}`}>Download CSV</a>
      </div>
      <form className="search-form" onSubmit={submit}>
        <label>Search participants<input name="search" key={search} defaultValue={search} maxLength={120} /></label>
        <button>Search</button>
      </form>
      <ResourceFeedback resource={resource} />
      {resource.data && (participants.length ? (
        <div className="panel table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Ticket</th><th>Registered</th></tr></thead>
            <tbody>{participants.map((entry) => (
              <tr key={entry._id}>
                <td>{entry.name}</td><td>{entry.email}</td><td>{entry.ticketName}</td><td>{formatDate(entry.createdAt)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : <p className="panel">No matching registrations.</p>)}
      {resource.data && (total > pageSize || page > 1) && (
        <div className="actions pagination">
          <button className="secondary" disabled={page === 1} onClick={() => setParams({ search, page: page - 1 })}>Previous</button>
          <span>Page {page}</span>
          <button className="secondary" disabled={page * pageSize >= total} onClick={() => setParams({ search, page: page + 1 })}>Next</button>
        </div>
      )}
    </section>
  );
}
