import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Atendimento } from '../src/pages/Atendimento';
import { sendChatMessage, type ChatResult } from '../src/services/api';

vi.mock('../src/services/api');

const send = vi.mocked(sendChatMessage);
const GREETING = 'Olá! Respondo sobre a TVS Eletrônica: endereço, serviços e orçamento.';
const SUGGESTIONS = [
  'Onde fica a loja?',
  'Vocês consertam TV Philco?',
  'O orçamento é gratuito?',
  'Fazem laudo para seguradora?',
];
const suggestion = (text: string) => screen.queryByRole<HTMLButtonElement>('button', { name: text });
const field = () => screen.getByLabelText<HTMLTextAreaElement>('Sua mensagem');
const button = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Enviar' });
const log = () => screen.getByRole('log');
const bubbles = () => [...log().querySelectorAll('.chat-text')].map((b) => b.textContent);
const write = (text: string) => fireEvent.change(field(), { target: { value: text } });
const submit = async () => {
  await act(async () => { fireEvent.submit(field().form!); });
};
const ask = async (text: string) => {
  write(text);
  await submit();
};
const answer = (reply: string) => send.mockResolvedValueOnce({ success: true, reply });
const fail = (message: string) => send.mockResolvedValueOnce({ success: false, message });
const hold = () => {
  let release!: (result: ChatResult) => void;
  send.mockReturnValueOnce(new Promise((resolve) => { release = resolve; }));
  return (result: ChatResult) => act(async () => release(result));
};
const whatsapp = () => screen.getByRole('link', { name: 'Falar com uma pessoa no WhatsApp' });

beforeEach(() => {
  send.mockReset();
  render(<Atendimento />);
});

