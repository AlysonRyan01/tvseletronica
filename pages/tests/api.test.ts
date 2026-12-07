import { afterEach, describe, expect, it, vi } from 'vitest';
import { approveEstimate, getServiceOrder, rejectEstimate, sendChatMessage, sendSiteContact } from '../src/services/api';

const BASE = 'https://gerenciamento.tvseletronica.com/api/';
const reply = (status: number, body: string) =>
  vi.fn<typeof fetch>().mockResolvedValue(new Response(body, { status }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('cliente da API da loja', () => {
  it('consulta a ordem pelo caminho original', async () => {
    const fetch = reply(200, '{"data":{"id":5}}');
    vi.stubGlobal('fetch', fetch);
    expect(await getServiceOrder('5', 'AB1')).toEqual({ success: true, data: { data: { id: 5 } } });
    expect(fetch.mock.calls[0][0]).toBe(`${BASE}get-service-order-for-customer/5/AB1`);
  });

  it.each([
    ['approve', approveEstimate],
    ['reject', rejectEstimate],
  ])('%s envia id e código como texto', async (action, call) => {
    const fetch = reply(200, '{}');
    vi.stubGlobal('fetch', fetch);
    await call('7', 'XY');
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(`${BASE}add-service-order-${action}-estimate`);
    expect(init).toMatchObject({ method: 'PUT', body: '{"id":"7","code":"XY"}', headers: { 'Content-Type': 'application/json' } });
  });

  it('envia o contato como multipart sem fixar Content-Type', async () => {
    const fetch = reply(200, 'não é json');
    vi.stubGlobal('fetch', fetch);
    const file = new File(['x'], 'foto.png', { type: 'image/png' });
    const result = await sendSiteContact({ subject: 'S', name: 'N', phone: 'P', email: '', message: 'M', files: [file] });
    expect(result).toEqual({ success: true, data: null });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(`${BASE}v1/whatsapp/site-contact`);
    expect(init?.headers).toEqual({});
    const form = init?.body as FormData;
    expect([...form.keys()]).toEqual(['subject', 'name', 'phone', 'email', 'message', 'files']);
    expect((form.get('files') as File).name).toBe('foto.png');
  });

  it.each([
    [400, 'Dados incorretos.'],
    [401, 'Credenciais inválidas.'],
    [404, 'Serviço indisponível.'],
    [503, 'Erro no servidor.'],
    [500, 'Erro 500.'],
  ])('traduz o status %i', async (status, message) => {
    vi.stubGlobal('fetch', reply(status, '{"message":"ignorada"}'));
    expect(await getServiceOrder('1', 'a')).toEqual({ success: false, message });
  });

  it('avisa quando não há conexão', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    expect(await getServiceOrder('1', 'a')).toEqual({ success: false, message: 'Falha na conexão. Verifique sua internet.' });
  });

  it('desiste após 60 s', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(Object.assign(new Error('abort'), { name: 'AbortError' })));
    })));
    const pending = getServiceOrder('1', 'a');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(await pending).toEqual({ success: false, message: 'Tempo de conexão esgotado. Tente novamente.' });
  });
});

describe('atendimento', () => {
  const UNAVAILABLE = 'O atendimento está indisponível no momento. Fale com a gente pelo WhatsApp (41) 99274-4920.';
  const OFFLINE = 'Não foi possível falar com o atendimento. Verifique sua internet ou fale com a gente pelo WhatsApp (41) 99274-4920.';
  const SLOW = 'O atendimento demorou demais para responder. Tente de novo ou fale com a gente pelo WhatsApp (41) 99274-4920.';

  it('envia a pergunta e o histórico e devolve a resposta', async () => {
    const fetch = reply(200, '{"data":{"reply":"Das 9h às 12h."},"isSuccess":true}');
    vi.stubGlobal('fetch', fetch);
    const history = [{ role: 'user' as const, text: 'Abrem sábado?' }, { role: 'assistant' as const, text: 'Sim.' }];
    expect(await sendChatMessage('Que horas?', history)).toEqual({ success: true, reply: 'Das 9h às 12h.' });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(`${BASE}v1/support-chat`);
    expect(init).toMatchObject({ method: 'POST', headers: { 'Content-Type': 'application/json' } });
    expect(JSON.parse(init?.body as string)).toEqual({ message: 'Que horas?', history });
  });

  it.each([400, 413, 503])('mostra o aviso do serviço no status %i', async (status) => {
    vi.stubGlobal('fetch', reply(status, '{"message":"Aviso do serviço."}'));
    expect(await sendChatMessage('a', [])).toEqual({ success: false, message: 'Aviso do serviço.' });
  });

  it.each([
    ['500 com detalhe técnico', 500, '{"message":"NullReferenceException"}'],
    ['503 sem mensagem', 503, ''],
    ['404', 404, '{"message":"x"}'],
    ['200 sem resposta', 200, '{"data":{"reply":"  "}}'],
    ['200 que não é JSON', 200, '<html></html>'],
    ['200 vazio', 200, 'null'],
  ])('usa o aviso próprio: %s', async (_name, status, body) => {
    vi.stubGlobal('fetch', reply(status, body));
    expect(await sendChatMessage('a', [])).toEqual({ success: false, message: UNAVAILABLE });
  });

  it('avisa quando não há conexão', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    expect(await sendChatMessage('a', [])).toEqual({ success: false, message: OFFLINE });
  });

  it('desiste após 40 s', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(Object.assign(new Error('abort'), { name: 'AbortError' })));
    })));
    let done = false;
    const pending = sendChatMessage('a', []).finally(() => { done = true; });
    await vi.advanceTimersByTimeAsync(39_999);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(await pending).toEqual({ success: false, message: SLOW });
  });
});
