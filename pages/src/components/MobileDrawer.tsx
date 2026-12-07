import type { PageName } from './Layout';
import { useImageFailed } from './useImageFailed';

interface Props { page: PageName; open: boolean; onClose: () => void }

export function MobileDrawer({ page, open, onClose }: Props) {
  const logo = useImageFailed();
  const linkClass = (name: PageName) => (page === name ? 'drawer-link active' : 'drawer-link');
  return (
    <div id="mobile-drawer" className={open ? 'mobile-drawer open' : 'mobile-drawer'}>
      <div id="drawer-back" className="drawer-back" onClick={onClose}></div>
      <div className="drawer-panel">
        <button type="button" id="drawer-close" className="drawer-close" aria-label="Fechar menu" onClick={onClose}>&#x2715;</button>
        <img
          ref={logo.ref}
          src="/img/tvs-logo-transparente.png"
          onError={logo.onError}
          style={logo.failed ? { display: 'none' } : undefined}
          className="drawer-logo"
          alt="TVS"
        />
        <nav className="drawer-nav">
          <a href="/" className="drawer-link" onClick={onClose}>Início</a>
          <a href="/atendimento" className={linkClass('atendimento')} onClick={onClose}>Atendimento</a>
          <a href="/contato" className={linkClass('contato')} onClick={onClose}>Contato</a>
          <a href="/orcamento" className={linkClass('orcamento')} onClick={onClose}>Solicitar Orçamento →</a>
        </nav>
      </div>
    </div>
  );
}
