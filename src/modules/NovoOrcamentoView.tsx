import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileCheck2,
  Plus,
  Save,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { CnpjInput } from '../components/CnpjInput';
import { SmartVehicleSelector } from '../components/SmartVehicleSelector';
import { useData } from '../contexts/DataContext';
import { useOperator } from '../contexts/OperatorContext';
import {
  extractCnpjDigits,
  formatCnpjDisplay,
  validateOptionalCnpj,
} from '../lib/cnpj';
import {
  addDaysISO,
  createFirestoreId,
  formatCurrencyBRL,
  generateQuoteNumber,
  roundCurrency,
} from '../lib/formatters';
import {
  calculateLineTotal,
  computeQuoteTotals,
  DraftQuoteLineItem,
} from '../lib/quoteCalculations';
import {
  findCompatibleCatalogMatches,
  formatVehicleRangeLabel,
} from '../lib/vehicleCatalog';
import { PART_TYPE_LABELS } from '../lib/vidrovelConstants';
import {
  fetchQuoteDetails,
  saveClient,
  saveQuoteWithItems,
} from '../services/firestoreService';
import {
  AlternativeSelection,
  PartType,
  ProductCondition,
  Quote,
  QuoteItemGroup,
  QuoteStatus,
} from '../types/vidrovel';

interface NovoOrcamentoViewProps {
  preselectedClientId?: string | null;
  editingQuote?: Quote | null;
  onQuoteSaved: (quoteId: string) => void;
  onCancelEdit?: () => void;
}

