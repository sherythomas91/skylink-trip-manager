import { useCallback, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '../../../app/store/hooks';
import { errorShown, signOut } from '../authSlice';
import * as authService from '../services/authService';
import { homePathFor, primaryRole } from '../services/roles';

export function useAuth() {
  const dispatch = useAppDispatch();
  const { status, user, error } = useAppSelector((s) => s.auth);

  const signIn = useCallback(
    async (redirectPath?: string) => {
      try {
        await authService.login(redirectPath);
      } catch {
        dispatch(errorShown('We could not start sign-in. Please try again.'));
      }
    },
    [dispatch],
  );

  const logOut = useCallback(() => dispatch(signOut()), [dispatch]);

  return useMemo(
    () => ({
      status,
      user,
      error,
      role: user ? primaryRole(user.roles) : undefined,
      homePath: homePathFor(user?.roles ?? []),
      signIn,
      signOut: logOut,
    }),
    [status, user, error, signIn, logOut],
  );
}
