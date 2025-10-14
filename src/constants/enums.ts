// src/constants/enums.ts

export const TransactionType = {
  INCOME: 1,
  EXPENSE: 2,
  TRANSFER: 3,
} as const;

export const CategoryType = {
  INCOME: 1,
  EXPENSE: 2,
} as const;

export const AccountType = {
  CASH: 1,
  CHECKING: 2,
  SAVINGS: 3,
  INVESTMENT: 4,
  OTHER: 5,
} as const;

export const PaymentMethod = {
  CASH: 1,
  DEBIT: 2,
  CREDIT: 3,
  PIX: 4,
  BANK_TRANSFER: 5,
  BOLETO: 6,
} as const;

export const SyncStatus = {
  PENDING: 1,
  SYNCED: 2,
  CONFLICT: 3,
  ERROR: 4,
} as const;

export const GoalType = {
  SAVINGS: 1, // Meta de economia (receitas - despesas)
  CATEGORY_LIMIT: 2, // Limite de gastos por categoria
} as const;

// Labels para UI
export const TransactionTypeLabels = {
  [TransactionType.INCOME]: 'Receita',
  [TransactionType.EXPENSE]: 'Despesa',
  [TransactionType.TRANSFER]: 'Transferência',
} as const;

export const AccountTypeLabels = {
  [AccountType.CASH]: 'Dinheiro',
  [AccountType.CHECKING]: 'Conta Corrente',
  [AccountType.SAVINGS]: 'Poupança',
  [AccountType.INVESTMENT]: 'Investimentos',
  [AccountType.OTHER]: 'Outros',
} as const;

export const GoalTypeLabels = {
  [GoalType.SAVINGS]: 'Meta de Economia',
  [GoalType.CATEGORY_LIMIT]: 'Limite de Gastos',
} as const;

// Tipos TypeScript
export type TransactionTypeValue =
  (typeof TransactionType)[keyof typeof TransactionType];
export type AccountTypeValue = (typeof AccountType)[keyof typeof AccountType];
export type GoalTypeValue = (typeof GoalType)[keyof typeof GoalType];
