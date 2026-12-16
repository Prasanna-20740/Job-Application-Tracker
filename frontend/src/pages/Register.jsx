import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import UserRegistrationForm from '../components/auth/UserRegistrationForm';
import HRRegistrationForm from '../components/auth/HRRegistrationForm';
import './Register.css';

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

export default function Register() {
  const [accountType, setAccountType] = useState('USER');
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return null;
  }

  if (isAuthenticated) {
    return <Navigate to={getDefaultDashboard(user?.role)} replace />;
  }

  return (
    <main className="jt-page">
      {/* ---------- HERO: BRAND + APPLICATION JOURNEY ---------- */}
      <aside className="jt-hero">
        <header className="jt-brand">
          <span className="jt-brand-mark" aria-hidden="true">
            J
          </span>
          <span className="jt-brand-name">JobTrack</span>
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
          <div className="jt-intro">
            <h1>Create Your JobTrack Account</h1>
            <p>Select your account type</p>
          </div>

          <div className="jt-role-cards" role="radiogroup" aria-label="Account type">
            <button
              type="button"
              onClick={() => setAccountType('USER')}
              className={`jt-role-card ${accountType === 'USER' ? 'jt-role-card--active' : ''}`}
              aria-pressed={accountType === 'USER'}
            >
              <strong>USER</strong>
              <span>Job Seeker</span>
            </button>

            <button
              type="button"
              onClick={() => setAccountType('HR')}
              className={`jt-role-card ${accountType === 'HR' ? 'jt-role-card--active' : ''}`}
              aria-pressed={accountType === 'HR'}
            >
              <strong>HR</strong>
              <span>Company Recruiter</span>
            </button>
          </div>

          {accountType === 'USER' ? <UserRegistrationForm /> : <HRRegistrationForm />}

          <p className="jt-switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
