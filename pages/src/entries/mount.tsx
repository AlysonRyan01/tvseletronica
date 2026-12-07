import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';

export function mount(page: ReactNode) {
  const root = document.getElementById('root')!;
  if (root.firstElementChild) hydrateRoot(root, page);
  else createRoot(root).render(page);
}
