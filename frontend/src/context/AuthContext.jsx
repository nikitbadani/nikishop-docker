import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [customerId, setCustomerId] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const checkAuth = useCallback(async () => {
    try {
      const data = await api.get('/api/auth/check');
      if (data.authenticated) {
        setUser(data.user);
        setCustomerId(data.customer_id);
      } else {
        setUser(null);
        setCustomerId(null);
      }
    } catch {
      setUser(null);
      setCustomerId(null);
    } finally {
      setCheckingAuth(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const login = useCallback(async (username, password, captchaToken) => {
    const data = await api.post('/api/login', { username, password, captcha_token: captchaToken });
    setUser(data.user);
    setCustomerId(data.customer_id);
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    // Registration no longer logs the user in immediately - the backend
    // requires email verification first, so this just creates the account.
    // The caller (RegisterPage) shows a "check your email" message instead
    // of navigating into the app.
    return api.post('/api/register', payload);
  }, []);

  const logout = useCallback(async () => {
    await api.post('/api/logout', {});
    setUser(null);
    setCustomerId(null);
  }, []);

  const value = {
    user,
    customerId,
    isAuthenticated: !!user,
    checkingAuth,
    login,
    register,
    logout,
    checkAuth,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
