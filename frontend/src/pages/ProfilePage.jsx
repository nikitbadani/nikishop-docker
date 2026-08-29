import { useEffect, useState } from 'react';
import { api } from '../api/client';
import Spinner from '../components/Spinner';
import './ProfilePage.css';

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      const data = await api.get('/api/profile');
      setProfile(data);
      setEmail(data.email);
      setLoading(false);
    })();
  }, []);

  const handleUpdateEmail = async (e) => {
    e.preventDefault();
    setMessage(null);
    setError(null);
    try {
      const data = await api.post('/api/edit_profile', { action: 'update_email', new_email: email });
      setMessage(data.message);
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <Spinner full />;

  return (
    <div className="profile-page">
      <h1>Profile</h1>
      <div className="profile-card">
        <p><strong>{profile.first_name} {profile.last_name}</strong></p>
        <p className="mono">@{profile.username}</p>
      </div>
      <form className="profile-card" onSubmit={handleUpdateEmail}>
        <h2>Email</h2>
        {message && <p className="profile-success">{message}</p>}
        {error && <p className="auth-error">{error}</p>}
        <label className="field">
          <span>Email address</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <button className="btn btn--primary" type="submit">Save</button>
      </form>
    </div>
  );
}
