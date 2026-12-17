import React, { useMemo, useState } from 'react';
import { Layers, Pencil, Plus, Search, Trash2, Wrench } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useData } from '../contexts/DataContext';
import { useOperator } from '../contexts/OperatorContext';
import { formatCurrencyBRL } from '../lib/formatters';
import { normalizeVehicleTerm } from '../lib/vehicleCatalog';
import { INITIAL_SERVICES } from '../lib/vidrovelConstants';
import {
  deleteServiceItem,
  saveServiceItem,
  syncVidrovelCommercialCatalog,
} from '../services/firestoreService';
import { ServiceItem } from '../types/vidrovel';

export function ServicosView() {
  const { operator } = useOperator();
  const { services, categories, refreshCategories, refreshServices } = useData();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ServiceItem | null>(null);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [basePrice, setBasePrice] = useState('0');
  const [includedInProductDefault, setIncludedInProductDefault] = useState(false);
  const [estimatedDuration, setEstimatedDuration] = useState('');
  const [warrantyText, setWarrantyText] = useState('');
  const [relatedCategoryIds, setRelatedCategoryIds] = useState<string[]>([]);
  const [allowStandalone, setAllowStandalone] = useState(false);
  const [active, setActive] = useState(true);
  const [internalNotes, setInternalNotes] = useState('');

  const serviceCategories = useMemo(() => {
    const onlySrv = categories.filter((c) => c.group === 'servicos' && c.active);
    return onlySrv.length > 0 ? onlySrv : categories.filter((c) => c.active);
  }, [categories]);

  const productCategories = useMemo(
    () => categories.filter((c) => c.group !== 'servicos' && c.active),
    [categories]
  );

  const hasMissingDefaultServices = useMemo(() => {
    const ids = new Set(services.map((s) => s.id));
    const names = new Set(services.map((s) => normalizeVehicleTerm(s.name)));
    const codes = new Set(services.map((s) => (s.code || '').trim().toLowerCase()));
    return INITIAL_SERVICES.some(
      (seed) =>
        !ids.has(seed.id) &&
        !names.has(normalizeVehicleTerm(seed.name)) &&
        !codes.has(seed.code.toLowerCase())
    );
  }, [services]);

  const openNew = () => {
    setEditing(null);
    setName('');
    setCode('');
    setCategoryId(serviceCategories[0]?.id || '');
    setDescription('');
    setBasePrice('0');
    setIncludedInProductDefault(false);
    setEstimatedDuration('');
    setWarrantyText('');
    setRelatedCategoryIds([]);
    setAllowStandalone(false);
    setActive(true);
    setInternalNotes('');
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (srv: ServiceItem) => {
    setEditing(srv);
    setName(srv.name);
    setCode(srv.code);
    setCategoryId(srv.categoryId);
    setDescription(srv.description || '');
    setBasePrice(String(srv.basePrice));
    setIncludedInProductDefault(srv.includedInProductDefault);
    setEstimatedDuration(srv.estimatedDuration || '');
    setWarrantyText(srv.warrantyText || '');
    setRelatedCategoryIds(srv.relatedCategoryIds || []);
    setAllowStandalone(Boolean(srv.allowStandalone));
    setActive(srv.active);
    setInternalNotes(srv.internalNotes || '');
    setError(null);
    setModalOpen(true);
  };

  const handleSyncCatalog = async () => {
    if (!operator) return;
    setBusy(true);
    setError(null);
    try {
      await syncVidrovelCommercialCatalog(operator.id);
      await Promise.all([refreshCategories(), refreshServices()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao sincronizar catálogo de serviços.');
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!operator) return;
    if (!name.trim() || !code.trim() || !categoryId) {
      setError('Nome, código e categoria são obrigatórios.');
      return;
    }
    const cat = categories.find((c) => c.id === categoryId);
    setBusy(true);
    setError(null);
    try {
      await saveServiceItem(
        {
          name: name.trim(),
          code: code.trim(),
          categoryId,
          categoryName: cat?.name || 'Serviços',
          description: description.trim(),
          basePrice: Number(basePrice) || 0,
          includedInProductDefault,
          estimatedDuration: estimatedDuration.trim(),
          warrantyText: warrantyText.trim(),
          relatedCategoryIds,
          allowStandalone,
          active,
          internalNotes: internalNotes.trim(),
        },
        operator.id,
        editing?.id
      );
      await refreshServices();
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar serviço.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteServiceItem(deleteTarget.id);
      await refreshServices();
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return services;
    return services.filter((s) =>
      `${s.name} ${s.code} ${s.categoryName} ${s.description || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [services, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Catálogo de Serviços</h1>
          <p className="text-sm text-slate-600">
            Instalação de vidros, substituição de para-brisa, gravação de chassi e reparos automotivos.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {hasMissingDefaultServices && (
            <button
              type="button"
              onClick={handleSyncCatalog}
              disabled={busy}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-sky-900 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Layers className="w-4 h-4" />
              {busy ? 'Sincronizando...' : 'Sincronizar catálogo Vidrovel'}
            </button>
          )}
          <button
            type="button"
            onClick={openNew}
            disabled={categories.length === 0}
            title={categories.length === 0 ? 'Cadastre ou inicialize as categorias primeiro' : undefined}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Novo serviço
          </button>
        </div>
      </div>

      {categories.length === 0 && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
          Clique em <strong>Sincronizar catálogo Vidrovel</strong> ou acesse <strong>Categorias</strong> para carregar as categorias padrão.
        </div>
      )}

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3">
        <Search className="w-4 h-4 text-slate-400 shrink-0" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Localizar serviço por nome, código ou categoria..."
          className="w-full text-sm focus:outline-none"
        />
      </div>

      {services.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <div className="mx-auto w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
            <Wrench className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-slate-900">
            Nenhum serviço cadastrado
          </p>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Cadastre os serviços realizados pela Vidrovel para utilizá-los diretamente nos orçamentos, definindo se possuem cobrança separada ou inclusa na peça.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Código</th>
                  <th className="py-3 px-4">Serviço</th>
                  <th className="py-3 px-4">Categoria</th>
                  <th className="py-3 px-4">Produtos vinculados</th>
                  <th className="py-3 px-4">Cobrança padrão</th>
                  <th className="py-3 px-4 text-right">Valor base</th>
                  <th className="py-3 px-4">Situação</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((srv) => {
                  const linkedCatNames = (srv.relatedCategoryIds || [])
                    .map((cid) => categories.find((c) => c.id === cid)?.name)
                    .filter((v): v is string => Boolean(v));
                  return (
                  <tr key={srv.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-700">{srv.code}</td>
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-slate-900">{srv.name}</div>
                      {srv.description && (
                        <div className="text-xs text-slate-500 max-w-sm truncate">
                          {srv.description}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 text-xs">{srv.categoryName}</td>
                    <td className="py-2.5 px-4 text-slate-600 text-xs max-w-xs">
                      {linkedCatNames.length > 0 ? (
                        <span className="text-slate-700">{linkedCatNames.join(', ')}</span>
                      ) : srv.allowStandalone ? (
                        <span className="text-sky-800">Sem produto obrigatório</span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600">
                      {srv.includedInProductDefault ? 'Incluso no produto' : 'Valor separado'}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                      {formatCurrencyBRL(srv.basePrice)}
                    </td>
                    <td className="py-2.5 px-4">
                      <span className={`text-xs font-medium ${srv.active ? 'text-emerald-700' : 'text-slate-500'}`}>
                        {srv.active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(srv)}
                          className="p-1.5 text-slate-600 hover:text-sky-900 rounded-md hover:bg-slate-100"
                          title="Editar serviço"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(srv)}
                          className="p-1.5 text-slate-500 hover:text-rose-700 rounded-md hover:bg-slate-100"
                          title="Excluir serviço"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-sm text-slate-500">
                      Nenhum serviço encontrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-6 space-y-4 shadow-lg max-h-[90vh] overflow-y-auto"
          >
            <h2 className="text-lg font-semibold text-slate-900">
              {editing ? 'Editar serviço' : 'Novo serviço'}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nome do serviço *
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-800"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Código interno *
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-sky-800"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Categoria *
                </label>
                <select
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-800"
                >
                  {serviceCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Valor base (R$) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  required
                  value={basePrice}
                  onChange={(e) => setBasePrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-800"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Duração estimada
                </label>
                <input
                  type="text"
                  maxLength={80}
                  placeholder="Ex.: 1h30, 40 min"
                  value={estimatedDuration}
                  onChange={(e) => setEstimatedDuration(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-800"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Descrição comercial (exibida ao cliente)
                </label>
                <textarea
                  rows={2}
                  maxLength={800}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-800"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Garantia padrão do serviço
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={warrantyText}
                  onChange={(e) => setWarrantyText(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-800"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Observações internas (não aparecem no PDF)
                </label>
                <textarea
                  rows={2}
                  maxLength={800}
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-800"
                />
              </div>

              <div className="sm:col-span-2 border-t border-slate-200 pt-3 space-y-2">
                <label className="block text-xs font-medium text-slate-700">
                  Grupos de produtos relacionados a este serviço
                </label>
                <p className="text-[11px] text-slate-500">
                  Ao selecionar este serviço no orçamento, o sistema sugerirá automaticamente produtos destas categorias.
                </p>
                {productCategories.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto p-2.5 border border-slate-200 rounded-lg bg-slate-50/50">
                    {productCategories.map((cat) => {
                      const checked = relatedCategoryIds.includes(cat.id);
                      return (
                        <label key={cat.id} className="inline-flex items-center gap-2 text-xs text-slate-700">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setRelatedCategoryIds((prev) =>
                                  prev.length < 20 ? [...prev, cat.id] : prev
                                );
                              } else {
                                setRelatedCategoryIds((prev) => prev.filter((id) => id !== cat.id));
                              }
                            }}
                            className="rounded border-slate-300 text-sky-900"
                          />
                          <span className="truncate">{cat.name}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="sm:col-span-2 flex flex-col gap-2 pt-1">
                <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={allowStandalone}
                    onChange={(e) => setAllowStandalone(e.target.checked)}
                    className="rounded border-slate-300 text-sky-900"
                  />
                  Permite adicionar no orçamento sem produto obrigatório (ex.: revitalização)
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={includedInProductDefault}
                    onChange={(e) => setIncludedInProductDefault(e.target.checked)}
                    className="rounded border-slate-300 text-sky-900"
                  />
                  Por padrão, já incluso no preço do produto
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                    className="rounded border-slate-300 text-sky-900"
                  />
                  Serviço ativo para orçamento
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 text-sm font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950 disabled:opacity-60"
              >
                {busy ? 'Salvando...' : 'Salvar serviço'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir serviço"
        description={`Confirma a exclusão do serviço "${deleteTarget?.name}"?`}
        confirmLabel="Excluir serviço"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
