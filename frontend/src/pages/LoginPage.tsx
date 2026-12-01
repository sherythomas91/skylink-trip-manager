import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Brand } from '../components/common/Brand';
import { LoadingScreen } from '../components/common/LoadingScreen';
import { useAuth } from '../features/auth/hooks/useAuth';

export default function LoginPage() {
  const { status, error, homePath, signIn } = useAuth();
  const location = useLocation();
  const [redirecting, setRedirecting] = useState(false);
  const from = (location.state as { from?: string } | null)?.from;

  if (status === 'INITIALIZING') return <LoadingScreen label="Checking your session…" />;
  if (status === 'AUTHENTICATED') return <Navigate to={from ?? homePath} replace />;

  const handleSignIn = async () => {
    setRedirecting(true);
    await signIn(from && from !== '/login' ? from : undefined);
    // On success the browser navigates away; reaching here means the redirect failed.
    setRedirecting(false);
  };

  return (
    <main className="login">
      <div className="login__panel">
        <Brand large />
        <h1 className="login__title">SkyLink Trip Manager</h1>
        <p className="login__text">
          Manage your journeys, or keep flights running on time. Sign in with your SkyLink account to continue.
        </p>
        {error && (
          <p className="alert alert--error" role="alert">
            {error}
          </p>
        )}
        <button
          type="button"
          className="button button--primary button--block"
          onClick={() => void handleSignIn()}
          disabled={redirecting}
          aria-busy={redirecting}
        >
          {redirecting ? 'Redirecting to sign-in…' : 'Sign In'}
        </button>
        <p className="login__hint">You will be redirected to our secure sign-in page.</p>
      </div>
    </main>
  );
}
