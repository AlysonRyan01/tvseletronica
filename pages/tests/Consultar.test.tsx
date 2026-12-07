import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Consultar } from '../src/pages/Consultar';
import { approveEstimate, getServiceOrder, rejectEstimate } from '../src/services/api';

vi.mock('../src/services/api');

const waiting = {
  id: 24, customerName: 'MARIA', productType: 1, productBrand: 'LG', estimateMessage: 'Troca <b>da fonte</b>',
  guarantee: '90 DIAS', totalAmount: 350.5, status: 2, repairStatus: 4, result: 1, enterprise: 1,
};
const flush = () => act(async () => { await Promise.resolve(); });
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const actions = () => document.getElementById('os-actions')!.style.display;
const navigate = vi.fn();

async function open(query: string) {
  window.history.replaceState(null, '', `/consultar${query}`);
  render(<Consultar navigate={navigate} />);
  await flush();
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetAllMocks();
  vi.mocked(getServiceOrder).mockResolvedValue({ success: true, data: { data: waiting, isSuccess: true } });
});
afterEach(() => vi.useRealTimers());

describe('/consultar', () => {
  it('mostra os dados da ordem', async () => {
    await open('?id=24&code=abc');
    expect(getServiceOrder).toHaveBeenCalledWith('24', 'abc');
    for (const text of ['#24', 'MARIA', 'TV', 'LG', 'Aguardando Resposta', 'Tem conserto', '90 DIAS', 'R$ 350,5'])
      expect(screen.getByText(text)).toBeTruthy();
    expect(actions()).toBe('block');
  });

  it('exibe o texto do serviço sem interpretar HTML', async () => {
    await open('?id=24&code=abc');
    expect(screen.getByText('Troca <b>da fonte</b>')).toBeTruthy();
    expect(document.querySelector('.order-detail-box b')).toBeNull();
  });

  it('aceita Id e Code', async () => {
    await open('?Id=24&Code=abc');
    expect(getServiceOrder).toHaveBeenCalledWith('24', 'abc');
  });

  it.each(['', '?id=24', '?code=abc'])('link inválido com "%s"', async (query) => {
    await open(query);
    expect(screen.getByText('Link Inválido')).toBeTruthy();
    expect(getServiceOrder).not.toHaveBeenCalled();
  });

  it.each([
    [{ success: false as const, message: 'x' }],
    [{ success: true as const, data: null }],
    [{ success: true as const, data: { data: { id: 0 } } }],
  ])('OS não encontrada: %j', async (result) => {
    vi.mocked(getServiceOrder).mockResolvedValue(result);
    await open('?id=1&code=a');
    expect(screen.getByText('OS não encontrada')).toBeTruthy();
  });

  it('não aprova sem o aceite dos termos', async () => {
    await open('?id=24&code=abc');
    click('Aprovar Orçamento');
    click('Confirmar Aprovação');
    expect(screen.getByText('Você precisa concordar com os termos para continuar.')).toBeTruthy();
    expect(approveEstimate).not.toHaveBeenCalled();
  });

  it('aprova, avisa e volta à home após 3,5 s', async () => {
    vi.mocked(approveEstimate).mockResolvedValue({ success: true, data: {} });
    await open('?id=24&code=abc');
    click('Aprovar Orçamento');
    fireEvent.click(screen.getByRole('checkbox'));
    click('Confirmar Aprovação');
    await flush();
    expect(approveEstimate).toHaveBeenCalledWith('24', 'abc');
    expect(screen.getByText('Orçamento aprovado! Iniciaremos o reparo em breve.')).toBeTruthy();
    await act(async () => { vi.advanceTimersByTime(3499); });
    expect(navigate).not.toHaveBeenCalled();
    await act(async () => { vi.advanceTimersByTime(1); });
    expect(navigate).toHaveBeenCalledWith('/index.html');
  });

  it('reprova depois da confirmação, mostrando o progresso', async () => {
    let finish!: () => void;
    vi.mocked(rejectEstimate).mockReturnValue(new Promise((r) => { finish = () => r({ success: true, data: {} }); }));
    await open('?id=24&code=abc');
    click('Reprovar Orçamento');
    expect(rejectEstimate).not.toHaveBeenCalled();
    click('Confirmar');
    expect(actions()).toBe('none');
    expect(document.getElementById('os-loading')!.style.display).toBe('block');
    await act(async () => finish());
    expect(screen.getByText('Orçamento reprovado. Seu aparelho estará disponível em breve.')).toBeTruthy();
  });

  it('destaca o próximo passo e a etapa atual', async () => {
    await open('?id=24&code=abc');
    expect(screen.getByText('Aprove ou reprove o orçamento abaixo.')).toBeTruthy();
    const current = document.querySelector('[aria-current="step"]')!;
    expect(current.textContent).toContain('Orçamento');
    expect(document.querySelectorAll('[aria-current="step"]')).toHaveLength(1);
    expect(document.querySelectorAll('h1')).toHaveLength(1);
  });

  it.each([
    ['Reprovar Orçamento', 'Confirmar Reprovação'],
    ['Aprovar Orçamento', 'Confirmar Aprovação'],
  ])('%s abre um diálogo que recebe o foco e fecha com Esc', async (button, title) => {
    await open('?id=24&code=abc');
    const trigger = screen.getByRole('button', { name: button });
    trigger.focus();
    fireEvent.click(trigger);
    const dialog = screen.getByRole('dialog', { name: title });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.contains(document.activeElement)).toBe(true);
    const focusable = [...dialog.querySelectorAll<HTMLElement>('button, input')];
    focusable[focusable.length - 1].focus();
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' });
    expect(document.activeElement).toBe(focusable[0]);
    fireEvent.keyDown(document.activeElement!, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(focusable[focusable.length - 1]);
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(approveEstimate).not.toHaveBeenCalled();
    expect(rejectEstimate).not.toHaveBeenCalled();
  });

  it.each(['', '?id=1&code=a'])('oferece o WhatsApp quando não há ordem: "%s"', async (query) => {
    vi.mocked(getServiceOrder).mockResolvedValue({ success: false, message: 'x' });
    await open(query);
    expect(screen.getByRole('link', { name: 'Falar no WhatsApp' }).getAttribute('href')).toBe('https://wa.me/5541992744920');
  });

  it('em caso de falha mostra o erro e devolve os botões', async () => {
    vi.mocked(rejectEstimate).mockResolvedValue({ success: false, message: 'Erro no servidor.' });
    await open('?id=24&code=abc');
    click('Reprovar Orçamento');
    click('Confirmar');
    await flush();
    expect(screen.getByText('Erro no servidor.')).toBeTruthy();
    expect(actions()).toBe('block');
  });
});
