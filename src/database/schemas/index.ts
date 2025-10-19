// src/database/schemas/index.ts
import { appSchema, tableSchema } from '@nozbe/watermelondb';

export const schemas = appSchema({
  version: 5,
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
