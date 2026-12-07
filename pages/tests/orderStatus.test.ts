import { describe, expect, it } from 'vitest';
import { approvalTerms, badge, content, type OrderView } from '../src/domain/orderStatus';

const order = (over: Partial<OrderView> = {}): OrderView => ({
  id: 1, productType: 1, status: 2, repairStatus: 4, enterprise: 1, totalAmount: 350.5, result: 1, ...over,
});

type O = OrderView;
const isWarranty = (o: O) => o.enterprise === 16;
const isPending = (o: O) => o.repairStatus === 1 && o.status === 1;
const isWaiting = (o: O) => o.repairStatus === 4 && o.status === 2;
const isWaitPart = (o: O) => (o.repairStatus === 2 && o.status === 2) || o.status === 5;
const isPickup = (o: O) => (o.repairStatus === 2 && o.status === 3) || o.status === 6;
const isReproved = (o: O) => o.repairStatus === 3;
const isDelivered = (o: O) => o.status === 4;
const hasDetails = (o: O) => isWaiting(o) || isWaitPart(o) || isPickup(o) || isReproved(o) || isDelivered(o);

function legacyBadge(o: O) {
  if (isDelivered(o)) return { text: 'Entregue', className: 'pill-delivered' };
  if (isPickup(o)) return { text: 'Pronto para Retirada', className: 'pill-ready' };
  if (isReproved(o)) return { text: 'Reprovado', className: 'pill-reproved' };
  if (isWaitPart(o)) return { text: 'Aguardando Peça', className: 'pill-waiting' };
  if (isWaiting(o)) return { text: 'Aguardando Resposta', className: 'pill-pending' };
  if (isWarranty(o)) return { text: 'Garantia', className: 'pill-warranty' };
  if (isPending(o)) return { text: 'Em Análise', className: 'pill-pending' };
  return { text: 'Em Andamento', className: 'pill-waiting' };
}

function legacyContent(o: O) {
  if (isWarranty(o)) return { kind: 'message', start: isPickup(o) ? 'Seu produto já está pronto' : 'Seu produto está em processo de reparo sob garantia', actions: false };
  if (isPending(o)) return { kind: 'message', start: 'Seu equipamento está em análise técnica', actions: false };
  if (!hasDetails(o)) return { kind: 'empty', start: null, actions: false };
  const start = isWaiting(o) ? null
    : isWaitPart(o) ? 'Estamos aguardando a chegada da peça'
    : isPickup(o) ? 'Seu produto está pronto para retirada'
    : isReproved(o) ? 'Orçamento não aprovado'
    : isDelivered(o) ? 'Agradecemos pela confiança' : null;
  return { kind: 'details', start, actions: isWaiting(o) };
}

const combos = [1, 2, 3, 4, 5, 6].flatMap((status) =>
  [1, 2, 3, 4].flatMap((repairStatus) =>
    [1, 16].map((enterprise) => ({ status, repairStatus, enterprise }))));

describe('regras de /consultar', () => {
  it('cobre as 48 combinações', () => expect(combos).toHaveLength(48));

  it.each(combos)('situação $status, resposta $repairStatus, empresa $enterprise', (combo) => {
    const o = order(combo);
    expect(badge(o)).toEqual(legacyBadge(o));
    const c = content(o);
    const expected = legacyContent(o);
    expect(c.kind).toBe(expected.kind);
    const message = c.kind === 'empty' ? null : c.message;
    if (expected.start) expect(message?.text.startsWith(expected.start)).toBe(true);
    else expect(message).toBeNull();
    expect(c.kind === 'details' && c.actions).toBe(expected.actions);
  });

  it.each([
    [0, 'R$ 0', null],
    [280, 'R$ 280', null],
    [280.01, 'R$ 280,01', /^Ou 2× de R\$ 140,0[01] sem juros no cartão$/],
    [350, 'R$ 350', /^Ou 2× de R\$ 175,00 sem juros no cartão$/],
    [350.5, 'R$ 350,5', /^Ou 2× de R\$ 175,25 sem juros no cartão$/],
  ])('formata o total %s', (totalAmount, amount, installment) => {
    const c = content(order({ totalAmount }));
    if (c.kind !== 'details') throw new Error('esperava detalhes');
    expect(c.total?.amount).toBe(amount);
    if (installment) expect(c.total?.installment).toMatch(installment);
    else expect(c.total?.installment).toBeNull();
  });

  it('usa os textos de reserva', () => {
    const c = content(order({ estimateMessage: '', guarantee: null, result: null, totalAmount: null }));
    expect(c).toMatchObject({ kind: 'details', details: 'Nenhuma observação.', guarantee: null, result: null, total: null });
    expect(content(order({ result: 9 }))).toMatchObject({ result: '9' });
  });

  it('monta o texto do sinal de 50%', () => {
    expect(approvalTerms(order())).toBe('50% do valor (R$ 175,25)');
    expect(approvalTerms(order({ totalAmount: 0 }))).toBe('50% do valor');
    expect(approvalTerms(order({ status: 4 }))).toBe('50% do valor');
  });
});
