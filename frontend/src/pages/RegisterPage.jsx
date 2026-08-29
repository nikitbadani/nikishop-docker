import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import ReCAPTCHA from 'react-google-recaptcha';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

const RECAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

const emptyForm = { f_name: '', l_name: '', username: '', password: '', confirm_password: '', email: '' };

export default function RegisterPage() {
  const { register } = useAuth();
  const [form, setForm] = useState(emptyForm);
  const [captchaToken, setCaptchaToken] = useState(null);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState(null); // set on success -> swaps to the "check your email" view

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (form.password !== form.confirm_password) {
      setError('Passwords do not match.');
      return;
    }
    if (!captchaToken) {
      setError('Please complete the captcha.');
      return;
    }

    setSubmitting(true);
    try {
      const { confirm_password, ...payload } = form;
      await register({ ...payload, captcha_token: captchaToken });
      setSubmittedEmail(form.email);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedEmail) {
    return (
      <div className="auth-page">
        <div className="auth-card auth-card--center">
          <MailCheck size={32} strokeWidth={1.75} className="auth-success-icon" />
          <h1>Check your email</h1>
          <p className="auth-subtitle">
            We sent a verification link to <strong>{submittedEmail}</strong>. Confirm it to activate your account, then sign in.
          </p>
          <Link to="/login" className="btn btn--primary">Go to sign in</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Create account</h1>
        <p className="auth-subtitle">Join Niki&apos;s Shop.</p>
        {error && <p className="auth-error">{error}</p>}
        <label className="field">
          <span>First name</span>
          <input name="f_name" value={form.f_name} onChange={handleChange} required />
        </label>
        <label className="field">
          <span>Last name</span>
          <input name="l_name" value={form.l_name} onChange={handleChange} required />
        </label>
        <label className="field">
          <span>Username (min 5 characters)</span>
          <input name="username" value={form.username} onChange={handleChange} autoComplete="username" required />
        </label>
        <label className="field">
          <span>Email</span>
          <input type="email" name="email" value={form.email} onChange={handleChange} required />
        </label>
        <label className="field">
          <span>Password (min 6 characters)</span>
          <input type="password" name="password" value={form.password} onChange={handleChange} autoComplete="new-password" required />
        </label>
        <label className="field">
          <span>Confirm password</span>
          <input type="password" name="confirm_password" value={form.confirm_password} onChange={handleChange} autoComplete="new-password" required />
        </label>

        {RECAPTCHA_SITE_KEY && (
          <div className="auth-captcha">
            <ReCAPTCHA sitekey={RECAPTCHA_SITE_KEY} onChange={setCaptchaToken} onExpired={() => setCaptchaToken(null)} />
          </div>
        )}

        <button className="btn btn--primary" type="submit" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
        <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
      </form>
    </div>
  );
}
