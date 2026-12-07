import { ChatPanel } from '../components/ChatPanel';
import { Layout } from '../components/Layout';
import { PageHero } from '../components/PageHero';

export function Atendimento() {
  return (
    <Layout page="atendimento">
      <main className="page page-chat">
        <div className="container chat-layout">
          <PageHero kicker="Atendimento automático" title={<>Tire suas <em>dúvidas</em></>}>
            Pergunte sobre a TVS Eletrônica e receba a resposta na hora. Se preferir, fale com a nossa equipe.
          </PageHero>
          <ChatPanel />
        </div>
      </main>
    </Layout>
  );
}
