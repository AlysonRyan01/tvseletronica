import { useEffect, useRef, useState } from 'react';
import { Icon, PATHS } from '../components/icons';
import { Layout } from '../components/Layout';
import { Modal } from '../components/Modal';
import { ProgressSteps } from '../components/ProgressSteps';
import { SuccessOverlay } from '../components/SuccessOverlay';
import { useToast } from '../components/Toast';
import { approvalTerms, badge, content, PRODUCT, type Message, type OrderView } from '../domain/orderStatus';
import { repairProgress } from '../domain/repairProgress';
import { store } from '../domain/store';
import { approveEstimate, getServiceOrder, rejectEstimate } from '../services/api';

type View =
  | { state: 'loading' }
  | { state: 'noparams' }
  | { state: 'error' }
  | { state: 'order'; order: OrderView };

type Navigate = (url: string) => void;
const goTo: Navigate = (url) => { window.location.href = url; };

export function Consultar({ navigate = goTo }: { navigate?: Navigate }) {
  return (
    <Layout page="consultar">
      <ConsultarContent navigate={navigate} />
    </Layout>
  );
}

function ConsultarContent({ navigate }: { navigate: Navigate }) {
  const toast = useToast();
  const [view, setView] = useState<View>({ state: 'loading' });
  const [modal, setModal] = useState<'approve' | 'reject' | null>(null);
  const [actions, setActions] = useState<'idle' | 'sending' | 'done'>('idle');
  const [success, setSuccess] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);
  const params = useRef({ id: '', code: '' });

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const id = query.get('Id') || query.get('id');
    const code = query.get('Code') || query.get('code');
    if (!id || !code) {
      setView({ state: 'noparams' });
      return;
    }
    params.current = { id, code };
    void getServiceOrder(id, code).then((result) => {
      const body = result.success ? (result.data as { data?: unknown } | null) : null;
      const order = (body?.data ?? body) as OrderView | null;
      setView(!order || order.id === 0 ? { state: 'error' } : { state: 'order', order });
    });
  }, []);

  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => navigate('/index.html'), 3500);
    return () => clearTimeout(timer);
  }, [success, navigate]);

  async function respond(call: typeof approveEstimate, successMessage: string, errorMessage: string) {
    setModal(null);
    setActions('sending');
    const result = await call(params.current.id, params.current.code);
    if (result.success) {
      setActions('done');
      setSuccess(successMessage);
    } else {
      toast.error(result.message || errorMessage);
      setActions('idle');
    }
  }

  function confirmApproval() {
    if (!agreed) {
      toast.error('Você precisa concordar com os termos para continuar.');
      return;
    }
    void respond(approveEstimate, 'Orçamento aprovado! Iniciaremos o reparo em breve.', 'Erro ao aprovar.');
  }

  return (
    <>
      <main className="page order-page">
        <div className="container container--sm">
          {view.state === 'loading' && <Loading />}
          {view.state === 'noparams' && (
            <StateCard
              icon="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
              title="Link Inválido"
              text="Este link não contém os parâmetros necessários. Use o link enviado por e-mail ou WhatsApp."
            />
          )}
          {view.state === 'error' && (
            <StateCard
              icon={PATHS.alert}
              title="OS não encontrada"
              text="O código de segurança ou número da OS estão incorretos. Verifique os dados e tente novamente."
            />
          )}
          {view.state === 'order' && (
            <Order
              order={view.order}
              actions={actions}
              onReject={() => setModal('reject')}
              onApprove={() => setModal('approve')}
            />
          )}
        </div>
      </main>

      <Modal id="modal-reject" open={modal === 'reject'} labelledBy="modal-reject-title" onClose={() => setModal(null)}>
        <div className="modal-icon modal-icon--warn">
          <Icon d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </div>
        <h2 id="modal-reject-title" className="modal-title">Confirmar Reprovação</h2>
        <p className="modal-text">Tem certeza que deseja reprovar o orçamento? Esta ação não pode ser desfeita.</p>
        <div className="modal-actions">
          <button onClick={() => setModal(null)} className="btn btn--outline-dark btn--sm">Cancelar</button>
          <button
            onClick={() => void respond(rejectEstimate, 'Orçamento reprovado. Seu aparelho estará disponível em breve.', 'Erro ao reprovar.')}
            className="btn btn--solid btn--sm"
          >
            Confirmar
          </button>
        </div>
      </Modal>

      <Modal id="modal-approve" open={modal === 'approve'} labelledBy="modal-approve-title" onClose={() => setModal(null)}>
        <div className="modal-icon modal-icon--ok"><Icon d={PATHS.check} /></div>
        <h2 id="modal-approve-title" className="modal-title">Confirmar Aprovação</h2>
        <div className="modal-notice">
          <p><strong>Prezados clientes,</strong></p>
          <p>
            Para realizar o conserto, é necessário o pagamento de{' '}
            <strong>{view.state === 'order' ? approvalTerms(view.order) : '50% do valor'}</strong>{' '}
            no momento da aprovação do orçamento.
          </p>
          <p>Essa medida cobre o custo das peças e parte da mão de obra. Agradecemos a compreensão e a confiança em nosso trabalho.</p>
        </div>
        <label className="modal-check">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          Li e concordo com os termos acima.
        </label>
        <div className="modal-actions">
          <button onClick={() => setModal(null)} className="btn btn--outline-dark btn--sm">Cancelar</button>
          <button onClick={confirmApproval} className="btn btn--approve btn--sm">
            Confirmar Aprovação
          </button>
        </div>
      </Modal>

      <SuccessOverlay message={success} />
    </>
  );
}

