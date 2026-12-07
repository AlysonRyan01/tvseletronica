const BASE: string = import.meta.env.VITE_API_BASE || 'https://gerenciamento.tvseletronica.com/api/';
const TIMEOUT = 60_000;

export type ApiResult = { success: true; data: unknown } | { success: false; message: string };

export interface SiteContact {
  subject: string;
  name: string;
  phone: string;
  email: string;
  message: string;
  files: File[];
}

const STATUS_MESSAGES: Record<number, string> = {
  404: 'Serviço indisponível.',
  401: 'Credenciais inválidas.',
  400: 'Dados incorretos.',
  503: 'Erro no servidor.',
};

async function request(path: string, options: RequestInit = {}): Promise<ApiResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const res = await fetch(BASE + path, {
      ...options,
      signal: controller.signal,
      headers: options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' },
    });
    clearTimeout(timer);
    if (!res.ok) return { success: false, message: STATUS_MESSAGES[res.status] || `Erro ${res.status}.` };
    const data: unknown = await res.json().catch(() => null);
    return { success: true, data };
  } catch (err) {
    clearTimeout(timer);
    if ((err as Error).name === 'AbortError')
      return { success: false, message: 'Tempo de conexão esgotado. Tente novamente.' };
    return { success: false, message: 'Falha na conexão. Verifique sua internet.' };
  }
}

export function sendSiteContact({ subject, name, phone, email, message, files }: SiteContact) {
  const body = new FormData();
  body.append('subject', subject);
  body.append('name', name);
  body.append('phone', phone);
  body.append('email', email);
  body.append('message', message);
  files.forEach((f) => body.append('files', f, f.name));
  return request('v1/whatsapp/site-contact', { method: 'POST', body });
}

export const getServiceOrder = (id: string, code: string) =>
  request(`get-service-order-for-customer/${id}/${code}`);

export const approveEstimate = (id: string, code: string) =>
  request('add-service-order-approve-estimate', { method: 'PUT', body: JSON.stringify({ id, code }) });

export const rejectEstimate = (id: string, code: string) =>
  request('add-service-order-reject-estimate', { method: 'PUT', body: JSON.stringify({ id, code }) });

export interface ChatMessage { role: 'user' | 'assistant'; text: string }

export type ChatResult = { success: true; reply: string } | { success: false; message: string };

const CHAT_TIMEOUT = 40_000;
const CHAT_UNAVAILABLE = 'O atendimento está indisponível no momento. Fale com a gente pelo WhatsApp (41) 99274-4920.';
const CHAT_OFFLINE = 'Não foi possível falar com o atendimento. Verifique sua internet ou fale com a gente pelo WhatsApp (41) 99274-4920.';
const CHAT_SLOW = 'O atendimento demorou demais para responder. Tente de novo ou fale com a gente pelo WhatsApp (41) 99274-4920.';
const CHAT_SERVER_MESSAGES = [400, 413, 503];

export async function sendChatMessage(message: string, history: ChatMessage[]): Promise<ChatResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CHAT_TIMEOUT);
  try {
    const res = await fetch(`${BASE}v1/support-chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history }),
      signal: controller.signal,
    });
    const body = (await res.json().catch(() => null)) as { data?: { reply?: unknown }; message?: unknown } | null;
    if (controller.signal.aborted) return { success: false, message: CHAT_SLOW };
    const reply = body?.data?.reply;
    if (res.ok && typeof reply === 'string' && reply.trim()) return { success: true, reply };
    const notice = body?.message;
    if (CHAT_SERVER_MESSAGES.includes(res.status) && typeof notice === 'string' && notice)
      return { success: false, message: notice };
    return { success: false, message: CHAT_UNAVAILABLE };
  } catch {
    return { success: false, message: controller.signal.aborted ? CHAT_SLOW : CHAT_OFFLINE };
  } finally {
    clearTimeout(timer);
  }
}
