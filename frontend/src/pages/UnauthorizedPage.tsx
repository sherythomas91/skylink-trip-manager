import { Link } from 'react-router-dom';
import { useAuth } from '../features/auth/hooks/useAuth';

export default function UnauthorizedPage() {
  const { role, homePath } = useAuth();
  return (
    <section className="message-page" aria-labelledby="unauthorized-title">
      <p className="message-page__code">403</p>
      <h1 id="unauthorized-title" className="page-title">
        Access denied
      </h1>
      {role ? (
        <>
          <p>You do not have permission to view this page.</p>
          <Link className="button button--primary" to={homePath}>
            Back to my dashboard
          </Link>
        </>
      ) : (
        <p>
          Your account has no SkyLink role assigned, so no areas are available to you. Contact an administrator,
          or sign out and use a different account.
        </p>
      )}
    </section>
  );
}
