import { useEffect, useRef, type FormEvent, type KeyboardEvent } from 'react';
import { store } from '../domain/store';
import { useChat } from '../hooks/useChat';
import { useKeyboardFit } from '../hooks/useKeyboardFit';
import type { ChatMessage } from '../services/api';
import { Icon, PATHS } from './icons';

const MAX_LENGTH = 1000;
const GREETING = 'Olá! Respondo sobre a TVS Eletrônica: endereço, serviços e orçamento.';
const SUGGESTIONS = [
  'Onde fica a loja?',
  'Vocês consertam TV Philco?',
  'O orçamento é gratuito?',
  'Fazem laudo para seguradora?',
];
const STORE_LINK = /(?<![\w./-])((?:https:\/\/)?wa\.me\/5541992744920(?![\w/?#-]))/;

const linked = (text: string) =>
  text.split(STORE_LINK).map((part, index) =>
    index % 2 ? (
      <a key={index} href={store.whatsappHref} target="_blank" rel="noopener">Clique aqui para conversar pelo WhatsApp</a>
    ) : (
      part
    ),
  );

function Bubble({ role, text }: ChatMessage) {
  return (
    <div className={`chat-msg chat-msg--${role}`}>
      <span className="chat-sr">{role === 'user' ? 'Você:' : 'Atendimento:'}</span>
      <span className="chat-text">{role === 'assistant' ? linked(text) : text}</span>
    </div>
  );
}

export function ChatPanel() {
  const { messages, draft, setDraft, sending, error, ready, send } = useChat();
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const card = useRef<HTMLDivElement>(null);
  useKeyboardFit(card);

  useEffect(() => {
    const box = log.current;
    const last = box?.lastElementChild as HTMLElement | null;
    if (box && last && (messages.length > 0 || sending)) box.scrollTop = last.offsetTop - 14;
  }, [messages, sending]);

  const submit = (suggestion?: string) => {
    input.current?.focus({ preventScroll: true });
    void send(suggestion);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    submit();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    submit();
  };

  return (
    <div ref={card} className="chat-card">
      <div className="chat-head">
        <span className="chat-avatar" aria-hidden="true"></span>
        <h2 className="chat-title">Converse com o atendimento</h2>
        <span className={sending ? 'chat-status chat-status--busy' : 'chat-status'} aria-hidden="true">IA</span>
      </div>

      <div className="chat-notice">
        <Icon d={PATHS.info} />
        <p>
          Você está falando com uma inteligência artificial, que pode errar. As mensagens são enviadas a
          empresas externas, que podem guardá-las. Não informe CPF, endereço nem outros dados pessoais.
        </p>
      </div>

      <div ref={log} className="chat-log" role="log" aria-label="Conversa" tabIndex={0}>
        <Bubble role="assistant" text={GREETING} />
        {messages.map((message, index) => <Bubble key={index} {...message} />)}
        {sending && (
          <div className="chat-msg chat-msg--assistant chat-typing">
            <span className="chat-text chat-sr">Respondendo…</span>
            <span className="chat-dots" aria-hidden="true"><i></i><i></i><i></i></span>
          </div>
        )}
      </div>

      {messages.length === 0 && (
        <ul className="chat-suggestions" aria-label="Perguntas sugeridas">
          {SUGGESTIONS.map((text) => (
            <li key={text}>
              <button type="button" className="chat-suggestion" disabled={!ready || sending} onClick={() => submit(text)}>
                {text}
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && <p className="chat-error" role="alert">{error}</p>}

      <form className="chat-composer" onSubmit={onSubmit}>
        <label className="chat-sr" htmlFor="chat-msg">Sua mensagem</label>
        <textarea
          ref={input}
          id="chat-msg"
          className="chat-input"
          rows={2}
          maxLength={MAX_LENGTH}
          placeholder="Escreva sua pergunta"
          value={draft}
          readOnly={sending}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
        />
        <div className="chat-actions">
          <span className="chat-count">{`${draft.length}/${MAX_LENGTH}`}</span>
          <button
            type="submit"
            className={sending ? 'chat-send chat-send--busy' : 'chat-send'}
            aria-label="Enviar"
            disabled={!ready || sending}
          >
            <Icon d="M12 19V5m-6 6l6-6 6 6" strokeWidth={2.5} />
          </button>
        </div>
      </form>

      <a href={store.whatsappHref} target="_blank" rel="noopener" className="chat-whatsapp">
        <Icon d={PATHS.chat} />
        Falar com uma pessoa no WhatsApp
      </a>
      <p className="chat-hint"><kbd>Enter</kbd> envia · <kbd>Shift + Enter</kbd> pula linha</p>
    </div>
  );
}
