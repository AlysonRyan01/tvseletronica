import { useEffect, useRef, useState } from 'react';
import { sendChatMessage, type ChatMessage } from '../services/api';

const HISTORY_LIMIT = 10;

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const busy = useRef(false);

  useEffect(() => setReady(true), []);

  const send = async (suggestion?: string) => {
    const text = (suggestion ?? draft).trim();
    if (!text || busy.current) return;
    busy.current = true;
    const question: ChatMessage = { role: 'user', text };
    setMessages([...messages, question]);
    if (suggestion === undefined) setDraft('');
    setError(null);
    setSending(true);
    const result = await sendChatMessage(text, messages.slice(-HISTORY_LIMIT));
    if (result.success) {
      setMessages([...messages, question, { role: 'assistant', text: result.reply }]);
    } else {
      setMessages(messages);
      setDraft((current) => current || text);
      setError(result.message);
    }
    setSending(false);
    busy.current = false;
  };

  return { messages, draft, setDraft, sending, error, ready, send };
}
