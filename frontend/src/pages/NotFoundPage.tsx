import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <main className="message-page message-page--standalone" aria-labelledby="notfound-title">
      <p className="message-page__code">404</p>
      <h1 id="notfound-title" className="page-title">
        Page not found
      </h1>
      <p>The page you are looking for does not exist.</p>
      <Link className="button button--primary" to="/">
        Go to SkyLink
      </Link>
    </main>
  );
}
