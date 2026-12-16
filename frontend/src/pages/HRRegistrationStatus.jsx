import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { checkHrRegistrationStatus } from '../services/authService';
import './Register.css';

export default function HRRegistrationStatus() {
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function fetchStatus(targetToken) {
    const trimmed = targetToken.trim();
    if (!trimmed) {
      setError('Please enter your registration reference token.');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await checkHrRegistrationStatus(trimmed);
      setResult(data);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          'Unable to check registration status. Please verify your token.',
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const initialToken = searchParams.get('token')?.trim();
    if (!initialToken) return;

    let active = true;
    async function loadInitial() {
      try {
        const data = await checkHrRegistrationStatus(initialToken);
        if (active) setResult(data);
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.error ||
              'Unable to check registration status. Please verify your token.',
          );
        }
      }
    }
    loadInitial();
    return () => {
      active = false;
    };
  }, [searchParams]);

  function handleSubmit(event) {
    event.preventDefault();
    fetchStatus(token);
  }

  return (
    <main className="jt-page">
      <aside className="jt-hero">
        <header className="jt-brand">
          <span className="jt-brand-mark" aria-hidden="true">
            J
          </span>
          <span className="jt-brand-name">JobTrack</span>
        </header>

        <div className="jt-hero-body">
          <p className="jt-hero-title">
            Check your HR registration verification status.
          </p>
        </div>
      </aside>

      <section className="jt-form-side">
        <div className="jt-form-wrap">
          <div className="jt-intro">
            <h1>Registration Status</h1>
            <p>Enter your HR registration reference token.</p>
          </div>

          {error && (
            <div className="jt-error" role="alert">
              {error}
            </div>
          )}

          {result && (
            <div className="jt-success" role="status">
              {result.approval_status === 'PENDING' && (
                <p>Your registration is awaiting Admin verification.</p>
              )}
              {result.approval_status === 'APPROVED' && (
                <p>
                  Your account has been approved. You can now{' '}
                  <Link to="/login" className="font-semibold underline">
                    log in
                  </Link>
                  .
                </p>
              )}
              {result.approval_status === 'REJECTED' && (
                <div>
                  <p className="font-semibold text-red-700">
                    Your registration was rejected.
                  </p>
                  <p className="mt-1 text-sm text-red-700">
                    Reason: {result.rejection_reason || 'No reason provided.'}
                  </p>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="jt-form" noValidate>
            <div className="jt-field">
              <label htmlFor="ref-token">Reference Token</label>
              <input
                id="ref-token"
                type="text"
                placeholder="Paste your reference token"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="jt-submit" disabled={loading}>
              {loading ? 'Checking...' : 'Check Status'}
            </button>
          </form>

          <p className="jt-switch">
            Back to <Link to="/login">Sign in</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
