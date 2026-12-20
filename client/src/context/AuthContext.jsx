import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import authService from '../services/authService';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('biterush_token'));
  const [loading, setLoading] = useState(true);

  const fetchUser = useCallback(async () => {
    const storedToken = localStorage.getItem('biterush_token');
    if (!storedToken) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const res = await authService.getMe();
      const userData = res?.data || res;
      setUser(userData);
    } catch (err) {
      console.error('Failed to fetch authenticated user:', err);
      localStorage.removeItem('biterush_token');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const login = async (credentials) => {
    const res = await authService.login(credentials);
    const data = res?.data || res;
    const authToken = data?.token;
    if (authToken) {
      localStorage.setItem('biterush_token', authToken);
      setToken(authToken);
    }
    const userData = data?.user || data;
    setUser(userData);
    return data;
  };

  const register = async (userDataInput) => {
    const res = await authService.register(userDataInput);
    const data = res?.data || res;
    const authToken = data?.token;
    if (authToken) {
      localStorage.setItem('biterush_token', authToken);
      setToken(authToken);
    }
    const userData = data?.user || data;
    setUser(userData);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('biterush_token');
    setToken(null);
    setUser(null);
  };

  const updateUser = async (data) => {
    const res = await authService.updateProfile(data);
    const updated = res?.data || res;
    setUser((prev) => ({ ...prev, ...updated }));
    return updated;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        updateUser,
        fetchUser,
        refreshUser: fetchUser,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
