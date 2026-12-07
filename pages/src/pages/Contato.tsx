import { ChannelCard } from '../components/ChannelCard';
import { Layout } from '../components/Layout';
import { PageHero } from '../components/PageHero';
import { SubmitButton } from '../components/SubmitButton';
import { store } from '../domain/store';
import { useContactForm } from '../hooks/useContactForm';

export function Contato() {
  return (
    <Layout page="contato">
      <ContatoContent />
    </Layout>
  );
}

function ContatoContent() {
  const { onSubmit, sending, cooldownLabel } = useContactForm({ subject: 'Contato via site' });
  return (
    <main className="page">
      <div className="container">
        <PageHero kicker="Fale com a gente" title={<>Entre em <em>Contato</em></>}>
          Tem dúvidas, precisa de um orçamento ou quer saber mais sobre nossos serviços? Nossa equipe responde rapidamente.
        </PageHero>

        <ul className="channel-grid">
          <ChannelCard label="WhatsApp" href={store.whatsappHref} action="Abrir WhatsApp →" external>{store.whatsapp}</ChannelCard>
          <ChannelCard label="Telefone" href={store.phoneHref} action="Ligar →">{store.phone}</ChannelCard>
          <ChannelCard label="E-mail" href={`mailto:${store.email}`} action="Enviar e-mail →">
            {store.email.split('@')[0]}@<wbr />{store.email.split('@')[1]}
          </ChannelCard>
          <ChannelCard label="Endereço" href={store.mapHref} action="Ver no mapa →" external>{store.address}</ChannelCard>
        </ul>

        <div className="split">
          <div>
            <h2 className="subtitle">Horário de atendimento</h2>
            <ul className="hours-list">
              {store.hours.map((line) => <li key={line}>{line}</li>)}
            </ul>
            <p className="muted">Quem responde é a nossa equipe.</p>
          </div>

          <div className="form-card">
            <h2 className="form-card-title">Envie uma mensagem</h2>
            <form id="contato-form" onSubmit={onSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="cf-name">Nome</label>
                <input id="cf-name" name="name" type="text" className="form-input" placeholder="Seu nome completo" autoComplete="name" required />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="cf-phone">Telefone</label>
                <input id="cf-phone" name="phone" type="tel" className="form-input" placeholder="(41) 9 9999-9999" autoComplete="tel" required />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="cf-email">E-mail <span>(opcional)</span></label>
                <input id="cf-email" name="email" type="email" className="form-input" placeholder="seu@email.com" autoComplete="email" />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="cf-msg">Mensagem <span>(opcional)</span></label>
                <textarea id="cf-msg" name="message" className="form-textarea" rows={5} placeholder="Como podemos ajudá-lo?"></textarea>
              </div>
              <SubmitButton id="contato-btn" label="Enviar Mensagem" sending={sending} cooldownLabel={cooldownLabel} />
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
