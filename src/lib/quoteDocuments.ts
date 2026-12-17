import { jsPDF } from 'jspdf';
import { formatCnpjDisplay } from './cnpj';
import { formatCurrencyBRL, formatDateBR } from './formatters';
import {
  PART_TYPE_LABELS,
  QUOTE_STATUS_LABELS,
  VIDROVEL_OFFICIAL_DEFAULTS,
} from './vidrovelConstants';
import { CompanySettings, Quote, QuoteLineItem } from '../types/vidrovel';

export type PdfDetailMode = 'completo' | 'simplificado';

export function buildWhatsAppQuoteMessage(
  quote: Quote,
  items: QuoteLineItem[],
  company: CompanySettings | null
): string {
  const compName = company?.name || VIDROVEL_OFFICIAL_DEFAULTS.name;
  const compPhone = company?.phone || VIDROVEL_OFFICIAL_DEFAULTS.phone;
  const compAddress = company?.address || VIDROVEL_OFFICIAL_DEFAULTS.address;
  const compSite = company?.website || VIDROVEL_OFFICIAL_DEFAULTS.website;

  const principalProducts = items.filter(
    (i) => i.itemKind === 'produto' && i.alternativeGroup === 'principal'
  );
  const optA = items.filter(
    (i) => i.itemKind === 'produto' && i.alternativeGroup === 'A'
  );
  const optB = items.filter(
    (i) => i.itemKind === 'produto' && i.alternativeGroup === 'B'
  );
  const services = items.filter((i) => i.itemKind === 'servico');
  const optionals = items.filter((i) => i.itemKind === 'opcional');

  const lines: string[] = [];
  lines.push(`*${compName.toUpperCase()}*`);
  lines.push(`Orçamento Nº *${quote.quoteNumber}* (v${quote.version})`);
  lines.push(`Data: ${formatDateBR(quote.createdAt || new Date())}`);
  lines.push('');
  lines.push(`*Cliente:* ${quote.clientName}`);
  lines.push(
    `*Veículo:* ${quote.vehicleBrand} ${quote.vehicleModel}${quote.vehicleYear ? ` ${quote.vehicleYear}` : ''}${quote.vehiclePlate ? ` · Placa ${quote.vehiclePlate}` : ''}`
  );
  lines.push('');

  if (principalProducts.length > 0) {
    lines.push('*Itens Principais:*');
    principalProducts.forEach((item) => {
      const tag = item.partType ? ` [${PART_TYPE_LABELS[item.partType]}]` : '';
      lines.push(
        `• ${item.quantity}x ${item.name}${tag} — *${formatCurrencyBRL(item.totalPrice)}*`
      );
    });
    lines.push('');
  }

  if (optA.length > 0) {
    lines.push('*Opção A (Alternativa 1):*');
    optA.forEach((item) => {
      const tag = item.partType ? ` [${PART_TYPE_LABELS[item.partType]}]` : '';
      lines.push(
        `• ${item.quantity}x ${item.name}${tag} — *${formatCurrencyBRL(item.totalPrice)}*`
      );
    });
    lines.push(`Subtotal Opção A: ${formatCurrencyBRL(quote.subtotalOptionA)}`);
    lines.push('');
  }

  if (optB.length > 0) {
    lines.push('*Opção B (Alternativa 2):*');
    optB.forEach((item) => {
      const tag = item.partType ? ` [${PART_TYPE_LABELS[item.partType]}]` : '';
      lines.push(
        `• ${item.quantity}x ${item.name}${tag} — *${formatCurrencyBRL(item.totalPrice)}*`
      );
    });
    lines.push(`Subtotal Opção B: ${formatCurrencyBRL(quote.subtotalOptionB)}`);
    lines.push('');
  }

  if (services.length > 0) {
    lines.push('*Instalação e Serviços:*');
    services.forEach((srv) => {
      lines.push(
        srv.includedInProductPrice
          ? `• ${srv.name} — _Incluso no valor da peça_`
          : `• ${srv.name} — *${formatCurrencyBRL(srv.totalPrice)}*`
      );
    });
    lines.push('');
  }

  if (optionals.length > 0) {
    lines.push('*Itens Opcionais (à escolha):*');
    optionals.forEach((opt) => {
      const status = opt.selectedByClient ? ' [Selecionado]' : ' [Opcional]';
      lines.push(
        `• ${opt.quantity}x ${opt.name}${status} — ${formatCurrencyBRL(opt.totalPrice)}`
      );
    });
    lines.push('');
  }

  if (quote.discountAmount > 0) {
    lines.push(`Desconto aplicado: -${formatCurrencyBRL(quote.discountAmount)}`);
  }

  if (optA.length > 0 && optB.length > 0) {
    const selectedOptServices = quote.subtotalServices + quote.subtotalOptionals - quote.discountAmount;
    lines.push(
      `*Total escolhendo Opção A:* ${formatCurrencyBRL(Math.max(0, quote.subtotalPrincipal + quote.subtotalOptionA + selectedOptServices))}`
    );
    lines.push(
      `*Total escolhendo Opção B:* ${formatCurrencyBRL(Math.max(0, quote.subtotalPrincipal + quote.subtotalOptionB + selectedOptServices))}`
    );
    lines.push(
      `_(Alternativa principal considerada no orçamento: Opção ${quote.selectedAlternative === 'unica' ? 'A' : quote.selectedAlternative})_`
    );
  } else {
    lines.push(`*VALOR TOTAL: ${formatCurrencyBRL(quote.totalPrincipal)}*`);
  }

  lines.push('');
  lines.push('*Condições Comerciais:*');
  if (quote.executionTime) lines.push(`• Prazo de execução: ${quote.executionTime}`);
  if (quote.stockAvailability) lines.push(`• Disponibilidade: ${quote.stockAvailability}`);
  if (quote.paymentMethods) lines.push(`• Pagamento: ${quote.paymentMethods}`);
  if (quote.installments) lines.push(`• Parcelamento: ${quote.installments}`);
  if (quote.warranty) lines.push(`• Garantia: ${quote.warranty}`);
  if (quote.validUntil) lines.push(`• Validade do orçamento: ${formatDateBR(quote.validUntil)}`);
  if (quote.notes) {
    lines.push('');
    lines.push(`Obs.: ${quote.notes}`);
  }

  lines.push('');
  lines.push(`${compAddress}`);
  lines.push(`Tel.: ${compPhone} | ${compSite}`);

  return lines.join('\n');
}

