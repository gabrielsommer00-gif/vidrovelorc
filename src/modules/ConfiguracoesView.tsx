import React, { useEffect, useState } from 'react';
import { Building2, Check, Plus, Trash2, Upload } from 'lucide-react';
import { CnpjInput } from '../components/CnpjInput';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useData } from '../contexts/DataContext';
import { useOperator } from '../contexts/OperatorContext';
import { formatCnpjDisplay, validateOptionalCnpj } from '../lib/cnpj';
import { VIDROVEL_OFFICIAL_DEFAULTS } from '../lib/vidrovelConstants';
import {
  deleteCommercialTemplate,
  saveCommercialTemplate,
  saveCompanySettings,
} from '../services/firestoreService';
import { CommercialTemplate } from '../types/vidrovel';

export function ConfiguracoesView() {
  const { operator } = useOperator();
  const {
    company,
    templates,
    refreshCompany,
    refreshTemplates,
  } = useData();

  const [tab, setTab] = useState<'empresa' | 'modelos'>('empresa');
  const [busy, setBusy] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Company form
  const [name, setName] = useState<string>(VIDROVEL_OFFICIAL_DEFAULTS.name);
  const [segment, setSegment] = useState<string>(VIDROVEL_OFFICIAL_DEFAULTS.segment);
  const [cnpj, setCnpj] = useState('');
  const [address, setAddress] = useState<string>(VIDROVEL_OFFICIAL_DEFAULTS.address);
  const [phone, setPhone] = useState<string>(VIDROVEL_OFFICIAL_DEFAULTS.phone);
  const [secondaryPhone, setSecondaryPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [website, setWebsite] = useState<string>(VIDROVEL_OFFICIAL_DEFAULTS.website);
  const [email, setEmail] = useState('');
  const [hours, setHours] = useState('');
  const [logoDataUrl, setLogoDataUrl] = useState('');
  const [defaultPaymentMethods, setDefaultPaymentMethods] = useState('');
  const [defaultInstallationTerms, setDefaultInstallationTerms] = useState('');
  const [defaultWarranty, setDefaultWarranty] = useState('');
  const [defaultExecutionTime, setDefaultExecutionTime] = useState('');
  const [defaultCommercialText, setDefaultCommercialText] = useState('');

  // Template modal
  const [tplModalOpen, setTplModalOpen] = useState(false);
  const [editingTpl, setEditingTpl] = useState<CommercialTemplate | null>(null);
  const [tplName, setTplName] = useState('');
  const [tplExec, setTplExec] = useState('');
  const [tplStock, setTplStock] = useState('');
  const [tplWarranty, setTplWarranty] = useState('');
  const [tplPayment, setTplPayment] = useState('');
  const [tplInstallments, setTplInstallments] = useState('');
  const [tplValidity, setTplValidity] = useState(7);
  const [tplNotes, setTplNotes] = useState('');
  const [tplSpecial, setTplSpecial] = useState('');
  const [deleteTplTarget, setDeleteTplTarget] = useState<CommercialTemplate | null>(null);

  useEffect(() => {
    if (!company) return;
    setName(company.name || VIDROVEL_OFFICIAL_DEFAULTS.name);
    setSegment(company.segment || VIDROVEL_OFFICIAL_DEFAULTS.segment);
    setCnpj(formatCnpjDisplay(company.cnpj));
    setAddress(company.address || VIDROVEL_OFFICIAL_DEFAULTS.address);
    setPhone(company.phone || VIDROVEL_OFFICIAL_DEFAULTS.phone);
    setSecondaryPhone(company.secondaryPhone || '');
    setWhatsapp(company.whatsapp || '');
    setWebsite(company.website || VIDROVEL_OFFICIAL_DEFAULTS.website);
    setEmail(company.email || '');
    setHours(company.hours || '');
    setLogoDataUrl(company.logoDataUrl || '');
    setDefaultPaymentMethods(company.defaultPaymentMethods || '');
    setDefaultInstallationTerms(company.defaultInstallationTerms || '');
    setDefaultWarranty(company.defaultWarranty || '');
    setDefaultExecutionTime(company.defaultExecutionTime || '');
    setDefaultCommercialText(company.defaultCommercialText || '');
  }, [company]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 360;
        const scale = img.width > maxW ? maxW / img.width : 1;
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/png');
        if (compressed.length > 110000) {
          setLogoDataUrl(canvas.toDataURL('image/jpeg', 0.85));
        } else {
          setLogoDataUrl(compressed);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!operator) return;

    const cnpjCheck = validateOptionalCnpj(cnpj);
    if (!cnpjCheck.valid) {
      setSavedNotice(null);
      setError(cnpjCheck.error || 'CNPJ inválido.');
      return;
    }

    setBusy(true);
    setError(null);
    setSavedNotice(null);
    try {
      await saveCompanySettings(
        {
          name,
          segment,
          cnpj: cnpjCheck.formatted,
          cnpjDigits: cnpjCheck.digits,
          address,
          phone,
          secondaryPhone,
          whatsapp,
          website,
          email,
          hours,
          logoDataUrl,
          defaultPaymentMethods,
          defaultInstallationTerms,
          defaultWarranty,
          defaultExecutionTime,
          defaultCommercialText,
        },
        operator.id,
        Boolean(company)
      );
      await refreshCompany();
      setSavedNotice('Configurações da Vidrovel salvas com sucesso.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar configurações.');
    } finally {
      setBusy(false);
    }
  };

  const openNewTemplate = () => {
    setEditingTpl(null);
    setTplName('');
    setTplExec(defaultExecutionTime);
    setTplStock('Pronta entrega / Sob consulta');
    setTplWarranty(defaultWarranty);
    setTplPayment(defaultPaymentMethods);
    setTplInstallments('');
    setTplValidity(7);
    setTplNotes('');
    setTplSpecial(defaultInstallationTerms);
    setTplModalOpen(true);
  };

  const openEditTemplate = (tpl: CommercialTemplate) => {
    setEditingTpl(tpl);
    setTplName(tpl.name);
    setTplExec(tpl.executionTime);
    setTplStock(tpl.stockAvailability || '');
    setTplWarranty(tpl.warranty);
    setTplPayment(tpl.paymentMethods);
    setTplInstallments(tpl.installments || '');
    setTplValidity(tpl.validityDays);
    setTplNotes(tpl.notes || '');
    setTplSpecial(tpl.specialConditions || '');
    setTplModalOpen(true);
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!operator) return;
    setBusy(true);
    setError(null);
    try {
      await saveCommercialTemplate(
        {
          name: tplName,
          executionTime: tplExec,
          stockAvailability: tplStock,
          warranty: tplWarranty,
          paymentMethods: tplPayment,
          installments: tplInstallments,
          validityDays: tplValidity,
          notes: tplNotes,
          specialConditions: tplSpecial,
        },
        operator.id,
        editingTpl?.id
      );
      await refreshTemplates();
      setTplModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar modelo.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTemplate = async () => {
    if (!deleteTplTarget) return;
    setBusy(true);
    try {
      await deleteCommercialTemplate(deleteTplTarget.id);
      await refreshTemplates();
      setDeleteTplTarget(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Configurações Comerciais
          </h1>
          <p className="text-sm text-slate-600">
            Identidade da Vidrovel, logotipo, condições comerciais padrão e modelos reutilizáveis para orçamentos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('empresa')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${
              tab === 'empresa' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Empresa e Padrões
          </button>
          <button
            type="button"
            onClick={() => setTab('modelos')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${
              tab === 'modelos' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Modelos Comerciais
          </button>
        </div>
      </div>

      {savedNotice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          {savedNotice}
        </div>
      )}

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      )}

      {tab === 'empresa' && (
        <form
          onSubmit={handleSaveCompany}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-slate-100 text-slate-700">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Dados Institucionais da Vidrovel
                </h2>
                <p className="text-xs text-slate-500">
                  Exibidos no cabeçalho e rodapé dos orçamentos em PDF e mensagens comerciais.
                </p>
              </div>
            </div>
          </div>

          {/* Logo upload */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div className="w-36 h-16 bg-white border border-slate-200 rounded-lg flex items-center justify-center overflow-hidden shrink-0">
              {logoDataUrl ? (
                <img
                  src={logoDataUrl}
                  alt="Logotipo Vidrovel"
                  className="max-h-14 max-w-full object-contain"
                />
              ) : (
                <span className="text-xs text-slate-400">Sem logotipo</span>
              )}
            </div>
            <div className="space-y-1.5">
              <div className="text-sm font-medium text-slate-900">Logotipo da empresa</div>
              <p className="text-xs text-slate-500">
                Envie a imagem do logotipo (PNG ou JPG) para exibição no sistema e nos PDFs.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Enviar logotipo
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
                {logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setLogoDataUrl('')}
                    className="px-3 py-1.5 text-xs font-medium text-rose-700 hover:underline"
                  >
                    Remover
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nome comercial *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Segmento *
              </label>
              <input
                type="text"
                required
                value={segment}
                onChange={(e) => setSegment(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                CNPJ
              </label>
              <CnpjInput
                value={cnpj}
                onChange={(val) => {
                  setCnpj(val);
                  if (error) setError(null);
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Site
              </label>
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Endereço completo *
              </label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Telefone principal *
              </label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Telefone secundário / WhatsApp comercial
              </label>
              <input
                type="text"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                E-mail comercial
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Horário de atendimento
              </label>
              <input
                type="text"
                placeholder="Ex.: Seg a Sex 8h às 18h · Sáb 8h às 12h"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Padrões Comerciais para Novos Orçamentos
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Formas de pagamento padrão
                </label>
                <input
                  type="text"
                  value={defaultPaymentMethods}
                  onChange={(e) => setDefaultPaymentMethods(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Prazos padrão de execução
                </label>
                <input
                  type="text"
                  value={defaultExecutionTime}
                  onChange={(e) => setDefaultExecutionTime(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Garantia padrão
                </label>
                <textarea
                  rows={2}
                  value={defaultWarranty}
                  onChange={(e) => setDefaultWarranty(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Condições padrão de instalação
                </label>
                <textarea
                  rows={2}
                  value={defaultInstallationTerms}
                  onChange={(e) => setDefaultInstallationTerms(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Textos comerciais padrão
                </label>
                <textarea
                  rows={2}
                  value={defaultCommercialText}
                  onChange={(e) => setDefaultCommercialText(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-slate-100">
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 text-sm font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950 disabled:opacity-60"
            >
              {busy ? 'Salvando...' : 'Salvar configurações'}
            </button>
          </div>
        </form>
      )}

      {tab === 'modelos' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Modelos Reutilizáveis de Condições Comerciais
              </h2>
              <p className="text-xs text-slate-500">
                Aplique condições pré-definidas em um clique durante a montagem de novos orçamentos.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewTemplate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950"
            >
              <Plus className="w-4 h-4" />
              Novo modelo
            </button>
          </div>

          {templates.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Nenhum modelo de condições comerciais cadastrado ainda.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {templates.map((t) => (
                <div key={t.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-slate-900">{t.name}</div>
                    <div className="text-xs text-slate-600">
                      Prazo: {t.executionTime} · Pagamento: {t.paymentMethods} · Validade: {t.validityDays} dias
                    </div>
                    <div className="text-xs text-slate-500">Garantia: {t.warranty}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditTemplate(t)}
                      className="px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTplTarget(t)}
                      className="p-1.5 text-slate-500 hover:text-rose-700"
                      title="Excluir modelo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tplModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveTemplate}
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4 shadow-lg max-h-[90vh] overflow-y-auto"
          >
            <h2 className="text-lg font-semibold text-slate-900">
              {editingTpl ? 'Editar modelo comercial' : 'Novo modelo comercial'}
            </h2>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nome do modelo *
                </label>
                <input
                  type="text"
                  required
                  value={tplName}
                  onChange={(e) => setTplName(e.target.value)}
                  placeholder="Ex.: Instalação Padrão Balcão"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Prazo de execução *
                  </label>
                  <input
                    type="text"
                    required
                    value={tplExec}
                    onChange={(e) => setTplExec(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Validade (dias) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    required
                    value={tplValidity}
                    onChange={(e) => setTplValidity(Number(e.target.value) || 7)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Formas de pagamento *
                </label>
                <input
                  type="text"
                  required
                  value={tplPayment}
                  onChange={(e) => setTplPayment(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Parcelamento
                </label>
                <input
                  type="text"
                  value={tplInstallments}
                  onChange={(e) => setTplInstallments(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Garantia *
                </label>
                <input
                  type="text"
                  required
                  value={tplWarranty}
                  onChange={(e) => setTplWarranty(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Condições especiais / Instalação
                </label>
                <textarea
                  rows={2}
                  value={tplSpecial}
                  onChange={(e) => setTplSpecial(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setTplModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 text-sm font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950"
              >
                {busy ? 'Salvando...' : 'Salvar modelo'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTplTarget)}
        title="Excluir modelo comercial"
        description={`Confirma a exclusão do modelo "${deleteTplTarget?.name}"?`}
        confirmLabel="Excluir modelo"
        busy={busy}
        onConfirm={handleDeleteTemplate}
        onCancel={() => setDeleteTplTarget(null)}
      />
    </div>
  );
}
