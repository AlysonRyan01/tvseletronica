import type { PageName } from './Layout';
import { useImageFailed } from './useImageFailed';

interface Props { page: PageName; menuOpen: boolean; onOpenMenu: () => void }

export function Header({ page, menuOpen, onOpenMenu }: Props) {
  const logo = useImageFailed();
  const navClass = (name: PageName) => (page === name ? 'nav-link active' : 'nav-link');
  return (
    <header className="site-header">
      <div className="container header-inner">
        <a href="/" className="site-logo">
          <img
            ref={logo.ref}
            src="/img/tvs-logo-transparente.png"
            onError={logo.onError}
            style={logo.failed ? { display: 'none' } : undefined}
            className="logo-img"
            alt="TVS Eletrônica"
          />
          <span className="logo-text" style={{ display: logo.failed ? 'flex' : 'none' }}>TVS<em>.</em></span>
        </a>
        <nav className="site-nav">
          <a href="/" className="nav-link">Início</a>
          <a href="/atendimento" className={navClass('atendimento')}>Atendimento</a>
          <a href="/contato" className={navClass('contato')}>Contato</a>
          <a href="/orcamento" className="btn-cta-nav">Orçamento</a>
        </nav>
        <button
          type="button"
          id="hamburger"
          className={menuOpen ? 'hamburger open' : 'hamburger'}
          aria-label="Menu"
          aria-expanded={menuOpen}
          aria-controls="mobile-drawer"
          onClick={onOpenMenu}
        >
          <span></span><span></span><span></span>
        </button>
      </div>
    </header>
  );
}
