import React, { useMemo, useState } from 'react';
import { FolderPlus, Layers, Pencil, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useData } from '../contexts/DataContext';
import { useOperator } from '../contexts/OperatorContext';
import { INITIAL_CATEGORIES, CATEGORY_GROUP_LABELS } from '../lib/vidrovelConstants';
import { normalizeVehicleTerm } from '../lib/vehicleCatalog';
import {
  deleteCategory,
  saveCategory,
  seedInitialCategories,
} from '../services/firestoreService';
import { Category, CategoryGroup } from '../types/vidrovel';

export function CategoriasView() {
  const { operator } = useOperator();
  const { categories, products, services, refreshCategories } = useData();

  const [groupFilter, setGroupFilter] = useState<'todas' | CategoryGroup>('todas');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const [name, setName] = useState('');
  const [group, setGroup] = useState<CategoryGroup>('vidros');
  const [description, setDescription] = useState('');
  const [sortOrder, setSortOrder] = useState(10);
  const [active, setActive] = useState(true);

  const openNew = () => {
    setEditing(null);
    setName('');
    setGroup('vidros');
    setDescription('');
    setSortOrder((categories.length + 1) * 10);
    setActive(true);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setGroup(cat.group);
    setDescription(cat.description || '');
    setSortOrder(cat.sortOrder);
    setActive(cat.active);
    setError(null);
    setModalOpen(true);
  };

  const hasMissingDefaultCategories = useMemo(() => {
    const ids = new Set(categories.map((c) => c.id));
    const names = new Set(categories.map((c) => normalizeVehicleTerm(c.name)));
    return INITIAL_CATEGORIES.some(
      (seed) => !ids.has(seed.id) && !names.has(normalizeVehicleTerm(seed.name))
    );
  }, [categories]);

  const handleSeedDefaults = async () => {
    if (!operator) return;
    setBusy(true);
    setError(null);
    try {
      await seedInitialCategories(operator.id);
      await refreshCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao inicializar categorias.');
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!operator) return;
    if (!name.trim()) {
      setError('Informe o nome da categoria.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await saveCategory(
        {
          name: name.trim(),
          group,
          description: description.trim(),
          sortOrder: Number(sortOrder) || 0,
          active,
        },
        operator.id,
        editing?.id
      );
      await refreshCategories();
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar categoria.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteCategory(deleteTarget.id);
      await refreshCategories();
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter((c) => {
      if (groupFilter !== 'todas' && c.group !== groupFilter) return false;
      if (q && !c.name.toLowerCase().includes(q) && !(c.description || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [categories, groupFilter, search]);

  const countUsage = (categoryId: string) =>
    products.filter((p) => p.categoryId === categoryId).length +
    services.filter((s) => s.categoryId === categoryId).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Categorias do Catálogo</h1>
          <p className="text-sm text-slate-600">
            Estrutura organizacional de vidros automotivos, peças, acessórios e serviços da Vidrovel.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {hasMissingDefaultCategories && (
            <button
              type="button"
              onClick={handleSeedDefaults}
              disabled={busy}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-sky-900 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors whitespace-nowrap shrink-0"
            >
              <Layers className="w-4 h-4" />
              {busy ? 'Sincronizando...' : 'Inicializar categorias Vidrovel'}
            </button>
          )}
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Nova categoria
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {(['todas', 'vidros', 'pecas', 'servicos'] as const).map((grp) => (
            <button
              key={grp}
              type="button"
              onClick={() => setGroupFilter(grp)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                groupFilter === grp
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {grp === 'todas' ? 'Todas' : CATEGORY_GROUP_LABELS[grp]}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar categoria..."
          className="w-full md:w-72 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-800"
        />
      </div>

      {categories.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <div className="mx-auto w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
            <FolderPlus className="w-5 h-5" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-base font-semibold text-slate-900">
              Nenhuma categoria cadastrada
            </h2>
            <p className="text-sm text-slate-600">
              Carregue os 16 grupos de produtos e as categorias de serviços da Vidrovel (Para-brisas, Vidros laterais, Retrovisores, Faróis, etc.) ou crie categorias personalizadas. Nenhum produto fictício será criado.
            </p>
          </div>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleSeedDefaults}
              disabled={busy}
              className="px-4 py-2 text-sm font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950 transition-colors"
            >
              Inicializar categorias Vidrovel
            </button>
            <button
              type="button"
              onClick={openNew}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Criar manualmente
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Categoria</th>
                  <th className="py-3 px-4">Segmento</th>
                  <th className="py-3 px-4">Descrição</th>
                  <th className="py-3 px-4 text-right">Ordem</th>
                  <th className="py-3 px-4 text-right">Itens vinculados</th>
                  <th className="py-3 px-4">Situação</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((cat) => {
                  const used = countUsage(cat.id);
                  return (
                    <tr key={cat.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-medium text-slate-900">{cat.name}</td>
                      <td className="py-2.5 px-4 text-slate-600">
                        {CATEGORY_GROUP_LABELS[cat.group]}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 max-w-xs truncate">
                        {cat.description || '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                        {cat.sortOrder}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {used}
                      </td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`text-xs font-medium ${
                            cat.active ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {cat.active ? 'Ativa' : 'Inativa'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(cat)}
                            className="p-1.5 text-slate-600 hover:text-sky-900 rounded-md hover:bg-slate-100 transition-colors"
                            title="Editar categoria"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(cat)}
                            disabled={used > 0}
                            title={
                              used > 0
                                ? 'Possui produtos ou serviços vinculados'
                                : 'Excluir categoria'
                            }
                            className="p-1.5 text-slate-500 hover:text-rose-700 disabled:opacity-35 rounded-md hover:bg-slate-100 transition-colors"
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
                    <td colSpan={7} className="py-8 text-center text-sm text-slate-500">
                      Nenhuma categoria encontrada para o filtro atual.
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
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4 shadow-lg"
          >
            <h2 className="text-lg font-semibold text-slate-900">
              {editing ? 'Editar categoria' : 'Nova categoria'}
            </h2>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nome da categoria *
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Segmento *
                  </label>
                  <select
                    value={group}
                    onChange={(e) => setGroup(e.target.value as CategoryGroup)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-800"
                  >
                    <option value="vidros">Vidros Automotivos</option>
                    <option value="pecas">Peças e Acessórios</option>
                    <option value="servicos">Serviços</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Ordem de exibição
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Descrição
                </label>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-800"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="rounded border-slate-300 text-sky-900"
                />
                Categoria ativa para uso no catálogo
              </label>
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
                {busy ? 'Salvando...' : 'Salvar categoria'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir categoria"
        description={`Confirma a exclusão da categoria "${deleteTarget?.name}"? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir categoria"
        busy={busy}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
