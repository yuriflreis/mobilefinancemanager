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

export const RecurrenceFrequency = {
  DAILY: 1,
  WEEKLY: 2,
  MONTHLY: 3,
  YEARLY: 4,
} as const;

export const InvestmentTransactionType = {
  CONTRIBUTION: 1,  // Aporte
  WITHDRAWAL: 2,    // Resgate
  INTEREST: 3,      // Juros
  ADJUSTMENT: 4,    // Correção monetária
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

export const RecurrenceFrequencyLabels = {
  [RecurrenceFrequency.DAILY]: 'Diária',
  [RecurrenceFrequency.WEEKLY]: 'Semanal',
  [RecurrenceFrequency.MONTHLY]: 'Mensal',
  [RecurrenceFrequency.YEARLY]: 'Anual',
} as const;

export const InvestmentTransactionTypeLabels = {
  [InvestmentTransactionType.CONTRIBUTION]: 'Aporte',
  [InvestmentTransactionType.WITHDRAWAL]: 'Resgate',
  [InvestmentTransactionType.INTEREST]: 'Juros',
  [InvestmentTransactionType.ADJUSTMENT]: 'Correção',
} as const;

// Tipos TypeScript
export type TransactionTypeValue =
  (typeof TransactionType)[keyof typeof TransactionType];
export type AccountTypeValue = (typeof AccountType)[keyof typeof AccountType];
export type GoalTypeValue = (typeof GoalType)[keyof typeof GoalType];
export type RecurrenceFrequencyValue =
  (typeof RecurrenceFrequency)[keyof typeof RecurrenceFrequency];
export type InvestmentTransactionTypeValue =
  (typeof InvestmentTransactionType)[keyof typeof InvestmentTransactionType];
