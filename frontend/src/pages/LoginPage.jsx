import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ReCAPTCHA from 'react-google-recaptcha';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

const RECAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [captchaToken, setCaptchaToken] = useState(null);
  const [error, setError] = useState(null);
  const [unverified, setUnverified] = useState(false);
  const [resendMsg, setResendMsg] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setUnverified(false);
    setResendMsg(null);

    if (!captchaToken) {
      setError('Please complete the captcha.');
      return;
    }

    setSubmitting(true);
    try {
      await login(form.username, form.password, captchaToken);
      navigate('/');
    } catch (err) {
      setError(err.message);
      if (err.data?.unverified) setUnverified(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setResendMsg(null);
    try {
      const data = await api.post('/api/resend_verification', { username: form.username });
      setResendMsg(data.message);
    } catch (err) {
      setResendMsg(err.message);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Sign in</h1>
        <p className="auth-subtitle">Welcome back to Niki&apos;s Shop.</p>
        {error && <p className="auth-error">{error}</p>}
        {unverified && (
          <button type="button" className="auth-resend-link" onClick={handleResend}>
            Resend verification email
          </button>
        )}
        {resendMsg && <p className="profile-success">{resendMsg}</p>}
        <label className="field">
          <span>Username</span>
          <input name="username" value={form.username} onChange={handleChange} autoComplete="username" required />
        </label>
        <label className="field">
          <span>Password</span>
          <input type="password" name="password" value={form.password} onChange={handleChange} autoComplete="current-password" required />
        </label>

        {RECAPTCHA_SITE_KEY && (
          <div className="auth-captcha">
            <ReCAPTCHA sitekey={RECAPTCHA_SITE_KEY} onChange={setCaptchaToken} onExpired={() => setCaptchaToken(null)} />
          </div>
        )}

        <button className="btn btn--primary" type="submit" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="auth-switch">No account? <Link to="/register">Create one</Link></p>
      </form>
    </div>
  );
}
