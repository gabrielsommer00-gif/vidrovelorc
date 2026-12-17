export const CNPJ_PLACEHOLDER = '00.000.000/0000-00';

/**
 * Extrai apenas os dígitos numéricos de um CNPJ, limitando a 14 números.
 */
export function extractCnpjDigits(value: string | null | undefined): string {
  if (!value) return '';
  return value.replace(/\D/g, '').slice(0, 14);
}

/**
 * Aplica progressivamente a máscara padrão brasileira de CNPJ: 00.000.000/0000-00
 */
export function formatCnpj(value: string | null | undefined): string {
  const digits = extractCnpjDigits(value);
  if (!digits) return '';
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) {
    return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  }
  if (digits.length <= 8) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
  }
  if (digits.length <= 12) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
  }
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12, 14)}`;
}

/**
 * Formata para exibição mantendo compatibilidade com documentos legados armazenados.
 */
export function formatCnpjDisplay(value: string | null | undefined): string {
  if (!value) return '';
  const allDigits = value.replace(/\D/g, '');
  if (allDigits.length === 14) {
    return formatCnpj(allDigits);
  }
  return value.trim();
}

/**
 * Valida os 14 dígitos e os dois dígitos verificadores oficiais do CNPJ.
 */
export function isValidCnpj(value: string | null | undefined): boolean {
  if (!value) return false;
  const digits = value.replace(/\D/g, '');
  if (digits.length !== 14) return false;
  if (/^(\d)\1{13}$/.test(digits)) return false;

  const nums = digits.split('').map((d) => Number(d));

  const weights1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  let sum1 = 0;
  for (let i = 0; i < 12; i++) {
    sum1 += nums[i] * weights1[i];
  }
  const rem1 = sum1 % 11;
  const dv1 = rem1 < 2 ? 0 : 11 - rem1;
  if (nums[12] !== dv1) return false;

  const weights2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  let sum2 = 0;
  for (let i = 0; i < 13; i++) {
    sum2 += nums[i] * weights2[i];
  }
  const rem2 = sum2 % 11;
  const dv2 = rem2 < 2 ? 0 : 11 - rem2;
  return nums[13] === dv2;
}

export interface CnpjValidationResult {
  valid: boolean;
  formatted: string;
  digits: string;
  error?: string;
}

/**
 * Valida um campo CNPJ opcional: vazio é permitido; preenchido exige 14 dígitos válidos.
 */
export function validateOptionalCnpj(
  value: string | null | undefined,
  options?: { allowLegacyUntouchedValue?: string | null }
): CnpjValidationResult {
  const trimmed = (value || '').trim();
  const rawDigits = trimmed.replace(/\D/g, '');

  if (!trimmed && rawDigits.length === 0) {
    return { valid: true, formatted: '', digits: '' };
  }

  // Preserva documentos legados (ex.: CPF de 11 dígitos) caso não tenham sido alterados na edição
  if (
    options?.allowLegacyUntouchedValue !== undefined &&
    options?.allowLegacyUntouchedValue !== null &&
    trimmed === options.allowLegacyUntouchedValue.trim() &&
    rawDigits.length === 11
  ) {
    return { valid: true, formatted: trimmed, digits: rawDigits };
  }

  if (rawDigits.length !== 14) {
    return {
      valid: false,
      formatted: formatCnpj(rawDigits),
      digits: rawDigits,
      error: 'CNPJ inválido. Informe todos os 14 números no formato 00.000.000/0000-00.',
    };
  }

  if (!isValidCnpj(rawDigits)) {
    return {
      valid: false,
      formatted: formatCnpj(rawDigits),
      digits: rawDigits,
      error: 'CNPJ inválido. Verifique os dígitos verificadores informados.',
    };
  }

  return {
    valid: true,
    formatted: formatCnpj(rawDigits),
    digits: rawDigits,
  };
}
