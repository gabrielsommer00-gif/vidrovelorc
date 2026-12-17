import React, { useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Car,
  FilePlus,
  FileText,
  FolderTree,
  LayoutDashboard,
  Menu,
  Package,
  RefreshCw,
  Settings,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OperatorGate } from './components/OperatorGate';
import { DataProvider, useData } from './contexts/DataContext';
import { OperatorProvider, useOperator } from './contexts/OperatorContext';
import { VIDROVEL_OFFICIAL_DEFAULTS } from './lib/vidrovelConstants';
import { CategoriasView } from './modules/CategoriasView';
import { ClientesView } from './modules/ClientesView';
import { ConfiguracoesView } from './modules/ConfiguracoesView';
import { NovoOrcamentoView } from './modules/NovoOrcamentoView';
import { OrcamentosView } from './modules/OrcamentosView';
import { ProdutosView } from './modules/ProdutosView';
import { RelatoriosView } from './modules/RelatoriosView';
import { ServicosView } from './modules/ServicosView';
import { VeiculosView } from './modules/VeiculosView';
import { VisaoGeralView } from './modules/VisaoGeralView';
import { AppModule, Quote } from './types/vidrovel';

interface NavItem {
  id: AppModule;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'visao-geral', label: 'Visão geral', icon: LayoutDashboard },
  { id: 'novo-orcamento', label: 'Novo orçamento', icon: FilePlus },
  { id: 'orcamentos', label: 'Orçamentos', icon: FileText },
  { id: 'clientes', label: 'Clientes', icon: Users },
  { id: 'produtos', label: 'Produtos', icon: Package },
  { id: 'servicos', label: 'Serviços', icon: Wrench },
  { id: 'veiculos', label: 'Veículos e aplicações', icon: Car },
  { id: 'categorias', label: 'Categorias', icon: FolderTree },
  { id: 'relatorios', label: 'Relatórios', icon: BarChart3 },
  { id: 'configuracoes', label: 'Configurações', icon: Settings },
];

function WorkspaceShell() {
  const { operator, clearOperator } = useOperator();
  const { company, loading, loadError, reloadAll } = useData();

  const [activeModule, setActiveModule] = useState<AppModule>('visao-geral');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [preselectedClientId, setPreselectedClientId] = useState<string | null>(null);
  const [editingQuote, setEditingQuote] = useState<Quote | null>(null);
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(null);

  const navigateTo = (mod: AppModule) => {
    if (mod !== 'novo-orcamento') {
      setEditingQuote(null);
      setPreselectedClientId(null);
    }
    if (mod !== 'orcamentos') {
      setSelectedQuoteId(null);
    }
    setActiveModule(mod);
    setMobileMenuOpen(false);
  };

  const handleStartQuoteForClient = (clientId: string) => {
    setEditingQuote(null);
    setPreselectedClientId(clientId);
    setActiveModule('novo-orcamento');
  };

  const handleEditQuote = (quote: Quote) => {
    setPreselectedClientId(null);
    setEditingQuote(quote);
    setActiveModule('novo-orcamento');
  };

  const handleQuoteSaved = (quoteId: string) => {
    setEditingQuote(null);
    setPreselectedClientId(null);
    setSelectedQuoteId(quoteId);
    setActiveModule('orcamentos');
  };

  const handleOpenQuote = (quoteId: string) => {
    setSelectedQuoteId(quoteId);
    setActiveModule('orcamentos');
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === activeModule);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="h-16 px-5 border-b border-slate-200 flex items-center gap-3 shrink-0">
          {company?.logoDataUrl ? (
            <img
              src={company.logoDataUrl}
              alt="Vidrovel"
              className="h-9 max-w-[140px] object-contain"
            />
          ) : (
            <div>
              <div className="text-base font-bold tracking-tight text-slate-900">
                Vidrovel
              </div>
              <div className="text-[11px] text-slate-500">
                Comércio de Peças e Serviços
              </div>
            </div>
          )}
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Menu principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-sky-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
          <div className="text-[11px] uppercase tracking-wide text-slate-400">
            Orçamentista ativo
          </div>
          <div className="font-semibold text-slate-800 truncate">
            {operator?.name}
          </div>
          <div className="pt-1 text-[11px] text-slate-400">
            {company?.phone || VIDROVEL_OFFICIAL_DEFAULTS.phone}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white h-full border-r border-slate-200 flex flex-col z-10">
            <div className="h-14 px-4 border-b border-slate-200 flex items-center justify-between">
              <span className="font-bold text-slate-900">Vidrovel</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500"
                aria-label="Fechar menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg ${
                      active
                        ? 'bg-sky-900 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="h-14 lg:h-16 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Abrir menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 truncate">
              <span>Vidrovel</span>
              <span className="mx-2 text-slate-300">/</span>
              <span className="font-semibold text-slate-900">
                {currentNav?.label || 'Sistema'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void reloadAll()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
              title="Atualizar dados"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Atualizar</span>
            </button>
            <button
              type="button"
              onClick={clearOperator}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-900 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 whitespace-nowrap"
              title="Voltar à tela inicial para trocar de responsável"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Trocar responsável</span>
              <span className="sm:hidden">Trocar</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-[1400px] w-full mx-auto">
          {loadError && (
            <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-rose-800 break-words">{loadError}</p>
              <button
                type="button"
                onClick={() => void reloadAll()}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-rose-700 rounded-lg hover:bg-rose-800 shrink-0 self-start sm:self-auto"
              >
                Tentar novamente
              </button>
            </div>
          )}
          {activeModule === 'visao-geral' && (
            <VisaoGeralView
              onNavigate={navigateTo}
              onOpenQuote={handleOpenQuote}
            />
          )}
          {activeModule === 'novo-orcamento' && (
            <NovoOrcamentoView
              preselectedClientId={preselectedClientId}
              editingQuote={editingQuote}
              onQuoteSaved={handleQuoteSaved}
              onCancelEdit={
                editingQuote ? () => navigateTo('orcamentos') : undefined
              }
            />
          )}
          {activeModule === 'orcamentos' && (
            <OrcamentosView
              initialSelectedQuoteId={selectedQuoteId}
              onNewQuote={() => navigateTo('novo-orcamento')}
              onEditQuote={handleEditQuote}
            />
          )}
          {activeModule === 'clientes' && (
            <ClientesView onStartQuoteForClient={handleStartQuoteForClient} />
          )}
          {activeModule === 'produtos' && <ProdutosView />}
          {activeModule === 'servicos' && <ServicosView />}
          {activeModule === 'veiculos' && <VeiculosView />}
          {activeModule === 'categorias' && <CategoriasView />}
          {activeModule === 'relatorios' && <RelatoriosView />}
          {activeModule === 'configuracoes' && <ConfiguracoesView />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <OperatorProvider>
        <OperatorGate>
          <DataProvider>
            <WorkspaceShell />
          </DataProvider>
        </OperatorGate>
      </OperatorProvider>
    </ErrorBoundary>
  );
}
