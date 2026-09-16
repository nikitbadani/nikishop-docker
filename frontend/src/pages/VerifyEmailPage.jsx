import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import { api } from '../api/client';
import Spinner from '../components/Spinner';
import './Auth.css';

export default function VerifyEmailPage() {
  const { token } = useParams();
  const [status, setStatus] = useState('loading'); // 'loading' | 'success' | 'error'
  const [message, setMessage] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const data = await api.get(`/api/verify_email/${token}`);
        setMessage(data.message);
        setStatus('success');
      } catch (err) {
        setMessage(err.message);
        setStatus('error');
      }
    })();
  }, [token]);

  if (status === 'loading') return <Spinner full />;

  return (
    <div className="auth-page">
      <div className="auth-card auth-card--center">
        {status === 'success' ? (
          <CheckCircle2 size={32} strokeWidth={1.75} className="auth-success-icon" />
        ) : (
          <XCircle size={32} strokeWidth={1.75} className="auth-error-icon" />
        )}
        <h1>{status === 'success' ? 'Email verified' : 'Verification failed'}</h1>
        <p className="auth-subtitle">{message}</p>
        <Link to="/login" className="btn btn--primary">Go to sign in</Link>
      </div>
    </div>
  );
}
