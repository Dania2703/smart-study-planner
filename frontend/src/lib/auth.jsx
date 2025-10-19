import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './api'; // ✅ axios instance + wrappers

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On app boot, check if token exists and validate it
  useEffect(() => {
    const token = localStorage.getItem('ssp_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api.me()
      .then(res => setUser(res))
      .catch((err) => {
        console.warn('[auth] me() failed', err?.message, err?.response?.status);
        localStorage.removeItem('ssp_token');
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
  const res = await api.login(email, password); 
  localStorage.setItem('ssp_token', res.access_token);
  // Try common token field names
  const token =
    res?.access_token ??
    res?.token ??
    res?.accessToken ??
    res?.data?.access_token; 

  if (!token) {
    // optional: inspect what you actually got
    console.error('Login response did not include a token:', res);
    throw new Error('No access token returned from server');
  }

  // Your axios interceptor reads this exact key
  localStorage.setItem('ssp_token', token);

  // Hydrate user in context so guards stop redirecting
  const me = await api.me();
  setUser(me);
  return me;
};


  const register = async (payload) => {
    await api.register(payload);
    return login(payload.email, payload.password);
  };

  const logout = () => {
    localStorage.removeItem('ssp_token');
    setUser(null);
  };

  const value = useMemo(() => ({
    user,
    loading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

