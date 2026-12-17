import React, { useMemo, useState } from 'react';
import { FilePlus, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { CnpjInput } from '../components/CnpjInput';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SmartVehicleSelector } from '../components/SmartVehicleSelector';
import { useData } from '../contexts/DataContext';
import { useOperator } from '../contexts/OperatorContext';
import {
  extractCnpjDigits,
  formatCnpjDisplay,
  validateOptionalCnpj,
} from '../lib/cnpj';
import { deleteClient, saveClient } from '../services/firestoreService';
import { Client } from '../types/vidrovel';

interface ClientesViewProps {
  onStartQuoteForClient: (clientId: string) => void;
}

export function ClientesView({ onStartQuoteForClient }: ClientesViewProps) {
  const { operator } = useOperator();
  const { clients, quotes, refreshClients } = useData();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);

  const [name, setName] = useState('');
  const [document, setDocument] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [vehicleBrand, setVehicleBrand] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleYear, setVehicleYear] = useState('');
  const [notes, setNotes] = useState('');

  const openNew = () => {
    setEditing(null);
    setName('');
    setDocument('');
    setPhone('');
    setWhatsapp('');
    setEmail('');
    setAddress('');
    setCity('');
    setVehicleBrand('');
    setVehicleModel('');
    setVehicleYear('');
    setNotes('');
    setModalError(null);
    setModalOpen(true);
  };

  const openEdit = (c: Client) => {
    setEditing(c);
    setName(c.name);
    setDocument(formatCnpjDisplay(c.document));
    setPhone(c.phone);
    setWhatsapp(c.whatsapp || '');
    setEmail(c.email || '');
    setAddress(c.address || '');
    setCity(c.city || '');
    setVehicleBrand(c.vehicleBrand || '');
    setVehicleModel(c.vehicleModel || '');
    setVehicleYear(c.vehicleYear || '');
    setNotes(c.notes || '');
    setModalError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!operator) return;
    if (!name.trim() || !phone.trim()) {
      setModalError('Nome e telefone são obrigatórios.');
      return;
    }

    const cnpjCheck = validateOptionalCnpj(document, {
      allowLegacyUntouchedValue: editing?.document,
    });
    if (!cnpjCheck.valid) {
      setModalError(cnpjCheck.error || 'CNPJ inválido.');
      return;
    }

    setBusy(true);
    setModalError(null);
    setError(null);
    try {
      await saveClient(
        {
          name: name.trim(),
          document: cnpjCheck.formatted,
          documentDigits: cnpjCheck.digits,
          phone: phone.trim(),
          whatsapp: whatsapp.trim() || phone.trim(),
          email: email.trim(),
          address: address.trim(),
          city: city.trim(),
          vehicleBrand: vehicleBrand.trim(),
          vehicleModel: vehicleModel.trim(),
          vehicleYear: vehicleYear.trim(),
          notes: notes.trim(),
        },
        operator.id,
        editing?.id
      );
      await refreshClients();
      setModalOpen(false);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Erro ao salvar cliente.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteClient(deleteTarget.id);
      await refreshClients();
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    const qDigits = search.replace(/\D/g, '');
    return clients.filter((c) => {
      const docDigits = c.documentDigits || extractCnpjDigits(c.document);
      const textMatch =
        `${c.name} ${c.document || ''} ${docDigits} ${c.phone} ${c.whatsapp || ''} ${c.email || ''} ${c.city || ''} ${c.vehicleBrand || ''} ${c.vehicleModel || ''}`
          .toLowerCase()
          .includes(q);
      const digitsMatch = Boolean(qDigits) && docDigits.includes(qDigits);
      return textMatch || digitsMatch;
    });
  }, [clients, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Clientes</h1>
          <p className="text-sm text-slate-600">
            Cadastro de clientes, contatos WhatsApp e histórico de orçamentos vinculados.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Novo cliente
        </button>
      </div>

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
          placeholder="Buscar cliente por nome, CNPJ, telefone ou cidade..."
          className="w-full text-sm focus:outline-none"
        />
      </div>

      {clients.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <div className="mx-auto w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
            <Users className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-slate-900">
            Nenhum cliente cadastrado
          </p>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Cadastre clientes aqui ou diretamente durante a criação de um novo orçamento.
          </p>
          <button
            type="button"
            onClick={openNew}
            className="px-4 py-2 text-sm font-medium text-white bg-sky-900 rounded-lg hover:bg-sky-950"
          >
            Cadastrar primeiro cliente
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">CNPJ</th>
                  <th className="py-3 px-4">Telefone / WhatsApp</th>
                  <th className="py-3 px-4">Cidade</th>
                  <th className="py-3 px-4 text-right">Orçamentos</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((c) => {
                  const qCount = quotes.filter((q) => q.clientId === c.id).length;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900">{c.name}</div>
                        {c.email && <div className="text-xs text-slate-500">{c.email}</div>}
                        {c.vehicleBrand && c.vehicleModel && (
                          <div className="text-xs text-sky-800">
                            {[c.vehicleBrand, c.vehicleModel, c.vehicleYear].filter(Boolean).join(' ')}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-xs text-slate-600">
                        {formatCnpjDisplay(c.document) || '—'}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-700 font-mono tabular-nums">
                        <div>{c.phone}</div>
                        {c.whatsapp && c.whatsapp !== c.phone && (
                          <div className="text-slate-500">WA: {c.whatsapp}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">
                        {c.city || '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {qCount}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onStartQuoteForClient(c.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-sky-900 bg-sky-50 border border-sky-200 rounded-md hover:bg-sky-100"
                            title="Criar orçamento para este cliente"
                          >
                            <FilePlus className="w-3.5 h-3.5" />
                            Orçar
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(c)}
                            className="p-1.5 text-slate-600 hover:text-sky-900 rounded-md hover:bg-slate-100"
                            title="Editar cliente"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(c)}
                            className="p-1.5 text-slate-500 hover:text-rose-700 rounded-md hover:bg-slate-100"
                            title="Excluir cliente"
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
                    <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                      Nenhum cliente encontrado.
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
              {editing ? 'Editar cliente' : 'Novo cliente'}
            </h2>

            {modalError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
                {modalError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nome completo / Razão social *
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  CNPJ
                </label>
                <CnpjInput
                  value={document}
                  onChange={(val) => {
                    setDocument(val);
                    if (modalError) setModalError(null);
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  E-mail
                </label>
                <input
                  type="email"
                  maxLength={160}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Telefone *
                </label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  placeholder="(11) 99999-9999"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  WhatsApp
                </label>
                <input
                  type="text"
                  maxLength={40}
                  placeholder="Igual ao telefone se vazio"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Endereço
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Cidade / UF
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2 border-t border-slate-100 pt-3 space-y-2">
                <div className="text-xs font-semibold text-slate-700">
                  Veículo habitual (opcional)
                </div>
                <SmartVehicleSelector
                  compact
                  yearMode="single"
                  brand={vehicleBrand}
                  model={vehicleModel}
                  year={vehicleYear}
                  onChange={(next) => {
                    setVehicleBrand(next.brand);
                    setVehicleModel(next.model);
                    setVehicleYear(next.year || '');
                  }}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Observações internas
                </label>
                <textarea
                  rows={2}
                  maxLength={800}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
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
                {busy ? 'Salvando...' : 'Salvar cliente'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir cliente"
        description={`Confirma a exclusão do cliente "${deleteTarget?.name}"? Os orçamentos existentes mantêm os dados históricos preservados.`}
        confirmLabel="Excluir cliente"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
