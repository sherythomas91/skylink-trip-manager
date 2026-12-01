import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { PlaceholderCard } from '../../../components/common/PlaceholderCard';
import { useAuth } from '../../auth/hooks/useAuth';
import { ROLE_LABELS, nameOf } from '../../auth/services/roles';
import { BackendSessionStatus } from './BackendSessionStatus';

interface Props {
  title: string;
  placeholderTitle: string;
  placeholderText: ReactNode;
  linkTo: string;
  linkLabel: string;
}

export function DashboardLayout({ title, placeholderTitle, placeholderText, linkTo, linkLabel }: Props) {
  const { user, role } = useAuth();
  if (!user || !role) return null;
  return (
    <>
      <h1 className="page-title">{title}</h1>
      <section className="card card--welcome" aria-label="Welcome">
        <p className="welcome__greeting">
          Welcome, <strong>{nameOf(user)}</strong>
        </p>
        <dl className="identity">
          <div>
            <dt>Role</dt>
            <dd>{ROLE_LABELS[role]}</dd>
          </div>
          <div>
            <dt>Username</dt>
            <dd>{user.username}</dd>
          </div>
          {user.email && (
            <div>
              <dt>Email</dt>
              <dd>{user.email}</dd>
            </div>
          )}
        </dl>
      </section>
      <div className="grid">
        <PlaceholderCard title={placeholderTitle}>{placeholderText}</PlaceholderCard>
        <section className="card" aria-label="Quick link">
          <h2 className="card__title">{linkLabel}</h2>
          <p className="card__text">Open the {linkLabel} area.</p>
          <Link className="button button--primary" to={linkTo}>
            Go to {linkLabel}
          </Link>
        </section>
        <BackendSessionStatus />
      </div>
    </>
  );
}