function Loading() {
  return (
    <div className="order-loading" role="status">
      <div className="spinner spinner--lg"></div>
      <p>Carregando ordem de serviço…</p>
    </div>
  );
}

function StateCard({ icon, title, text }: { icon: string; title: string; text: string }) {
  return (
    <div className="state-card">
      <Icon className="state-icon" d={icon} strokeWidth={1.5} />
      <h1 className="state-title">{title}</h1>
      <p className="state-text">{text}</p>
      <div className="state-actions">
        <a href={store.whatsappHref} className="btn btn--solid" target="_blank" rel="noopener">Falar no WhatsApp</a>
        <a href="/" className="btn btn--outline-dark">Voltar ao início</a>
      </div>
    </div>
  );
}

function MessageBox({ message }: { message: Message }) {
  return (
    <div className={`msg-box msg-box--${message.tone}`}>
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={message.icon} />
      </svg>
      <p>{message.text}</p>
    </div>
  );
}

interface OrderProps {
  order: OrderView;
  actions: 'idle' | 'sending' | 'done';
  onReject: () => void;
  onApprove: () => void;
}

function Order({ order, actions, onReject, onApprove }: OrderProps) {
  const pill = badge(order);
  const body = content(order);
  const progress = repairProgress(order);
  const showActions = body.kind === 'details' && body.actions && actions === 'idle';
  return (
    <div>
      <div className="order-card">
        <div className="order-header">
          <h1 className="order-header-id">
            Ordem de Serviço <strong>{`#${order.id}`}</strong>
          </h1>
          <span className={`status-pill ${pill.className}`}>{pill.text}</span>
        </div>

        <div className="order-body">
          <div className="next-step">
            <span className="next-step-label">Próximo passo</span>
            <p>{progress.next}</p>
          </div>
          <ProgressSteps steps={progress.steps} current={progress.current} />

          <h2 className="order-section-label">Dados do Cliente</h2>
          <dl className="order-fields">
            <Field label="Cliente" value={order.customerName || '—'} />
            <Field label="Tipo de Aparelho" value={PRODUCT[order.productType] || '—'} />
            <Field label="Marca" value={order.productBrand || '—'} />
          </dl>

          <h2 className="order-section-label">Resultado do Orçamento</h2>
          <div id="os-dynamic">
            {body.kind === 'message' && <MessageBox message={body.message} />}
            {body.kind === 'details' && (
              <>
                {body.result !== null && (
                  <div className="order-block">
                    <span className="order-detail-label">Resultado</span>
                    <div className="order-field-val">{body.result}</div>
                  </div>
                )}
                <span className="order-detail-label">Detalhes</span>
                <div className="order-detail-box">{body.details}</div>
                {body.guarantee && (
                  <>
                    <span className="order-detail-label">Garantia</span>
                    <div className="order-field-val order-block">{body.guarantee}</div>
                  </>
                )}
                {body.total && (
                  <div className="order-block">
                    <span className="order-detail-label">Valor Total</span>
                    <div className="order-total-wrap">
                      <div className="order-total-amount">{body.total.amount}</div>
                      {body.total.installment && <div className="order-total-install">{body.total.installment}</div>}
                    </div>
                  </div>
                )}
                {body.message && <MessageBox message={body.message} />}
              </>
            )}
          </div>

          <div id="os-actions" style={{ display: showActions ? 'block' : 'none' }}>
            <div className="order-actions">
              <button className="btn-reject" onClick={onReject}>
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />
                </svg>
                Reprovar Orçamento
              </button>
              <button className="btn-approve" onClick={onApprove}>
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
                </svg>
                Aprovar Orçamento
              </button>
            </div>
          </div>

          <div id="os-loading" style={{ display: actions === 'sending' ? 'block' : 'none' }} className="order-progress">
            <div className="progress-bar-track"><div className="progress-bar-fill"></div></div>
            <p className="progress-label">Processando…</p>
          </div>
        </div>
      </div>

      <p className="page-note">
        <a className="text-link" href="/">← Voltar ao início</a>
        {' · '}
        <a className="text-link" href={store.whatsappHref} target="_blank" rel="noopener">Dúvidas? WhatsApp {store.whatsapp}</a>
      </p>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="order-field">
      <dt>{label}</dt>
      <dd className="order-field-val">{value}</dd>
    </div>
  );
}
