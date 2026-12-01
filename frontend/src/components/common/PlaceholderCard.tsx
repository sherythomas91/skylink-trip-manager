import type { ReactNode } from 'react';

export function PlaceholderCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card card--placeholder" aria-label={title}>
      <h2 className="card__title">{title}</h2>
      <p className="card__text">{children}</p>
    </section>
  );
}
