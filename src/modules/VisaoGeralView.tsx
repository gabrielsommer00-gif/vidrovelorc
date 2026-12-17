import React, { useMemo } from 'react';
import {
  ArrowRight,
  FilePlus,
  Layers,
  PackagePlus,
  UserPlus,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { formatCurrencyBRL, formatDateBR } from '../lib/formatters';
import {
  QUOTE_STATUS_LABELS,
  QUOTE_STATUS_STYLES,
} from '../lib/vidrovelConstants';
import { AppModule } from '../types/vidrovel';

interface VisaoGeralViewProps {
  onNavigate: (mod: AppModule) => void;
  onOpenQuote: (quoteId: string) => void;
}

export function VisaoGeralView({ onNavigate, onOpenQuote }: VisaoGeralViewProps) {
  const { quotes, products, clients, categories, vehicles, loading } = useData();

  const metrics = useMemo(() => {
    const now = new Date();
    const todayY = now.getFullYear();
    const todayM = now.getMonth();
    const todayD = now.getDate();

    let quotesToday = 0;
    let quotesMonth = 0;
    let waitingCount = 0;
    let approvedCount = 0;
    let refusedCount = 0;
    let totalQuotedValue = 0;
    let totalApprovedValue = 0;

    for (const q of quotes) {
      const created = q.createdAt?.toDate();
      if (created) {
        if (
          created.getFullYear() === todayY &&
          created.getMonth() === todayM &&
          created.getDate() === todayD
        ) {
          quotesToday += 1;
        }
        if (created.getFullYear() === todayY && created.getMonth() === todayM) {
          quotesMonth += 1;
        }
      }

      if (q.status === 'enviado' || q.status === 'aguardando_aprovacao') {
        waitingCount += 1;
      } else if (q.status === 'aprovado') {
        approvedCount += 1;
        totalApprovedValue += q.totalPrincipal || 0;
      } else if (q.status === 'recusado') {
        refusedCount += 1;
      }

      if (q.status !== 'cancelado') {
        totalQuotedValue += q.totalPrincipal || 0;
      }
    }

    const conversionDenominator = quotes.filter(
      (q) => q.status !== 'rascunho' && q.status !== 'cancelado'
    ).length;
    const conversionRate =
      conversionDenominator > 0
        ? (approvedCount / conversionDenominator) * 100
        : 0;

    return {
      quotesToday,
      quotesMonth,
      waitingCount,
      approvedCount,
      refusedCount,
      totalQuotedValue,
      totalApprovedValue,
      conversionRate,
    };
  }, [quotes]);

  // Monthly commercial evolution (last 6 months from real quotes)
  const monthlySeries = useMemo(() => {
    const now = new Date();
    const months: Array<{
      key: string;
      label: string;
      quoted: number;
      approved: number;
      count: number;
    }> = [];

    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = new Intl.DateTimeFormat('pt-BR', {
        month: 'short',
        year: '2-digit',
      }).format(d);
      months.push({ key, label, quoted: 0, approved: 0, count: 0 });
    }

    const map = new Map(months.map((m) => [m.key, m]));
    for (const q of quotes) {
      if (q.status === 'cancelado') continue;
      const d = q.createdAt?.toDate();
      if (!d) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const bucket = map.get(key);
      if (bucket) {
        bucket.quoted += q.totalPrincipal || 0;
        bucket.count += 1;
        if (q.status === 'aprovado') {
          bucket.approved += q.totalPrincipal || 0;
        }
      }
    }

    return months;
  }, [quotes]);

  const maxChartValue = useMemo(() => {
    const maxVal = monthlySeries.reduce(
      (acc, m) => Math.max(acc, m.quoted, m.approved),
      0
    );
    return maxVal > 0 ? maxVal : 1;
  }, [monthlySeries]);

  const latestQuotes = useMemo(() => quotes.slice(0, 6), [quotes]);

  const recentActivities = useMemo(() => {
    return quotes.slice(0, 6).map((q) => ({
      id: q.id,
      title: `${q.quoteNumber} v${q.version} · ${q.clientName}`,
      meta: `${QUOTE_STATUS_LABELS[q.status]} · ${q.vehicleBrand} ${q.vehicleModel}`,
      date: formatDateBR(q.updatedAt || q.createdAt),
      value: q.totalPrincipal,
    }));
  }, [quotes]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Visão Geral Comercial</h1>
          <p className="text-sm text-slate-600">
            Indicadores reais de orçamentos, negociações e cadastros da Vidrovel.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('novo-orcamento')}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950 transition-colors whitespace-nowrap shrink-0"
        >
          <FilePlus className="w-4 h-4" />
          Novo orçamento
        </button>
      </div>

      {/* Onboarding shortcut banner when database is empty */}
      {!loading &&
        categories.length === 0 &&
        products.length === 0 &&
        clients.length === 0 &&
        quotes.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-slate-900">
                Ambiente inicial limpo e pronto para operação
              </h2>
              <p className="text-xs text-slate-600">
                O sistema inicia sem dados fictícios. Comece carregando as 26 categorias especializadas da Vidrovel e cadastrando seus primeiros veículos, produtos e clientes.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('categorias')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-sky-900 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100"
              >
                <Layers className="w-3.5 h-3.5" />
                Categorias Vidrovel
              </button>
              <button
                type="button"
                onClick={() => onNavigate('produtos')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                <PackagePlus className="w-3.5 h-3.5" />
                Produtos
              </button>
              <button
                type="button"
                onClick={() => onNavigate('clientes')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Clientes
              </button>
            </div>
          </div>
        )}

      {/* KPIs Grid (8 real indicators) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Orçamentos do dia" value={String(metrics.quotesToday)} />
        <KpiCard label="Orçamentos do mês" value={String(metrics.quotesMonth)} />
        <KpiCard
          label="Aguardando resposta"
          value={String(metrics.waitingCount)}
          accentClass="text-amber-700"
        />
        <KpiCard
          label="Taxa de conversão"
          value={`${metrics.conversionRate.toFixed(1)}%`}
          sub={`${metrics.approvedCount} aprovados · ${metrics.refusedCount} recusados`}
        />
        <KpiCard
          label="Aprovados"
          value={String(metrics.approvedCount)}
          accentClass="text-emerald-700"
        />
        <KpiCard
          label="Recusados"
          value={String(metrics.refusedCount)}
          accentClass="text-rose-700"
        />
        <KpiCard
          label="Valor total orçado"
          value={formatCurrencyBRL(metrics.totalQuotedValue)}
        />
        <KpiCard
          label="Valor aprovado"
          value={formatCurrencyBRL(metrics.totalApprovedValue)}
          accentClass="text-emerald-700"
        />
      </div>

      {/* Chart + Catalog Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Evolução Comercial (Últimos 6 meses)
              </h2>
              <p className="text-xs text-slate-500">
                Comparativo entre volume financeiro orçado e aprovado por mês.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-sky-800 rounded-sm inline-block" />
                Orçado
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-emerald-600 rounded-sm inline-block" />
                Aprovado
              </span>
            </div>
          </div>

          {quotes.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-sm text-slate-500">
              Os dados do gráfico serão exibidos conforme os orçamentos forem criados.
            </div>
          ) : (
            <div className="h-56 flex items-end justify-between gap-3 pt-4 px-2">
              {monthlySeries.map((m) => {
                const hQuoted = Math.max(4, Math.round((m.quoted / maxChartValue) * 160));
                const hApproved = Math.max(
                  m.approved > 0 ? 4 : 0,
                  Math.round((m.approved / maxChartValue) * 160)
                );
                return (
                  <div
                    key={m.key}
                    className="flex-1 flex flex-col items-center gap-2 min-w-0"
                  >
                    <div className="text-[11px] font-mono tabular-nums text-slate-500 truncate max-w-full">
                      {m.quoted > 0 ? formatCurrencyBRL(m.quoted) : 'R$ 0'}
                    </div>
                    <div className="w-full max-w-[54px] h-40 flex items-end justify-center gap-1.5 border-b border-slate-200 pb-0.5">
                      <div
                        style={{ height: `${hQuoted}px` }}
                        className="w-5 bg-sky-800 rounded-t transition-all"
                        title={`Orçado: ${formatCurrencyBRL(m.quoted)}`}
                      />
                      <div
                        style={{ height: `${hApproved}px` }}
                        className="w-5 bg-emerald-600 rounded-t transition-all"
                        title={`Aprovado: ${formatCurrencyBRL(m.approved)}`}
                      />
                    </div>
                    <div className="text-xs font-medium text-slate-600 capitalize">
                      {m.label}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-3">
            Base Cadastrada
          </h2>
          <div className="divide-y divide-slate-100 text-sm">
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">Clientes cadastrados</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {clients.length}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">Produtos no catálogo</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {products.length}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">Veículos registrados</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {vehicles.length}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">Categorias ativas</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {categories.filter((c) => c.active).length}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('relatorios')}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-sky-900 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100"
          >
            Ver relatórios completos
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Recent Quotes & Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Últimos Orçamentos
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('orcamentos')}
              className="text-xs font-medium text-sky-800 hover:underline"
            >
              Ver todos
            </button>
          </div>
          {latestQuotes.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Nenhum orçamento registrado até o momento.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {latestQuotes.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onOpenQuote(q.id)}
                  className="w-full text-left py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 px-2 rounded-md transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">
                      <span className="font-mono text-xs text-slate-500 mr-1.5">
                        {q.quoteNumber}
                      </span>
                      {q.clientName}
                    </div>
                    <div className="text-xs text-slate-500">
                      {q.vehicleBrand} {q.vehicleModel} ·{' '}
                      <span className={QUOTE_STATUS_STYLES[q.status]}>
                        {QUOTE_STATUS_LABELS[q.status]}
                      </span>
                    </div>
                  </div>
                  <div className="text-sm font-semibold font-mono tabular-nums text-slate-900 shrink-0">
                    {formatCurrencyBRL(q.totalPrincipal)}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Atividades Recentes
            </h2>
          </div>
          {recentActivities.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Nenhuma atividade comercial registrada até o momento.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentActivities.map((act) => (
                <div
                  key={act.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900 truncate">
                      {act.title}
                    </div>
                    <div className="text-slate-500">{act.meta}</div>
                  </div>
                  <div className="text-right shrink-0 font-mono tabular-nums text-slate-500">
                    <div>{act.date}</div>
                    <div className="text-slate-800 font-medium">
                      {formatCurrencyBRL(act.value)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  accentClass = 'text-slate-900',
}: {
  label: string;
  value: string;
  sub?: string;
  accentClass?: string;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className={`text-xl font-bold font-mono tabular-nums ${accentClass}`}>
        {value}
      </div>
      {sub && <div className="text-[11px] text-slate-500">{sub}</div>}
    </div>
  );
}
