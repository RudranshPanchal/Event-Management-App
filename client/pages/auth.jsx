import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { ErrorMessage } from '../components/feedback.jsx';

export function AuthPage({ signup = false, organization, onSignIn }) {
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  if (organization) return <Navigate to="/events" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    const body = Object.fromEntries(new FormData(event.currentTarget));
    try {
      onSignIn(await api(signup ? '/auth/signup' : '/auth/login', { method: 'POST', body }));
      navigate('/events', { replace: true });
    } catch (failure) {
      setError(failure);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel auth-panel">
      <h1>{signup ? 'Create an organizer account' : 'Sign in'}</h1>
      <form onSubmit={handleSubmit}>
        {signup && <label>Organization name<input name="name" autoComplete="organization" maxLength={100} required /></label>}
        <label>Email<input name="email" type="email" autoComplete={signup ? 'email' : 'username'} required /></label>
        {signup && <label>Phone<input name="phone" type="tel" autoComplete="tel" maxLength={25} required /></label>}
        <label>Password<input name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'}
          minLength={signup ? 8 : undefined} maxLength={128} required /></label>
        <ErrorMessage error={error} />
        <button disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}</button>
      </form>
      <p className="auth-switch"><Link to={signup ? '/login' : '/signup'}>{signup ? 'Sign in to an existing account' : 'Create an organizer account'}</Link></p>
    </section>
  );
}