export function generateQuotePdf(
  quote: Quote,
  items: QuoteLineItem[],
  company: CompanySettings | null,
  mode: PdfDetailMode
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  let y = 16;

  const compName = company?.name || VIDROVEL_OFFICIAL_DEFAULTS.name;
  const compSegment = company?.segment || VIDROVEL_OFFICIAL_DEFAULTS.segment;
  const compAddress = company?.address || VIDROVEL_OFFICIAL_DEFAULTS.address;
  const compPhone = company?.phone || VIDROVEL_OFFICIAL_DEFAULTS.phone;
  const compSite = company?.website || VIDROVEL_OFFICIAL_DEFAULTS.website;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 20) {
      doc.addPage();
      y = 18;
    }
  };

  // Header
  let textStartX = margin;
  if (company?.logoDataUrl && company.logoDataUrl.startsWith('data:image/')) {
    try {
      const format = company.logoDataUrl.includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(company.logoDataUrl, format, margin, y, 28, 14);
      textStartX = margin + 32;
    } catch {
      // Ignore invalid logo image
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(compName, textStartX, y + 5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(compSegment, textStartX, y + 10);
  doc.text(`Tel.: ${compPhone}${company?.whatsapp ? ` · WhatsApp: ${company.whatsapp}` : ''}`, textStartX, y + 14.5);

  // Right quote number box
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(12, 74, 110);
  doc.text(`ORÇAMENTO ${quote.quoteNumber}`, pageWidth - margin, y + 5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Versão ${quote.version} · Emissão: ${formatDateBR(quote.createdAt || new Date())}`,
    pageWidth - margin,
    y + 10,
    { align: 'right' }
  );
  doc.text(
    `Situação: ${QUOTE_STATUS_LABELS[quote.status]}`,
    pageWidth - margin,
    y + 14.5,
    { align: 'right' }
  );

  y += 20;
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  // Client & Vehicle Summary
  doc.setFillColor(248, 250, 252);
  doc.rect(margin, y, contentWidth, 22, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.rect(margin, y, contentWidth, 22, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('DADOS DO CLIENTE', margin + 3, y + 5);
  doc.text('VEÍCULO', margin + contentWidth / 2 + 3, y + 5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text(`Nome: ${quote.clientName}`, margin + 3, y + 10);
  doc.text(
    `Contato: ${quote.clientPhone || '—'}${quote.clientDocument ? ` · Doc.: ${formatCnpjDisplay(quote.clientDocument)}` : ''}`,
    margin + 3,
    y + 14.5
  );
  if (quote.clientEmail) {
    doc.text(`E-mail: ${quote.clientEmail}`, margin + 3, y + 19);
  }

  const vehTitle = `${quote.vehicleBrand} ${quote.vehicleModel}`;
  doc.text(`Modelo: ${vehTitle}`, margin + contentWidth / 2 + 3, y + 10);
  doc.text(
    `Ano: ${quote.vehicleYear || '—'}`,
    margin + contentWidth / 2 + 3,
    y + 14.5
  );
  if (quote.vehiclePlate) {
    doc.text(`Placa: ${quote.vehiclePlate}`, margin + contentWidth / 2 + 3, y + 19);
  }

  y += 28;

  const renderSectionTable = (
    title: string,
    sectionItems: QuoteLineItem[],
    subtotalLabel?: string,
    subtotalVal?: number
  ) => {
    if (sectionItems.length === 0) return;
    ensureSpace(22);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(12, 74, 110);
    doc.text(title, margin, y);
    y += 3;

    // Header row
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, y, contentWidth, 6.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text('ITEM / DESCRIÇÃO', margin + 2, y + 4.3);
    doc.text('QTD', margin + 122, y + 4.3, { align: 'right' });
    doc.text('UNITÁRIO', margin + 148, y + 4.3, { align: 'right' });
    doc.text('TOTAL', pageWidth - margin - 2, y + 4.3, { align: 'right' });
    y += 7.5;

    sectionItems.forEach((item) => {
      const descLines =
        mode === 'completo' && item.description
          ? doc.splitTextToSize(item.description, 108)
          : [];
      const rowHeight = 6 + descLines.length * 3.6;
      ensureSpace(rowHeight + 4);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      const partTag =
        item.partType && item.partType !== 'servico'
          ? ` (${PART_TYPE_LABELS[item.partType]})`
          : '';
      const label = `${item.code ? `[${item.code}] ` : ''}${item.name}${partTag}`;
      doc.text(doc.splitTextToSize(label, 108)[0], margin + 2, y + 3.8);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.text(String(item.quantity), margin + 122, y + 3.8, { align: 'right' });

      if (item.itemKind === 'servico' && item.includedInProductPrice) {
        doc.text('Incluso', margin + 148, y + 3.8, { align: 'right' });
        doc.text('Incluso', pageWidth - margin - 2, y + 3.8, { align: 'right' });
      } else {
        doc.text(formatCurrencyBRL(item.unitPrice), margin + 148, y + 3.8, {
          align: 'right',
        });
        doc.setFont('helvetica', 'bold');
        doc.text(formatCurrencyBRL(item.totalPrice), pageWidth - margin - 2, y + 3.8, {
          align: 'right',
        });
      }

      if (descLines.length > 0) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text(descLines, margin + 2, y + 7.5);
      }

      y += rowHeight;
      doc.setDrawColor(241, 245, 249);
      doc.line(margin, y, pageWidth - margin, y);
      y += 1.5;
    });

    if (subtotalLabel && subtotalVal !== undefined) {
      ensureSpace(8);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(
        `${subtotalLabel}: ${formatCurrencyBRL(subtotalVal)}`,
        pageWidth - margin - 2,
        y + 4,
        { align: 'right' }
      );
      y += 7;
    }

    y += 3;
  };

  const principalProducts = items.filter(
    (i) => i.itemKind === 'produto' && i.alternativeGroup === 'principal'
  );
  const optA = items.filter((i) => i.itemKind === 'produto' && i.alternativeGroup === 'A');
  const optB = items.filter((i) => i.itemKind === 'produto' && i.alternativeGroup === 'B');
  const services = items.filter((i) => i.itemKind === 'servico');
  const optionals = items.filter((i) => i.itemKind === 'opcional');

  renderSectionTable('PRODUTOS E PEÇAS', principalProducts);
  renderSectionTable(
    'OPÇÃO A — ALTERNATIVA COMERCIAL 1',
    optA,
    'Subtotal Opção A',
    quote.subtotalOptionA
  );
  renderSectionTable(
    'OPÇÃO B — ALTERNATIVA COMERCIAL 2',
    optB,
    'Subtotal Opção B',
    quote.subtotalOptionB
  );
  renderSectionTable('INSTALAÇÃO E SERVIÇOS', services);
  renderSectionTable(
    'ITENS OPCIONAIS (CONTRATAÇÃO À PARTE)',
    optionals,
    'Total Opcionais Selecionados',
    quote.subtotalOptionals
  );

  // Totals block
  ensureSpace(26);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  const hasBothAlternatives = optA.length > 0 && optB.length > 0;
  const totalsBoxH = hasBothAlternatives ? 24 : 18;
  doc.rect(margin, y, contentWidth, totalsBoxH, 'FD');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  if (quote.discountAmount > 0) {
    doc.text(
      `Desconto comercial: -${formatCurrencyBRL(quote.discountAmount)}`,
      margin + 4,
      y + 6
    );
  }
  doc.text(`Responsável: ${quote.responsibleName}`, margin + 4, y + 12);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  if (hasBothAlternatives) {
    const extra = quote.subtotalServices + quote.subtotalOptionals - quote.discountAmount;
    const totA = Math.max(0, quote.subtotalPrincipal + quote.subtotalOptionA + extra);
    const totB = Math.max(0, quote.subtotalPrincipal + quote.subtotalOptionB + extra);
    doc.text(
      `Total com Opção A: ${formatCurrencyBRL(totA)}`,
      pageWidth - margin - 4,
      y + 7,
      { align: 'right' }
    );
    doc.text(
      `Total com Opção B: ${formatCurrencyBRL(totB)}`,
      pageWidth - margin - 4,
      y + 13,
      { align: 'right' }
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'As opções A e B são alternativas independentes e não se somam.',
      pageWidth - margin - 4,
      y + 19.5,
      { align: 'right' }
    );
  } else {
    doc.text(
      `TOTAL DO ORÇAMENTO: ${formatCurrencyBRL(quote.totalPrincipal)}`,
      pageWidth - margin - 4,
      y + 11,
      { align: 'right' }
    );
  }

  y += totalsBoxH + 6;

  // Commercial Conditions
  const condLines: Array<[string, string]> = [];
  if (quote.paymentMethods) condLines.push(['Formas de pagamento', quote.paymentMethods]);
  if (quote.installments) condLines.push(['Parcelamento', quote.installments]);
  if (quote.executionTime) condLines.push(['Prazo de execução', quote.executionTime]);
  if (quote.stockAvailability) condLines.push(['Disponibilidade', quote.stockAvailability]);
  if (quote.warranty) condLines.push(['Garantia', quote.warranty]);
  if (quote.validUntil) condLines.push(['Validade da proposta', formatDateBR(quote.validUntil)]);

  if (condLines.length > 0) {
    ensureSpace(16 + condLines.length * 5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(12, 74, 110);
    doc.text('CONDIÇÕES COMERCIAIS', margin, y);
    y += 5;

    condLines.forEach(([label, val]) => {
      const wrapped = doc.splitTextToSize(`${label}: ${val}`, contentWidth);
      ensureSpace(wrapped.length * 4 + 2);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 4.2 + 1;
    });
    y += 2;
  }

  if (mode === 'completo' && (quote.notes || quote.specialConditions)) {
    const obsText = [quote.notes, quote.specialConditions].filter(Boolean).join('\n');
    const wrappedObs = doc.splitTextToSize(obsText, contentWidth);
    ensureSpace(12 + wrappedObs.length * 4);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(12, 74, 110);
    doc.text('OBSERVAÇÕES E CONDIÇÕES ESPECIAIS', margin, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    doc.text(wrappedObs, margin, y);
  }

  // Footer on all pages
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`${compName} · ${compAddress}`, margin, pageHeight - 10);
    doc.text(
      `Tel.: ${compPhone} · ${compSite} · Pág. ${i}/${pageCount}`,
      pageWidth - margin,
      pageHeight - 10,
      { align: 'right' }
    );
  }

  doc.save(`${quote.quoteNumber}-v${quote.version}-${mode}.pdf`);
}
