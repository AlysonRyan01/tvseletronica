import type { ReactNode } from 'react';

export function PageHero({ kicker, title, children }: { kicker: string; title: ReactNode; children: ReactNode }) {
  return (
    <div className="page-hero">
      <span className="kicker">{kicker}</span>
      <h1 className="title">{title}</h1>
      <p className="lead">{children}</p>
    </div>
  );
}
