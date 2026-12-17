import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Car,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Unlink,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SmartVehicleSelector } from '../components/SmartVehicleSelector';
import { useData } from '../contexts/DataContext';
import { useOperator } from '../contexts/OperatorContext';
import { formatCurrencyBRL } from '../lib/formatters';
import {
  buildMergedBrandCatalog,
  formatVehicleRangeLabel,
  normalizeVehicleTerm,
} from '../lib/vehicleCatalog';
import {
  AVAILABILITY_LABELS,
  PART_TYPE_LABELS,
} from '../lib/vidrovelConstants';
import {
  addModelToBrandCatalog,
  createBrandInCatalog,
  deleteApplication,
  deleteVehicle,
  deleteVehicleBrand,
  saveApplication,
  saveVehicle,
  saveVehicleBrand,
} from '../services/firestoreService';
import { Vehicle, VehicleBrandCatalog } from '../types/vidrovel';

export function VeiculosView() {
  const { operator } = useOperator();
  const {
    vehicleBrands,
    vehicles,
    products,
    applications,
    refreshVehicleBrands,
    refreshVehicles,
    refreshApplications,
  } = useData();

  const [search, setSearch] = useState('');
  const [brandFilter, setBrandFilter] = useState('todas');
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null);

  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [yearStart, setYearStart] = useState(2020);
  const [yearEnd, setYearEnd] = useState(2024);
  const [generation, setGeneration] = useState('');
  const [engine, setEngine] = useState('');

  const [linkProductId, setLinkProductId] = useState('');
  const [linkNotes, setLinkNotes] = useState('');

  // Brand/Model catalog manager modal
  const [catalogModalOpen, setCatalogModalOpen] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [newBrandName, setNewBrandName] = useState('');
  const [newBrandFirstModel, setNewBrandFirstModel] = useState('');
  const [editingBrand, setEditingBrand] = useState<VehicleBrandCatalog | null>(null);
  const [addModelText, setAddModelText] = useState('');

  const brandOptions = useMemo(
    () => buildMergedBrandCatalog(vehicleBrands, vehicles),
    [vehicleBrands, vehicles]
  );

  const formatVehicleLabel = (v: Vehicle) => formatVehicleRangeLabel(v);

  const openNew = () => {
    setEditing(null);
    setBrand('');
    setModel('');
    setYearStart(2020);
    setYearEnd(2024);
    setGeneration('');
    setEngine('');
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (v: Vehicle) => {
    setEditing(v);
    setBrand(v.brand);
    setModel(v.model);
    setYearStart(v.yearStart);
    setYearEnd(v.yearEnd);
    setGeneration(v.generation || '');
    setEngine(v.engine || '');
    setError(null);
    setModalOpen(true);
  };

  const handleSaveVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!operator) return;
    if (!brand.trim() || !model.trim()) {
      setError('Marca e modelo são obrigatórios.');
      return;
    }
    if (Number(yearEnd) < Number(yearStart)) {
      setError('O ano final não pode ser menor que o ano inicial.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await saveVehicle(
        {
          brand: brand.trim(),
          model: model.trim(),
          yearStart: Number(yearStart),
          yearEnd: Number(yearEnd),
          generation: generation.trim(),
          engine: engine.trim(),
        },
        operator.id,
        editing?.id
      );
      await refreshVehicles();
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar veículo.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteVehicle = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteVehicle(deleteTarget.id);
      if (selectedVehicle?.id === deleteTarget.id) setSelectedVehicle(null);
      await refreshVehicles();
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const handleLinkProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!operator || !selectedVehicle || !linkProductId) return;
    const prod = products.find((p) => p.id === linkProductId);
    if (!prod) return;

    const alreadyLinked = applications.some(
      (a) => a.vehicleId === selectedVehicle.id && a.productId === prod.id
    );
    if (alreadyLinked) {
      setError('Este produto já está vinculado a este veículo.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await saveApplication(
        {
          productId: prod.id,
          vehicleId: selectedVehicle.id,
          productName: prod.name,
          productCode: prod.internalCode,
          vehicleLabel: formatVehicleLabel(selectedVehicle),
          notes: linkNotes.trim(),
        },
        operator.id
      );
      await refreshApplications();
      setLinkProductId('');
      setLinkNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao vincular aplicação.');
    } finally {
      setBusy(false);
    }
  };

  const handleUnlink = async (applicationId: string) => {
    setBusy(true);
    try {
      await deleteApplication(applicationId);
      await refreshApplications();
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCatalogBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!operator || !newBrandName.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await createBrandInCatalog(
        {
          name: newBrandName.trim(),
          models: newBrandFirstModel.trim() ? [newBrandFirstModel.trim()] : [],
        },
        operator.id
      );
      await refreshVehicleBrands();
      setNewBrandName('');
      setNewBrandFirstModel('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao adicionar marca.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddModelToCatalogBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!operator || !editingBrand || !addModelText.trim()) return;
    setBusy(true);
    try {
      await addModelToBrandCatalog(
        editingBrand.id,
        editingBrand.name,
        addModelText.trim(),
        operator.id
      );
      await refreshVehicleBrands();
      setAddModelText('');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveModelFromCatalogBrand = async (
    brandDoc: VehicleBrandCatalog,
    modelToRemove: string
  ) => {
    if (!operator) return;
    setBusy(true);
    try {
      await saveVehicleBrand(
        {
          name: brandDoc.name,
          models: brandDoc.models.filter((m) => m !== modelToRemove),
          sortOrder: brandDoc.sortOrder,
          active: brandDoc.active,
        },
        operator.id,
        brandDoc.id
      );
      await refreshVehicleBrands();
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCatalogBrand = async (brandId: string) => {
    setBusy(true);
    try {
      await deleteVehicleBrand(brandId);
      if (editingBrand?.id === brandId) setEditingBrand(null);
      await refreshVehicleBrands();
    } finally {
      setBusy(false);
    }
  };

  const filteredVehicles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (
        brandFilter !== 'todas' &&
        normalizeVehicleTerm(v.brand) !== normalizeVehicleTerm(brandFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return `${v.brand} ${v.model} ${v.yearStart} ${v.yearEnd} ${v.generation || ''} ${v.engine || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [vehicles, search, brandFilter]);

  const compatibleApplications = useMemo(() => {
    if (!selectedVehicle) return [];
    return applications.filter((a) => a.vehicleId === selectedVehicle.id);
  }, [applications, selectedVehicle]);

  const filteredCatalogBrands = useMemo(() => {
    const q = normalizeVehicleTerm(catalogSearch);
    const sorted = [...vehicleBrands].sort((a, b) =>
      a.name.localeCompare(b.name, 'pt-BR')
    );
    if (!q) return sorted;
    return sorted.filter(
      (b) =>
        normalizeVehicleTerm(b.name).includes(q) ||
        b.models.some((m) => normalizeVehicleTerm(m).includes(q))
    );
  }, [vehicleBrands, catalogSearch]);

  const activeEditingBrand = useMemo(() => {
    if (!editingBrand) return null;
    return vehicleBrands.find((b) => b.id === editingBrand.id) || editingBrand;
  }, [vehicleBrands, editingBrand]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Veículos e Aplicações</h1>
          <p className="text-sm text-slate-600">
            Cadastre veículos por marca, modelo e ano, gerencie o catálogo automotivo e vincule peças e vidros compatíveis.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCatalogModalOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-4 h-4" />
            Marcas e Modelos ({brandOptions.length})
          </button>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Novo veículo
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="flex-1 flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Pesquisar marca, modelo, ano, geração ou motor..."
                className="w-full text-sm focus:outline-none"
              />
            </div>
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
          </div>

          {vehicles.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <div className="mx-auto w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
                <Car className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold text-slate-900">
                Nenhum veículo cadastrado
              </p>
              <p className="text-xs text-slate-600 max-w-sm mx-auto">
                Cadastre os veículos atendidos pela Vidrovel para vincular aplicações de vidros, retrovisores e acessórios.
              </p>
              <button
                type="button"
                onClick={openNew}
                className="px-4 py-2 text-sm font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950"
              >
                Cadastrar primeiro veículo
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Marca / Modelo</th>
                    <th className="py-3 px-4">Anos</th>
                    <th className="py-3 px-4">Geração / Motor</th>
                    <th className="py-3 px-4 text-right">Peças</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredVehicles.map((v) => {
                    const appCount = applications.filter((a) => a.vehicleId === v.id).length;
                    const isSelected = selectedVehicle?.id === v.id;
                    return (
                      <tr
                        key={v.id}
                        onClick={() => setSelectedVehicle(v)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-sky-50/70' : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td className="py-2.5 px-4">
                          <div className="font-medium text-slate-900">
                            {v.brand} {v.model}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700">
                          {v.yearStart === v.yearEnd ? v.yearStart : `${v.yearStart}–${v.yearEnd}`}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600 text-xs">
                          {[v.generation, v.engine].filter(Boolean).join(' · ') || '—'}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                          {appCount}
                        </td>
                        <td
                          className="py-2.5 px-4 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(v)}
                              className="p-1.5 text-slate-600 hover:text-sky-900 rounded-md hover:bg-slate-100"
                              title="Editar veículo"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(v)}
                              className="p-1.5 text-slate-500 hover:text-rose-700 rounded-md hover:bg-slate-100"
                              title="Excluir veículo"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredVehicles.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-sm text-slate-500">
                        Nenhum veículo encontrado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Consulta de Peças Compatíveis
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {selectedVehicle
                ? formatVehicleLabel(selectedVehicle)
                : 'Selecione um veículo na lista ao lado para visualizar e vincular produtos compatíveis.'}
            </p>
          </div>

          {selectedVehicle ? (
            <>
              <form onSubmit={handleLinkProduct} className="space-y-3 bg-slate-50 border border-slate-200 rounded-lg p-3">
                <div className="text-xs font-medium text-slate-700 flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5" />
                  Vincular produto do catálogo a este veículo
                </div>
                <select
                  value={linkProductId}
                  onChange={(e) => setLinkProductId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-800"
                >
                  <option value="">Selecione um produto...</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.internalCode}] {p.name} — {formatCurrencyBRL(p.salePrice)}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={300}
                    value={linkNotes}
                    onChange={(e) => setLinkNotes(e.target.value)}
                    placeholder="Observação de aplicação (opcional)"
                    className="flex-1 px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-800"
                  />
                  <button
                    type="submit"
                    disabled={!linkProductId || busy}
                    className="px-3 py-1.5 text-sm font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950 disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    Vincular
                  </button>
                </div>
              </form>

              <div className="divide-y divide-slate-100">
                {compatibleApplications.length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-500">
                    Nenhum produto vinculado a este veículo ainda.
                  </p>
                ) : (
                  compatibleApplications.map((app) => {
                    const product = products.find((p) => p.id === app.productId);
                    return (
                      <div key={app.id} className="py-3 flex items-start justify-between gap-3">
                        <div className="space-y-0.5 min-w-0">
                          <div className="text-sm font-medium text-slate-900">
                            {product ? product.name : app.productName}
                          </div>
                          <div className="text-xs text-slate-500">
                            Código {product?.internalCode || app.productCode || '—'}
                            {product && (
                              <>
                                {' · '}
                                {PART_TYPE_LABELS[product.partType]}
                                {' · '}
                                {AVAILABILITY_LABELS[product.availability]}
                              </>
                            )}
                          </div>
                          {app.notes && (
                            <div className="text-xs text-slate-600">{app.notes}</div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {product && (
                            <span className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                              {formatCurrencyBRL(product.salePrice)}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleUnlink(app.id)}
                            disabled={busy}
                            title="Remover aplicação"
                            className="p-1.5 text-slate-400 hover:text-rose-700 rounded-md hover:bg-slate-100"
                          >
                            <Unlink className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-sm text-slate-500">
              Clique em qualquer veículo à esquerda para ver preços e disponibilidade das peças compatíveis.
            </div>
          )}
        </div>
      </div>

      {/* Modal: Novo / Editar Veículo */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveVehicle}
            className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 space-y-4 shadow-lg"
          >
            <h2 className="text-lg font-semibold text-slate-900">
              {editing ? 'Editar veículo' : 'Novo veículo'}
            </h2>

            <SmartVehicleSelector
              yearMode="range"
              required
              allowCatalogSave
              brand={brand}
              model={model}
              yearStart={yearStart}
              yearEnd={yearEnd}
              onChange={(next) => {
                setBrand(next.brand);
                setModel(next.model);
                if (next.yearStart !== undefined) setYearStart(next.yearStart);
                if (next.yearEnd !== undefined) setYearEnd(next.yearEnd);
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Geração (opcional)
                </label>
                <input
                  type="text"
                  maxLength={80}
                  placeholder="Ex.: G6, MK7"
                  value={generation}
                  onChange={(e) => setGeneration(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-800"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Motorização (opcional)
                </label>
                <input
                  type="text"
                  maxLength={80}
                  placeholder="Ex.: 1.0 Turbo, 2.0 Flex"
                  value={engine}
                  onChange={(e) => setEngine(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-800"
                />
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
                {busy ? 'Salvando...' : 'Salvar veículo'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Gerenciar Marcas e Modelos do Catálogo */}
      {catalogModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-4xl w-full p-6 space-y-4 shadow-lg max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Catálogo de Marcas e Modelos
                </h2>
                <p className="text-xs text-slate-500">
                  Adicione novas marcas ou modelos para reutilização automática nos orçamentos, clientes e aplicações.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCatalogModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleCreateCatalogBrand}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-slate-50 border border-slate-200 rounded-lg p-3"
            >
              <input
                type="text"
                required
                maxLength={80}
                value={newBrandName}
                onChange={(e) => setNewBrandName(e.target.value)}
                placeholder="Nova marca (ex.: Citroën, Lexus)"
                className="sm:col-span-5 px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
              />
              <input
                type="text"
                maxLength={100}
                value={newBrandFirstModel}
                onChange={(e) => setNewBrandFirstModel(e.target.value)}
                placeholder="Modelo inicial (opcional)"
                className="sm:col-span-4 px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
              />
              <button
                type="submit"
                disabled={busy || !newBrandName.trim()}
                className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                Adicionar marca
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 min-h-0 flex-1 overflow-hidden">
              <div className="md:col-span-5 border border-slate-200 rounded-lg flex flex-col overflow-hidden">
                <div className="p-2.5 border-b border-slate-100 flex items-center gap-2">
                  <Search className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="search"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Filtrar marca ou modelo..."
                    className="w-full text-xs focus:outline-none"
                  />
                </div>
                <div className="overflow-y-auto divide-y divide-slate-100 max-h-80">
                  {filteredCatalogBrands.map((b) => {
                    const active = activeEditingBrand?.id === b.id;
                    return (
                      <div
                        key={b.id}
                        onClick={() => setEditingBrand(b)}
                        className={`px-3 py-2 flex items-center justify-between gap-2 cursor-pointer text-xs ${
                          active ? 'bg-sky-50 text-sky-950 font-semibold' : 'hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <div>
                          <div>{b.name}</div>
                          <div className="text-[11px] text-slate-400 font-normal">
                            {b.models.length} modelos
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDeleteCatalogBrand(b.id);
                          }}
                          className="p-1 text-slate-400 hover:text-rose-700"
                          title="Remover marca do catálogo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="md:col-span-7 border border-slate-200 rounded-lg p-4 flex flex-col overflow-hidden">
                {activeEditingBrand ? (
                  <>
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                      <h3 className="text-sm font-semibold text-slate-900">
                        Modelos de {activeEditingBrand.name}
                      </h3>
                      <span className="text-xs text-slate-500">
                        {activeEditingBrand.models.length} cadastrados
                      </span>
                    </div>

                    <form onSubmit={handleAddModelToCatalogBrand} className="flex gap-2 mb-3">
                      <input
                        type="text"
                        maxLength={100}
                        value={addModelText}
                        onChange={(e) => setAddModelText(e.target.value)}
                        placeholder={`Novo modelo para ${activeEditingBrand.name}...`}
                        className="flex-1 px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                      />
                      <button
                        type="submit"
                        disabled={busy || !addModelText.trim()}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950 disabled:opacity-50"
                      >
                        Adicionar
                      </button>
                    </form>

                    <div className="overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-64 pr-1">
                      {[...activeEditingBrand.models]
                        .sort((a, b) => a.localeCompare(b, 'pt-BR'))
                        .map((m) => (
                          <div
                            key={m}
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-slate-50 text-xs text-slate-800 flex items-center justify-between gap-1"
                          >
                            <span className="truncate">{m}</span>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleRemoveModelFromCatalogBrand(activeEditingBrand, m)
                              }
                              className="text-slate-400 hover:text-rose-700 shrink-0"
                              title="Remover modelo"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                    </div>
                  </>
                ) : (
                  <div className="py-12 text-center text-xs text-slate-500">
                    Selecione uma marca à esquerda para visualizar, adicionar ou remover modelos.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir veículo"
        description={`Confirma a exclusão do veículo "${deleteTarget ? formatVehicleLabel(deleteTarget) : ''}"?`}
        confirmLabel="Excluir veículo"
        busy={busy}
        onConfirm={handleDeleteVehicle}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
