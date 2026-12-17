import React, { useLayoutEffect, useRef } from 'react';
import {
  CNPJ_PLACEHOLDER,
  extractCnpjDigits,
  formatCnpj,
  isValidCnpj,
} from '../lib/cnpj';

interface CnpjInputProps {
  id?: string;
  value: string;
  onChange: (formattedValue: string) => void;
  className?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  showValidationHint?: boolean;
  'aria-label'?: string;
}

function cursorIndexForDigitCount(formatted: string, digitCount: number): number {
  if (digitCount <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (/\d/.test(formatted[i])) {
      seen++;
      if (seen === digitCount) {
        return i + 1;
      }
    }
  }
  return formatted.length;
}

export function CnpjInput({
  id,
  value,
  onChange,
  className = 'w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono',
  placeholder = CNPJ_PLACEHOLDER,
  disabled = false,
  required = false,
  showValidationHint = true,
  'aria-label': ariaLabel,
}: CnpjInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingCursorRef = useRef<number | null>(null);
  const allowReplaceOverflowRef = useRef(false);

  useLayoutEffect(() => {
    const el = inputRef.current;
    if (el && pendingCursorRef.current !== null && document.activeElement === el) {
      const pos = Math.max(0, Math.min(pendingCursorRef.current, el.value.length));
      el.setSelectionRange(pos, pos);
    }
    pendingCursorRef.current = null;
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    const selStart = el.selectionStart ?? value.length;
    const selEnd = el.selectionEnd ?? value.length;

    allowReplaceOverflowRef.current = selStart !== selEnd;

    if (selStart !== selEnd) return;

    if (e.key === 'Backspace' && selStart > 0) {
      const prevChar = value[selStart - 1];
      if (!/\d/.test(prevChar)) {
        const digitsBefore = value.slice(0, selStart).replace(/\D/g, '').length;
        if (digitsBefore > 0) {
          e.preventDefault();
          const allDigits = extractCnpjDigits(value);
          const removeIdx = digitsBefore - 1;
          const nextDigits =
            allDigits.slice(0, removeIdx) + allDigits.slice(removeIdx + 1);
          const formatted = formatCnpj(nextDigits);
          pendingCursorRef.current = cursorIndexForDigitCount(formatted, removeIdx);
          onChange(formatted);
        }
      }
    } else if (e.key === 'Delete' && selStart < value.length) {
      const nextChar = value[selStart];
      if (!/\d/.test(nextChar)) {
        const digitsBefore = value.slice(0, selStart).replace(/\D/g, '').length;
        const allDigits = extractCnpjDigits(value);
        if (digitsBefore < allDigits.length) {
          e.preventDefault();
          const nextDigits =
            allDigits.slice(0, digitsBefore) + allDigits.slice(digitsBefore + 1);
          const formatted = formatCnpj(nextDigits);
          pendingCursorRef.current = cursorIndexForDigitCount(formatted, digitsBefore);
          onChange(formatted);
        }
      }
    }
  };

  const handlePaste = () => {
    allowReplaceOverflowRef.current = true;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    const rawCursor = e.target.selectionStart ?? rawVal.length;
    const digitsBeforeCursor = rawVal.slice(0, rawCursor).replace(/\D/g, '').length;

    const currentDigits = extractCnpjDigits(value);
    const incomingAllDigits = rawVal.replace(/\D/g, '');
    const allowOverflow = allowReplaceOverflowRef.current;
    allowReplaceOverflowRef.current = false;

    // Se já havia 14 dígitos e o usuário inseriu um número extra sem seleção/colagem, mantém os 14 atuais
    if (!allowOverflow && currentDigits.length === 14 && incomingAllDigits.length === 15) {
      pendingCursorRef.current = cursorIndexForDigitCount(
        value,
        Math.max(0, digitsBeforeCursor - 1)
      );
      onChange(value);
      return;
    }

    const nextDigits = incomingAllDigits.slice(0, 14);
    const formatted = formatCnpj(nextDigits);
    pendingCursorRef.current = cursorIndexForDigitCount(
      formatted,
      Math.min(digitsBeforeCursor, nextDigits.length)
    );
    onChange(formatted);
  };

  const currentDigits = value.replace(/\D/g, '');
  const hasCompleteInvalidCnpj =
    showValidationHint && currentDigits.length === 14 && !isValidCnpj(currentDigits);

  return (
    <div>
      <input
        ref={inputRef}
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        aria-label={ariaLabel}
        aria-invalid={hasCompleteInvalidCnpj}
        className={`${className}${
          hasCompleteInvalidCnpj ? ' border-rose-400 focus:outline-rose-500' : ''
        }`}
      />
      {hasCompleteInvalidCnpj && (
        <p className="mt-1 text-[11px] font-medium text-rose-700">
          Dígitos verificadores do CNPJ inválidos.
        </p>
      )}
    </div>
  );
}
