import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import * as authService from '../services/authService.js';

const AuthContext = createContext(null);

function isPublicPath(pathname) {
  return pathname === '/login' || pathname === '/signup';
}

export function AuthProvider({ children }) {
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [resolvedPath, setResolvedPath] = useState(null);
  const isLoading = !isPublicPath(location.pathname) && !user && resolvedPath !== location.pathname;

  useEffect(() => {
    let active = true;
    if (isPublicPath(location.pathname) || user) return undefined;
    const pathname = location.pathname;
    authService.getCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      }).catch((error) => {
        if (!active) return;
        console.error('Unable to verify the current Menty session.', error);
      })
      .finally(() => {
        if (active) setResolvedPath(pathname);
      });

    return () => {
      active = false;
    };
  }, [location.pathname, user]);

  const signIn = useCallback(async (identifier, password) => {
    const nextUser = await authService.login(identifier, password);
    setUser(nextUser);
    try {
      sessionStorage.setItem('mentys_auth_user', JSON.stringify(nextUser));
    } catch {
      // Session state remains available in memory if storage is disabled.
    }
    return nextUser;
  }, []);

  const signInWithSso = useCallback(async (email) => {
    const nextUser = await authService.loginWithSso(email);
    setUser(nextUser);
    try {
      sessionStorage.setItem('mentys_auth_user', JSON.stringify(nextUser));
    } catch {
      // Session state remains available in memory if storage is disabled.
    }
    return nextUser;
  }, []);

  const signOut = useCallback(async () => {
    let error = null;
    try {
      await authService.logout();
    } catch (cause) {
      error = cause;
    }
    setUser(null);
    try {
      sessionStorage.removeItem('mentys_auth_user');
    } catch {
      // The server session is still invalidated when storage is disabled.
    }
    return error;
  }, []);

  const updateUser = useCallback((updates) => {
    setUser((currentUser) => ({ ...(currentUser || {}), ...updates }));
  }, []);

  const value = useMemo(
    () => ({ user, isLoading, signIn, signInWithSso, signOut, updateUser }),
    [user, isLoading, signIn, signInWithSso, signOut, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}
