import { useEffect, useState, type ReactNode } from 'react';
import { Footer } from './Footer';
import { Header } from './Header';
import { MobileDrawer } from './MobileDrawer';
import { ToastProvider } from './Toast';

export type PageName = 'contato' | 'orcamento' | 'consultar' | 'atendimento';

export function Layout({ page, children }: { page: PageName; children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    if (!menuOpen) return;
    document.getElementById('drawer-close')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.getElementById('hamburger')?.focus();
    };
  }, [menuOpen]);

  return (
    <ToastProvider>
      <Header page={page} menuOpen={menuOpen} onOpenMenu={() => setMenuOpen(true)} />
      <MobileDrawer page={page} open={menuOpen} onClose={() => setMenuOpen(false)} />
      {children}
      <Footer page={page} />
    </ToastProvider>
  );
}
