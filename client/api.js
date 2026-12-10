export class ApiError extends Error {
  constructor(status, data) {
    super(data?.message || 'The request could not be completed.');
    this.status = status;
    this.fields = data?.fields || {};
  }
}

export async function api(path, { method = 'GET', body, signal } = {}) {
  const response = await fetch(`/api${path}`, {
    method,
    signal,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 204) return;
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new ApiError(response.status, data);
  return data;
}
