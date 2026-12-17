import { roundCurrency } from './formatters';
import { AlternativeSelection, QuoteLineItem } from '../types/vidrovel';

export interface DraftQuoteLineItem {
  tempId: string;
  itemKind: QuoteLineItem['itemKind'];
  alternativeGroup: QuoteLineItem['alternativeGroup'];
  sourceId?: string;
  code?: string;
  name: string;
  description?: string;
  brand?: string;
  partType?: QuoteLineItem['partType'];
  condition?: QuoteLineItem['condition'];
  quantity: number;
  unitPrice: number;
  includedInProductPrice: boolean;
  selectedByClient: boolean;
}

export interface QuoteTotalsSummary {
  subtotalPrincipal: number;
  subtotalOptionA: number;
  subtotalOptionB: number;
  subtotalServices: number;
  subtotalOptionalsAll: number;
  subtotalOptionalsSelected: number;
  hasAlternatives: boolean;
  activeMainSubtotal: number;
  totalPrincipal: number;
  totalIfOptionA: number;
  totalIfOptionB: number;
}

export function calculateLineTotal(quantity: number, unitPrice: number, includedInProductPrice: boolean): number {
  if (includedInProductPrice) return 0;
  return roundCurrency(Math.max(0, quantity) * Math.max(0, unitPrice));
}

export function computeQuoteTotals(
  items: DraftQuoteLineItem[],
  selectedAlternative: AlternativeSelection,
  discountAmount: number
): QuoteTotalsSummary {
  let subtotalPrincipal = 0;
  let subtotalOptionA = 0;
  let subtotalOptionB = 0;
  let subtotalServices = 0;
  let subtotalOptionalsAll = 0;
  let subtotalOptionalsSelected = 0;

  let countA = 0;
  let countB = 0;

  for (const item of items) {
    const lineTotal = calculateLineTotal(
      item.quantity,
      item.unitPrice,
      item.itemKind === 'servico' && item.includedInProductPrice
    );

    if (item.itemKind === 'produto') {
      if (item.alternativeGroup === 'A') {
        subtotalOptionA = roundCurrency(subtotalOptionA + lineTotal);
        countA += 1;
      } else if (item.alternativeGroup === 'B') {
        subtotalOptionB = roundCurrency(subtotalOptionB + lineTotal);
        countB += 1;
      } else {
        subtotalPrincipal = roundCurrency(subtotalPrincipal + lineTotal);
      }
    } else if (item.itemKind === 'servico') {
      if (!item.includedInProductPrice) {
        subtotalServices = roundCurrency(subtotalServices + lineTotal);
      }
    } else if (item.itemKind === 'opcional') {
      subtotalOptionalsAll = roundCurrency(subtotalOptionalsAll + lineTotal);
      if (item.selectedByClient) {
        subtotalOptionalsSelected = roundCurrency(subtotalOptionalsSelected + lineTotal);
      }
    }
  }

  const hasAlternatives = countA > 0 || countB > 0;
  const safeDiscount = Math.max(0, roundCurrency(discountAmount || 0));

  let activeMainSubtotal = subtotalPrincipal;
  if (selectedAlternative === 'A') {
    activeMainSubtotal = roundCurrency(subtotalPrincipal + subtotalOptionA);
  } else if (selectedAlternative === 'B') {
    activeMainSubtotal = roundCurrency(subtotalPrincipal + subtotalOptionB);
  }

  const totalPrincipal = Math.max(
    0,
    roundCurrency(activeMainSubtotal + subtotalServices + subtotalOptionalsSelected - safeDiscount)
  );

  const totalIfOptionA = Math.max(
    0,
    roundCurrency(subtotalPrincipal + subtotalOptionA + subtotalServices + subtotalOptionalsSelected - safeDiscount)
  );

  const totalIfOptionB = Math.max(
    0,
    roundCurrency(subtotalPrincipal + subtotalOptionB + subtotalServices + subtotalOptionalsSelected - safeDiscount)
  );

  return {
    subtotalPrincipal,
    subtotalOptionA,
    subtotalOptionB,
    subtotalServices,
    subtotalOptionalsAll,
    subtotalOptionalsSelected,
    hasAlternatives,
    activeMainSubtotal,
    totalPrincipal,
    totalIfOptionA,
    totalIfOptionB,
  };
}
