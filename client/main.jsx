import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { api } from './api.js';
import { ErrorMessage } from './components/feedback.jsx';
import { AuthPage } from './pages/auth.jsx';
import { DashboardPage } from './pages/dashboard.jsx';
import { EditEventPage, NewEventPage } from './pages/event-editor.jsx';
import { EventsPage } from './pages/events.jsx';
import { ParticipantsPage } from './pages/participants.jsx';
import { PublicEventPage } from './pages/public-event.jsx';
import './styles.css';

function App() {
  const [session, setSession] = useState({ loading: true });
  const [logoutError, setLogoutError] = useState(null);
  const [signingOut, setSigningOut] = useState(false);
  const navigate = useNavigate();
  const { loading, organization, error } = session;

  useEffect(() => {
    const controller = new AbortController();
    api('/auth/me', { signal: controller.signal }).then(
      (profile) => setSession({ organization: profile }),
      (failure) => {
        if (!controller.signal.aborted) setSession(failure.status === 401 ? {} : { error: failure });
      },
    );
    return () => controller.abort();
  }, []);

  function organizerPage(page) {
    if (loading) return <p role="status">Loading…</p>;
    if (error) return <ErrorMessage error={error} />;
    return organization ? page : <Navigate to="/login" replace />;
  }

  async function logout() {
    setSigningOut(true);
    setLogoutError(null);
    try {
      await api('/auth/logout', { method: 'POST' });
      setSession({});
      navigate('/login');
    } catch (failure) {
      setLogoutError(failure);
    } finally {
      setSigningOut(false);
    }
  }

  const authProps = { organization, onSignIn: (profile) => setSession({ organization: profile }) };
  return (
    <>
      <header className="site-header">
        <div className="site-header-inner">
          <Link className="brand" to="/">Fieldnote Events</Link>
          {!loading && (
            <nav aria-label="Organizer">
              {organization ? (
                <>
                  <NavLink to="/dashboard">Dashboard</NavLink>
                  <NavLink to="/events">Your events</NavLink>
                  <button className="secondary" type="button" onClick={logout} disabled={signingOut}>Sign out</button>
                </>
              ) : <Link to="/login">Organizer sign in</Link>}
            </nav>
          )}
        </div>
      </header>
      <main>
        <ErrorMessage error={logoutError} />
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/login" element={loading ? <p role="status">Loading…</p> : <AuthPage key="login" {...authProps} />} />
          <Route path="/signup" element={loading ? <p role="status">Loading…</p> : <AuthPage key="signup" {...authProps} signup />} />
          <Route path="/dashboard" element={organizerPage(<DashboardPage />)} />
          <Route path="/events" element={organizerPage(<EventsPage />)} />
          <Route path="/events/new" element={organizerPage(<NewEventPage organization={organization} />)} />
          <Route path="/events/:id" element={organizerPage(<EditEventPage organization={organization} />)} />
          <Route path="/events/:id/participants" element={organizerPage(<ParticipantsPage />)} />
          <Route path="/e/:slug" element={<PublicEventPage />} />
          <Route path="*" element={<section><h1>Page unavailable</h1><Link to="/">Back to Fieldnote Events</Link></section>} />
        </Routes>
      </main>
    </>
  );
}

createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
