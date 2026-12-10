export function ErrorMessage({ error }) {
  if (!error) return null;
  const fields = [...new Set(Object.values(error.fields || {}))].filter((message) => message !== error.message);
  return (
    <div className="notice error" role="alert">
      <p>{error.message}</p>
      {fields.length > 0 && <ul>{fields.map((message) => <li key={message}>{message}</li>)}</ul>}
    </div>
  );
}

export function ResourceFeedback({ resource }) {
  if (resource.loading) return <p role="status">Loading…</p>;
  return <ErrorMessage error={resource.error} />;
}
