import { useState } from 'react';
import { Link } from 'react-router-dom';
import { registerHr } from '../../services/authService';

const COMPANY_TYPES = [
  'Private Limited',
  'Public Limited',
  'LLP',
  'Partnership',
  'Proprietorship',
  'Other',
];

const CIN_REQUIRED_TYPES = new Set(['Private Limited', 'Public Limited']);
const CIN_REGEX = /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/;

export default function HRRegistrationForm() {
  const [companyName, setCompanyName] = useState('');
  const [companyType, setCompanyType] = useState('Private Limited');
  const [cinNumber, setCinNumber] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [hrName, setHrName] = useState('');
  const [hrEmail, setHrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submittedToken, setSubmittedToken] = useState('');

  const isCinRequired = CIN_REQUIRED_TYPES.has(companyType);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const normalizedCin = cinNumber.trim().toUpperCase();
    if (
      !companyName.trim() ||
      !companyType ||
      !companyAddress.trim() ||
      !hrName.trim() ||
      !hrEmail.trim() ||
      !password
    ) {
      setError('Please fill in all required company and HR fields.');
      return;
    }

    if (isCinRequired && !normalizedCin) {
      setError('CIN Number is required for Private Limited and Public Limited companies.');
      return;
    }

    if (normalizedCin && !CIN_REGEX.test(normalizedCin)) {
      setError('Invalid CIN format (expected 21-character MCA CIN, e.g. U12345KA2020PTC123456).');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await registerHr({
        company_name: companyName.trim(),
        company_type: companyType,
        cin_number: normalizedCin || null,
        company_address: companyAddress.trim(),
        hr_name: hrName.trim(),
        hr_email: hrEmail.trim(),
        password,
      });
      setSubmittedToken(res.reference_token || '');
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          err.message ||
          'Unable to submit HR registration. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }

  if (submittedToken) {
    return (
      <div className="jt-success" role="status">
        <p className="font-semibold">
          Your HR registration has been submitted successfully. Your account is pending Admin verification. You will be able to log in after approval.
        </p>
        <p className="mt-2 text-xs">
          Save your reference token to check status:{' '}
          <code className="rounded bg-white px-1.5 py-0.5 font-mono font-semibold">
            {submittedToken}
          </code>
        </p>
        <p className="mt-2 text-xs">
          <Link
            to={`/registration-status?token=${encodeURIComponent(submittedToken)}`}
            className="font-semibold underline"
          >
            Check Registration Status
          </Link>
        </p>
      </div>
    );
  }

  return (
    <>
      {error && (
        <div className="jt-error" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="jt-form" noValidate>
        <div className="jt-form-grid">
          <div className="jt-field">
            <label htmlFor="hr-company-name">Company Name</label>
            <input
              id="hr-company-name"
              type="text"
              placeholder="Acme Technologies Pvt Ltd"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              required
            />
          </div>

          <div className="jt-field">
            <label htmlFor="hr-company-type">Company Type</label>
            <select
              id="hr-company-type"
              value={companyType}
              onChange={(e) => setCompanyType(e.target.value)}
            >
              {COMPANY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="jt-field">
          <label htmlFor="hr-cin">
            CIN Number {isCinRequired ? '(Required)' : '(Optional)'}
          </label>
          <input
            id="hr-cin"
            type="text"
            placeholder="U12345KA2020PTC123456"
            value={cinNumber}
            onChange={(e) => setCinNumber(e.target.value)}
            required={isCinRequired}
          />
          <small className="text-xs text-slate-500">
            {isCinRequired
              ? 'Format validation checks structure only and does not verify government registration.'
              : 'Optional for this company type. Format validation checks structure only.'}
          </small>
        </div>

        <div className="jt-field">
          <label htmlFor="hr-address">Company Address</label>
          <input
            id="hr-address"
            type="text"
            placeholder="Bengaluru, Karnataka"
            value={companyAddress}
            onChange={(e) => setCompanyAddress(e.target.value)}
            required
          />
        </div>

        <div className="jt-form-grid">
          <div className="jt-field">
            <label htmlFor="hr-name">HR Full Name</label>
            <input
              id="hr-name"
              type="text"
              placeholder="Priya Sharma"
              value={hrName}
              onChange={(e) => setHrName(e.target.value)}
              required
            />
          </div>

          <div className="jt-field">
            <label htmlFor="hr-email">HR Email Address</label>
            <input
              id="hr-email"
              type="email"
              placeholder="hr@company.com"
              value={hrEmail}
              onChange={(e) => setHrEmail(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="jt-form-grid">
          <div className="jt-field">
            <label htmlFor="hr-password">Password</label>
            <div className="jt-pass-wrap">
              <input
                id="hr-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="jt-pass-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <div className="jt-field">
            <label htmlFor="hr-confirm-password">Confirm Password</label>
            <input
              id="hr-confirm-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Confirm your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>
        </div>

        <button type="submit" className="jt-submit" disabled={loading}>
          {loading ? 'Submitting HR Registration...' : 'Submit HR Registration'}
        </button>
      </form>
    </>
  );
}
