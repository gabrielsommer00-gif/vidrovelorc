import React, { useMemo, useState } from 'react';
import { Link2, Package, Pencil, Plus, Search, Trash2, Unlink } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SmartVehicleSelector } from '../components/SmartVehicleSelector';
import { useData } from '../contexts/DataContext';
import { useOperator } from '../contexts/OperatorContext';
import { formatCurrencyBRL } from '../lib/formatters';
import {
  AVAILABILITY_LABELS,
  CATEGORY_GROUP_LABELS,
  CONDITION_LABELS,
  PART_TYPE_LABELS,
  PRODUCT_SIDE_LABELS,
} from '../lib/vidrovelConstants';
import {
  deleteApplication,
  deleteProduct,
  findOrCreateVehicle,
  saveApplication,
  saveProduct,
} from '../services/firestoreService';
import {
  PartType,
  Product,
  ProductAvailability,
  ProductCondition,
  ProductSide,
} from '../types/vidrovel';

export function ProdutosView() {
  const { operator } = useOperator();
  const {
    products,
    categories,
    vehicles,
    applications,
    refreshProducts,
    refreshVehicles,
    refreshApplications,
  } = useData();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('todas');
  const [typeFilter, setTypeFilter] = useState<'todos' | PartType>('todos');
  const [vehicleFilter, setVehicleFilter] = useState('todos');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  // Core product fields
  const [name, setName] = useState('');
  const [internalCode, setInternalCode] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brand, setBrand] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [description, setDescription] = useState('');
  const [condition, setCondition] = useState<ProductCondition>('novo');
  const [partType, setPartType] = useState<PartType>('original');
  const [side, setSide] = useState<ProductSide>('nao_aplicavel');
  const [costPrice, setCostPrice] = useState('0');
  const [salePrice, setSalePrice] = useState('0');
  const [stockQty, setStockQty] = useState('');
  const [availability, setAvailability] = useState<ProductAvailability>('disponivel');
  const [internalNotes, setInternalNotes] = useState('');

  // Glass specific fields
  const [glassType, setGlassType] = useState('Laminado');
  const [glassPosition, setGlassPosition] = useState('Dianteiro (Para-brisa)');
  const [glassColor, setGlassColor] = useState('Verde');
  const [glassGradient, setGlassGradient] = useState('Sem degradê');
  const [hasLogo, setHasLogo] = useState(false);
  const [hasSensor, setHasSensor] = useState(false);
  const [hasAntenna, setHasAntenna] = useState(false);
  const [hasBracket, setHasBracket] = useState(false);
  const [glassPartCode, setGlassPartCode] = useState('');

  // Mirror specific fields
  const [mirrorOperation, setMirrorOperation] = useState('Elétrico');
  const [hasTurnSignal, setHasTurnSignal] = useState(false);
  const [hasDefroster, setHasDefroster] = useState(false);
  const [wireCount, setWireCount] = useState('');
  const [mirrorOriginalCode, setMirrorOriginalCode] = useState('');

  // Window machine specific fields
  const [machineOperation, setMachineOperation] = useState('Elétrica');
  const [machinePosition, setMachinePosition] = useState('Dianteira');
  const [machineHasMotor, setMachineHasMotor] = useState(true);
  const [machinePartCode, setMachinePartCode] = useState('');

  // Lighting (Faróis e Lanternas) specific fields
  const [lightingPosition, setLightingPosition] = useState('Dianteiro');
  const [lightingType, setLightingType] = useState('Halógeno');
  const [hasAdditionalComponents, setHasAdditionalComponents] = useState(false);
  const [additionalComponentsNotes, setAdditionalComponentsNotes] = useState('');
  const [lightingPartCode, setLightingPartCode] = useState('');

  // Vehicle links for new product or live edit
  const [pendingVehicleLinks, setPendingVehicleLinks] = useState<
    Array<{ vehicleId: string; vehicleLabel: string }>
  >([]);
  const [addVehicleId, setAddVehicleId] = useState('');
  const [newAppBrand, setNewAppBrand] = useState('');
  const [newAppModel, setNewAppModel] = useState('');
  const [newAppYearStart, setNewAppYearStart] = useState(2020);
  const [newAppYearEnd, setNewAppYearEnd] = useState(2025);

  const productCategories = useMemo(
    () => categories.filter((c) => c.group !== 'servicos' && c.active),
    [categories]
  );

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === categoryId) || null,
    [categories, categoryId]
  );

  const isMirrorCategory = useMemo(() => {
    const n = (selectedCategory?.name || '').toLowerCase();
    return (
      selectedCategory?.group === 'pecas' &&
      (selectedCategory?.id === 'cat_retrovisores' ||
        n.includes('retrovisor') ||
        n.includes('espelho'))
    );
  }, [selectedCategory]);

  const isWindowMachineCategory = useMemo(() => {
    const n = (selectedCategory?.name || '').toLowerCase();
    return (
      selectedCategory?.group === 'pecas' &&
      (selectedCategory?.id === 'cat_maquinas_vidro' ||
        n.includes('máquina') ||
        n.includes('maquina'))
    );
  }, [selectedCategory]);

  const isLightingCategory = useMemo(() => {
    const n = (selectedCategory?.name || '').toLowerCase();
    return (
      selectedCategory?.group === 'pecas' &&
      (selectedCategory?.id === 'cat_farois' ||
        selectedCategory?.id === 'cat_lanternas' ||
        selectedCategory?.id === 'cat_farois_milha' ||
        n.includes('farol') ||
        n.includes('faróis') ||
        n.includes('farois') ||
        n.includes('lanterna'))
    );
  }, [selectedCategory]);

  const formatVehicleLabel = (vId: string) => {
    const v = vehicles.find((item) => item.id === vId);
    if (!v) return '';
    return `${v.brand} ${v.model} (${v.yearStart}${v.yearEnd !== v.yearStart ? `–${v.yearEnd}` : ''})`;
  };

  const openNew = () => {
    setEditing(null);
    setName('');
    setInternalCode('');
    setCategoryId(productCategories[0]?.id || categories[0]?.id || '');
    setBrand('');
    setManufacturer('');
    setDescription('');
    setCondition('novo');
    setPartType('original');
    setSide('nao_aplicavel');
    setCostPrice('0');
    setSalePrice('0');
    setStockQty('');
    setAvailability('disponivel');
    setInternalNotes('');

    setGlassType('Laminado');
    setGlassPosition('Dianteiro (Para-brisa)');
    setGlassColor('Verde');
    setGlassGradient('Sem degradê');
    setHasLogo(false);
    setHasSensor(false);
    setHasAntenna(false);
    setHasBracket(false);
    setGlassPartCode('');

    setMirrorOperation('Elétrico');
    setHasTurnSignal(false);
    setHasDefroster(false);
    setWireCount('');
    setMirrorOriginalCode('');

    setMachineOperation('Elétrica');
    setMachinePosition('Dianteira');
    setMachineHasMotor(true);
    setMachinePartCode('');

    setLightingPosition('Dianteiro');
    setLightingType('Halógeno');
    setHasAdditionalComponents(false);
    setAdditionalComponentsNotes('');
    setLightingPartCode('');

    setPendingVehicleLinks([]);
    setAddVehicleId('');
    setNewAppBrand('');
    setNewAppModel('');
    setNewAppYearStart(2020);
    setNewAppYearEnd(2025);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setName(p.name);
    setInternalCode(p.internalCode);
    setCategoryId(p.categoryId);
    setBrand(p.brand || '');
    setManufacturer(p.manufacturer || '');
    setDescription(p.description || '');
    setCondition(p.condition);
    setPartType(p.partType);
    const inferredSide: ProductSide =
      p.side ||
      (p.mirrorSpecs?.side?.toLowerCase().includes('direit')
        ? 'direito'
        : p.mirrorSpecs?.side?.toLowerCase().includes('esquerd')
        ? 'esquerdo'
        : 'nao_aplicavel');
    setSide(inferredSide);
    setCostPrice(String(p.costPrice));
    setSalePrice(String(p.salePrice));
    setStockQty(p.stockQty !== null && p.stockQty !== undefined ? String(p.stockQty) : '');
    setAvailability(p.availability);
    setInternalNotes(p.internalNotes || '');

    setGlassType(p.glassSpecs?.glassType || 'Laminado');
    setGlassPosition(p.glassSpecs?.position || '');
    setGlassColor(p.glassSpecs?.color || 'Verde');
    setGlassGradient(p.glassSpecs?.gradient || 'Sem degradê');
    setHasLogo(Boolean(p.glassSpecs?.hasLogo));
    setHasSensor(Boolean(p.glassSpecs?.hasSensor));
    setHasAntenna(Boolean(p.glassSpecs?.hasAntenna));
    setHasBracket(Boolean(p.glassSpecs?.hasBracket));
    setGlassPartCode(p.glassSpecs?.partCode || '');

    setMirrorOperation(p.mirrorSpecs?.operation || 'Elétrico');
    setHasTurnSignal(Boolean(p.mirrorSpecs?.hasTurnSignal));
    setHasDefroster(Boolean(p.mirrorSpecs?.hasDefroster));
    setWireCount(
      p.mirrorSpecs?.wireCount !== null && p.mirrorSpecs?.wireCount !== undefined
        ? String(p.mirrorSpecs.wireCount)
        : ''
    );
    setMirrorOriginalCode(p.mirrorSpecs?.originalCode || '');

    setMachineOperation(p.windowMachineSpecs?.operation || 'Elétrica');
    setMachinePosition(p.windowMachineSpecs?.position || 'Dianteira');
    setMachineHasMotor(
      p.windowMachineSpecs?.hasMotor !== undefined ? Boolean(p.windowMachineSpecs.hasMotor) : true
    );
    setMachinePartCode(p.windowMachineSpecs?.partCode || '');

    setLightingPosition(p.lightingSpecs?.position || 'Dianteiro');
    setLightingType(p.lightingSpecs?.lightingType || 'Halógeno');
    setHasAdditionalComponents(Boolean(p.lightingSpecs?.hasAdditionalComponents));
    setAdditionalComponentsNotes(p.lightingSpecs?.additionalComponentsNotes || '');
    setLightingPartCode(p.lightingSpecs?.partCode || '');

    setPendingVehicleLinks([]);
    setAddVehicleId('');
    setNewAppBrand('');
    setNewAppModel('');
    setNewAppYearStart(2020);
    setNewAppYearEnd(2025);
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!operator) return;
    if (!name.trim() || !internalCode.trim() || !categoryId) {
      setError('Nome comercial, código interno e categoria são obrigatórios.');
      return;
    }

    const cat = categories.find((c) => c.id === categoryId);
    if (!cat) {
      setError('Selecione uma categoria válida.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await saveProduct(
        {
          name: name.trim(),
          internalCode: internalCode.trim(),
          categoryId: cat.id,
          categoryName: cat.name,
          categoryGroup: cat.group,
          brand: brand.trim(),
          manufacturer: manufacturer.trim(),
          description: description.trim(),
          condition,
          partType,
          side,
          costPrice: Number(costPrice) || 0,
          salePrice: Number(salePrice) || 0,
          stockQty: stockQty.trim() !== '' ? Number(stockQty) : null,
          availability,
          internalNotes: internalNotes.trim(),
          glassSpecs:
            cat.group === 'vidros'
              ? {
                  glassType: glassType.trim(),
                  position: glassPosition.trim(),
                  color: glassColor.trim(),
                  gradient: glassGradient.trim(),
                  hasLogo,
                  hasSensor,
                  hasAntenna,
                  hasBracket,
                  partCode: glassPartCode.trim(),
                }
              : null,
          mirrorSpecs:
            cat.group === 'pecas' && isMirrorCategory
              ? {
                  side: PRODUCT_SIDE_LABELS[side],
                  operation: mirrorOperation.trim(),
                  hasTurnSignal,
                  hasDefroster,
                  wireCount: wireCount.trim() !== '' ? Number(wireCount) : null,
                  originalCode: mirrorOriginalCode.trim(),
                }
              : null,
          windowMachineSpecs:
            cat.group === 'pecas' && isWindowMachineCategory
              ? {
                  operation: machineOperation.trim(),
                  position: machinePosition.trim(),
                  hasMotor: machineHasMotor,
                  partCode: machinePartCode.trim(),
                }
              : null,
          lightingSpecs:
            cat.group === 'pecas' && isLightingCategory
              ? {
                  position: lightingPosition.trim(),
                  lightingType: lightingType.trim(),
                  hasAdditionalComponents,
                  additionalComponentsNotes: hasAdditionalComponents
                    ? additionalComponentsNotes.trim()
                    : '',
                  partCode: lightingPartCode.trim(),
                }
              : null,
        },
        operator.id,
        editing?.id,
        editing ? undefined : pendingVehicleLinks
      );
      await Promise.all([refreshProducts(), refreshApplications()]);
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar produto.');
    } finally {
      setBusy(false);
    }
  };

  const attachVehicleLink = async (vehicleId: string, vehicleLabel: string) => {
    if (!operator || !vehicleId || !vehicleLabel) return;
    if (editing) {
      const exists = applications.some(
        (a) => a.productId === editing.id && a.vehicleId === vehicleId
      );
      if (exists) return;
      await saveApplication(
        {
          productId: editing.id,
          vehicleId,
          productName: editing.name,
          productCode: editing.internalCode,
          vehicleLabel,
          notes: '',
        },
        operator.id
      );
      await refreshApplications();
    } else {
      setPendingVehicleLinks((prev) =>
        prev.some((l) => l.vehicleId === vehicleId)
          ? prev
          : [...prev, { vehicleId, vehicleLabel }]
      );
    }
  };

  const handleLinkVehicleOnEdit = async () => {
    if (!addVehicleId) return;
    setBusy(true);
    try {
      await attachVehicleLink(addVehicleId, formatVehicleLabel(addVehicleId));
      setAddVehicleId('');
    } finally {
      setBusy(false);
    }
  };

  const handleAddSmartVehicleApplication = async () => {
    if (!operator) return;
    if (!newAppBrand.trim() || !newAppModel.trim()) {
      setError('Informe a marca e o modelo do veículo compatível antes de vincular.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const veh = await findOrCreateVehicle(
        {
          brand: newAppBrand.trim(),
          model: newAppModel.trim(),
          yearStart: newAppYearStart,
          yearEnd: newAppYearEnd,
        },
        operator.id
      );
      await refreshVehicles();
      await attachVehicleLink(veh.id, veh.vehicleLabel);
      setNewAppBrand('');
      setNewAppModel('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao vincular veículo.');
    } finally {
      setBusy(false);
    }
  };

  const handleUnlinkVehicleOnEdit = async (appId: string) => {
    setBusy(true);
    try {
      await deleteApplication(appId);
      await refreshApplications();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteProduct(deleteTarget.id);
      await refreshProducts();
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'todas' && p.categoryId !== categoryFilter) return false;
      if (typeFilter !== 'todos' && p.partType !== typeFilter) return false;
      if (vehicleFilter !== 'todos') {
        const hasApp = applications.some(
          (a) => a.productId === p.id && a.vehicleId === vehicleFilter
        );
        if (!hasApp) return false;
      }
      if (q) {
        const productApps = applications
          .filter((a) => a.productId === p.id)
          .map((a) => a.vehicleLabel)
          .join(' ');
        const haystack = `${p.name} ${p.internalCode} ${p.brand || ''} ${p.manufacturer || ''} ${p.glassSpecs?.partCode || ''} ${p.mirrorSpecs?.originalCode || ''} ${p.windowMachineSpecs?.partCode || ''} ${p.lightingSpecs?.partCode || ''} ${productApps}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [products, applications, search, categoryFilter, typeFilter, vehicleFilter]);

  const editingApplications = useMemo(() => {
    if (!editing) return [];
    return applications.filter((a) => a.productId === editing.id);
  }, [applications, editing]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Catálogo de Produtos</h1>
          <p className="text-sm text-slate-600">
            Consulta rápida de preços, vidros automotivos, retrovisores, peças e aplicações por veículo.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          disabled={categories.length === 0}
          title={categories.length === 0 ? 'Inicialize as categorias primeiro' : undefined}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Novo produto
        </button>
      </div>

      {categories.length === 0 && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
          Para cadastrar produtos, primeiro inicialize ou cadastre as categorias em <strong>Categorias</strong>.
        </div>
      )}

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome, código interno, OEM ou veículo..."
            className="w-full text-sm focus:outline-none"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="todas">Todas as categorias</option>
            {productCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'todos' | PartType)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="todos">Todos os tipos</option>
            <option value="original">Original</option>
            <option value="paralelo">Paralelo</option>
            <option value="outro">Outro</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={vehicleFilter}
            onChange={(e) => setVehicleFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="todos">Todos veículos</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.brand} {v.model} ({v.yearStart}–{v.yearEnd})
              </option>
            ))}
          </select>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <div className="mx-auto w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
            <Package className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-slate-900">
            Nenhum produto cadastrado
          </p>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Cadastre vidros automotivos, retrovisores, máquinas de vidro, borrachas e acessórios para consultar preços rapidamente e montar orçamentos.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Código</th>
                  <th className="py-3 px-4">Produto</th>
                  <th className="py-3 px-4">Categoria</th>
                  <th className="py-3 px-4">Tipo / Condição</th>
                  <th className="py-3 px-4">Aplicações</th>
                  <th className="py-3 px-4 text-right">Custo</th>
                  <th className="py-3 px-4 text-right">Preço venda</th>
                  <th className="py-3 px-4">Disponibilidade</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((p) => {
                  const apps = applications.filter((a) => a.productId === p.id);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {p.internalCode}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900">{p.name}</div>
                        <div className="text-xs text-slate-500">
                          {[p.brand, p.manufacturer].filter(Boolean).join(' · ') || '—'}
                          {p.side && p.side !== 'nao_aplicavel' && ` · Lado ${PRODUCT_SIDE_LABELS[p.side]}`}
                          {p.glassSpecs?.partCode && ` · Cód. peça: ${p.glassSpecs.partCode}`}
                          {p.mirrorSpecs?.originalCode && ` · OEM: ${p.mirrorSpecs.originalCode}`}
                          {p.windowMachineSpecs?.partCode && ` · Cód. peça: ${p.windowMachineSpecs.partCode}`}
                          {p.lightingSpecs?.partCode && ` · Cód. peça: ${p.lightingSpecs.partCode}`}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 text-xs">
                        {p.categoryName}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                        {PART_TYPE_LABELS[p.partType]} · {CONDITION_LABELS[p.condition]}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600 max-w-[200px] truncate">
                        {apps.length > 0
                          ? apps.map((a) => a.vehicleLabel).join('; ')
                          : 'Sem vínculo'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-xs text-slate-500">
                        {formatCurrencyBRL(p.costPrice)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatCurrencyBRL(p.salePrice)}
                      </td>
                      <td className="py-2.5 px-4 text-xs">
                        <span
                          className={
                            p.availability === 'disponivel'
                              ? 'text-emerald-700 font-medium'
                              : p.availability === 'sob_encomenda'
                              ? 'text-amber-700 font-medium'
                              : 'text-rose-700 font-medium'
                          }
                        >
                          {AVAILABILITY_LABELS[p.availability]}
                        </span>
                        {p.stockQty !== null && p.stockQty !== undefined && (
                          <span className="text-slate-500 font-mono tabular-nums">
                            {' '}
                            ({p.stockQty})
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            className="p-1.5 text-slate-600 hover:text-sky-900 rounded-md hover:bg-slate-100"
                            title="Editar produto"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            className="p-1.5 text-slate-500 hover:text-rose-700 rounded-md hover:bg-slate-100"
                            title="Excluir produto"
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
                    <td colSpan={9} className="py-8 text-center text-sm text-slate-500">
                      Nenhum produto encontrado para os filtros informados.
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
            className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full p-6 space-y-5 shadow-lg max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-semibold text-slate-900">
                {editing ? 'Editar produto' : 'Novo produto'}
              </h2>
              {selectedCategory && (
                <span className="text-xs text-slate-500">
                  Segmento: {CATEGORY_GROUP_LABELS[selectedCategory.group]}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nome comercial *
                </label>
                <input
                  type="text"
                  required
                  maxLength={180}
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
                  value={internalCode}
                  onChange={(e) => setInternalCode(e.target.value)}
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
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {productCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Marca do fabricante
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Fornecedor / Fabricante
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={manufacturer}
                  onChange={(e) => setManufacturer(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Condição *
                </label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as ProductCondition)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="novo">Novo</option>
                  <option value="usado">Usado</option>
                  <option value="recondicionado">Recondicionado</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tipo de peça *
                </label>
                <select
                  value={partType}
                  onChange={(e) => setPartType(e.target.value as PartType)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="original">Original</option>
                  <option value="paralelo">Paralelo</option>
                  <option value="outro">Outro</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Lado
                </label>
                <select
                  value={side}
                  onChange={(e) => setSide(e.target.value as ProductSide)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="nao_aplicavel">Não aplicável</option>
                  <option value="direito">Direito</option>
                  <option value="esquerdo">Esquerdo</option>
                </select>
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Disponibilidade *
                </label>
                <select
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value as ProductAvailability)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="disponivel">Disponível</option>
                  <option value="sob_encomenda">Sob encomenda</option>
                  <option value="indisponivel">Indisponível</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Preço de custo (R$) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  required
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Preço de venda (R$) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  required
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Estoque (opcional)
                </label>
                <input
                  type="number"
                  min={0}
                  value={stockQty}
                  onChange={(e) => setStockQty(e.target.value)}
                  placeholder="Não controlado"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Descrição comercial
                </label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            {selectedCategory?.group === 'vidros' && (
              <div className="border-t border-slate-200 pt-4 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  Especificações Técnicas — Vidro Automotivo
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Tipo de vidro
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      placeholder="Laminado, Temperado, Acústico"
                      value={glassType}
                      onChange={(e) => setGlassType(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Posição
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      placeholder="Para-brisa, Porta Diant. Esq."
                      value={glassPosition}
                      onChange={(e) => setGlassPosition(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Cor
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      placeholder="Verde, Incolor, Fumê"
                      value={glassColor}
                      onChange={(e) => setGlassColor(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Degradê
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      placeholder="Sem degradê, Faixa azul, Faixa verde"
                      value={glassGradient}
                      onChange={(e) => setGlassGradient(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Código da peça (Eurocode / Fabricante)
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={glassPartCode}
                      onChange={(e) => setGlassPartCode(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-5 pt-1 text-sm text-slate-700">
                  <label className="inline-flex items-center gap-2">
                    <input type="checkbox" checked={hasLogo} onChange={(e) => setHasLogo(e.target.checked)} />
                    Com logo
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input type="checkbox" checked={hasSensor} onChange={(e) => setHasSensor(e.target.checked)} />
                    Com sensor
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input type="checkbox" checked={hasAntenna} onChange={(e) => setHasAntenna(e.target.checked)} />
                    Com antena
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input type="checkbox" checked={hasBracket} onChange={(e) => setHasBracket(e.target.checked)} />
                    Com suporte
                  </label>
                </div>
              </div>
            )}

            {isMirrorCategory && (
              <div className="border-t border-slate-200 pt-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Especificações Técnicas — Retrovisor
                  </h3>
                  <span className="text-xs text-slate-500">
                    Lado selecionado: <strong>{PRODUCT_SIDE_LABELS[side]}</strong>
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Acionamento
                    </label>
                    <select
                      value={mirrorOperation}
                      onChange={(e) => setMirrorOperation(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Elétrico">Elétrico</option>
                      <option value="Manual">Manual</option>
                      <option value="Rebatimento elétrico">Rebatimento elétrico</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Quantidade de fios
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={wireCount}
                      onChange={(e) => setWireCount(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Código original (OEM)
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={mirrorOriginalCode}
                      onChange={(e) => setMirrorOriginalCode(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-5 pt-1 text-sm text-slate-700">
                  <label className="inline-flex items-center gap-2">
                    <input type="checkbox" checked={hasTurnSignal} onChange={(e) => setHasTurnSignal(e.target.checked)} />
                    Com pisca
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input type="checkbox" checked={hasDefroster} onChange={(e) => setHasDefroster(e.target.checked)} />
                    Com desembaçador
                  </label>
                </div>
              </div>
            )}

            {isWindowMachineCategory && (
              <div className="border-t border-slate-200 pt-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Especificações Técnicas — Máquina de Vidro
                  </h3>
                  <span className="text-xs text-slate-500">
                    Lado selecionado: <strong>{PRODUCT_SIDE_LABELS[side]}</strong>
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Acionamento
                    </label>
                    <select
                      value={machineOperation}
                      onChange={(e) => setMachineOperation(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Elétrica">Elétrica</option>
                      <option value="Manual">Manual</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Posição
                    </label>
                    <select
                      value={machinePosition}
                      onChange={(e) => setMachinePosition(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Dianteira">Dianteira</option>
                      <option value="Traseira">Traseira</option>
                      <option value="Dianteira / Traseira">Dianteira / Traseira</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Código da peça
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={machinePartCode}
                      onChange={(e) => setMachinePartCode(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-5 pt-1 text-sm text-slate-700">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={machineHasMotor}
                      onChange={(e) => setMachineHasMotor(e.target.checked)}
                    />
                    Com motor
                  </label>
                </div>
              </div>
            )}

            {isLightingCategory && (
              <div className="border-t border-slate-200 pt-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Especificações Técnicas — Faróis e Lanternas
                  </h3>
                  <span className="text-xs text-slate-500">
                    Lado selecionado: <strong>{PRODUCT_SIDE_LABELS[side]}</strong>
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Posição
                    </label>
                    <select
                      value={lightingPosition}
                      onChange={(e) => setLightingPosition(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Dianteiro">Dianteiro</option>
                      <option value="Traseiro">Traseiro</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Tipo de iluminação
                    </label>
                    <select
                      value={lightingType}
                      onChange={(e) => setLightingType(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Halógeno">Halógeno</option>
                      <option value="LED">LED</option>
                      <option value="Xenon">Xenon</option>
                      <option value="Full LED">Full LED</option>
                      <option value="Lâmpada convencional">Lâmpada convencional</option>
                      <option value="Outro">Outro</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Código da peça
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={lightingPartCode}
                      onChange={(e) => setLightingPartCode(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                </div>
                <div className="space-y-2 pt-1">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={hasAdditionalComponents}
                      onChange={(e) => setHasAdditionalComponents(e.target.checked)}
                    />
                    Com componentes adicionais (módulo, reator, lâmpadas ou soquete)
                  </label>
                  {hasAdditionalComponents && (
                    <input
                      type="text"
                      maxLength={200}
                      placeholder="Detalhe os componentes adicionais inclusos..."
                      value={additionalComponentsNotes}
                      onChange={(e) => setAdditionalComponentsNotes(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  )}
                </div>
              </div>
            )}

            <div className="border-t border-slate-200 pt-4 space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Aplicações Compatíveis (Veículos por Marca, Modelo e Ano)
                </h3>
                <p className="text-xs text-slate-500">
                  Vincule especificamente os veículos compatíveis com esta peça.
                </p>
              </div>

              {vehicles.length > 0 && (
                <div className="flex items-center gap-2">
                  <select
                    value={addVehicleId}
                    onChange={(e) => setAddVehicleId(e.target.value)}
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">Selecionar veículo já cadastrado...</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.brand} {v.model} ({v.yearStart}–{v.yearEnd})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleLinkVehicleOnEdit}
                    disabled={!addVehicleId || busy}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-sky-900 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 disabled:opacity-50 whitespace-nowrap"
                  >
                    <Link2 className="w-4 h-4" />
                    Vincular
                  </button>
                </div>
              )}

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                <div className="text-xs font-medium text-slate-700">
                  Adicionar aplicação por Marca / Modelo / Ano
                </div>
                <SmartVehicleSelector
                  yearMode="range"
                  compact
                  required={false}
                  brand={newAppBrand}
                  model={newAppModel}
                  yearStart={newAppYearStart}
                  yearEnd={newAppYearEnd}
                  onChange={(next) => {
                    setNewAppBrand(next.brand);
                    setNewAppModel(next.model);
                    if (next.yearStart !== undefined) setNewAppYearStart(next.yearStart);
                    if (next.yearEnd !== undefined) setNewAppYearEnd(next.yearEnd);
                  }}
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleAddSmartVehicleApplication}
                    disabled={!newAppBrand.trim() || !newAppModel.trim() || busy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-900 bg-white border border-sky-300 rounded-lg hover:bg-sky-50 disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Adicionar veículo compatível
                  </button>
                </div>
              </div>

              {(editing ? editingApplications : pendingVehicleLinks).length > 0 && (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {editing
                    ? editingApplications.map((app) => (
                        <div key={app.id} className="px-3 py-2 flex items-center justify-between text-xs">
                          <span className="text-slate-700">{app.vehicleLabel}</span>
                          <button
                            type="button"
                            onClick={() => handleUnlinkVehicleOnEdit(app.id)}
                            className="text-slate-400 hover:text-rose-700 p-1"
                            title="Desvincular"
                          >
                            <Unlink className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    : pendingVehicleLinks.map((link) => (
                        <div key={link.vehicleId} className="px-3 py-2 flex items-center justify-between text-xs">
                          <span className="text-slate-700">{link.vehicleLabel}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingVehicleLinks((prev) =>
                                prev.filter((l) => l.vehicleId !== link.vehicleId)
                              )
                            }
                            className="text-slate-400 hover:text-rose-700 p-1"
                            title="Remover vínculo"
                          >
                            <Unlink className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Observações internas (uso exclusivo da equipe — não vai ao PDF)
              </label>
              <textarea
                rows={2}
                maxLength={1000}
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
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
                {busy ? 'Salvando...' : 'Salvar produto'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir produto"
        description={`Confirma a exclusão do produto "${deleteTarget?.name}" (${deleteTarget?.internalCode})?`}
        confirmLabel="Excluir produto"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
