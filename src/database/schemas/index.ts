// src/database/schemas/index.ts
import { appSchema, tableSchema } from '@nozbe/watermelondb';

export const schemas = appSchema({
  version: 17, // Incrementada para campo attachment_path em transactions
  tables: [
    // Users table
    tableSchema({
      name: 'users',
      columns: [
        { name: 'email', type: 'string' },
        { name: 'name', type: 'string' },
        { name: 'currency', type: 'string' },
        { name: 'theme', type: 'number' },
        { name: 'sync_status', type: 'number' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),

    // Categories table
    tableSchema({
      name: 'categories',
      columns: [
        { name: 'user_id', type: 'string', isIndexed: true },
        { name: 'name', type: 'string' },
        { name: 'type', type: 'number' }, // 1=income, 2=expense
        { name: 'color', type: 'string' },
        { name: 'icon', type: 'string', isOptional: true },
        { name: 'parent_category_id', type: 'string', isOptional: true, isIndexed: true }, // Para subcategorias
        { name: 'is_default', type: 'boolean' },
        { name: 'sync_status', type: 'number' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),

    // Accounts table
    tableSchema({
      name: 'accounts',
      columns: [
        { name: 'user_id', type: 'string', isIndexed: true },
        { name: 'name', type: 'string' },
        { name: 'type', type: 'number' }, // 1=cash, 2=checking, 3=savings, etc
        { name: 'bank_name', type: 'string', isOptional: true },
        { name: 'initial_balance', type: 'number' },
        { name: 'current_balance', type: 'number' },
        { name: 'color', type: 'string' },
        { name: 'icon', type: 'string' },
        { name: 'is_active', type: 'boolean' },
        { name: 'include_in_total', type: 'boolean' },
        { name: 'sync_status', type: 'number' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),

    // Credit Cards table (NOVO)
    tableSchema({
      name: 'credit_cards',
      columns: [
        { name: 'user_id', type: 'string', isIndexed: true },
        { name: 'name', type: 'string' },
        { name: 'limit_amount', type: 'number' },
        { name: 'monthly_limit', type: 'number', isOptional: true },
        { name: 'closing_day', type: 'number' }, // Dia do fechamento (1-31)
        { name: 'due_day', type: 'number' }, // Dia do vencimento (1-31)
        { name: 'closing_type', type: 'string', isOptional: true }, // 'fixed' ou 'relative_end_month'
        { name: 'days_before_end', type: 'number', isOptional: true }, // Dias antes do fim do mês
        { name: 'brand', type: 'string', isOptional: true }, // Visa, Mastercard, etc
        { name: 'last_four_digits', type: 'string', isOptional: true },
        { name: 'color', type: 'string' },
        { name: 'is_active', type: 'boolean' },
        { name: 'sync_status', type: 'number' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),

    // Credit Card Bills table (NOVO)
    tableSchema({
      name: 'credit_card_bills',
      columns: [
        { name: 'user_id', type: 'string', isIndexed: true },
        { name: 'credit_card_id', type: 'string', isIndexed: true },
        { name: 'reference_month', type: 'number' }, // YYYYMM (ex: 202510)
        { name: 'closing_date', type: 'number' }, // Unix timestamp
        { name: 'due_date', type: 'number' }, // Unix timestamp
        { name: 'total_amount', type: 'number' },
        { name: 'paid_amount', type: 'number' },
        { name: 'status', type: 'number' }, // 1=open, 2=closed, 3=paid, 4=overdue
        { name: 'paid_date', type: 'number', isOptional: true },
        { name: 'sync_status', type: 'number' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),

    // Goals table
    tableSchema({
      name: 'goals',
      columns: [
        { name: 'user_id', type: 'string', isIndexed: true },
        { name: 'name', type: 'string' },
        { name: 'description', type: 'string', isOptional: true },
        { name: 'type', type: 'number' }, // 1=savings, 2=category_limit
        { name: 'target_amount', type: 'number' },
        { name: 'current_amount', type: 'number' },
        { name: 'alert_threshold', type: 'number', isOptional: true }, // NOVO: valor de alerta
        { name: 'category_id', type: 'string', isOptional: true, isIndexed: true },
        { name: 'start_date', type: 'number' },
        { name: 'end_date', type: 'number' },
        { name: 'color', type: 'string' },
        { name: 'icon', type: 'string' },
        { name: 'is_active', type: 'boolean' },
        { name: 'is_completed', type: 'boolean' },
        { name: 'sync_status', type: 'number' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),

    // Transactions table
    tableSchema({
      name: 'transactions',
      columns: [
        { name: 'user_id', type: 'string', isIndexed: true },
        { name: 'account_id', type: 'string', isIndexed: true },
        {
          name: 'category_id',
          type: 'string',
          isIndexed: true,
          isOptional: true,
        },
        { name: 'type', type: 'number' }, // 1=income, 2=expense, 3=transfer
        { name: 'amount', type: 'number' },
        { name: 'description', type: 'string' },
        { name: 'transaction_date', type: 'number' },
        { name: 'bank_date', type: 'number', isOptional: true },
        // Campo para cartão de crédito (NOVO)
        {
          name: 'credit_card_id',
          type: 'string',
          isOptional: true,
          isIndexed: true,
        },
        // Campo novo para transferências - conta de destino
        { 
          name: 'transfer_to_account_id', 
          type: 'string', 
          isOptional: true,
          isIndexed: true,
        },
        // Campo para vincular transação gerada por recorrência
        {
          name: 'recurrence_rule_id',
          type: 'string',
          isOptional: true,
          isIndexed: true,
        },
        // Campos para sistema de parcelas (NOVO)
        {
          name: 'installment_number',
          type: 'number',
          isOptional: true,
        },
        {
          name: 'total_installments',
          type: 'number',
          isOptional: true,
        },
        // Caminho do comprovante anexado (foto)
        { name: 'attachment_path', type: 'string', isOptional: true },
        { name: 'sync_status', type: 'number' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),

    // Budgets table (Orçamentos Mensais)
    tableSchema({
      name: 'budgets',
      columns: [
        { name: 'user_id', type: 'string', isIndexed: true },
        { name: 'category_id', type: 'string', isIndexed: true },
        { name: 'budgeted_amount', type: 'number' },
        { name: 'alert_amount', type: 'number', isOptional: true },
        { name: 'is_active', type: 'boolean' },
        { name: 'sync_status', type: 'number' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),

    // Investments table (Metas de Investimento/Poupança)
    tableSchema({
      name: 'investments',
      columns: [
        { name: 'user_id', type: 'string', isIndexed: true },
        { name: 'name', type: 'string' },
        { name: 'description', type: 'string', isOptional: true },
        { name: 'target_amount', type: 'number', isOptional: true }, // Valor alvo (null se indefinido)
        { name: 'monthly_target', type: 'number', isOptional: true }, // Aporte mensal desejado
        { name: 'current_balance', type: 'number' }, // Saldo atual
        { name: 'interest_rate', type: 'number', isOptional: true }, // Taxa de juros mensal (%)
        { name: 'start_date', type: 'number' }, // Data início
        { name: 'target_date', type: 'number', isOptional: true }, // Data alvo (null se indefinido)
        { name: 'is_indefinite', type: 'boolean' }, // Se não tem prazo
        { name: 'color', type: 'string' },
        { name: 'icon', type: 'string' },
        { name: 'is_active', type: 'boolean' },
        { name: 'is_completed', type: 'boolean' },
        { name: 'sync_status', type: 'number' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),

    // Investment Transactions table (Movimentações de Investimento)
    tableSchema({
      name: 'investment_transactions',
      columns: [
        { name: 'user_id', type: 'string', isIndexed: true },
        { name: 'investment_id', type: 'string', isIndexed: true },
        { name: 'type', type: 'number' }, // 1=Aporte, 2=Resgate, 3=Juros, 4=Correção
        { name: 'amount', type: 'number' },
        { name: 'description', type: 'string', isOptional: true },
        { name: 'transaction_date', type: 'number' },
        { name: 'balance_after', type: 'number' }, // Saldo após movimento
        { name: 'sync_status', type: 'number' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),

    // Recurrence Rules table
    tableSchema({
      name: 'recurrence_rules',
      columns: [
        { name: 'user_id', type: 'string', isIndexed: true },
        { name: 'account_id', type: 'string', isIndexed: true },
        { name: 'category_id', type: 'string', isIndexed: true },
        { name: 'credit_card_id', type: 'string', isOptional: true, isIndexed: true },
        { name: 'is_card_recurrence', type: 'boolean' },
        { name: 'name', type: 'string' },
        { name: 'description', type: 'string' },
        { name: 'amount', type: 'number' },
        { name: 'type', type: 'number' }, // 1=income, 2=expense
        { name: 'frequency', type: 'number' }, // 1=daily, 2=weekly, 3=monthly, 4=yearly
        { name: 'interval_value', type: 'number' }, // A cada X dias/semanas/meses
        { name: 'day_of_month', type: 'number' }, // Para mensal: dia do mês (1-31)
        { name: 'day_of_week', type: 'number' }, // Para semanal: dia da semana (0-6)
        { name: 'start_date', type: 'number' },
        { name: 'end_date', type: 'number', isOptional: true },
        { name: 'max_occurrences', type: 'number', isOptional: true },
        { name: 'next_occurrence_date', type: 'number' },
        { name: 'last_execution', type: 'number', isOptional: true },
        { name: 'require_confirmation', type: 'boolean' }, // NOVO: solicitar confirmação antes de criar
        { name: 'is_active', type: 'boolean' },
        { name: 'sync_status', type: 'number' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),
  ],
});
