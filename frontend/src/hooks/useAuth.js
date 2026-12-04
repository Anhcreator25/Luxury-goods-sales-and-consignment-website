import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { authStorage } from '../utils/authStorage';

// Manage user login state and sync across tabs
export function useAuth() {
  const navigate = useNavigate();

  const [user, setUser] = useState(() => authStorage.getUser());
  const [token, setToken] = useState(() => authStorage.getToken());

  useEffect(() => {
    // Update state when localStorage changes in another tab
    const handleStorageChange = () => {
      setUser(authStorage.getUser());
      setToken(authStorage.getToken());
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Log out, clear session, and go to login page
  const logout = useCallback(() => {
    authStorage.clearSession();
    setUser(null);
    setToken(null);
    navigate('/login');
  }, [navigate]);

  const isAuthenticated = Boolean(token && user);
  const isAdmin = Boolean(user && user.role === 'admin');

  return {
    user,
    token,
    isAuthenticated,
    isAdmin,
    logout,
  };
}

