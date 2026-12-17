import React from 'react';
import { ArrowRight, UserCheck } from 'lucide-react';
import { useOperator } from '../contexts/OperatorContext';
import {
  VIDROVEL_ESTIMATORS,
  VIDROVEL_OFFICIAL_DEFAULTS,
} from '../lib/vidrovelConstants';

export function OperatorGate({ children }: { children: React.ReactNode }) {
  const { operator, selectOperator } = useOperator();

  if (!operator) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-xl w-full bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 shadow-sm space-y-8">
          <div className="space-y-1.5 border-b border-slate-100 pb-6 text-center sm:text-left">
            <div className="text-xs font-semibold uppercase tracking-wider text-sky-900">
              {VIDROVEL_OFFICIAL_DEFAULTS.name}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              QUEM ESTÁ FAZENDO ESTE ORÇAMENTO?
            </h1>
            <p className="text-sm text-slate-600">
              Selecione seu nome para acessar o painel comercial e registrar seus orçamentos.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {VIDROVEL_ESTIMATORS.map((person) => {
              const initials = person.name
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0]?.toUpperCase() || '')
                .join('');

              return (
                <button
                  key={person.id}
                  type="button"
                  onClick={() => selectOperator(person)}
                  className="group relative flex items-center gap-4 p-5 sm:p-6 text-left bg-white border-2 border-slate-200 rounded-xl hover:border-sky-900 hover:bg-sky-50/40 active:scale-[0.99] transition-all focus:outline-none focus:ring-2 focus:ring-sky-800 focus:ring-offset-2"
                >
                  <div className="w-12 h-12 rounded-xl bg-sky-900 text-white flex items-center justify-center font-bold text-base shrink-0 group-hover:bg-sky-950 transition-colors">
                    {initials || <UserCheck className="w-5 h-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-sky-950 leading-snug">
                      {person.name}
                    </div>
                    <div className="text-xs font-medium text-slate-500 mt-0.5 flex items-center gap-1 group-hover:text-sky-900">
                      <span>Acessar sistema</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-5 border-t border-slate-100 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
            <span>{VIDROVEL_OFFICIAL_DEFAULTS.address}</span>
            <span className="font-medium text-slate-600 shrink-0">
              {VIDROVEL_OFFICIAL_DEFAULTS.phone}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
