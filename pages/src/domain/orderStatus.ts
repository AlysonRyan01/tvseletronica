import { PATHS } from '../components/icons';

export interface OrderView {
  id: number;
  customerName?: string | null;
  productType: number;
  productBrand?: string | null;
  estimateMessage?: string | null;
  guarantee?: string | null;
  totalAmount?: number | null;
  status: number;
  result?: number | null;
  repairStatus: number;
  enterprise: number;
}

export interface Message { tone: 'blue' | 'green' | 'amber' | 'red'; icon: string; text: string }

export type OrderContent =
  | { kind: 'empty' }
  | { kind: 'message'; message: Message }
  | {
      kind: 'details';
      result: string | null;
      details: string;
      guarantee: string | null;
      total: { amount: string; installment: string | null } | null;
      actions: boolean;
      message: Message | null;
    };

export const PRODUCT: Record<number, string> = {
  1: 'TV', 2: 'TV-BOX', 5: 'Controle Remoto', 6: 'Som', 10: 'Caixa Acústica', 18: 'Microondas',
  19: 'Fonte', 20: 'Bases', 21: 'Placa Fonte', 22: 'Placa Principal',
};
const RESULT: Record<number, string> = { 1: 'Tem conserto', 2: 'Não tem conserto', 3: 'Não apresentou defeito' };

const isWarranty = (o: OrderView) => o.enterprise === 16;
const isPending = (o: OrderView) => o.repairStatus === 1 && o.status === 1;
const isWaiting = (o: OrderView) => o.repairStatus === 4 && o.status === 2;
const isWaitPart = (o: OrderView) => (o.repairStatus === 2 && o.status === 2) || o.status === 5;
const isPickup = (o: OrderView) => (o.repairStatus === 2 && o.status === 3) || o.status === 6;
const isReproved = (o: OrderView) => o.repairStatus === 3;
const isDelivered = (o: OrderView) => o.status === 4;

export function badge(o: OrderView): { text: string; className: string } {
  const pill = (text: string, className: string) => ({ text, className });
  if (isDelivered(o)) return pill('Entregue', 'pill-delivered');
  if (isPickup(o)) return pill('Pronto para Retirada', 'pill-ready');
  if (isReproved(o)) return pill('Reprovado', 'pill-reproved');
  if (isWaitPart(o)) return pill('Aguardando Peça', 'pill-waiting');
  if (isWaiting(o)) return pill('Aguardando Resposta', 'pill-pending');
  if (isWarranty(o)) return pill('Garantia', 'pill-warranty');
  if (isPending(o)) return pill('Em Análise', 'pill-pending');
  return pill('Em Andamento', 'pill-waiting');
}

const money = (value: number) => value.toFixed(2).replace('.', ',');

function statusMessage(o: OrderView): Message | null {
  if (isWaitPart(o))
    return { tone: 'amber', icon: PATHS.clock, text: 'Estamos aguardando a chegada da peça. Assim que chegar continuaremos o serviço e avisaremos você!' };
  if (isPickup(o))
    return { tone: 'green', icon: PATHS.check, text: 'Seu produto está pronto para retirada! Venha nos visitar durante o horário de atendimento.' };
  if (isReproved(o))
    return { tone: 'red', icon: PATHS.alert, text: 'Orçamento não aprovado. Seu aparelho estará disponível para retirada em até 2 dias úteis.' };
  if (isDelivered(o))
    return { tone: 'green', icon: 'M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z', text: 'Agradecemos pela confiança! Qualquer necessidade futura, estaremos sempre à disposição.' };
  return null;
}

export function content(o: OrderView): OrderContent {
  if (isWarranty(o)) {
    return {
      kind: 'message',
      message: isPickup(o)
        ? { tone: 'green', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z', text: 'Seu produto já está pronto para retirada! Venha nos visitar durante o horário de atendimento.' }
        : { tone: 'blue', icon: PATHS.info, text: 'Seu produto está em processo de reparo sob garantia. Assim que estiver pronto, entraremos em contato!' },
    };
  }
  if (isPending(o)) {
    return {
      kind: 'message',
      message: { tone: 'amber', icon: PATHS.clock, text: 'Seu equipamento está em análise técnica. Em breve você receberá o orçamento. Agradecemos a paciência!' },
    };
  }
  if (!(isWaiting(o) || isWaitPart(o) || isPickup(o) || isReproved(o) || isDelivered(o))) return { kind: 'empty' };

  const total = o.totalAmount;
  return {
    kind: 'details',
    result: o.result != null ? RESULT[o.result] || String(o.result) : null,
    details: o.estimateMessage || 'Nenhuma observação.',
    guarantee: o.guarantee || null,
    total: total != null
      ? {
          amount: `R$ ${String(total).replace('.', ',')}`,
          installment: total > 280 ? `Ou 2× de R$ ${money(total / 2)} sem juros no cartão` : null,
        }
      : null,
    actions: isWaiting(o),
    message: isWaiting(o) ? null : statusMessage(o),
  };
}

export function approvalTerms(o: OrderView): string {
  return isWaiting(o) && o.totalAmount ? `50% do valor (R$ ${money(o.totalAmount / 2)})` : '50% do valor';
}
