import { useRef, useState } from 'react';
import { Icon, PATHS } from '../components/icons';
import { Layout } from '../components/Layout';
import { PageHero } from '../components/PageHero';
import { SubmitButton } from '../components/SubmitButton';
import { UploadZone } from '../components/UploadZone';
import { store } from '../domain/store';
import { useContactForm } from '../hooks/useContactForm';

const MB = 1024 * 1024;

function validateBudget(message: string, label: File[], defect: File[]): string | null {
  if (!message) return 'Descreva o defeito da TV.';
  if (!label.length) return 'Anexe ao menos uma foto da etiqueta.';
  if (!defect.length) return 'Anexe ao menos uma foto ou vídeo do defeito.';
  const all = [...label, ...defect];
  if (all.length > 10) return 'Envie no máximo 10 arquivos.';
  const big = all.find((f) => f.size > 10 * MB);
  if (big) return `"${big.name}" excede 10 MB.`;
  if (all.reduce((total, f) => total + f.size, 0) > 25 * MB) return 'Os arquivos somam mais de 25 MB.';
  return null;
}

export function Orcamento() {
  return (
    <Layout page="orcamento">
      <OrcamentoContent />
    </Layout>
  );
}

const STEPS = [
  ['Preencha o formulário', 'Nome, telefone e descrição do defeito'],
  ['Envie as fotos', 'Etiqueta da TV e registro do defeito'],
  ['Aguarde o retorno', 'Respondemos com orçamento detalhado'],
];

function OrcamentoContent() {
  const labelInput = useRef<HTMLInputElement>(null);
  const defectInput = useRef<HTMLInputElement>(null);
  const [labelNames, setLabelNames] = useState<string[]>([]);
  const [defectNames, setDefectNames] = useState<string[]>([]);

  const filesOf = (input: HTMLInputElement | null) => Array.from(input?.files ?? []);

  const { onSubmit, sending, cooldownLabel } = useContactForm({
    subject: 'Orçamento via site',
    validate: (message) => validateBudget(message, filesOf(labelInput.current), filesOf(defectInput.current)),
    buildMessage: (message) => `Defeito:\n${message}`,
    attachments: () => [...filesOf(labelInput.current), ...filesOf(defectInput.current)],
    onSuccess: () => {
      setLabelNames([]);
      setDefectNames([]);
    },
  });

  return (
    <main className="page">
      <div className="container container--sm">
        <PageHero kicker="Gratuito · Sem compromisso" title={<>Solicite seu <em>Orçamento</em></>}>
          Sua TV com defeito? Preencha o formulário e nossa equipe entra em contato com uma solução personalizada via e-mail ou WhatsApp.
        </PageHero>

        <ol className="step-row">
          {STEPS.map(([title, sub]) => (
            <li key={title}>
              <strong>{title}</strong>
              <span>{sub}</span>
            </li>
          ))}
        </ol>

        <div className="form-card">
          <form id="orcamento-form" onSubmit={onSubmit}>
            <fieldset className="form-section">
              <legend>Seus dados</legend>
              <div className="form-group">
                <label className="form-label" htmlFor="of-name">Nome completo</label>
                <input id="of-name" name="name" type="text" className="form-input" placeholder="Seu nome completo" autoComplete="name" required />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="of-phone">Telefone</label>
                  <input id="of-phone" name="phone" type="tel" className="form-input" placeholder="(41) 9 9999-9999" autoComplete="tel" required />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="of-email">E-mail <span>(opcional)</span></label>
                  <input id="of-email" name="email" type="email" className="form-input" placeholder="seu@email.com" autoComplete="email" />
                </div>
              </div>
            </fieldset>

            <fieldset className="form-section">
              <legend>O defeito</legend>
              <div className="form-group">
                <label className="form-label" htmlFor="of-msg">Descrição do defeito</label>
                <textarea id="of-msg" name="message" className="form-textarea" rows={4}
                  placeholder="Descreva o defeito (ex: sem imagem, tela piscando, sem som...)"></textarea>
              </div>
            </fieldset>

            <fieldset className="form-section">
              <legend>Fotos</legend>
              <UploadZone
                inputId="up-etiqueta"
                listId="list-etiqueta"
                inputRef={labelInput}
                icon="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                title="Fotos da Etiqueta da TV"
                hint="Clique para selecionar — imagens"
                accept="image/*"
                names={labelNames}
                onNames={setLabelNames}
              />
              <UploadZone
                inputId="up-defeito"
                listId="list-defeito"
                inputRef={defectInput}
                icon="M15 10l4.553-2.069A1 1 0 0121 8.82v6.36a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z"
                title="Fotos ou Vídeos do Defeito"
                hint="Clique para selecionar — imagens / vídeos"
                accept="image/*,video/*"
                names={defectNames}
                onNames={setDefectNames}
              />

              <div className="info-box">
                <Icon d={PATHS.info} />
                <p>Até 10 arquivos · 10 MB por arquivo · 25 MB no total</p>
              </div>
            </fieldset>

            <SubmitButton id="orcamento-btn" label="Solicitar Orçamento" sending={sending} cooldownLabel={cooldownLabel} />
          </form>
        </div>

        <p className="page-note">
          Prefere falar? <a className="text-link" href={store.whatsappHref} target="_blank" rel="noopener">WhatsApp {store.whatsapp}</a>
        </p>
      </div>
    </main>
  );
}
