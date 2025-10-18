// src/utils/currency.ts
/**
 * Utilitários para manipulação de valores monetários
 */

/**
 * Converte string formatada para número
 * Ex: "1.234,56" -> 1234.56
 * Ex: "100,00" -> 100
 * Ex: "100" -> 100
 */
export function parseMoneyToNumber(value: string): number {
  if (!value) return 0;
  
  // Remove pontos (separador de milhar) e substitui vírgula por ponto
  const cleaned = value.replace(/\./g, '').replace(',', '.');
  const number = parseFloat(cleaned);
  
  return isNaN(number) ? 0 : number;
}

/**
 * Formata número para string monetária
 * Ex: 1234.56 -> "1.234,56"
 * Ex: 100 -> "100,00"
 */
export function formatNumberToMoney(value: number): string {
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Formata número para moeda completa com R$
 * Ex: 1234.56 -> "R$ 1.234,56"
 */
export function formatNumberToCurrency(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

/**
 * Valida se o valor é um número válido
 */
export function isValidMoneyValue(value: string): boolean {
  const number = parseMoneyToNumber(value);
  return !isNaN(number) && number > 0;
}