describe('conversa', () => {
  it('avisa sobre a IA antes de qualquer envio', () => {
    const notice = screen.getByText(/Você está falando com uma inteligência artificial/);
    expect(notice.textContent).toContain('empresas externas, que podem guardá-las');
    expect(notice.textContent).toContain('pode errar');
    expect(notice.textContent).toContain('Não informe CPF');
    expect(bubbles()).toEqual([GREETING]);
    expect(send).not.toHaveBeenCalled();
  });

  it('mostra a pergunta, a espera e a resposta com quebras de linha', async () => {
    const release = hold();
    await ask('  Onde fica?  ');
    expect(send).toHaveBeenCalledWith('Onde fica?', []);
    expect(field().value).toBe('');
    expect(bubbles()).toEqual([GREETING, 'Onde fica?', 'Respondendo…']);
    await release({ success: true, reply: 'Linha um\nLinha dois' });
    expect(bubbles()).toEqual([GREETING, 'Onde fica?', 'Linha um\nLinha dois']);
  });

  it('identifica quem falou para leitores de tela', async () => {
    answer('Oi');
    await ask('Olá');
    expect(within(log()).getByText('Você:')).toBeTruthy();
    expect(within(log()).getAllByText('Atendimento:')).toHaveLength(2);
  });

  it('envia o histórico sem a saudação e com no máximo 10 itens', async () => {
    for (let i = 1; i <= 7; i++) {
      answer(`r${i}`);
      await ask(`p${i}`);
    }
    expect(send.mock.calls[1][1]).toEqual([{ role: 'user', text: 'p1' }, { role: 'assistant', text: 'r1' }]);
    const history = send.mock.calls[6][1];
    expect(history).toHaveLength(10);
    expect(history[0]).toEqual({ role: 'user', text: 'p2' });
    expect(history[9]).toEqual({ role: 'assistant', text: 'r6' });
  });

  it('bloqueia um segundo envio enquanto espera', async () => {
    const release = hold();
    write('primeira');
    await act(async () => {
      fireEvent.submit(field().form!);
      fireEvent.submit(field().form!);
    });
    expect(field().readOnly).toBe(true);
    expect(button().disabled).toBe(true);
    await submit();
    expect(send).toHaveBeenCalledTimes(1);
    await release({ success: true, reply: 'ok' });
    expect(field().readOnly).toBe(false);
    expect(button().disabled).toBe(false);
  });

  it('não envia mensagem vazia', async () => {
    await ask('   \n ');
    expect(send).not.toHaveBeenCalled();
  });

  it('limita e conta os caracteres', () => {
    expect(field().maxLength).toBe(1000);
    expect(screen.getByText('0/1000')).toBeTruthy();
    write('abc');
    expect(screen.getByText('3/1000')).toBeTruthy();
  });

  it('Enter envia e Shift+Enter não', async () => {
    answer('ok');
    write('pergunta');
    fireEvent.keyDown(field(), { key: 'Enter', shiftKey: true });
    fireEvent.keyDown(field(), { key: 'Enter', isComposing: true });
    expect(send).not.toHaveBeenCalled();
    await act(async () => { fireEvent.keyDown(field(), { key: 'Enter' }); });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('mostra marcação como texto', async () => {
    answer('<img src=x onerror=alert(1)>');
    await ask('<b>oi</b>');
    expect(bubbles().slice(1)).toEqual(['<b>oi</b>', '<img src=x onerror=alert(1)>']);
    expect(log().querySelector('img, b, a')).toBeNull();
  });

  it('deixa clicável o WhatsApp da loja nas respostas', async () => {
    answer('Chame em https://wa.me/5541992744920. Ou wa.me/5541992744920');
    await ask('https://wa.me/5541992744920');
    const links = [...log().querySelectorAll('a')];
    expect(links.map((a) => a.textContent)).toEqual(['Clique aqui para conversar pelo WhatsApp', 'Clique aqui para conversar pelo WhatsApp']);
    for (const link of links) {
      expect(link.getAttribute('href')).toBe('https://wa.me/5541992744920');
      expect(link.getAttribute('target')).toBe('_blank');
    }
    expect(bubbles().at(-1)).toBe('Chame em Clique aqui para conversar pelo WhatsApp. Ou Clique aqui para conversar pelo WhatsApp');
  });

  it('não cria link para outro endereço', async () => {
    const reply = 'https://golpe.example https://wa.me/5541000000000 https://wa.me/55419927449201 golpe.example/wa.me/5541992744920';
    answer(reply);
    await ask('oi');
    expect(log().querySelector('a')).toBeNull();
    expect(bubbles().at(-1)).toBe(reply);
  });

  it('não grava nada no aparelho', async () => {
    answer('ok');
    await ask('segredo');
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    expect(document.cookie).toBe('');
  });
});

describe('falhas e contato humano', () => {
  it('avisa, devolve a pergunta e permite tentar de novo', async () => {
    answer('r1');
    await ask('p1');
    fail('Indisponível.');
    await ask('p2');
    expect(screen.getByRole('alert').textContent).toBe('Indisponível.');
    expect(field().value).toBe('p2');
    expect(bubbles()).toEqual([GREETING, 'p1', 'r1']);

    const release = hold();
    await submit();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(send.mock.calls[2]).toEqual(['p2', [{ role: 'user', text: 'p1' }, { role: 'assistant', text: 'r1' }]]);
    await release({ success: true, reply: 'r2' });
    expect(bubbles().slice(-2)).toEqual(['p2', 'r2']);
  });

  it('mantém o WhatsApp à mão antes, durante e depois', async () => {
    const check = () => {
      expect(whatsapp().getAttribute('href')).toBe('https://wa.me/5541992744920');
      expect(whatsapp().getAttribute('target')).toBe('_blank');
    };
    check();
    const release = hold();
    await ask('p');
    check();
    await release({ success: false, message: 'x' });
    check();
  });
});

describe('sugestões', () => {
  it('oferece as quatro antes da primeira pergunta', () => {
    for (const text of SUGGESTIONS) expect(suggestion(text)?.type).toBe('button');
  });

  it('um toque envia o texto exato e as sugestões somem', async () => {
    const release = hold();
    await act(async () => { fireEvent.click(suggestion('Onde fica a loja?')!); });
    expect(send.mock.calls).toEqual([['Onde fica a loja?', []]]);
    expect(SUGGESTIONS.every((text) => suggestion(text) === null)).toBe(true);
    await release({ success: true, reply: 'No centro.' });
    expect(bubbles()).toEqual([GREETING, 'Onde fica a loja?', 'No centro.']);
    expect(suggestion('O orçamento é gratuito?')).toBeNull();
  });

  it('não apaga o que a pessoa já tinha escrito', async () => {
    answer('ok');
    write('minha dúvida');
    await act(async () => { fireEvent.click(suggestion('O orçamento é gratuito?')!); });
    expect(field().value).toBe('minha dúvida');
  });

  it('em caso de falha devolve a pergunta ao campo e oferece de novo', async () => {
    fail('Indisponível.');
    await act(async () => { fireEvent.click(suggestion('Fazem laudo para seguradora?')!); });
    expect(field().value).toBe('Fazem laudo para seguradora?');
    expect(suggestion('Onde fica a loja?')).toBeTruthy();
  });
});

describe('menu', () => {
  it('tem o link Atendimento no topo, no menu lateral e no rodapé', () => {
    for (const selector of ['.site-nav', '.drawer-nav', '.footer-links']) {
      const link = document.querySelector(`${selector} a[href="/atendimento"]`);
      expect(link?.textContent).toBe('Atendimento');
    }
    expect(document.querySelector('.site-nav a[href="/atendimento"]')!.className).toBe('nav-link active');
    expect(document.querySelector('.drawer-nav a[href="/atendimento"]')!.className).toBe('drawer-link active');
    expect(document.querySelector('.drawer-nav a:last-child')!.getAttribute('href')).toBe('/orcamento');
  });

  it('põe Atendimento ao lado de Início e não tem mais Consultar OS', () => {
    const order = (selector: string) => [...document.querySelectorAll(`${selector} a`)].map((a) => a.getAttribute('href'));
    expect(order('.site-nav')).toEqual(['/', '/atendimento', '/contato', '/orcamento']);
    expect(order('.drawer-nav')).toEqual(['/', '/atendimento', '/contato', '/orcamento']);
    expect(order('.footer-links')).toEqual(['/', '/atendimento', '/contato', '/orcamento']);
    expect(document.body.textContent).not.toContain('Consultar OS');
  });
});

describe('teclado do celular', () => {
  it('encaixa o chat na área visível enquanto o teclado está aberto', () => {
    const view = Object.assign(new EventTarget(), { height: window.innerHeight, offsetTop: 0, scale: 1 });
    vi.stubGlobal('visualViewport', view);
    vi.stubGlobal('scrollTo', vi.fn());
    cleanup();
    render(<Atendimento />);
    const root = document.documentElement;
    const resize = (height: number) => {
      view.height = height;
      view.dispatchEvent(new Event('resize'));
    };

    resize(window.innerHeight - 300);
    expect(root.classList.contains('chat-keyboard')).toBe(false);

    document.querySelector<HTMLTextAreaElement>('#chat-msg')!.focus();
    resize(window.innerHeight - 300);
    expect(root.classList.contains('chat-keyboard')).toBe(true);
    expect(root.style.getPropertyValue('--vv-height')).toBe(`${window.innerHeight - 300}px`);

    resize(window.innerHeight);
    expect(root.classList.contains('chat-keyboard')).toBe(false);
    vi.unstubAllGlobals();
  });
});
