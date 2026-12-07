import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Contato } from '../src/pages/Contato';
import { Orcamento } from '../src/pages/Orcamento';
import { sendSiteContact } from '../src/services/api';

vi.mock('../src/services/api');

const MB = 1024 * 1024;
const SENT = 'Mensagem enviada com sucesso! Entraremos em contato em breve.';
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const submit = async () => {
  await act(async () => { fireEvent.submit(document.querySelector('form')!); });
};
const button = () => document.querySelector<HTMLButtonElement>('button[type=submit]')!;
const file = (name: string, size = 10) => {
  const f = new File(['x'], name, { type: 'image/png' });
  Object.defineProperty(f, 'size', { value: size });
  return f;
};

function choose(id: string, files: File[]) {
  const input = document.getElementById(id) as HTMLInputElement;
  let current = files;
  Object.defineProperty(input, 'files', { configurable: true, get: () => current });
  input.form!.addEventListener('reset', () => { current = []; });
  fireEvent.change(input);
}

function fillBudget(label = [file('etiqueta.png')], defect = [file('defeito.png')]) {
  type('Nome completo', ' Maria ');
  type('Telefone', '41999990000');
  type('Descrição do defeito', ' Sem imagem ');
  choose('up-etiqueta', label);
  choose('up-defeito', defect);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetAllMocks();
  vi.mocked(sendSiteContact).mockResolvedValue({ success: true, data: {} });
});
afterEach(() => vi.useRealTimers());

