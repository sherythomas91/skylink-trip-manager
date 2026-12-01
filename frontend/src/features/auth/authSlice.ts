import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import * as authService from './services/authService';
import { userFromClaims } from './services/roles';
import type { AuthStatus, AuthUser } from './types';

export interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  error: string | null;
}

const initialState: AuthState = { status: 'INITIALIZING', user: null, error: null };

export const initializeAuth = createAsyncThunk('auth/initialize', async (_: void, { rejectWithValue }) => {
  try {
    const authenticated = await authService.initAuth();
    if (!authenticated) return null;
    const user = userFromClaims(authService.getClaims());
    if (!user) return rejectWithValue('The identity token did not contain a user identifier.');
    return user;
  } catch {
    return rejectWithValue('We could not reach the sign-in service. Please try again.');
  }
});

/** Clears local state first, then ends the Keycloak session (full-page redirect). */
export const signOut = createAsyncThunk('auth/signOut', async (_: void, { dispatch }) => {
  dispatch(authSlice.actions.cleared());
  await authService.logout();
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    cleared: () => ({ status: 'UNAUTHENTICATED', user: null, error: null }) satisfies AuthState,
    sessionLost: () =>
      ({
        status: 'UNAUTHENTICATED',
        user: null,
        error: 'Your session has expired. Please sign in again.',
      }) satisfies AuthState,
    errorShown: (state, action: PayloadAction<string>) => {
      state.status = 'AUTHENTICATION_ERROR';
      state.user = null;
      state.error = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(initializeAuth.pending, (state) => {
        state.status = 'INITIALIZING';
        state.error = null;
      })
      .addCase(initializeAuth.fulfilled, (state, action) => {
        state.user = action.payload;
        state.status = action.payload ? 'AUTHENTICATED' : 'UNAUTHENTICATED';
      })
      .addCase(initializeAuth.rejected, (state, action) => {
        state.user = null;
        state.status = 'AUTHENTICATION_ERROR';
        state.error = (action.payload as string | undefined) ?? 'Authentication failed.';
      });
  },
});

export const { cleared, sessionLost, errorShown } = authSlice.actions;
export default authSlice.reducer;
