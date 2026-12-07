import { describe, expect, it } from 'vitest';
import type { OrderView } from '../src/domain/orderStatus';
import { repairProgress } from '../src/domain/repairProgress';

const NORMAL = ['Em análise', 'Orçamento', 'Conserto', 'Pronto para retirada', 'Entregue'];
const REPROVED = ['Em análise', 'Orçamento', 'Não aprovado'];
const WARRANTY = ['Em reparo na garantia', 'Pronto para retirada', 'Entregue'];

const order = (repairStatus: number, status: number, enterprise = 1): OrderView =>
  ({ id: 1, productType: 1, repairStatus, status, enterprise });

describe('etapas do conserto', () => {
  it.each([
    ['em análise', order(1, 1), NORMAL, 0, 'Aguarde o orçamento.'],
    ['aguardando resposta', order(4, 2), NORMAL, 1, 'Aprove ou reprove o orçamento abaixo.'],
    ['aguardando peça', order(2, 2), NORMAL, 2, 'Avisaremos quando a peça chegar.'],
    ['peça pelo status 5', order(9, 5), NORMAL, 2, 'Avisaremos quando a peça chegar.'],
    ['pronto', order(2, 3), NORMAL, 3, 'Retire o aparelho no horário de atendimento.'],
    ['entregue', order(2, 4), NORMAL, 4, 'Nada a fazer.'],
    ['reprovado', order(3, 2), REPROVED, 2, 'Retire o aparelho em até 2 dias úteis.'],
    ['garantia em reparo', order(1, 1, 16), WARRANTY, 0, 'Avisaremos quando estiver pronto.'],
    ['garantia sem botões de aprovação', order(4, 2, 16), WARRANTY, 0, 'Avisaremos quando estiver pronto.'],
    ['garantia pronta', order(2, 3, 16), WARRANTY, 1, 'Retire o aparelho no horário de atendimento.'],
    ['garantia entregue', order(2, 4, 16), WARRANTY, 2, 'Nada a fazer.'],
  ])('%s', (_case, view, steps, current, next) => {
    expect(repairProgress(view)).toEqual({ steps, current, next });
  });

  it('situação desconhecida não mostra etapas', () => {
    expect(repairProgress(order(9, 9))).toEqual({ steps: [], current: -1, next: 'Fale com a loja para saber mais.' });
  });
});
