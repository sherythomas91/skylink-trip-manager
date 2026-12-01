import { useEffect, type ReactNode } from 'react';
import { useAppDispatch } from '../../../app/store/hooks';
import { initializeAuth, sessionLost } from '../authSlice';
import { onSessionLost } from '../services/authService';

/** Resolves the authentication state once at startup; nothing protected renders before it settles. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  useEffect(() => {
    onSessionLost(() => dispatch(sessionLost()));
    void dispatch(initializeAuth());
  }, [dispatch]);
  return children;
}
