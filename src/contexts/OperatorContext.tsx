import React, { createContext, useContext, useState } from 'react';
import {
  VIDROVEL_ESTIMATORS,
  VidrovelEstimator,
} from '../lib/vidrovelConstants';

const SESSION_OPERATOR_KEY = 'vidrovel_active_operator';

function readInitialOperator(): VidrovelEstimator | null {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return null;
    const savedId = window.sessionStorage.getItem(SESSION_OPERATOR_KEY);
    if (!savedId) return null;
    return VIDROVEL_ESTIMATORS.find((item) => item.id === savedId) || null;
  } catch {
    return null;
  }
}

interface OperatorContextValue {
  operator: VidrovelEstimator | null;
  selectOperator: (estimator: VidrovelEstimator) => void;
  clearOperator: () => void;
}

const OperatorContext = createContext<OperatorContextValue | undefined>(undefined);

export function OperatorProvider({ children }: { children: React.ReactNode }) {
  const [operator, setOperator] = useState<VidrovelEstimator | null>(
    readInitialOperator
  );

  const selectOperator = (estimator: VidrovelEstimator) => {
    try {
      window.sessionStorage.setItem(SESSION_OPERATOR_KEY, estimator.id);
    } catch {
      // Ignore storage unavailability
    }
    setOperator(estimator);
  };

  const clearOperator = () => {
    try {
      window.sessionStorage.removeItem(SESSION_OPERATOR_KEY);
    } catch {
      // Ignore storage unavailability
    }
    setOperator(null);
  };

  return (
    <OperatorContext.Provider
      value={{
        operator,
        selectOperator,
        clearOperator,
      }}
    >
      {children}
    </OperatorContext.Provider>
  );
}

export function useOperator(): OperatorContextValue {
  const ctx = useContext(OperatorContext);
  if (!ctx) {
    throw new Error('useOperator deve ser utilizado dentro de OperatorProvider.');
  }
  return ctx;
}
