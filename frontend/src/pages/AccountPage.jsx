import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import './ProfilePage.css';

export default function AccountPage() {
  const { user, checkAuth } = useAuth();

  const [loading, setLoading] = useState(true);

  const [username, setUsername] = useState(user || '');
  const [usernameMsg, setUsernameMsg] = useState(null);
  const [usernameError, setUsernameError] = useState(null);

  const [email, setEmail] = useState('');
  const [emailMsg, setEmailMsg] = useState(null);
  const [emailError, setEmailError] = useState(null);

  const [passwords, setPasswords] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [passwordMsg, setPasswordMsg] = useState(null);
  const [passwordError, setPasswordError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await api.get('/api/profile');
        setEmail(data.email || '');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleUsername = async (e) => {
    e.preventDefault();
    setUsernameError(null);
    setUsernameMsg(null);
    try {
      const data = await api.post('/api/edit_profile', { action: 'update_username', new_username: username });
      setUsernameMsg(data.message);
      await checkAuth();
    } catch (err) {
      setUsernameError(err.message);
    }
  };

  const handleEmail = async (e) => {
    e.preventDefault();
    setEmailError(null);
    setEmailMsg(null);
    try {
      const data = await api.post('/api/edit_profile', { action: 'update_email', new_email: email });
      setEmailMsg(data.message);
    } catch (err) {
      setEmailError(err.message);
    }
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordMsg(null);
    try {
      const data = await api.post('/api/edit_profile', { action: 'update_password', ...passwords });
      setPasswordMsg(data.message);
      setPasswords({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      setPasswordError(err.message);
    }
  };

  if (loading) return <Spinner full />;

  return (
    <div className="profile-page">
      <h1>Edit account</h1>

      <form className="profile-card" onSubmit={handleUsername}>
        <h2>Username</h2>
        {usernameMsg && <p className="profile-success">{usernameMsg}</p>}
        {usernameError && <p className="auth-error">{usernameError}</p>}
        <label className="field">
          <span>Username</span>
          <input value={username} onChange={(e) => setUsername(e.target.value)} required />
        </label>
        <button className="btn btn--primary" type="submit">Update username</button>
      </form>

      <form className="profile-card" onSubmit={handleEmail}>
        <h2>Email</h2>
        {emailMsg && <p className="profile-success">{emailMsg}</p>}
        {emailError && <p className="auth-error">{emailError}</p>}
        <label className="field">
          <span>Email address</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <button className="btn btn--primary" type="submit">Update email</button>
      </form>

      <form className="profile-card" onSubmit={handlePassword}>
        <h2>Password</h2>
        {passwordMsg && <p className="profile-success">{passwordMsg}</p>}
        {passwordError && <p className="auth-error">{passwordError}</p>}
        <label className="field">
          <span>Current password</span>
          <input
            type="password"
            value={passwords.current_password}
            onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })}
            required
          />
        </label>
        <label className="field">
          <span>New password</span>
          <input
            type="password"
            value={passwords.new_password}
            onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })}
            required
          />
        </label>
        <label className="field">
          <span>Confirm new password</span>
          <input
            type="password"
            value={passwords.confirm_password}
            onChange={(e) => setPasswords({ ...passwords, confirm_password: e.target.value })}
            required
          />
        </label>
        <button className="btn btn--primary" type="submit">Update password</button>
      </form>
    </div>
  );
}
