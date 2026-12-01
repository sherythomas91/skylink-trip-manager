import { useEffect, useState } from 'react';
import { fetchBackendIdentity } from '../../auth/services/apiClient';

type State = { kind: 'loading' } | { kind: 'ok'; authorities: string[] } | { kind: 'error'; message: string };

/** Proves token propagation: the backend validates the JWT and reports the roles it derived. */
export function BackendSessionStatus() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    let active = true;
    fetchBackendIdentity()
      .then((identity) => active && setState({ kind: 'ok', authorities: identity.authorities }))
      .catch((e: unknown) =>
        active &&
        setState({ kind: 'error', message: e instanceof Error ? e.message : 'The backend is unreachable.' }),
      );
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="card" aria-label="Backend session check">
      <h2 className="card__title">Backend session check</h2>
      {state.kind === 'loading' && <p className="card__text">Verifying your session with the API…</p>}
      {state.kind === 'ok' && (
        <p className="card__text" data-testid="backend-status">
          Verified by the API. Granted authorities:{' '}
          <strong>{state.authorities.length ? state.authorities.join(', ') : 'none'}</strong>
        </p>
      )}
      {state.kind === 'error' && (
        <p className="card__text card__text--error" role="alert">
          {state.message}
        </p>
      )}
    </section>
  );
}
