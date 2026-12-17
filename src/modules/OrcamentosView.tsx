import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  History,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useData } from '../contexts/DataContext';
import { useOperator } from '../contexts/OperatorContext';
import {
  formatCurrencyBRL,
  formatDateBR,
  formatDateTimeBR,
} from '../lib/formatters';
import {
  buildWhatsAppQuoteMessage,
  generateQuotePdf,
} from '../lib/quoteDocuments';
import {
  buildMergedBrandCatalog,
  normalizeVehicleTerm,
} from '../lib/vehicleCatalog';
import {
  PART_TYPE_LABELS,
  QUOTE_STATUS_LABELS,
  QUOTE_STATUS_STYLES,
} from '../lib/vidrovelConstants';
import {
  deleteQuote,
  duplicateQuoteAsNewVersion,
  fetchQuoteDetails,
  fetchQuotes,
  updateQuoteStatus,
} from '../services/firestoreService';
import {
  Quote,
  QuoteHistoryEntry,
  QuoteLineItem,
  QuoteStatus,
} from '../types/vidrovel';

interface OrcamentosViewProps {
  initialSelectedQuoteId?: string | null;
  onNewQuote: () => void;
  onEditQuote: (quote: Quote) => void;
}

export function OrcamentosView({
  initialSelectedQuoteId,
  onNewQuote,
  onEditQuote,
}: OrcamentosViewProps) {
  const { operator } = useOperator();
  const { quotes, company, vehicleBrands, vehicles, refreshQuotes } = useData();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | QuoteStatus>('todos');
  const [brandFilter, setBrandFilter] = useState('todas');
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [quoteItems, setQuoteItems] = useState<QuoteLineItem[]>([]);
  const [quoteHistory, setQuoteHistory] = useState<QuoteHistoryEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Quote | null>(null);
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);
  const [showWhatsAppBox, setShowWhatsAppBox] = useState(false);

  const openQuoteDetails = async (quote: Quote) => {
    setSelectedQuote(quote);
    setDetailsLoading(true);
    setShowWhatsAppBox(false);
    setError(null);
    try {
      const { items, history } = await fetchQuoteDetails(quote.id);
      setQuoteItems(items);
      setQuoteHistory(history);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao carregar detalhes do orçamento.'
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  useEffect(() => {
    if (!initialSelectedQuoteId) return;
    const found = quotes.find((q) => q.id === initialSelectedQuoteId);
    if (found) {
      void openQuoteDetails(found);
    }
  }, [initialSelectedQuoteId, quotes]);

  const brandOptions = useMemo(
    () => buildMergedBrandCatalog(vehicleBrands, vehicles),
    [vehicleBrands, vehicles]
  );

  const filteredQuotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return quotes.filter((item) => {
      if (statusFilter !== 'todos' && item.status !== statusFilter) return false;
      if (
        brandFilter !== 'todas' &&
        normalizeVehicleTerm(item.vehicleBrand) !== normalizeVehicleTerm(brandFilter)
      ) {
        return false;
      }
      if (q) {
        const hay = `${item.quoteNumber} ${item.clientName} ${item.vehicleBrand} ${item.vehicleModel} ${item.vehicleYear || ''} ${item.vehiclePlate || ''} ${item.responsibleName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [quotes, search, statusFilter, brandFilter]);

  const handleStatusChange = async (quote: Quote, nextStatus: QuoteStatus) => {
    if (!operator || nextStatus === quote.status) return;
    setBusy(true);
    setError(null);
    try {
      await updateQuoteStatus(
        quote,
        nextStatus,
        operator.id,
        operator.name,
        `Status alterado de ${QUOTE_STATUS_LABELS[quote.status]} para ${QUOTE_STATUS_LABELS[nextStatus]}.`
      );
      await refreshQuotes();
      const updated = { ...quote, status: nextStatus };
      setSelectedQuote(updated);
      const { history } = await fetchQuoteDetails(quote.id);
      setQuoteHistory(history);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar status.');
    } finally {
      setBusy(false);
    }
  };

  const handleDuplicate = async (quote: Quote) => {
    if (!operator) return;
    setBusy(true);
    setError(null);
    try {
      const newId = await duplicateQuoteAsNewVersion(
        quote,
        quotes,
        operator.id,
        operator.name
      );
      const [, freshList] = await Promise.all([refreshQuotes(), fetchQuotes()]);
      const maybeNew = freshList.find((q) => q.id === newId);
      if (maybeNew) {
        await openQuoteDetails(maybeNew);
      } else {
        setSelectedQuote(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao duplicar orçamento.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteQuote(deleteTarget.id);
      if (selectedQuote?.id === deleteTarget.id) setSelectedQuote(null);
      await refreshQuotes();
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const whatsappMessage = useMemo(() => {
    if (!selectedQuote) return '';
    return buildWhatsAppQuoteMessage(selectedQuote, quoteItems, company);
  }, [selectedQuote, quoteItems, company]);

  const whatsappUrl = useMemo(() => {
    if (!selectedQuote) return '#';
    const rawDigits = (
      selectedQuote.clientWhatsapp ||
      selectedQuote.clientPhone ||
      ''
    ).replace(/\D/g, '');
    const fullPhone =
      rawDigits.length >= 10 && !rawDigits.startsWith('55')
        ? `55${rawDigits}`
        : rawDigits;
    const encoded = encodeURIComponent(whatsappMessage);
    return fullPhone
      ? `https://wa.me/${fullPhone}?text=${encoded}`
      : `https://api.whatsapp.com/send?text=${encoded}`;
  }, [selectedQuote, whatsappMessage]);

  const handleCopyWhatsApp = async () => {
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setCopiedWhatsApp(true);
      setTimeout(() => setCopiedWhatsApp(false), 2500);
    } catch {
      setError('Não foi possível copiar automaticamente. Selecione o texto manualmente.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Orçamentos e Negociações
          </h1>
          <p className="text-sm text-slate-600">
            Acompanhe status, gere PDFs completo ou simplificado, envie por WhatsApp e crie novas versões.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewQuote}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Novo orçamento
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {(
            [
              'todos',
              'rascunho',
              'enviado',
              'aguardando_aprovacao',
              'aprovado',
              'recusado',
              'expirado',
              'cancelado',
            ] as const
          ).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st === 'todos' ? 'Todos' : QUOTE_STATUS_LABELS[st]}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <select
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="todas">Todas as marcas</option>
            {brandOptions.map((b) => (
              <option key={b.name} value={b.name}>
                {b.name}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-2 px-3 py-1.5 border border-slate-300 rounded-lg md:w-64">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nº, cliente, modelo ou placa..."
              className="w-full text-sm focus:outline-none"
            />
          </div>
        </div>
      </div>

      {quotes.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <div className="mx-auto w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
            <FileText className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-slate-900">
            Nenhum orçamento registrado
          </p>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Crie seu primeiro orçamento para gerar documentos comerciais em PDF, mensagens para WhatsApp e acompanhar a taxa de conversão.
          </p>
          <button
            type="button"
            onClick={onNewQuote}
            className="px-4 py-2 text-sm font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950"
          >
            Criar primeiro orçamento
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div
            className={`${
              selectedQuote ? 'lg:col-span-6' : 'lg:col-span-12'
            } bg-white border border-slate-200 rounded-xl overflow-hidden`}
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Nº / Data</th>
                    <th className="py-3 px-4">Cliente / Veículo</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredQuotes.map((q) => {
                    const active = selectedQuote?.id === q.id;
                    return (
                      <tr
                        key={q.id}
                        onClick={() => openQuoteDetails(q)}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-sky-50/70' : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <div className="font-mono text-xs font-semibold text-slate-900">
                            {q.quoteNumber} <span className="text-slate-500">v{q.version}</span>
                          </div>
                          <div className="text-xs text-slate-500 font-mono tabular-nums">
                            {formatDateBR(q.createdAt)}
                          </div>
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="font-medium text-slate-900">{q.clientName}</div>
                          <div className="text-xs text-slate-500">
                            {q.vehicleBrand} {q.vehicleModel}
                            {q.vehicleYear ? ` ${q.vehicleYear}` : ''}
                            {q.vehiclePlate ? ` · ${q.vehiclePlate}` : ''}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <span className={`text-xs font-semibold ${QUOTE_STATUS_STYLES[q.status]}`}>
                            {QUOTE_STATUS_LABELS[q.status]}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                          {formatCurrencyBRL(q.totalPrincipal)}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredQuotes.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-sm text-slate-500">
                        Nenhum orçamento encontrado para o filtro selecionado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {selectedQuote && (
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900 font-mono">
                      {selectedQuote.quoteNumber} (v{selectedQuote.version})
                    </h2>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Criado em {formatDateTimeBR(selectedQuote.createdAt)} · Responsável: {selectedQuote.responsibleName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedQuote(null)}
                  className="p-1 text-slate-400 hover:text-slate-700"
                  aria-label="Fechar painel"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Actions bar */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={detailsLoading}
                  onClick={() =>
                    generateQuotePdf(selectedQuote, quoteItems, company, 'completo')
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950 disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  PDF Completo
                </button>
                <button
                  type="button"
                  disabled={detailsLoading}
                  onClick={() =>
                    generateQuotePdf(selectedQuote, quoteItems, company, 'simplificado')
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-900 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  PDF Simplificado
                </button>
                <button
                  type="button"
                  disabled={detailsLoading}
                  onClick={() => setShowWhatsAppBox((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  WhatsApp
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDuplicate(selectedQuote)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Nova versão
                </button>
                <button
                  type="button"
                  onClick={() => onEditQuote(selectedQuote)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(selectedQuote)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 bg-white border border-rose-200 rounded-lg hover:bg-rose-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Excluir
                </button>
              </div>

              {/* Status selector */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-slate-600">
                  Situação da negociação:
                </div>
                <select
                  disabled={busy}
                  value={selectedQuote.status}
                  onChange={(e) =>
                    handleStatusChange(selectedQuote, e.target.value as QuoteStatus)
                  }
                  className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white disabled:opacity-60"
                >
                  {(Object.keys(QUOTE_STATUS_LABELS) as QuoteStatus[]).map((st) => (
                    <option key={st} value={st}>
                      {QUOTE_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>

              {/* WhatsApp preview box */}
              {showWhatsAppBox && (
                <div className="bg-emerald-50/50 border border-emerald-200 rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-emerald-900">
                      Mensagem formatada para WhatsApp
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopyWhatsApp}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-900 bg-white border border-emerald-300 rounded-md hover:bg-emerald-50"
                      >
                        {copiedWhatsApp ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copiar texto
                          </>
                        )}
                      </button>
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-emerald-700 rounded-md hover:bg-emerald-800"
                      >
                        Abrir WhatsApp
                      </a>
                    </div>
                  </div>
                  <pre className="text-xs text-slate-800 whitespace-pre-wrap font-sans bg-white border border-emerald-200 rounded-md p-3 max-h-60 overflow-y-auto">
                    {whatsappMessage}
                  </pre>
                </div>
              )}

              {/* Client & Vehicle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs border-b border-slate-100 pb-4">
                <div>
                  <div className="font-semibold text-slate-500 mb-1">Cliente</div>
                  <div className="text-sm font-medium text-slate-900">
                    {selectedQuote.clientName}
                  </div>
                  <div className="text-slate-600 font-mono">
                    {selectedQuote.clientPhone || '—'}
                  </div>
                </div>
                <div>
                  <div className="font-semibold text-slate-500 mb-1">Veículo</div>
                  <div className="text-sm font-medium text-slate-900">
                    {selectedQuote.vehicleBrand} {selectedQuote.vehicleModel}
                  </div>
                  <div className="text-slate-600">
                    {[selectedQuote.vehicleYear, selectedQuote.vehiclePlate]
                      .filter(Boolean)
                      .join(' · ') || '—'}
                  </div>
                </div>
              </div>

              {/* Items breakdown */}
              {detailsLoading ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  Carregando itens e histórico...
                </p>
              ) : (
                <div className="space-y-4">
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                    {quoteItems.map((it) => (
                      <div key={it.id} className="px-3 py-2.5 flex items-start justify-between gap-3 text-xs">
                        <div>
                          <div className="font-medium text-slate-900">
                            {it.itemKind === 'opcional' && '[Opcional] '}
                            {it.alternativeGroup === 'A' && '[Opção A] '}
                            {it.alternativeGroup === 'B' && '[Opção B] '}
                            {it.itemKind === 'servico' && '[Serviço] '}
                            {it.name}
                          </div>
                          <div className="text-slate-500">
                            Qtd: {it.quantity}
                            {it.partType && it.partType !== 'servico'
                              ? ` · ${PART_TYPE_LABELS[it.partType]}`
                              : ''}
                            {it.itemKind === 'opcional' &&
                              (it.selectedByClient ? ' · Contratado' : ' · Não somado')}
                          </div>
                        </div>
                        <div className="font-mono tabular-nums font-semibold text-slate-900 shrink-0">
                          {it.itemKind === 'servico' && it.includedInProductPrice
                            ? 'Incluso'
                            : formatCurrencyBRL(it.totalPrice)}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1 text-xs">
                    {selectedQuote.subtotalOptionA > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <span>Subtotal Opção A:</span>
                        <span className="font-mono tabular-nums">
                          {formatCurrencyBRL(selectedQuote.subtotalOptionA)}
                        </span>
                      </div>
                    )}
                    {selectedQuote.subtotalOptionB > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <span>Subtotal Opção B:</span>
                        <span className="font-mono tabular-nums">
                          {formatCurrencyBRL(selectedQuote.subtotalOptionB)}
                        </span>
                      </div>
                    )}
                    {selectedQuote.discountAmount > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <span>Desconto:</span>
                        <span className="font-mono tabular-nums">
                          -{formatCurrencyBRL(selectedQuote.discountAmount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm font-bold text-slate-900 pt-1 border-t border-slate-200">
                      <span>Total principal:</span>
                      <span className="font-mono tabular-nums text-sky-900">
                        {formatCurrencyBRL(selectedQuote.totalPrincipal)}
                      </span>
                    </div>
                  </div>

                  {/* Audit History */}
                  <div className="space-y-2 pt-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                      <History className="w-3.5 h-3.5" />
                      Histórico de alterações
                    </div>
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg max-h-44 overflow-y-auto">
                      {quoteHistory.map((h) => (
                        <div key={h.id} className="px-3 py-2 text-xs">
                          <div className="text-slate-800">{h.summary}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {h.actorName} · {formatDateTimeBR(h.createdAt)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir orçamento"
        description={`Confirma a exclusão permanente do orçamento ${deleteTarget?.quoteNumber} v${deleteTarget?.version}?`}
        confirmLabel="Excluir orçamento"
        busy={busy}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
