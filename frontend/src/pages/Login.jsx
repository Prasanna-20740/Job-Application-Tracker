import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { loginUser } from '../services/authService';
import useAuth from '../hooks/useAuth';
import './Login.css';

/* One application's journey (sample data for the left panel) */
const JOURNEY = [
  { id: 'applied', title: 'Applied', detail: 'Resume sent to Zoho', state: 'done' },
  { id: 'screening', title: 'Screening', detail: 'HR call completed', state: 'done' },
  { id: 'interview', title: 'Interview', detail: 'Technical round on Friday', state: 'current' },
  { id: 'offer', title: 'Offer', detail: 'Waiting for the result', state: 'upcoming' },
];

function getDefaultDashboard(role) {
  if (role === 'ADMIN') return '/admin/dashboard';
  if (role === 'HR') return '/hr/dashboard';
  return '/dashboard';
}

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, isAuthenticated, isLoading, user } = useAuth();
  const navigate = useNavigate();

  if (isLoading) {
    return null;
  }

  if (isAuthenticated) {
    return <Navigate to={getDefaultDashboard(user?.role)} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError('');
    setLoading(true);

    try {
      const data = await loginUser(email, password);

      login(data);
      setPassword('');

      const role = data?.user?.role;
      if (role === 'ADMIN') {
        navigate('/admin/dashboard', { replace: true });
      } else if (role === 'HR') {
        navigate('/hr/dashboard', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          err.message ||
          'Unable to sign in. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="jt-page">
      {/* ---------- HERO: BRAND + APPLICATION JOURNEY ---------- */}
      <aside className="jt-hero">
        <header className="jt-brand">
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 'inherit', color: 'inherit', textDecoration: 'none' }}>
            <span className="jt-brand-mark" aria-hidden="true">
              J
            </span>
            <span className="jt-brand-name">JobTrack</span>
          </Link>
        </header>

        <div className="jt-hero-body">
          <p className="jt-hero-title">
            Follow every application from first click to offer.
          </p>

          <ol className="jt-journey" aria-hidden="true">
            {JOURNEY.map((step) => (
              <li
                key={step.id}
                className={`jt-step jt-step--${step.state}`}
              >
                <span className="jt-step-marker">
                  {step.state === 'done' ? '✓' : ''}
                </span>
                <span className="jt-step-text">
                  <strong>{step.title}</strong>
                  <small>{step.detail}</small>
                </span>
              </li>
            ))}
          </ol>

          <p className="jt-hero-note">Sample journey</p>
        </div>
      </aside>

      {/* ---------- FORM ---------- */}
      <section className="jt-form-side">
        <div className="jt-form-wrap">
          <div style={{ marginBottom: '1rem' }}>
            <Link to="/" className="jt-link" style={{ fontSize: '0.875rem', fontWeight: 500 }}>
              ← Back to Home
            </Link>
          </div>
          <div className="jt-intro">
            <h1>Sign in</h1>
            <p>Welcome back. Enter your details to continue.</p>
          </div>

          <form className="jt-form" onSubmit={handleSubmit}>
            <div className="jt-field">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'login-error' : undefined}
                required
              />
            </div>

            <div className="jt-field">
              <label htmlFor="password">Password</label>

              <div className="jt-password">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'login-error' : undefined}
                  required
                />

                <button
                  type="button"
                  className="jt-password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-pressed={showPassword}
                  aria-label={
                    showPassword ? 'Hide password' : 'Show password'
                  }
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {error && (
              <p id="login-error" className="jt-error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="jt-submit" disabled={loading}>
              {loading && <span className="jt-spinner" aria-hidden="true" />}
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          {/* Change "/register" to your actual sign-up route */}
          <p className="jt-switch">
            New to JobTrack? <Link to="/register">Create an account</Link>
          </p>
        </div>

        <footer className="jt-copyright">
          © {new Date().getFullYear()} JobTrack
        </footer>
      </section>
    </main>
  );
}