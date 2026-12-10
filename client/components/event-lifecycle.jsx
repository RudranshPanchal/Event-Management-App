const actions = {
  publish: { label: 'Publish event', message: 'Event published.' },
  close: { label: 'Close registration', message: 'Registration closed.' },
  reopen: { label: 'Reopen registration', message: 'Manual closure lifted.' },
  unpublish: {
    label: 'Unpublish event',
    message: 'Event unpublished.',
    confirmation: 'Unpublish this event? The public page will be unavailable until you publish it again. Existing registrations will be kept.',
  },
  cancel: {
    label: 'Cancel event',
    message: 'Event cancelled.',
    confirmation: 'Cancel this event permanently? Registration will close. You can still view and export existing registrations.',
  },
};

export function EventLifecycle({ event, busy, dirty, onAction }) {
  const cancelled = event.status === 'cancelled';
  const published = event.status === 'published';
  const available = published
    ? [event.registrationClosed ? 'reopen' : 'close', 'unpublish', 'cancel']
    : ['publish', 'cancel'];

  function choose(action) {
    const { confirmation, message } = actions[action];
    if (confirmation && !window.confirm(confirmation)) return;
    onAction(action, message);
  }

  return (
    <section className="panel event-lifecycle" aria-labelledby="event-status">
      <h2 id="event-status">Event status</h2>
      <p className="status">{event.status}</p>
      {!cancelled && event.registrationClosed && <p>Registration is manually closed.</p>}
      {dirty && !cancelled && <p>Save changes before updating the event status.</p>}
      {!cancelled && (
        <div className="actions">
          {available.map((action) => (
            <button key={action} type="button"
              className={action === 'cancel' ? 'secondary danger' : action === 'unpublish' ? 'secondary' : undefined}
              disabled={busy || dirty} onClick={() => choose(action)}>{actions[action].label}</button>
          ))}
        </div>
      )}
    </section>
  );
}
