import { badge, type OrderView } from './orderStatus';

const NORMAL = ['Em análise', 'Orçamento', 'Conserto', 'Pronto para retirada', 'Entregue'];
const REPROVED = ['Em análise', 'Orçamento', 'Não aprovado'];
const WARRANTY = ['Em reparo na garantia', 'Pronto para retirada', 'Entregue'];

const PICKUP = 'Retire o aparelho no horário de atendimento.';
const DONE = 'Nada a fazer.';

export interface RepairProgress { steps: string[]; current: number; next: string }

const at = (steps: string[], current: number, next: string): RepairProgress => ({ steps, current, next });

export function repairProgress(order: OrderView): RepairProgress {
  const status = badge(order).text;
  if (order.enterprise === 16) {
    if (status === 'Entregue') return at(WARRANTY, 2, DONE);
    if (status === 'Pronto para Retirada') return at(WARRANTY, 1, PICKUP);
    return at(WARRANTY, 0, 'Avisaremos quando estiver pronto.');
  }
  switch (status) {
    case 'Em Análise': return at(NORMAL, 0, 'Aguarde o orçamento.');
    case 'Aguardando Resposta': return at(NORMAL, 1, 'Aprove ou reprove o orçamento abaixo.');
    case 'Aguardando Peça': return at(NORMAL, 2, 'Avisaremos quando a peça chegar.');
    case 'Pronto para Retirada': return at(NORMAL, 3, PICKUP);
    case 'Entregue': return at(NORMAL, 4, DONE);
    case 'Reprovado': return at(REPROVED, 2, 'Retire o aparelho em até 2 dias úteis.');
    default: return at([], -1, 'Fale com a loja para saber mais.');
  }
}
