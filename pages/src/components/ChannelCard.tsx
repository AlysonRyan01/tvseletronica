import type { ReactNode } from 'react';

interface Props { label: string; children: ReactNode; href: string; action: string; external?: boolean }

export function ChannelCard({ label, children, href, action, external }: Props) {
  return (
    <li className="card channel-card">
      <span className="channel-label">{label}</span>
      <span className="channel-value">{children}</span>
      <a className="text-link" href={href} {...(external ? { target: '_blank', rel: 'noopener' } : {})}>{action}</a>
    </li>
  );
}
