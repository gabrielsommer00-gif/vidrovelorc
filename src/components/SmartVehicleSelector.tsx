import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Keyboard, ListFilter, Plus, X } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useOperator } from '../contexts/OperatorContext';
import {
  buildMergedBrandCatalog,
  getVehicleYearOptions,
  normalizeVehicleTerm,
} from '../lib/vehicleCatalog';
import { addModelToBrandCatalog, createBrandInCatalog } from '../services/firestoreService';

export interface SmartVehicleValue {
  brand: string;
  model: string;
  year?: string;
  yearStart?: number;
  yearEnd?: number;
}

interface SmartVehicleSelectorProps {
  brand: string;
  model: string;
  year?: string;
  yearStart?: number;
  yearEnd?: number;
  yearMode?: 'single' | 'range';
  required?: boolean;
  allowCatalogSave?: boolean;
  compact?: boolean;
  onChange: (next: SmartVehicleValue) => void;
}

export function SmartVehicleSelector({
  brand,
  model,
  year = '',
  yearStart = 2020,
  yearEnd = 2024,
  yearMode = 'single',
  required = false,
  allowCatalogSave = true,
  compact = false,
  onChange,
}: SmartVehicleSelectorProps) {
  const { operator } = useOperator();
  const { vehicleBrands, vehicles, refreshVehicleBrands } = useData();

  const catalog = useMemo(
    () => buildMergedBrandCatalog(vehicleBrands, vehicles),
    [vehicleBrands, vehicles]
  );

  const yearOptions = useMemo(() => getVehicleYearOptions(1980), []);

  const [brandOpen, setBrandOpen] = useState(false);
  const [modelOpen, setModelOpen] = useState(false);
  const [manualYearMode, setManualYearMode] = useState<boolean>(() => {
    if (!year) return false;
    return !yearOptions.includes(Number(year));
  });
  const [savingCatalog, setSavingCatalog] = useState(false);
  const [catalogMsg, setCatalogMsg] = useState<string | null>(null);

  const brandBoxRef = useRef<HTMLDivElement>(null);
  const modelBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (year && !yearOptions.includes(Number(year))) {
      setManualYearMode(true);
    }
  }, [year, yearOptions]);

  useEffect(() => {
    const onDocMouseDown = (e: MouseEvent) => {
      if (brandBoxRef.current && !brandBoxRef.current.contains(e.target as Node)) {
        setBrandOpen(false);
      }
      if (modelBoxRef.current && !modelBoxRef.current.contains(e.target as Node)) {
        setModelOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocMouseDown);
    return () => document.removeEventListener('mousedown', onDocMouseDown);
  }, []);

  const selectedCatalogBrand = useMemo(() => {
    const n = normalizeVehicleTerm(brand);
    if (!n) return null;
    return catalog.find((b) => normalizeVehicleTerm(b.name) === n) || null;
  }, [catalog, brand]);

  const filteredBrands = useMemo(() => {
    const q = normalizeVehicleTerm(brand);
    if (!q) return catalog;
    // If exact match is already selected and menu was just opened by chevron, still show matches or all if exact
    if (selectedCatalogBrand && normalizeVehicleTerm(selectedCatalogBrand.name) === q) {
      return catalog;
    }
    return catalog.filter((b) => normalizeVehicleTerm(b.name).includes(q));
  }, [catalog, brand, selectedCatalogBrand]);

  const availableModels = useMemo(() => {
    if (!selectedCatalogBrand) return [];
    return [...selectedCatalogBrand.models].sort((a, b) =>
      a.localeCompare(b, 'pt-BR')
    );
  }, [selectedCatalogBrand]);

  const filteredModels = useMemo(() => {
    const q = normalizeVehicleTerm(model);
    if (!q) return availableModels;
    const exact = availableModels.some((m) => normalizeVehicleTerm(m) === q);
    if (exact) return availableModels;
    return availableModels.filter((m) => normalizeVehicleTerm(m).includes(q));
  }, [availableModels, model]);

  const brandExistsInCatalog = Boolean(selectedCatalogBrand);
  const modelExistsInBrand = useMemo(() => {
    if (!selectedCatalogBrand || !model.trim()) return false;
    const nm = normalizeVehicleTerm(model);
    return selectedCatalogBrand.models.some((m) => normalizeVehicleTerm(m) === nm);
  }, [selectedCatalogBrand, model]);

  const emitChange = (patch: Partial<SmartVehicleValue>) => {
    onChange({
      brand,
      model,
      year,
      yearStart,
      yearEnd,
      ...patch,
    });
  };

  const handleSelectBrand = (brandName: string) => {
    setCatalogMsg(null);
    const sameBrand =
      normalizeVehicleTerm(brandName) === normalizeVehicleTerm(brand);
    emitChange({
      brand: brandName,
      model: sameBrand ? model : '',
    });
    setBrandOpen(false);
    setModelOpen(false);
  };

  const handleBrandInputChange = (val: string) => {
    setCatalogMsg(null);
    const matched = catalog.find(
      (b) => normalizeVehicleTerm(b.name) === normalizeVehicleTerm(val)
    );
    emitChange({
      brand: val,
      model:
        matched && normalizeVehicleTerm(matched.name) === normalizeVehicleTerm(brand)
          ? model
          : '',
    });
    setBrandOpen(true);
  };

  const handleSelectModel = (modelName: string) => {
    setCatalogMsg(null);
    emitChange({ model: modelName });
    setModelOpen(false);
  };

  const handleSaveNewBrandToCatalog = async () => {
    if (!operator || !brand.trim() || savingCatalog) return;
    setSavingCatalog(true);
    setCatalogMsg(null);
    try {
      await createBrandInCatalog(
        {
          name: brand.trim(),
          models: model.trim() ? [model.trim()] : [],
        },
        operator.id
      );
      await refreshVehicleBrands();
      setCatalogMsg(`Marca "${brand.trim()}" salva no catálogo.`);
      setBrandOpen(false);
    } finally {
      setSavingCatalog(false);
    }
  };

  const handleSaveNewModelToCatalog = async () => {
    if (!operator || !selectedCatalogBrand || !model.trim() || savingCatalog) return;
    setSavingCatalog(true);
    setCatalogMsg(null);
    try {
      await addModelToBrandCatalog(
        selectedCatalogBrand.id || '',
        selectedCatalogBrand.name,
        model.trim(),
        operator.id
      );
      await refreshVehicleBrands();
      setCatalogMsg(
        `Modelo "${model.trim()}" adicionado em ${selectedCatalogBrand.name}.`
      );
      setModelOpen(false);
    } finally {
      setSavingCatalog(false);
    }
  };

  const inputPadding = compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-sm';

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* 1. MARCA */}
        <div className="relative" ref={brandBoxRef}>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Marca {required && '*'}
          </label>
          <div className="relative flex items-center">
            <input
              type="text"
              required={required}
              maxLength={80}
              value={brand}
              onFocus={() => setBrandOpen(true)}
              onChange={(e) => handleBrandInputChange(e.target.value)}
              placeholder="Selecione ou digite a marca..."
              className={`w-full ${inputPadding} pr-14 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-800`}
            />
            <div className="absolute right-1.5 flex items-center gap-0.5">
              {brand && (
                <button
                  type="button"
                  onClick={() => {
                    emitChange({ brand: '', model: '' });
                    setBrandOpen(true);
                  }}
                  className="p-1 text-slate-400 hover:text-slate-700"
                  title="Limpar marca"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setBrandOpen((v) => !v)}
                className="p-1 text-slate-400 hover:text-slate-700"
                title="Listar marcas"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          {brandOpen && (
            <div className="absolute left-0 right-0 z-30 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-60 overflow-y-auto divide-y divide-slate-100">
              {filteredBrands.map((b) => {
                const isSelected =
                  normalizeVehicleTerm(b.name) === normalizeVehicleTerm(brand);
                return (
                  <button
                    key={b.name}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectBrand(b.name);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 hover:bg-sky-50 ${
                      isSelected ? 'bg-sky-50 font-semibold text-sky-900' : 'text-slate-800'
                    }`}
                  >
                    <span>{b.name}</span>
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      {b.models.length} modelos
                      {isSelected && <Check className="w-3.5 h-3.5 text-sky-800" />}
                    </span>
                  </button>
                );
              })}

              {filteredBrands.length === 0 && (
                <div className="px-3 py-2.5 text-xs text-slate-500">
                  Marca não listada — o nome digitado será usado manualmente.
                </div>
              )}

              {allowCatalogSave && brand.trim().length >= 2 && !brandExistsInCatalog && (
                <button
                  type="button"
                  disabled={savingCatalog}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    void handleSaveNewBrandToCatalog();
                  }}
                  className="w-full text-left px-3 py-2 text-xs font-medium text-sky-900 bg-sky-50 hover:bg-sky-100 flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Salvar &ldquo;{brand.trim()}&rdquo; no catálogo de marcas
                </button>
              )}
            </div>
          )}
        </div>

        {/* 2. MODELO */}
        <div className="relative" ref={modelBoxRef}>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Modelo {required && '*'}
          </label>
          <div className="relative flex items-center">
            <input
              type="text"
              required={required}
              maxLength={100}
              value={model}
              onFocus={() => setModelOpen(true)}
              onChange={(e) => {
                setCatalogMsg(null);
                emitChange({ model: e.target.value });
                setModelOpen(true);
              }}
              placeholder={
                brand.trim()
                  ? `Modelos de ${brand.trim()} ou manual...`
                  : 'Informe ou selecione a marca primeiro'
              }
              className={`w-full ${inputPadding} pr-14 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-800`}
            />
            <div className="absolute right-1.5 flex items-center gap-0.5">
              {model && (
                <button
                  type="button"
                  onClick={() => {
                    emitChange({ model: '' });
                    setModelOpen(true);
                  }}
                  className="p-1 text-slate-400 hover:text-slate-700"
                  title="Limpar modelo"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setModelOpen((v) => !v)}
                className="p-1 text-slate-400 hover:text-slate-700"
                title="Listar modelos"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          {modelOpen && (
            <div className="absolute left-0 right-0 z-30 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-60 overflow-y-auto divide-y divide-slate-100">
              {!brand.trim() ? (
                <div className="px-3 py-2.5 text-xs text-slate-500">
                  Selecione primeiro a marca para listar os modelos correspondentes.
                </div>
              ) : (
                <>
                  {filteredModels.map((m) => {
                    const isSelected =
                      normalizeVehicleTerm(m) === normalizeVehicleTerm(model);
                    return (
                      <button
                        key={m}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelectModel(m);
                        }}
                        className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 hover:bg-sky-50 ${
                          isSelected
                            ? 'bg-sky-50 font-semibold text-sky-900'
                            : 'text-slate-800'
                        }`}
                      >
                        <span>{m}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-sky-800" />}
                      </button>
                    );
                  })}

                  {filteredModels.length === 0 && (
                    <div className="px-3 py-2.5 text-xs text-slate-500">
                      Nenhum modelo correspondente em {brand.trim()} — o modelo digitado será usado manualmente.
                    </div>
                  )}

                  {allowCatalogSave &&
                    brandExistsInCatalog &&
                    model.trim().length >= 1 &&
                    !modelExistsInBrand && (
                      <button
                        type="button"
                        disabled={savingCatalog}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          void handleSaveNewModelToCatalog();
                        }}
                        className="w-full text-left px-3 py-2 text-xs font-medium text-sky-900 bg-sky-50 hover:bg-sky-100 flex items-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Adicionar &ldquo;{model.trim()}&rdquo; em {selectedCatalogBrand?.name}
                      </button>
                    )}
                </>
              )}
            </div>
          )}
        </div>

        {/* 3. ANO */}
        {yearMode === 'single' ? (
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-700">
                Ano
              </label>
              <button
                type="button"
                onClick={() => setManualYearMode((prev) => !prev)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-900 hover:underline"
              >
                {manualYearMode ? (
                  <>
                    <ListFilter className="w-3 h-3" />
                    Usar lista
                  </>
                ) : (
                  <>
                    <Keyboard className="w-3 h-3" />
                    Digitar ano
                  </>
                )}
              </button>
            </div>
            {manualYearMode ? (
              <input
                type="text"
                maxLength={30}
                value={year}
                onChange={(e) => emitChange({ year: e.target.value })}
                placeholder="Ex.: 2022 ou 2019/2020"
                className={`w-full ${inputPadding} border border-slate-300 rounded-lg font-mono bg-white focus:outline-none focus:ring-2 focus:ring-sky-800`}
              />
            ) : (
              <select
                value={year}
                onChange={(e) => {
                  if (e.target.value === '__manual__') {
                    setManualYearMode(true);
                    emitChange({ year: '' });
                  } else {
                    emitChange({ year: e.target.value });
                  }
                }}
                className={`w-full ${inputPadding} border border-slate-300 rounded-lg font-mono bg-white focus:outline-none focus:ring-2 focus:ring-sky-800`}
              >
                <option value="">Selecionar ano...</option>
                {yearOptions.map((y) => (
                  <option key={y} value={String(y)}>
                    {y}
                  </option>
                ))}
                <option value="__manual__">Outro / Digitar manualmente...</option>
              </select>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Ano inicial *
              </label>
              <select
                required
                value={yearStart}
                onChange={(e) => {
                  const ys = Number(e.target.value);
                  emitChange({
                    yearStart: ys,
                    yearEnd: yearEnd < ys ? ys : yearEnd,
                  });
                }}
                className={`w-full ${inputPadding} border border-slate-300 rounded-lg font-mono tabular-nums bg-white focus:outline-none focus:ring-2 focus:ring-sky-800`}
              >
                {getVehicleYearOptions(1950).map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Ano final *
              </label>
              <select
                required
                value={yearEnd}
                onChange={(e) => emitChange({ yearEnd: Number(e.target.value) })}
                className={`w-full ${inputPadding} border border-slate-300 rounded-lg font-mono tabular-nums bg-white focus:outline-none focus:ring-2 focus:ring-sky-800`}
              >
                {getVehicleYearOptions(1950).map((y) => (
                  <option key={y} value={y} disabled={y < yearStart}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {catalogMsg && (
        <p className="text-xs font-medium text-emerald-700">{catalogMsg}</p>
      )}
    </div>
  );
}