describe('formulários', () => {
  it('contato envia os dados aparados', async () => {
    render(<Contato />);
    type('Nome', ' Maria ');
    type('Telefone', ' 41 9999 ');
    type('E-mail (opcional)', 'm@x.com');
    type('Mensagem (opcional)', ' Oi ');
    await submit();
    expect(sendSiteContact).toHaveBeenCalledWith({
      subject: 'Contato via site', name: 'Maria', phone: '41 9999', email: 'm@x.com', message: 'Oi', files: [],
    });
    expect(screen.getByText(SENT)).toBeTruthy();
  });

  it('orçamento envia "Defeito:" e todos os anexos na ordem', async () => {
    render(<Orcamento />);
    fillBudget();
    await submit();
    const sent = vi.mocked(sendSiteContact).mock.calls[0][0];
    expect(sent).toMatchObject({ subject: 'Orçamento via site', name: 'Maria', message: 'Defeito:\nSem imagem' });
    expect(sent.files.map((f) => f.name)).toEqual(['etiqueta.png', 'defeito.png']);
  });

  it.each([
    ['   ', '41', '', 'Nome e telefone são obrigatórios.'],
    ['Maria', '  ', '', 'Nome e telefone são obrigatórios.'],
    ['Maria', '41', 'sem-arroba', 'E-mail inválido.'],
  ])('valida nome "%s", telefone "%s", e-mail "%s"', async (name, phone, email, message) => {
    render(<Contato />);
    type('Nome', name);
    type('Telefone', phone);
    type('E-mail (opcional)', email);
    await submit();
    expect(screen.getByText(message)).toBeTruthy();
    expect(sendSiteContact).not.toHaveBeenCalled();
  });

  it('mantém a validação nativa do navegador', () => {
    render(<Contato />);
    expect(screen.getByLabelText('Nome').hasAttribute('required')).toBe(true);
    expect(screen.getByLabelText('Telefone').getAttribute('type')).toBe('tel');
    expect(screen.getByLabelText('E-mail (opcional)').getAttribute('type')).toBe('email');
  });

  const five = (prefix: string) => [1, 2, 3, 4, 5].map((n) => file(`${prefix}${n}.png`));

  it.each([
    ['sem descrição', () => { fillBudget(); type('Descrição do defeito', '  '); }, 'Descreva o defeito da TV.'],
    ['sem etiqueta', () => fillBudget([]), 'Anexe ao menos uma foto da etiqueta.'],
    ['sem defeito', () => fillBudget([file('a.png')], []), 'Anexe ao menos uma foto ou vídeo do defeito.'],
    ['11 arquivos', () => fillBudget(five('a'), [...five('b'), file('c.png')]), 'Envie no máximo 10 arquivos.'],
    ['arquivo grande', () => fillBudget([file('grande.png', 10 * MB + 1)]), '"grande.png" excede 10 MB.'],
    ['total grande', () => fillBudget([file('a', 10 * MB)], [file('b', 10 * MB), file('c', 5 * MB + 1)]), 'Os arquivos somam mais de 25 MB.'],
  ])('orçamento recusa: %s', async (_case, fill, message) => {
    render(<Orcamento />);
    fill();
    await submit();
    expect(screen.getByText(message)).toBeTruthy();
    expect(sendSiteContact).not.toHaveBeenCalled();
  });

  it.each([
    ['10 arquivos', five('a'), five('b')],
    ['10 MB cada e 25 MB no total', [file('a', 10 * MB)], [file('b', 10 * MB), file('c', 5 * MB)]],
  ])('orçamento aceita o limite: %s', async (_case, label, defect) => {
    render(<Orcamento />);
    fillBudget(label, defect);
    await submit();
    expect(sendSiteContact).toHaveBeenCalled();
  });

  it('mostra os nomes escolhidos e limpa tudo após o envio', async () => {
    render(<Orcamento />);
    fillBudget();
    expect(screen.getByText('etiqueta.png')).toBeTruthy();
    await submit();
    expect(screen.queryByText('etiqueta.png')).toBeNull();
    expect((screen.getByLabelText('Nome completo') as HTMLInputElement).value).toBe('');
  });

  it('esconde o botão durante o envio e bloqueia por 2 minutos', async () => {
    let finish!: () => void;
    vi.mocked(sendSiteContact).mockReturnValue(new Promise((r) => { finish = () => r({ success: true, data: {} }); }));
    render(<Contato />);
    type('Nome', 'Maria');
    type('Telefone', '41999');
    await submit();
    expect(button().style.display).toBe('none');
    expect(document.querySelector('.spinner')).toBeTruthy();
    await act(async () => finish());
    expect(document.querySelector('.spinner')).toBeNull();
    expect(button().disabled).toBe(true);
    expect(button().textContent).toBe('AGUARDE 02:00');
    for (let i = 0; i < 61; i++) await act(async () => { vi.advanceTimersByTime(1000); });
    expect(button().textContent).toBe('AGUARDE 00:59');
    for (let i = 0; i < 59; i++) await act(async () => { vi.advanceTimersByTime(1000); });
    expect(button().disabled).toBe(false);
    expect(button().textContent).toBe('Enviar Mensagem');
  });

  it('orçamento agrupa os campos em dados, defeito e fotos', () => {
    render(<Orcamento />);
    const groups = [...document.querySelectorAll('fieldset')];
    expect(groups.map((g) => g.querySelector('legend')!.textContent)).toEqual(['Seus dados', 'O defeito', 'Fotos']);
    expect(groups[0].querySelectorAll('input')).toHaveLength(3);
    expect(groups[1].querySelector('textarea')!.name).toBe('message');
    expect(groups[2].querySelectorAll('input[type=file]')).toHaveLength(2);
  });

  it('os campos de fotos abrem o seletor pelo teclado', () => {
    render(<Orcamento />);
    const input = document.getElementById('up-etiqueta') as HTMLInputElement;
    const opened = vi.fn();
    input.click = opened;
    const trigger = screen.getByRole('button', { name: /Fotos da Etiqueta da TV/ });
    expect(trigger.getAttribute('type')).toBe('button');
    fireEvent.click(trigger);
    expect(opened).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['contato', Contato],
    ['orçamento', Orcamento],
  ])('%s tem um título principal e todos os campos com rótulo visível', (_name, Page) => {
    render(<Page />);
    expect(document.querySelectorAll('h1')).toHaveLength(1);
    for (const field of document.querySelectorAll('input:not([type=file]), textarea'))
      expect(document.querySelector(`label[for="${field.id}"]`)?.textContent).toBeTruthy();
  });

  it('em caso de erro mostra a mensagem e não limpa', async () => {
    vi.mocked(sendSiteContact).mockResolvedValue({ success: false, message: 'Dados incorretos.' });
    render(<Contato />);
    type('Nome', 'Maria');
    type('Telefone', '41999');
    await submit();
    expect(screen.getByText('Dados incorretos.')).toBeTruthy();
    expect((screen.getByLabelText('Nome') as HTMLInputElement).value).toBe('Maria');
    expect(button().disabled).toBe(false);
  });
});
