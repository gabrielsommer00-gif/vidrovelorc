import React, { useMemo, useState } from 'react';
import { BarChart3, Download } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { formatCurrencyBRL, formatDateBR } from '../lib/formatters';
import { QUOTE_STATUS_LABELS } from '../lib/vidrovelConstants';
import { QuoteStatus } from '../types/vidrovel';

export function RelatoriosView() {
  const { quotes } = useData();

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | QuoteStatus>('todos');

  const filtered = useMemo(() => {
    return quotes.filter((q) => {
      if (statusFilter !== 'todos' && q.status !== statusFilter) return false;
      const d = q.createdAt?.toDate();
      if (d) {
        const iso = d.toISOString().slice(0, 10);
        if (startDate && iso < startDate) return false;
        if (endDate && iso > endDate) return false;
      }
      return true;
    });
  }, [quotes, startDate, endDate, statusFilter]);

  const byStatus = useMemo(() => {
    const map = new Map<QuoteStatus, { count: number; total: number }>();
    (Object.keys(QUOTE_STATUS_LABELS) as QuoteStatus[]).forEach((st) =>
      map.set(st, { count: 0, total: 0 })
    );
    for (const q of filtered) {
      const entry = map.get(q.status) || { count: 0, total: 0 };
      entry.count += 1;
      entry.total += q.totalPrincipal || 0;
      map.set(q.status, entry);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const byResponsible = useMemo(() => {
    const map = new Map<
      string,
      { name: string; totalCount: number; approvedCount: number; quotedValue: number; approvedValue: number }
    >();
    for (const q of filtered) {
      const key = q.responsibleUid || q.responsibleName;
      const row = map.get(key) || {
        name: q.responsibleName,
        totalCount: 0,
        approvedCount: 0,
        quotedValue: 0,
        approvedValue: 0,
      };
      row.totalCount += 1;
      row.quotedValue += q.totalPrincipal || 0;
      if (q.status === 'aprovado') {
        row.approvedCount += 1;
        row.approvedValue += q.totalPrincipal || 0;
      }
      map.set(key, row);
    }
    return Array.from(map.values()).sort((a, b) => b.approvedValue - a.approvedValue);
  }, [filtered]);

  const byVehicleBrand = useMemo(() => {
    const map = new Map<string, { label: string; count: number; total: number }>();
    for (const q of filtered) {
      const label = `${q.vehicleBrand} ${q.vehicleModel}`.trim() || 'Não informado';
      const entry = map.get(label) || { label, count: 0, total: 0 };
      entry.count += 1;
      entry.total += q.totalPrincipal || 0;
      map.set(label, entry);
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count).slice(0, 10);
  }, [filtered]);

  const exportCsv = () => {
    const headers = [
      'Numero',
      'Versao',
      'Data',
      'Status',
      'Cliente',
      'Marca',
      'Modelo',
      'Ano',
      'Responsavel',
      'TotalPrincipal',
    ];
    const rows = filtered.map((q) => [
      q.quoteNumber,
      String(q.version),
      formatDateBR(q.createdAt),
      QUOTE_STATUS_LABELS[q.status],
      `"${(q.clientName || '').replace(/"/g, '""')}"`,
      `"${(q.vehicleBrand || '').replace(/"/g, '""')}"`,
      `"${(q.vehicleModel || '').replace(/"/g, '""')}"`,
      `"${(q.vehicleYear || '').replace(/"/g, '""')}"`,
      `"${(q.responsibleName || '').replace(/"/g, '""')}"`,
      String(q.totalPrincipal.toFixed(2)),
    ]);

    const csv = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vidrovel-relatorio-orcamentos.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Relatórios Comerciais</h1>
          <p className="text-sm text-slate-600">
            Análise por período, situação das negociações, desempenho por atendente e veículos mais orçados.
          </p>
        </div>

        <button
          type="button"
          onClick={exportCsv}
          disabled={filtered.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          Exportar CSV
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Data inicial
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Data final
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Situação
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'todos' | QuoteStatus)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="todos">Todas</option>
            {(Object.keys(QUOTE_STATUS_LABELS) as QuoteStatus[]).map((st) => (
              <option key={st} value={st}>
                {QUOTE_STATUS_LABELS[st]}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => {
            setStartDate('');
            setEndDate('');
            setStatusFilter('todos');
          }}
          className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
        >
          Limpar filtros
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <div className="mx-auto w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
            <BarChart3 className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-slate-900">
            Sem dados para o período selecionado
          </p>
          <p className="text-xs text-slate-600">
            Ajuste os filtros ou registre novos orçamentos para gerar indicadores.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* By Status */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-2">
              Orçamentos por Situação
            </h2>
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="text-xs font-semibold text-slate-500 border-b border-slate-100">
                  <th className="py-2">Situação</th>
                  <th className="py-2 text-right">Qtd</th>
                  <th className="py-2 text-right">Volume</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {byStatus.map(([st, data]) => (
                  <tr key={st}>
                    <td className="py-2 text-slate-800">{QUOTE_STATUS_LABELS[st]}</td>
                    <td className="py-2 text-right font-mono tabular-nums text-slate-700">
                      {data.count}
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums font-medium text-slate-900">
                      {formatCurrencyBRL(data.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* By Responsible */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-2">
              Desempenho por Responsável
            </h2>
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="text-xs font-semibold text-slate-500 border-b border-slate-100">
                  <th className="py-2">Responsável</th>
                  <th className="py-2 text-right">Orç.</th>
                  <th className="py-2 text-right">Aprov.</th>
                  <th className="py-2 text-right">Valor Aprovado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {byResponsible.map((r) => (
                  <tr key={r.name}>
                    <td className="py-2 font-medium text-slate-900">{r.name}</td>
                    <td className="py-2 text-right font-mono tabular-nums text-slate-700">
                      {r.totalCount}
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums text-emerald-700 font-medium">
                      {r.approvedCount}
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrencyBRL(r.approvedValue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Top Vehicles */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-2">
              Veículos Mais Orçados no Período
            </h2>
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="text-xs font-semibold text-slate-500 border-b border-slate-100">
                  <th className="py-2">Marca / Modelo</th>
                  <th className="py-2 text-right">Quantidade de Orçamentos</th>
                  <th className="py-2 text-right">Volume Total Orçado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {byVehicleBrand.map((v) => (
                  <tr key={v.label}>
                    <td className="py-2 font-medium text-slate-900">{v.label}</td>
                    <td className="py-2 text-right font-mono tabular-nums text-slate-700">
                      {v.count}
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrencyBRL(v.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