export function NovoOrcamentoView({
  preselectedClientId,
  editingQuote,
  onQuoteSaved,
  onCancelEdit,
}: NovoOrcamentoViewProps) {
  const { operator } = useOperator();
  const {
    clients,
    vehicles,
    products,
    applications,
    services,
    company,
    templates,
    refreshClients,
    refreshQuotes,
  } = useData();

  const [step, setStep] = useState<number>(1);
  const [busy, setBusy] = useState(false);
  const [loadingEdit, setLoadingEdit] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 1: Client
  const [clientId, setClientId] = useState('');
  const [clientSearch, setClientSearch] = useState('');
  const [showQuickClient, setShowQuickClient] = useState(false);
  const [qcName, setQcName] = useState('');
  const [qcPhone, setQcPhone] = useState('');
  const [qcWhatsapp, setQcWhatsapp] = useState('');
  const [qcDocument, setQcDocument] = useState('');
  const [qcEmail, setQcEmail] = useState('');

  // Step 2: Vehicle
  const [vehicleId, setVehicleId] = useState('');
  const [vehicleBrand, setVehicleBrand] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleYear, setVehicleYear] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');

  // Step 3–6: Items
  const [items, setItems] = useState<DraftQuoteLineItem[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [selectedServiceFilterId, setSelectedServiceFilterId] = useState('');
  const [onlyCompatibleProducts, setOnlyCompatibleProducts] = useState(false);
  const [activeServiceContextId, setActiveServiceContextId] = useState<string | null>(null);
  const [serviceProductSearch, setServiceProductSearch] = useState('');
  const [serviceOnlyCompatible, setServiceOnlyCompatible] = useState(false);
  const [serviceTargetGroup, setServiceTargetGroup] = useState<QuoteItemGroup>('principal');
  const [targetProductGroup, setTargetProductGroup] =
    useState<QuoteItemGroup>('principal');
  const [selectedAlternative, setSelectedAlternative] =
    useState<AlternativeSelection>('unica');
  const [discountAmount, setDiscountAmount] = useState('0');

  // Step 7: Commercial conditions
  const [quoteNumber, setQuoteNumber] = useState(generateQuoteNumber);
  const [executionTime, setExecutionTime] = useState('');
  const [stockAvailability, setStockAvailability] = useState('Sob consulta / Pronta entrega');
  const [warranty, setWarranty] = useState('');
  const [paymentMethods, setPaymentMethods] = useState('');
  const [installments, setInstallments] = useState('');
  const [validityDays, setValidityDays] = useState(7);
  const [notes, setNotes] = useState('');
  const [specialConditions, setSpecialConditions] = useState('');
  const [finalStatus, setFinalStatus] = useState<QuoteStatus>('enviado');

  // Pre-fill defaults from company settings on new quote
  useEffect(() => {
    if (editingQuote) return;
    if (company) {
      setExecutionTime((prev) => prev || company.defaultExecutionTime || '');
      setWarranty((prev) => prev || company.defaultWarranty || '');
      setPaymentMethods((prev) => prev || company.defaultPaymentMethods || '');
      setSpecialConditions((prev) => prev || company.defaultInstallationTerms || '');
    }
  }, [company, editingQuote]);

  useEffect(() => {
    if (preselectedClientId && !editingQuote) {
      setClientId(preselectedClientId);
      const found = clients.find((c) => c.id === preselectedClientId);
      if (found && !vehicleBrand && !vehicleModel && found.vehicleBrand) {
        setVehicleBrand(found.vehicleBrand);
        setVehicleModel(found.vehicleModel || '');
        setVehicleYear(found.vehicleYear || '');
      }
    }
  }, [preselectedClientId, editingQuote, clients, vehicleBrand, vehicleModel]);

  // Load existing quote when editing
  useEffect(() => {
    if (!editingQuote) return;
    let active = true;
    setLoadingEdit(true);
    setQuoteNumber(editingQuote.quoteNumber);
    setClientId(editingQuote.clientId);
    setVehicleId(editingQuote.vehicleId || '');
    setVehicleBrand(editingQuote.vehicleBrand);
    setVehicleModel(editingQuote.vehicleModel);
    setVehicleYear(editingQuote.vehicleYear || '');
    setVehiclePlate(editingQuote.vehiclePlate || '');
    setSelectedAlternative(editingQuote.selectedAlternative);
    setDiscountAmount(String(editingQuote.discountAmount || 0));
    setExecutionTime(editingQuote.executionTime || '');
    setStockAvailability(editingQuote.stockAvailability || '');
    setWarranty(editingQuote.warranty || '');
    setPaymentMethods(editingQuote.paymentMethods || '');
    setInstallments(editingQuote.installments || '');
    setValidityDays(editingQuote.validityDays || 7);
    setNotes(editingQuote.notes || '');
    setSpecialConditions(editingQuote.specialConditions || '');
    setFinalStatus(
      editingQuote.status === 'rascunho' ? 'enviado' : editingQuote.status
    );

    fetchQuoteDetails(editingQuote.id)
      .then(({ items: loaded }) => {
        if (!active) return;
        setItems(
          loaded.map((it) => ({
            tempId: it.id,
            itemKind: it.itemKind,
            alternativeGroup: it.alternativeGroup,
            sourceId: it.sourceId,
            code: it.code,
            name: it.name,
            description: it.description,
            brand: it.brand,
            partType: it.partType,
            condition: it.condition,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            includedInProductPrice: it.includedInProductPrice,
            selectedByClient: it.selectedByClient,
          }))
        );
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Erro ao carregar orçamento.');
      })
      .finally(() => {
        if (active) setLoadingEdit(false);
      });

    return () => {
      active = false;
    };
  }, [editingQuote]);

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === clientId) || null,
    [clients, clientId]
  );

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return clients;
    const qDigits = clientSearch.replace(/\D/g, '');
    return clients.filter((c) => {
      const docDigits = c.documentDigits || extractCnpjDigits(c.document);
      const textMatch = `${c.name} ${c.phone} ${c.document || ''} ${docDigits}`
        .toLowerCase()
        .includes(q);
      const digitsMatch = Boolean(qDigits) && docDigits.includes(qDigits);
      return textMatch || digitsMatch;
    });
  }, [clients, clientSearch]);

  const compatibleMatches = useMemo(
    () =>
      findCompatibleCatalogMatches({
        vehicleId: vehicleId || undefined,
        brand: vehicleBrand,
        model: vehicleModel,
        year: vehicleYear,
        vehicles,
        applications,
        products,
      }),
    [vehicleId, vehicleBrand, vehicleModel, vehicleYear, vehicles, applications, products]
  );

  const compatibleProductIds = compatibleMatches.compatibleProductIds;

  const selectedServiceFilter = useMemo(
    () => services.find((s) => s.id === selectedServiceFilterId) || null,
    [services, selectedServiceFilterId]
  );

  const activeServiceContext = useMemo(
    () => services.find((s) => s.id === activeServiceContextId) || null,
    [services, activeServiceContextId]
  );

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    const relatedCats = selectedServiceFilter?.relatedCategoryIds || [];
    const list = products.filter((p) => {
      if (selectedServiceFilter && relatedCats.length > 0 && !relatedCats.includes(p.categoryId)) {
        return false;
      }
      if (onlyCompatibleProducts && compatibleProductIds.size > 0 && !compatibleProductIds.has(p.id)) {
        return false;
      }
      if (!q) return true;
      return `${p.name} ${p.internalCode} ${p.brand || ''} ${p.categoryName} ${p.glassSpecs?.partCode || ''} ${p.mirrorSpecs?.originalCode || ''} ${p.windowMachineSpecs?.partCode || ''} ${p.lightingSpecs?.partCode || ''}`
        .toLowerCase()
        .includes(q);
    });
    if (compatibleProductIds.size > 0) {
      return [...list].sort((a, b) => {
        const aComp = compatibleProductIds.has(a.id) ? 0 : 1;
        const bComp = compatibleProductIds.has(b.id) ? 0 : 1;
        return aComp - bComp || a.name.localeCompare(b.name, 'pt-BR');
      });
    }
    return list;
  }, [
    products,
    productSearch,
    compatibleProductIds,
    selectedServiceFilter,
    onlyCompatibleProducts,
  ]);

  const serviceContextProducts = useMemo(() => {
    if (!activeServiceContext) return [];
    const relatedCats = activeServiceContext.relatedCategoryIds || [];
    if (relatedCats.length === 0) return [];
    const q = serviceProductSearch.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!relatedCats.includes(p.categoryId)) return false;
      if (serviceOnlyCompatible && compatibleProductIds.size > 0 && !compatibleProductIds.has(p.id)) {
        return false;
      }
      if (!q) return true;
      return `${p.name} ${p.internalCode} ${p.brand || ''} ${p.categoryName} ${p.glassSpecs?.partCode || ''} ${p.mirrorSpecs?.originalCode || ''} ${p.windowMachineSpecs?.partCode || ''} ${p.lightingSpecs?.partCode || ''}`
        .toLowerCase()
        .includes(q);
    });
    if (compatibleProductIds.size > 0) {
      return [...list].sort((a, b) => {
        const aComp = compatibleProductIds.has(a.id) ? 0 : 1;
        const bComp = compatibleProductIds.has(b.id) ? 0 : 1;
        return aComp - bComp || a.name.localeCompare(b.name, 'pt-BR');
      });
    }
    return list;
  }, [
    activeServiceContext,
    products,
    serviceProductSearch,
    serviceOnlyCompatible,
    compatibleProductIds,
  ]);

  const totals = useMemo(
    () =>
      computeQuoteTotals(
        items,
        selectedAlternative,
        Number(discountAmount) || 0
      ),
    [items, selectedAlternative, discountAmount]
  );

  // Sync selectedAlternative automatically if user adds A/B options
  useEffect(() => {
    const hasA = items.some((i) => i.itemKind === 'produto' && i.alternativeGroup === 'A');
    const hasB = items.some((i) => i.itemKind === 'produto' && i.alternativeGroup === 'B');
    if (hasA && selectedAlternative === 'unica') {
      setSelectedAlternative('A');
    } else if (!hasA && hasB && selectedAlternative === 'unica') {
      setSelectedAlternative('B');
    } else if (!hasA && !hasB && selectedAlternative !== 'unica') {
      setSelectedAlternative('unica');
    }
  }, [items, selectedAlternative]);

  const handleCreateQuickClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!operator) return;
    if (!qcName.trim() || !qcPhone.trim()) {
      setError('Nome e telefone do cliente são obrigatórios.');
      return;
    }

    const cnpjCheck = validateOptionalCnpj(qcDocument);
    if (!cnpjCheck.valid) {
      setError(cnpjCheck.error || 'CNPJ inválido.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const newId = await saveClient(
        {
          name: qcName.trim(),
          phone: qcPhone.trim(),
          whatsapp: qcWhatsapp.trim() || qcPhone.trim(),
          document: cnpjCheck.formatted,
          documentDigits: cnpjCheck.digits,
          email: qcEmail.trim(),
          address: '',
          city: '',
          notes: '',
        },
        operator.id
      );
      await refreshClients();
      setClientId(newId);
      setShowQuickClient(false);
      setQcName('');
      setQcPhone('');
      setQcWhatsapp('');
      setQcDocument('');
      setQcEmail('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao cadastrar cliente.');
    } finally {
      setBusy(false);
    }
  };

  const handleSelectClient = (id: string) => {
    setClientId(id);
    if (!editingQuote && !vehicleBrand && !vehicleModel) {
      const c = clients.find((item) => item.id === id);
      if (c?.vehicleBrand) {
        setVehicleBrand(c.vehicleBrand);
        setVehicleModel(c.vehicleModel || '');
        setVehicleYear(c.vehicleYear || '');
      }
    }
  };

  const handleSelectVehicle = (id: string) => {
    setVehicleId(id);
    const v = vehicles.find((item) => item.id === id);
    if (v) {
      setVehicleBrand(v.brand);
      setVehicleModel(v.model);
      setVehicleYear(v.yearStart === v.yearEnd ? String(v.yearStart) : `${v.yearStart}`);
    }
  };

  const addProductItem = (
    productId: string,
    group: QuoteItemGroup,
    kind: 'produto' | 'opcional'
  ) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    const newItem: DraftQuoteLineItem = {
      tempId: createFirestoreId('tmp'),
      itemKind: kind,
      alternativeGroup: kind === 'opcional' ? 'opcional' : group,
      sourceId: prod.id,
      code: prod.internalCode,
      name: prod.name,
      description: prod.description || '',
      brand: prod.brand || '',
      partType: prod.partType,
      condition: prod.condition,
      quantity: 1,
      unitPrice: prod.salePrice,
      includedInProductPrice: false,
      selectedByClient: kind === 'opcional',
    };
    setItems((prev) => [...prev, newItem]);
  };

  const addCustomProductOrOptional = (kind: 'produto' | 'opcional', group: QuoteItemGroup) => {
    const newItem: DraftQuoteLineItem = {
      tempId: createFirestoreId('tmp'),
      itemKind: kind,
      alternativeGroup: kind === 'opcional' ? 'opcional' : group,
      code: '',
      name: kind === 'opcional' ? 'Item opcional' : 'Item avulso',
      description: '',
      brand: '',
      partType: 'outro',
      condition: 'novo',
      quantity: 1,
      unitPrice: 0,
      includedInProductPrice: false,
      selectedByClient: kind === 'opcional',
    };
    setItems((prev) => [...prev, newItem]);
  };

  const addServiceToQuote = (serviceId?: string) => {
    const srv = serviceId ? services.find((s) => s.id === serviceId) : undefined;
    const newItem: DraftQuoteLineItem = {
      tempId: createFirestoreId('tmp'),
      itemKind: 'servico',
      alternativeGroup: 'principal',
      sourceId: srv?.id,
      code: srv?.code || '',
      name: srv?.name || 'Instalação / Serviço',
      description: srv?.description || '',
      partType: 'servico',
      condition: 'servico',
      quantity: 1,
      unitPrice: srv ? srv.basePrice : 0,
      includedInProductPrice: srv ? srv.includedInProductDefault : false,
      selectedByClient: true,
    };
    setItems((prev) => [...prev, newItem]);
    if (srv && srv.relatedCategoryIds && srv.relatedCategoryIds.length > 0) {
      setActiveServiceContextId(srv.id);
      setServiceProductSearch('');
    }
  };

  const updateItem = (tempId: string, patch: Partial<DraftQuoteLineItem>) => {
    setItems((prev) =>
      prev.map((it) => (it.tempId === tempId ? { ...it, ...patch } : it))
    );
  };

  const removeItem = (tempId: string) => {
    setItems((prev) => prev.filter((it) => it.tempId !== tempId));
  };

  const applyTemplate = (templateId: string) => {
    const tpl = templates.find((t) => t.id === templateId);
    if (!tpl) return;
    setExecutionTime(tpl.executionTime);
    setStockAvailability(tpl.stockAvailability || '');
    setWarranty(tpl.warranty);
    setPaymentMethods(tpl.paymentMethods);
    setInstallments(tpl.installments || '');
    setValidityDays(tpl.validityDays);
    if (tpl.notes) setNotes(tpl.notes);
    if (tpl.specialConditions) setSpecialConditions(tpl.specialConditions);
  };

  const handleSaveQuote = async (statusToSave: QuoteStatus) => {
    if (!operator) return;
    setError(null);

    if (!clientId || !selectedClient) {
      setError('Selecione ou cadastre um cliente no Passo 1.');
      setStep(1);
      return;
    }
    if (!vehicleBrand.trim() || !vehicleModel.trim()) {
      setError('Informe ao menos a marca e o modelo do veículo no Passo 2.');
      setStep(2);
      return;
    }
    if (items.length === 0) {
      setError('Adicione pelo menos um produto ou serviço ao orçamento.');
      setStep(3);
      return;
    }
    if (items.some((i) => !i.name.trim())) {
      setError('Todos os itens devem possuir um nome.');
      return;
    }

    setBusy(true);
    try {
      const actorName = operator.name;
      const savedId = await saveQuoteWithItems(
        {
          quoteId: editingQuote?.id,
          quoteNumber,
          version: editingQuote?.version || 1,
          parentQuoteId: editingQuote?.parentQuoteId,
          status: statusToSave,
          previousStatus: editingQuote?.status,
          clientId: selectedClient.id,
          clientName: selectedClient.name,
          clientPhone: selectedClient.phone,
          clientWhatsapp: selectedClient.whatsapp,
          clientDocument: formatCnpjDisplay(selectedClient.document),
          clientDocumentDigits:
            selectedClient.documentDigits || extractCnpjDigits(selectedClient.document),
          clientEmail: selectedClient.email,
          vehicleId,
          vehicleBrand: vehicleBrand.trim(),
          vehicleModel: vehicleModel.trim(),
          vehicleYear: vehicleYear.trim(),
          vehiclePlate: vehiclePlate.trim().toUpperCase(),
          selectedAlternative,
          discountAmount: roundCurrency(Number(discountAmount) || 0),
          subtotalPrincipal: totals.subtotalPrincipal,
          subtotalOptionA: totals.subtotalOptionA,
          subtotalOptionB: totals.subtotalOptionB,
          subtotalServices: totals.subtotalServices,
          subtotalOptionals: totals.subtotalOptionalsSelected,
          totalPrincipal: totals.totalPrincipal,
          executionTime: executionTime.trim(),
          stockAvailability: stockAvailability.trim(),
          warranty: warranty.trim(),
          paymentMethods: paymentMethods.trim(),
          installments: installments.trim(),
          validityDays: Number(validityDays) || 7,
          validUntil: addDaysISO(Number(validityDays) || 7),
          notes: notes.trim(),
          specialConditions: specialConditions.trim(),
          items: items.map((it, idx) => ({
            itemKind: it.itemKind,
            alternativeGroup: it.alternativeGroup,
            sourceId: it.sourceId || '',
            code: it.code || '',
            name: it.name.trim(),
            description: (it.description || '').trim(),
            brand: (it.brand || '').trim(),
            partType: it.partType || 'outro',
            condition: it.condition || 'novo',
            quantity: Math.max(0.01, Number(it.quantity) || 1),
            unitPrice: Math.max(0, roundCurrency(Number(it.unitPrice) || 0)),
            totalPrice: calculateLineTotal(
              Number(it.quantity) || 1,
              Number(it.unitPrice) || 0,
              it.itemKind === 'servico' && it.includedInProductPrice
            ),
            includedInProductPrice: Boolean(it.includedInProductPrice),
            selectedByClient: Boolean(it.selectedByClient),
            sortOrder: idx,
          })),
          historyAction: editingQuote ? 'edicao' : 'criacao',
          historySummary: editingQuote
            ? `Orçamento ${quoteNumber} v${editingQuote.version} atualizado (${statusToSave}).`
            : `Orçamento ${quoteNumber} v1 criado (${statusToSave}).`,
        },
        operator.id,
        actorName
      );
      await refreshQuotes();
      onQuoteSaved(savedId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar orçamento.');
    } finally {
      setBusy(false);
    }
  };

  if (loadingEdit) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
        Carregando dados do orçamento para edição...
      </div>
    );
  }

  const stepsList = [
    { num: 1, label: '1. Cliente' },
    { num: 2, label: '2. Veículo' },
    { num: 3, label: '3. Produtos e Alternativas' },
    { num: 4, label: '4. Opcionais e Serviços' },
    { num: 5, label: '5. Condições e Resumo' },
  ];

  const principalItems = items.filter(
    (i) => i.itemKind === 'produto' && i.alternativeGroup === 'principal'
  );
  const optionAItems = items.filter(
    (i) => i.itemKind === 'produto' && i.alternativeGroup === 'A'
  );
  const optionBItems = items.filter(
    (i) => i.itemKind === 'produto' && i.alternativeGroup === 'B'
  );
  const optionalItems = items.filter((i) => i.itemKind === 'opcional');
  const serviceItems = items.filter((i) => i.itemKind === 'servico');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {editingQuote
              ? `Editar Orçamento ${editingQuote.quoteNumber} (v${editingQuote.version})`
              : 'Novo Orçamento Comercial'}
          </h1>
          <p className="text-sm text-slate-600">
            Monte propostas com alternativas originais/paralelas, opcionais separados e instalação sem cobrança duplicada.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {onCancelEdit && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancelar edição
            </button>
          )}
          <div className="px-3 py-1.5 rounded-lg bg-sky-50 border border-sky-200 text-right">
            <div className="text-[11px] text-sky-800">Responsável</div>
            <div className="text-xs font-semibold text-sky-950">
              {operator?.name}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-500">Total principal estimado</div>
            <div className="text-lg font-bold font-mono tabular-nums text-sky-900">
              {formatCurrencyBRL(totals.totalPrincipal)}
            </div>
          </div>
        </div>
      </div>

      {/* Stepper */}
      <div className="bg-white border border-slate-200 rounded-xl p-2 flex items-center gap-1 overflow-x-auto">
        {stepsList.map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => setStep(s.num)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              step === s.num
                ? 'bg-sky-900 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* STEP 1: CLIENT */}
      {step === 1 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Primeiro: Selecionar ou cadastrar cliente
              </h2>
              <p className="text-xs text-slate-500">
                Escolha um cliente existente ou faça um cadastro rápido.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowQuickClient((v) => !v)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-sky-900 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              {showQuickClient ? 'Voltar para busca' : 'Cadastro rápido de cliente'}
            </button>
          </div>

          {showQuickClient ? (
            <form onSubmit={handleCreateQuickClient} className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nome completo / Razão social *
                </label>
                <input
                  type="text"
                  required
                  value={qcName}
                  onChange={(e) => setQcName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Telefone *
                </label>
                <input
                  type="text"
                  required
                  value={qcPhone}
                  onChange={(e) => setQcPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  WhatsApp
                </label>
                <input
                  type="text"
                  value={qcWhatsapp}
                  onChange={(e) => setQcWhatsapp(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  CNPJ
                </label>
                <CnpjInput
                  value={qcDocument}
                  onChange={(val) => {
                    setQcDocument(val);
                    if (error) setError(null);
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  E-mail
                </label>
                <input
                  type="email"
                  value={qcEmail}
                  onChange={(e) => setQcEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowQuickClient(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 text-xs font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950"
                >
                  {busy ? 'Salvando...' : 'Salvar e selecionar cliente'}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg">
                <Search className="w-4 h-4 text-slate-400" />
                <input
                  type="search"
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                  placeholder="Buscar cliente por nome, telefone ou CNPJ..."
                  className="w-full text-sm focus:outline-none"
                />
              </div>

              {clients.length === 0 ? (
                <p className="text-sm text-slate-500 py-4 text-center">
                  Nenhum cliente cadastrado ainda. Clique em "Cadastro rápido de cliente" acima.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-72 overflow-y-auto">
                  {filteredClients.map((c) => {
                    const active = clientId === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleSelectClient(c.id)}
                        className={`text-left p-3 rounded-lg border transition-colors ${
                          active
                            ? 'border-sky-800 bg-sky-50/70'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-sm text-slate-900">{c.name}</span>
                          {active && <CheckCircle2 className="w-4 h-4 text-sky-800 shrink-0" />}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 font-mono">
                          {c.phone} {c.document ? `· ${formatCnpjDisplay(c.document)}` : ''}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-4 py-2 text-sm font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950"
            >
              Avançar para Veículo
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: VEHICLE */}
      {step === 2 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Segundo: Identificação do veículo
            </h2>
            <p className="text-xs text-slate-500">
              Selecione um veículo do catálogo para filtrar peças compatíveis automaticamente ou informe manualmente.
            </p>
          </div>

          <div className="space-y-4">
            {vehicles.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Atalho: veículo já cadastrado na base de aplicações (opcional)
                </label>
                <select
                  value={vehicleId}
                  onChange={(e) => handleSelectVehicle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Selecionar via Marca / Modelo / Ano abaixo...</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {formatVehicleRangeLabel(v)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <SmartVehicleSelector
              yearMode="single"
              required
              allowCatalogSave
              brand={vehicleBrand}
              model={vehicleModel}
              year={vehicleYear}
              onChange={(next) => {
                setVehicleBrand(next.brand);
                setVehicleModel(next.model);
                setVehicleYear(next.year || '');
                setVehicleId('');
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Placa (opcional)
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={vehiclePlate}
                  onChange={(e) => setVehiclePlate(e.target.value.toUpperCase())}
                  placeholder="ABC1D23"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono uppercase"
                />
              </div>
            </div>

            {vehicleBrand.trim() && vehicleModel.trim() && (
              <div className="border border-slate-200 rounded-xl bg-slate-50/70 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Produtos compatíveis no catálogo
                    </h3>
                    <p className="text-xs text-slate-500">
                      Aplicações registradas para {vehicleBrand.trim()} {vehicleModel.trim()}
                      {vehicleYear.trim() ? ` (${vehicleYear.trim()})` : ''}.
                    </p>
                  </div>
                  <span className="text-xs font-mono font-semibold text-sky-900">
                    {compatibleMatches.compatibleProducts.length} encontrado(s)
                  </span>
                </div>

                {compatibleMatches.compatibleProducts.length === 0 ? (
                  <p className="text-xs text-slate-600 bg-white border border-slate-200 rounded-lg p-3">
                    Não há peças ou vidros vinculados especificamente a este veículo no cadastro de aplicações. Você pode avançar e adicionar qualquer produto manualmente no próximo passo.
                  </p>
                ) : (
                  <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-64 overflow-y-auto">
                    {compatibleMatches.compatibleProducts.map(
                      ({ product, applicationNotes, vehicleLabels }) => {
                        const qtyAdded = items
                          .filter((it) => it.sourceId === product.id)
                          .reduce((acc, it) => acc + it.quantity, 0);
                        return (
                          <div
                            key={product.id}
                            className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="text-sm font-medium text-slate-900">
                                <span className="font-mono text-xs text-slate-500 mr-1.5">
                                  [{product.internalCode}]
                                </span>
                                {product.name}
                                {qtyAdded > 0 && (
                                  <span className="ml-2 text-xs font-semibold text-emerald-700">
                                    · {qtyAdded} no orçamento
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-500">
                                {product.categoryName} · {PART_TYPE_LABELS[product.partType]}
                                {vehicleLabels.length > 0 && ` · ${vehicleLabels.join(', ')}`}
                              </div>
                              {applicationNotes.length > 0 && (
                                <div className="text-xs text-slate-600">
                                  Obs.: {applicationNotes.join(' · ')}
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0 flex-wrap">
                              <span className="text-sm font-semibold font-mono tabular-nums text-slate-900 mr-1">
                                {formatCurrencyBRL(product.salePrice)}
                              </span>
                              <button
                                type="button"
                                onClick={() => addProductItem(product.id, 'principal', 'produto')}
                                className="px-2.5 py-1 text-xs font-medium text-white bg-sky-900 rounded-md hover:bg-sky-950 whitespace-nowrap"
                              >
                                + Principal
                              </button>
                              <button
                                type="button"
                                onClick={() => addProductItem(product.id, 'A', 'produto')}
                                className="px-2.5 py-1 text-xs font-medium text-sky-900 bg-sky-50 border border-sky-200 rounded-md hover:bg-sky-100 whitespace-nowrap"
                              >
                                + Opção A
                              </button>
                              <button
                                type="button"
                                onClick={() => addProductItem(product.id, 'B', 'produto')}
                                className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200 whitespace-nowrap"
                              >
                                + Opção B
                              </button>
                            </div>
                          </div>
                        );
                      }
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Voltar
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="px-4 py-2 text-sm font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950"
            >
              Avançar para Produtos e Alternativas
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: PRODUCTS & COMMERCIAL ALTERNATIVES */}
      {step === 3 && (
        <div className="space-y-6">
          {/* Catalog Search */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Terceiro e Quarto: Produtos e Alternativas Comerciais
                </h2>
                <p className="text-xs text-slate-500">
                  Adicione itens principais ou separe em Opção A (ex.: Original) e Opção B (ex.: Paralelo). As alternativas não são somadas entre si.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs text-slate-600">Adicionar em:</span>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {(['principal', 'A', 'B'] as const).map((grp) => (
                    <button
                      key={grp}
                      type="button"
                      onClick={() => setTargetProductGroup(grp)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                        targetProductGroup === grp
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {grp === 'principal' ? 'Principal' : `Opção ${grp}`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {services.length > 0 && (
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-2">
                  <label className="text-xs font-medium text-slate-700 whitespace-nowrap">
                    Filtrar por serviço:
                  </label>
                  <select
                    value={selectedServiceFilterId}
                    onChange={(e) => {
                      setSelectedServiceFilterId(e.target.value);
                    }}
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">Todos os produtos do catálogo</option>
                    {services
                      .filter((s) => s.active)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="flex items-center gap-3 flex-wrap">
                  {vehicleBrand.trim() && vehicleModel.trim() && (
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={onlyCompatibleProducts}
                        onChange={(e) => setOnlyCompatibleProducts(e.target.checked)}
                        className="rounded border-slate-300 text-sky-900"
                      />
                      Somente compatíveis com o veículo
                    </label>
                  )}
                  {selectedServiceFilter && (
                    <button
                      type="button"
                      onClick={() => addServiceToQuote(selectedServiceFilter.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-sky-900 bg-white border border-sky-300 rounded-md hover:bg-sky-50 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Incluir serviço no orçamento
                    </button>
                  )}
                </div>
              </div>
            )}

            {selectedServiceFilter &&
              (!selectedServiceFilter.relatedCategoryIds ||
                selectedServiceFilter.relatedCategoryIds.length === 0) && (
                <div className="p-3 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span>
                    O serviço <strong>{selectedServiceFilter.name}</strong> não exige produto vinculado e pode ser incluído diretamente no orçamento.
                  </span>
                  <button
                    type="button"
                    onClick={() => addServiceToQuote(selectedServiceFilter.id)}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-sky-900 rounded-md hover:bg-sky-950 whitespace-nowrap shrink-0"
                  >
                    + Adicionar {selectedServiceFilter.name}
                  </button>
                </div>
              )}

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1 flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg">
                <Search className="w-4 h-4 text-slate-400" />
                <input
                  type="search"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Pesquisar produto por nome, código ou marca..."
                  className="w-full text-sm focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => addCustomProductOrOptional('produto', targetProductGroup)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Item manual em {targetProductGroup === 'principal' ? 'Principal' : `Opção ${targetProductGroup}`}
              </button>
            </div>

            {filteredProducts.length > 0 ? (
              <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {filteredProducts.slice(0, 30).map((p) => {
                  const isCompatible = compatibleProductIds.has(p.id);
                  return (
                    <div
                      key={p.id}
                      className="px-3 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">
                          <span className="font-mono text-xs text-slate-500 mr-1.5">
                            [{p.internalCode}]
                          </span>
                          {p.name}
                          {isCompatible && (
                            <span className="ml-2 text-xs font-semibold text-emerald-700">
                              · Compatível com veículo
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">
                          {p.categoryName} · {PART_TYPE_LABELS[p.partType]}
                          {p.brand ? ` · ${p.brand}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                          {formatCurrencyBRL(p.salePrice)}
                        </span>
                        <button
                          type="button"
                          onClick={() => addProductItem(p.id, targetProductGroup, 'produto')}
                          className="px-3 py-1.5 text-xs font-medium text-white bg-sky-900 rounded-md hover:bg-sky-950 whitespace-nowrap"
                        >
                          + {targetProductGroup === 'principal' ? 'Principal' : `Opção ${targetProductGroup}`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                {selectedServiceFilter && (selectedServiceFilter.relatedCategoryIds?.length || 0) > 0
                  ? 'Nenhum produto cadastrado nas categorias vinculadas a este serviço para os filtros atuais. Use "Item manual" acima para inserir diretamente.'
                  : 'Nenhum produto encontrado no catálogo. Você pode adicionar um "Item manual" acima.'}
              </p>
            )}
          </div>

          {/* Items list: Principal + Separated Option A & Option B */}
          {principalItems.length > 0 && (
            <QuoteItemsGroupEditor
              title="Itens Principais (comuns ao orçamento)"
              items={principalItems}
              onUpdate={updateItem}
              onRemove={removeItem}
            />
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className={`bg-white border rounded-xl p-4 space-y-3 ${selectedAlternative === 'A' ? 'border-sky-800' : 'border-slate-200'}`}>
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Opção A (Alternativa 1)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Ex.: Peça Original · Subtotal: <span className="font-mono tabular-nums font-semibold text-slate-900">{formatCurrencyBRL(totals.subtotalOptionA)}</span>
                  </p>
                </div>
                {optionAItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedAlternative('A')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                      selectedAlternative === 'A'
                        ? 'bg-sky-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {selectedAlternative === 'A' ? 'Selecionada no total' : 'Considerar no total'}
                  </button>
                )}
              </div>
              {optionAItems.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  Nenhum item na Opção A. Selecione "Opção A" acima para adicionar.
                </p>
              ) : (
                <QuoteItemsInlineList items={optionAItems} onUpdate={updateItem} onRemove={removeItem} />
              )}
            </div>

            <div className={`bg-white border rounded-xl p-4 space-y-3 ${selectedAlternative === 'B' ? 'border-sky-800' : 'border-slate-200'}`}>
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Opção B (Alternativa 2)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Ex.: Peça Paralela · Subtotal: <span className="font-mono tabular-nums font-semibold text-slate-900">{formatCurrencyBRL(totals.subtotalOptionB)}</span>
                  </p>
                </div>
                {optionBItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedAlternative('B')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                      selectedAlternative === 'B'
                        ? 'bg-sky-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {selectedAlternative === 'B' ? 'Selecionada no total' : 'Considerar no total'}
                  </button>
                )}
              </div>
              {optionBItems.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  Nenhum item na Opção B. Selecione "Opção B" acima para adicionar.
                </p>
              ) : (
                <QuoteItemsInlineList items={optionBItems} onUpdate={updateItem} onRemove={removeItem} />
              )}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Voltar
            </button>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="px-4 py-2 text-sm font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950"
            >
              Avançar para Opcionais e Serviços
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: OPTIONALS & SERVICES */}
      {step === 4 && (
        <div className="space-y-6">
          {/* Optionals */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Quinto: Itens Opcionais (borrachas, acessórios, materiais)
                </h2>
                <p className="text-xs text-slate-500">
                  Apresentados separadamente do total principal. Apenas os marcados como contratados entram na soma final.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {products.length > 0 && (
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        addProductItem(e.target.value, 'opcional', 'opcional');
                        e.target.value = '';
                      }
                    }}
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white max-w-[220px]"
                  >
                    <option value="">+ Opcional do catálogo...</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatCurrencyBRL(p.salePrice)})
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={() => addCustomProductOrOptional('opcional', 'opcional')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-sky-900 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Opcional manual
                </button>
              </div>
            </div>

            {optionalItems.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">
                Nenhum item opcional adicionado.
              </p>
            ) : (
              <div className="space-y-3">
                {optionalItems.map((item) => (
                  <div
                    key={item.tempId}
                    className="border border-slate-200 rounded-lg p-3 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                  >
                    <div className="md:col-span-5 space-y-1">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => updateItem(item.tempId, { name: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-sm font-medium border border-slate-300 rounded-md"
                      />
                      <input
                        type="text"
                        value={item.description || ''}
                        placeholder="Descrição para o cliente (opcional)"
                        onChange={(e) => updateItem(item.tempId, { description: e.target.value })}
                        className="w-full px-2.5 py-1 text-xs border border-slate-200 rounded-md"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[11px] text-slate-500">Qtd</label>
                      <input
                        type="number"
                        min={1}
                        value={item.quantity}
                        onChange={(e) =>
                          updateItem(item.tempId, { quantity: Number(e.target.value) || 1 })
                        }
                        className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-md font-mono tabular-nums"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[11px] text-slate-500">Preço (R$)</label>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        value={item.unitPrice}
                        onChange={(e) =>
                          updateItem(item.tempId, { unitPrice: Number(e.target.value) || 0 })
                        }
                        className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-md font-mono tabular-nums"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={item.selectedByClient}
                          onChange={(e) =>
                            updateItem(item.tempId, { selectedByClient: e.target.checked })
                          }
                        />
                        Contratado
                      </label>
                      <div className="text-xs font-mono tabular-nums font-semibold text-slate-900 mt-1">
                        {formatCurrencyBRL(calculateLineTotal(item.quantity, item.unitPrice, false))}
                      </div>
                    </div>
                    <div className="md:col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() => removeItem(item.tempId)}
                        className="p-1.5 text-slate-400 hover:text-rose-700"
                        title="Remover opcional"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Services */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Sexto: Instalação, Gravação de Chassi e Serviços
                </h2>
                <p className="text-xs text-slate-500">
                  Defina se o serviço possui valor separado ou se já está incluso no valor da peça para evitar cobrança duplicada.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {services.length > 0 && (
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        addServiceToQuote(e.target.value);
                        e.target.value = '';
                      }
                    }}
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white max-w-[220px]"
                  >
                    <option value="">+ Serviço do catálogo...</option>
                    {services
                      .filter((s) => s.active)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.includedInProductDefault ? 'Incluso' : formatCurrencyBRL(s.basePrice)})
                        </option>
                      ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={() => addServiceToQuote()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-sky-900 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Serviço manual
                </button>
              </div>
            </div>

            {serviceItems.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">
                Nenhum serviço adicionado. Selecione um serviço no catálogo acima para incluir no orçamento e visualizar os produtos relacionados.
              </p>
            ) : (
              <div className="space-y-3">
                {serviceItems.map((srv) => {
                  const catalogService = srv.sourceId
                    ? services.find((s) => s.id === srv.sourceId)
                    : undefined;
                  const hasRelatedCats =
                    Boolean(catalogService?.relatedCategoryIds?.length);
                  return (
                  <div
                    key={srv.tempId}
                    className="border border-slate-200 rounded-lg p-3 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                  >
                    <div className="md:col-span-5 space-y-1">
                      <input
                        type="text"
                        value={srv.name}
                        onChange={(e) => updateItem(srv.tempId, { name: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-sm font-medium border border-slate-300 rounded-md"
                      />
                      <input
                        type="text"
                        value={srv.description || ''}
                        placeholder="Detalhes do serviço (opcional)"
                        onChange={(e) => updateItem(srv.tempId, { description: e.target.value })}
                        className="w-full px-2.5 py-1 text-xs border border-slate-200 rounded-md"
                      />
                      {hasRelatedCats && catalogService && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveServiceContextId(catalogService.id);
                            setServiceProductSearch('');
                          }}
                          className="text-[11px] font-medium text-sky-900 hover:underline"
                        >
                          Ver produtos relacionados a este serviço
                        </button>
                      )}
                    </div>
                    <div className="md:col-span-3">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={srv.includedInProductPrice}
                          onChange={(e) =>
                            updateItem(srv.tempId, {
                              includedInProductPrice: e.target.checked,
                            })
                          }
                        />
                        Incluso no preço do produto
                      </label>
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[11px] text-slate-500">Valor (R$)</label>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        disabled={srv.includedInProductPrice}
                        value={srv.includedInProductPrice ? 0 : srv.unitPrice}
                        onChange={(e) =>
                          updateItem(srv.tempId, { unitPrice: Number(e.target.value) || 0 })
                        }
                        className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-md font-mono tabular-nums disabled:bg-slate-100 disabled:text-slate-400"
                      />
                    </div>
                    <div className="md:col-span-1 text-right text-xs font-mono tabular-nums font-semibold text-slate-900">
                      {srv.includedInProductPrice
                        ? 'Incluso'
                        : formatCurrencyBRL(calculateLineTotal(srv.quantity, srv.unitPrice, false))}
                    </div>
                    <div className="md:col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() => removeItem(srv.tempId)}
                        className="p-1.5 text-slate-400 hover:text-rose-700"
                        title="Remover serviço"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}

            {activeServiceContext &&
              activeServiceContext.relatedCategoryIds &&
              activeServiceContext.relatedCategoryIds.length > 0 && (
                <div className="border border-sky-200 bg-sky-50/50 rounded-xl p-4 space-y-3">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        Produtos relacionados: {activeServiceContext.name}
                      </h3>
                      <p className="text-xs text-slate-600">
                        Busque por nome ou código, filtre por veículo compatível ou adicione um item manual como Principal, Opção A (Original) ou Opção B (Paralelo).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveServiceContextId(null)}
                      className="text-xs text-slate-600 hover:text-slate-900 self-start md:self-center"
                    >
                      Fechar painel
                    </button>
                  </div>

                  <div className="flex flex-col lg:flex-row gap-2 items-stretch lg:items-center">
                    <div className="flex-1 flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-300 rounded-lg">
                      <Search className="w-4 h-4 text-slate-400" />
                      <input
                        type="search"
                        value={serviceProductSearch}
                        onChange={(e) => setServiceProductSearch(e.target.value)}
                        placeholder="Buscar produto relacionado por nome ou código..."
                        className="w-full text-xs focus:outline-none"
                      />
                    </div>

                    {vehicleBrand.trim() && vehicleModel.trim() && (
                      <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 px-2">
                        <input
                          type="checkbox"
                          checked={serviceOnlyCompatible}
                          onChange={(e) => setServiceOnlyCompatible(e.target.checked)}
                          className="rounded border-slate-300 text-sky-900"
                        />
                        Compatíveis com {vehicleBrand} {vehicleModel}
                      </label>
                    )}

                    <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg">
                      {(['principal', 'A', 'B'] as const).map((grp) => (
                        <button
                          key={grp}
                          type="button"
                          onClick={() => setServiceTargetGroup(grp)}
                          className={`px-2 py-1 text-[11px] font-medium rounded whitespace-nowrap ${
                            serviceTargetGroup === grp
                              ? 'bg-sky-900 text-white'
                              : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {grp === 'principal'
                            ? 'Principal'
                            : grp === 'A'
                            ? 'Opção A (Original)'
                            : 'Opção B (Paralelo)'}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => addCustomProductOrOptional('produto', serviceTargetGroup)}
                      className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium text-sky-900 bg-white border border-sky-300 rounded-lg hover:bg-sky-100 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Item manual
                    </button>
                  </div>

                  {serviceContextProducts.length > 0 ? (
                    <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-48 overflow-y-auto">
                      {serviceContextProducts.map((p) => {
                        const isCompatible = compatibleProductIds.has(p.id);
                        return (
                          <div
                            key={p.id}
                            className="px-3 py-2 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-slate-900 truncate">
                                <span className="font-mono text-slate-500 mr-1.5">
                                  [{p.internalCode}]
                                </span>
                                {p.name}
                                {isCompatible && (
                                  <span className="ml-2 font-semibold text-emerald-700">
                                    · Compatível
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {p.categoryName} · {PART_TYPE_LABELS[p.partType]}
                                {p.brand ? ` · ${p.brand}` : ''}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-xs font-mono tabular-nums font-semibold text-slate-900">
                                {formatCurrencyBRL(p.salePrice)}
                              </span>
                              <button
                                type="button"
                                onClick={() => addProductItem(p.id, serviceTargetGroup, 'produto')}
                                className="px-2.5 py-1 text-[11px] font-medium text-white bg-sky-900 rounded hover:bg-sky-950 whitespace-nowrap"
                              >
                                + {serviceTargetGroup === 'principal' ? 'Principal' : `Opção ${serviceTargetGroup}`}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-600 bg-white border border-slate-200 rounded-lg p-3">
                      Nenhum produto cadastrado no catálogo para as categorias deste serviço. Use o botão <strong>Item manual</strong> acima para informar o produto diretamente neste orçamento.
                    </p>
                  )}
                </div>
              )}
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Voltar
            </button>
            <button
              type="button"
              onClick={() => setStep(5)}
              className="px-4 py-2 text-sm font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950"
            >
              Avançar para Condições e Resumo
            </button>
          </div>
        </div>
      )}

      {/* STEP 5: COMMERCIAL CONDITIONS & REVIEW */}
      {step === 5 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Sétimo: Condições Comerciais
              </h2>
              {templates.length > 0 && (
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) applyTemplate(e.target.value);
                  }}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Aplicar modelo salvo...</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Prazo de execução
                </label>
                <input
                  type="text"
                  maxLength={200}
                  placeholder="Ex.: No mesmo dia / 2 horas"
                  value={executionTime}
                  onChange={(e) => setExecutionTime(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Disponibilidade de estoque
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={stockAvailability}
                  onChange={(e) => setStockAvailability(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Formas de pagamento
                </label>
                <input
                  type="text"
                  maxLength={400}
                  placeholder="Ex.: Pix, dinheiro, cartão de crédito/débito"
                  value={paymentMethods}
                  onChange={(e) => setPaymentMethods(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Parcelamento
                </label>
                <input
                  type="text"
                  maxLength={200}
                  placeholder="Ex.: Até 6x sem juros no cartão"
                  value={installments}
                  onChange={(e) => setInstallments(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Garantia
                </label>
                <input
                  type="text"
                  maxLength={500}
                  placeholder="Ex.: 1 ano contra infiltração de água"
                  value={warranty}
                  onChange={(e) => setWarranty(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Validade do orçamento (dias)
                </label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={validityDays}
                  onChange={(e) => setValidityDays(Number(e.target.value) || 7)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Observações ao cliente
                </label>
                <textarea
                  rows={2}
                  maxLength={1500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Condições especiais / Instalação
                </label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={specialConditions}
                  onChange={(e) => setSpecialConditions(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Review Summary */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Oitavo: Resumo e Fechamento
              </h2>
              <p className="text-xs text-slate-500 font-mono">
                {quoteNumber} · v{editingQuote?.version || 1}
              </p>
            </div>

            <div className="space-y-1.5 text-sm border-b border-slate-100 pb-3">
              <div className="flex justify-between">
                <span className="text-slate-500">Responsável:</span>
                <span className="font-medium text-sky-950 text-right">
                  {editingQuote ? editingQuote.responsibleName : operator?.name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Cliente:</span>
                <span className="font-medium text-slate-900 text-right">
                  {selectedClient?.name || 'Não selecionado'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Veículo:</span>
                <span className="font-medium text-slate-900 text-right">
                  {vehicleBrand && vehicleModel
                    ? `${vehicleBrand} ${vehicleModel} ${vehicleYear}`
                    : 'Não informado'}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              {totals.subtotalPrincipal > 0 && (
                <div className="flex justify-between text-slate-700">
                  <span>Itens principais</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrencyBRL(totals.subtotalPrincipal)}
                  </span>
                </div>
              )}
              {optionAItems.length > 0 && (
                <div className="flex justify-between text-slate-700">
                  <span>
                    Opção A {selectedAlternative === 'A' ? '(ativa)' : ''}
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatCurrencyBRL(totals.subtotalOptionA)}
                  </span>
                </div>
              )}
              {optionBItems.length > 0 && (
                <div className="flex justify-between text-slate-700">
                  <span>
                    Opção B {selectedAlternative === 'B' ? '(ativa)' : ''}
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatCurrencyBRL(totals.subtotalOptionB)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-slate-700">
                <span>Serviços cobrados à parte</span>
                <span className="font-mono tabular-nums">
                  {formatCurrencyBRL(totals.subtotalServices)}
                </span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>Opcionais contratados</span>
                <span className="font-mono tabular-nums">
                  {formatCurrencyBRL(totals.subtotalOptionalsSelected)}
                </span>
              </div>
              {totals.subtotalOptionalsAll > totals.subtotalOptionalsSelected && (
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Demais opcionais disponíveis (não somados)</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrencyBRL(
                      totals.subtotalOptionalsAll - totals.subtotalOptionalsSelected
                    )}
                  </span>
                </div>
              )}

              <div className="pt-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Desconto comercial (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                <span className="font-semibold text-slate-900">Total principal</span>
                <span className="text-xl font-bold font-mono tabular-nums text-sky-900">
                  {formatCurrencyBRL(totals.totalPrincipal)}
                </span>
              </div>

              {optionAItems.length > 0 && optionBItems.length > 0 && (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-600 space-y-1">
                  <div className="flex justify-between">
                    <span>Total considerando Opção A:</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrencyBRL(totals.totalIfOptionA)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total considerando Opção B:</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrencyBRL(totals.totalIfOptionB)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Status ao finalizar
              </label>
              <select
                value={finalStatus}
                onChange={(e) => setFinalStatus(e.target.value as QuoteStatus)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="enviado">Enviado</option>
                <option value="aguardando_aprovacao">Aguardando aprovação</option>
              </select>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleSaveQuote(finalStatus)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-900 rounded-lg hover:bg-sky-950 disabled:opacity-60"
              >
                <FileCheck2 className="w-4 h-4" />
                {busy ? 'Salvando...' : 'Finalizar e salvar orçamento'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleSaveQuote('rascunho')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                Salvar como rascunho
              </button>
            </div>

            <button
              type="button"
              onClick={() => setStep(4)}
              className="w-full text-xs text-slate-500 hover:text-slate-800 pt-1"
            >
              Voltar para Opcionais e Serviços
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function QuoteItemsInlineList({
  items,
  onUpdate,
  onRemove,
}: {
  items: DraftQuoteLineItem[];
  onUpdate: (tempId: string, patch: Partial<DraftQuoteLineItem>) => void;
  onRemove: (tempId: string) => void;
}) {
  return (
    <div className="space-y-2.5">
      {items.map((item) => (
        <div key={item.tempId} className="border border-slate-200 rounded-lg p-3 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <input
              type="text"
              value={item.name}
              onChange={(e) => onUpdate(item.tempId, { name: e.target.value })}
              className="flex-1 px-2.5 py-1 text-sm font-medium border border-slate-300 rounded-md"
            />
            <button
              type="button"
              onClick={() => onRemove(item.tempId)}
              className="p-1 text-slate-400 hover:text-rose-700"
              title="Remover item"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
          <input
            type="text"
            value={item.description || ''}
            placeholder="Descrição exclusiva neste orçamento"
            onChange={(e) => onUpdate(item.tempId, { description: e.target.value })}
            className="w-full px-2.5 py-1 text-xs border border-slate-200 rounded-md"
          />
          <div className="grid grid-cols-4 gap-2 items-center">
            <div>
              <label className="block text-[11px] text-slate-500">Tipo</label>
              <select
                value={item.partType || 'outro'}
                onChange={(e) =>
                  onUpdate(item.tempId, { partType: e.target.value as PartType })
                }
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md bg-white"
              >
                <option value="original">Original</option>
                <option value="paralelo">Paralelo</option>
                <option value="outro">Outro</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-500">Condição</label>
              <select
                value={item.condition || 'novo'}
                onChange={(e) =>
                  onUpdate(item.tempId, { condition: e.target.value as ProductCondition })
                }
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md bg-white"
              >
                <option value="novo">Novo</option>
                <option value="usado">Usado</option>
                <option value="recondicionado">Recondic.</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-500">Qtd</label>
              <input
                type="number"
                min={1}
                value={item.quantity}
                onChange={(e) =>
                  onUpdate(item.tempId, { quantity: Number(e.target.value) || 1 })
                }
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500">Unit. (R$)</label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={item.unitPrice}
                onChange={(e) =>
                  onUpdate(item.tempId, { unitPrice: Number(e.target.value) || 0 })
                }
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono tabular-nums"
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function QuoteItemsGroupEditor({
  title,
  items,
  onUpdate,
  onRemove,
}: {
  title: string;
  items: DraftQuoteLineItem[];
  onUpdate: (tempId: string, patch: Partial<DraftQuoteLineItem>) => void;
  onRemove: (tempId: string) => void;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
      <h3 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
        {title}
      </h3>
      <QuoteItemsInlineList items={items} onUpdate={onUpdate} onRemove={onRemove} />
    </div>
  );
}
