import { store } from '../domain/store';
import { Icon, PATHS } from './icons';
import type { PageName } from './Layout';

export function Footer({ page }: { page: PageName }) {
  const description = page === 'contato'
    ? 'Assistência técnica especializada em televisores desde 1993.'
    : 'Assistência técnica especializada desde 1993.';
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-top">
          <div>
            <div className="footer-brand-name">TVS<em>.</em></div>
            <p className="footer-brand-desc">{description}</p>
          </div>
          <div>
            <p className="footer-col-title">Navegação</p>
            <div className="footer-links">
              <a href="/" className="footer-link">Início</a>
              <a href="/atendimento" className="footer-link">Atendimento</a>
              <a href="/contato" className="footer-link">Contato</a>
              <a href="/orcamento" className="footer-link">Orçamento</a>
            </div>
          </div>
          <div>
            <p className="footer-col-title">Contato</p>
            <div className="footer-contact-list">
              <a href={store.phoneHref} className="footer-contact-item">{store.phone}</a>
              <a href={store.whatsappHref} className="footer-contact-item" target="_blank" rel="noopener">WhatsApp {store.whatsapp}</a>
              <a href={`mailto:${store.email}`} className="footer-contact-item">{store.email}</a>
              <p className="footer-contact-item">{store.address}</p>
            </div>
          </div>
          <div>
            <p className="footer-col-title">Horário</p>
            <div className="footer-hours-list">
              {store.hours.map((line) => <div key={line} className="footer-hours-item">{line}</div>)}
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <div className="footer-bottom-secure"><Icon d={PATHS.shield} />Site seguro</div>
          <p>© 2025 TVS Eletrônica. Todos os direitos reservados.</p>
        </div>
      </div>
    </footer>
  );
}
