import { Database, Q } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';

import { schemas } from './schemas';
import User from './models/User';
import Account from './models/Account';
import Category from './models/Category';
import Transaction from './models/Transaction';
import Goal from './models/Goal';
import RecurringRule from './models/RecurringRule';
import CreditCard from './models/CreditCard';
import CreditCardBill from './models/CreditCardBill';
import Budget from './models/Budget';
import Investment from './models/Investment';
import InvestmentTransaction from './models/InvestmentTransaction';
import {
  AccountType,
  TransactionType,
  CategoryType,
  GoalType,
  InvestmentTransactionType,
} from '../constants/enums';
import NotificationService from '../services/NotificationService';
import PreferencesService from '../services/PreferencesService';

// Create SQLite adapter
const adapter = new SQLiteAdapter({
  schema: schemas,
  jsi: true,
  onSetUpError: error => {
    console.error('💥 Database setup error:', error);
  },
});

// Create database
export const database = new Database({
  adapter,
  modelClasses: [
    User,
    Account,
    Category,
    Transaction,
    Goal,
    RecurringRule,
    CreditCard,
    CreditCardBill,
    Budget,
    Investment,
    InvestmentTransaction,
  ],
});

// ============= CONFIGURAÇÕES PADRÃO =============

const DEFAULT_ACCOUNTS = [
  {
    name: 'Dinheiro',
    type: AccountType.CASH,
    color: '#4CAF50',
    icon: 'attach-money',
    bankName: '',
  },
  {
    name: 'Conta Corrente',
    type: AccountType.CHECKING,
    color: '#2196F3',
    icon: 'account-balance',
    bankName: 'Banco',
  },
  {
    name: 'Poupança',
    type: AccountType.SAVINGS,
    color: '#FF9800',
    icon: 'savings',
    bankName: 'Banco',
  },
];

const DEFAULT_CATEGORIES = [
  // RECEITAS
  { name: 'Salário', type: CategoryType.INCOME, color: '#4CAF50', icon: '💰' },
  {
    name: 'Freelance',
    type: CategoryType.INCOME,
    color: '#8BC34A',
    icon: '💼',
  },
  {
    name: 'Investimentos',
    type: CategoryType.INCOME,
    color: '#009688',
    icon: '📈',
  },
  // DESPESAS
  {
    name: 'Alimentação',
    type: CategoryType.EXPENSE,
    color: '#FF9800',
    icon: '🍔',
  },
  {
    name: 'Transporte',
    type: CategoryType.EXPENSE,
    color: '#2196F3',
    icon: '🚗',
  },
  { name: 'Saúde', type: CategoryType.EXPENSE, color: '#F44336', icon: '🏥' },
  {
    name: 'Educação',
    type: CategoryType.EXPENSE,
    color: '#9C27B0',
    icon: '📚',
  },
  { name: 'Lazer', type: CategoryType.EXPENSE, color: '#E91E63', icon: '🎮' },
  { name: 'Moradia', type: CategoryType.EXPENSE, color: '#795548', icon: '🏠' },
  {
    name: 'Vestuário',
    type: CategoryType.EXPENSE,
    color: '#607D8B',
    icon: '👔',
  },
  { name: 'Outros', type: CategoryType.EXPENSE, color: '#9E9E9E', icon: '📦' },
];

// ============= VALIDAÇÕES =============

const Validations = {
  /**
   * Valida se o valor é positivo
   */
  isPositiveAmount(amount: number): boolean {
    return amount > 0;
  },

  /**
   * Valida se as contas são diferentes (para transferências)
   */
  areDifferentAccounts(fromId: string, toId: string): boolean {
    return fromId !== toId;
  },

  /**
   * Valida se há saldo suficiente
   */
  hasSufficientBalance(currentBalance: number, amount: number): boolean {
    return currentBalance >= amount;
  },

  /**
   * Valida data
   */
  isValidDate(date: Date): boolean {
    return date instanceof Date && !isNaN(date.getTime());
  },

  /**
   * Valida período (startDate < endDate)
   */
  isValidPeriod(startDate: Date, endDate: Date): boolean {
    return startDate < endDate;
  },
};

// Database helper functions
export const DatabaseService = {
  database, // Exportar database para uso externo

  // ============= USUÁRIOS =============

  async getCurrentUser(): Promise<User | null> {
    try {
      const users = await database.get<User>('users').query().fetch();
      return users.length > 0 ? users[0] : null;
    } catch (error) {
      console.error('❌ Error getting current user:', error);
      return null;
    }
  },

  async createUser(userData: {
    email: string;
    name: string;
    currency?: string;
  }): Promise<User> {
    return await database.write(async () => {
      return await database.get<User>('users').create(user => {
        user.email = userData.email;
        user.name = userData.name;
        user.currency = userData.currency || 'BRL';
        user.theme = 1;
        user.syncStatus = 1;
      });
    });
  },

  // ============= CONTAS =============

  /**
   * Cria contas padrão (otimizado com array config)
   */
  async createDefaultAccounts(userId: string): Promise<Account[]> {
    return await database.write(async () => {
      return await Promise.all(
        DEFAULT_ACCOUNTS.map(config =>
          database.get<Account>('accounts').create(account => {
            account.userId = userId;
            account.name = config.name;
            account.type = config.type;
            account.bankName = config.bankName;
            account.initialBalance = 0;
            account.currentBalance = 0;
            account.color = config.color;
            account.icon = config.icon;
            account.isActive = true;
            account.includeInTotal = true;
            account.syncStatus = 1;
          }),
        ),
      );
    });
  },

  async getUserAccounts(
    userId: string,
    activeOnly: boolean = true,
  ): Promise<Account[]> {
    try {
      const conditions = [Q.where('user_id', userId)];

      if (activeOnly) {
        conditions.push(Q.where('is_active', true));
      }

      return await database
        .get<Account>('accounts')
        .query(...conditions, Q.sortBy('name', Q.asc))
        .fetch();
    } catch (error) {
      console.error('❌ Error getting user accounts:', error);
      return [];
    }
  },

  async createAccount(accountData: {
    userId: string;
    name: string;
    type: number;
    bankName?: string;
    initialBalance?: number;
    color?: string;
    icon?: string;
  }): Promise<Account> {
    return await database.write(async () => {
      return await database.get<Account>('accounts').create(account => {
        account.userId = accountData.userId;
        account.name = accountData.name;
        account.type = accountData.type;
        account.bankName = accountData.bankName || '';
        account.initialBalance = accountData.initialBalance || 0;
        account.currentBalance = accountData.initialBalance || 0;
        account.color = accountData.color || '#2196F3';
        account.icon = accountData.icon || 'account-balance';
        account.isActive = true;
        account.includeInTotal = true;
        account.syncStatus = 1;
      });
    });
  },

  async updateAccount(
    accountId: string,
    updates: {
      name?: string;
      type?: number;
      bankName?: string;
      color?: string;
      icon?: string;
      includeInTotal?: boolean;
      initialBalance?: number;
      balanceDifference?: number;
    },
  ): Promise<Account> {
    return await database.write(async () => {
      const account = await database.get<Account>('accounts').find(accountId);
      await account.update(() => {
        if (updates.name !== undefined) account.name = updates.name;
        if (updates.type !== undefined) account.type = updates.type;
        if (updates.bankName !== undefined) account.bankName = updates.bankName;
        if (updates.color !== undefined) account.color = updates.color;
        if (updates.icon !== undefined) account.icon = updates.icon;
        if (updates.includeInTotal !== undefined)
          account.includeInTotal = updates.includeInTotal;

        // Atualizar saldos se fornecido
        if (updates.initialBalance !== undefined) {
          const difference = updates.initialBalance - account.initialBalance;
          account.initialBalance = updates.initialBalance;
          account.currentBalance += difference;
        } else if (updates.balanceDifference !== undefined) {
          account.currentBalance += updates.balanceDifference;
        }

        account.syncStatus = 1;
      });
      return account;
    });
  },

  async deleteAccount(accountId: string): Promise<void> {
    await database.write(async () => {
      const account = await database.get<Account>('accounts').find(accountId);
      await account.update(() => {
        account.isActive = false;
        account.syncStatus = 1;
      });
    });
  },

  // ============= CATEGORIAS =============

  /**
   * Cria categorias padrão (otimizado com array config)
   */
  async createDefaultCategories(userId: string): Promise<Category[]> {
    return await database.write(async () => {
      return await Promise.all(
        DEFAULT_CATEGORIES.map(config =>
          database.get<Category>('categories').create(cat => {
            cat.userId = userId;
            cat.name = config.name;
            cat.type = config.type;
            cat.color = config.color;
            cat.icon = config.icon;
            cat.isDefault = true;
            cat.syncStatus = 1;
          }),
        ),
      );
    });
  },

  async getUserCategories(userId: string, type?: number): Promise<Category[]> {
    try {
      const conditions = [Q.where('user_id', userId)];

      if (type !== undefined) {
        conditions.push(Q.where('type', type));
      }

      return await database
        .get<Category>('categories')
        .query(...conditions, Q.sortBy('name', Q.asc))
        .fetch();
    } catch (error) {
      console.error('❌ Error getting categories:', error);
      return [];
    }
  },

  async createCategory(categoryData: {
    userId: string;
    name: string;
    type: number;
    color: string;
    icon?: string;
    parentCategoryId?: string;
  }): Promise<Category> {
    // Validações de subcategoria
    if (categoryData.parentCategoryId) {
      const parentCategory = await database
        .get<Category>('categories')
        .find(categoryData.parentCategoryId);

      // Validação 1: Não permitir subcategoria de subcategoria
      if (parentCategory.parentCategoryId) {
        throw new Error(
          'Não é possível criar subcategoria de subcategoria. Apenas categorias principais podem ter subcategorias.',
        );
      }

      // Validação 2: Tipos devem ser iguais
      if (parentCategory.type !== categoryData.type) {
        throw new Error(
          'A subcategoria deve ter o mesmo tipo da categoria pai (receita ou despesa).',
        );
      }
    }

    return await database.write(async () => {
      return await database.get<Category>('categories').create(cat => {
        cat.userId = categoryData.userId;
        cat.name = categoryData.name;
        cat.type = categoryData.type;
        cat.color = categoryData.color;
        cat.icon = categoryData.icon || '📌';
        cat.parentCategoryId = categoryData.parentCategoryId;
        cat.isDefault = false;
        cat.syncStatus = 1;
      });
    });
  },

  async updateCategory(
    categoryId: string,
    updates: {
      name?: string;
      color?: string;
      icon?: string;
      parentCategoryId?: string;
    },
  ): Promise<Category> {
    // Validações de subcategoria
    if (updates.parentCategoryId !== undefined) {
      const category = await database
        .get<Category>('categories')
        .find(categoryId);

      if (updates.parentCategoryId) {
        const parentCategory = await database
          .get<Category>('categories')
          .find(updates.parentCategoryId);

        // Validação 1: Não permitir subcategoria de subcategoria
        if (parentCategory.parentCategoryId) {
          throw new Error(
            'Não é possível criar subcategoria de subcategoria. Apenas categorias principais podem ter subcategorias.',
          );
        }

        // Validação 2: Tipos devem ser iguais
        if (parentCategory.type !== category.type) {
          throw new Error(
            'A subcategoria deve ter o mesmo tipo da categoria pai (receita ou despesa).',
          );
        }

        // Validação 3: Não pode ser pai de si mesma
        if (updates.parentCategoryId === categoryId) {
          throw new Error('Uma categoria não pode ser pai de si mesma.');
        }
      }
    }

    return await database.write(async () => {
      const category = await database
        .get<Category>('categories')
        .find(categoryId);
      await category.update(() => {
        if (updates.name !== undefined) category.name = updates.name;
        if (updates.color !== undefined) category.color = updates.color;
        if (updates.icon !== undefined) category.icon = updates.icon;
        if (updates.parentCategoryId !== undefined)
          category.parentCategoryId = updates.parentCategoryId || undefined;
        category.syncStatus = 1;
      });
      return category;
    });
  },

  async deleteCategory(categoryId: string): Promise<void> {
    await database.write(async () => {
      const category = await database
        .get<Category>('categories')
        .find(categoryId);
      // Soft delete - marcar como deletada
      await category.markAsDeleted();
    });
  },

  // ============= TRANSAÇÕES =============

  /**
   * Cria transação com validações
   */
  async createTransaction(transactionData: {
    userId: string;
    accountId: string;
    categoryId?: string;
    type: number;
    amount: number;
    description: string;
    transactionDate?: Date;
    recurrenceRuleId?: string;
  }): Promise<Transaction> {
    // Validações
    if (!Validations.isPositiveAmount(transactionData.amount)) {
      throw new Error('Valor deve ser positivo');
    }

    if (
      transactionData.transactionDate &&
      !Validations.isValidDate(transactionData.transactionDate)
    ) {
      throw new Error('Data inválida');
    }

    return await database.write(async () => {
      const account = await database
        .get<Account>('accounts')
        .find(transactionData.accountId);

      // Validar saldo para despesas
      if (
        transactionData.type === TransactionType.EXPENSE &&
        !Validations.hasSufficientBalance(
          account.currentBalance,
          transactionData.amount,
        )
      ) {
        console.warn(
          '⚠️ Saldo insuficiente, mas criando transação mesmo assim',
        );
      }

      const transaction = await database
        .get<Transaction>('transactions')
        .create(txn => {
          txn.userId = transactionData.userId;
          txn.accountId = transactionData.accountId;
          txn.categoryId = transactionData.categoryId;
          txn.type = transactionData.type;
          txn.amount = transactionData.amount;
          txn.description = transactionData.description;
          txn.transactionDate = (
            transactionData.transactionDate || new Date()
          ).getTime();
          txn.recurrenceRuleId = transactionData.recurrenceRuleId;
          txn.syncStatus = 1;
        });

      // Atualizar saldo da conta
      await account.update(() => {
        if (transactionData.type === TransactionType.INCOME) {
          account.currentBalance += transactionData.amount;
        } else if (transactionData.type === TransactionType.EXPENSE) {
          account.currentBalance -= transactionData.amount;
        }
        account.syncStatus = 1;
      });

      return transaction;
    });
  },

  /**
   * Atualiza transação (com recalculo de saldos)
   */
  async updateTransaction(
    transactionId: string,
    updates: {
      accountId?: string;
      categoryId?: string;
      amount?: number;
      description?: string;
      transactionDate?: Date;
      bankDate?: Date | null;
      attachmentPath?: string;
    },
  ): Promise<Transaction> {
    if (
      updates.amount !== undefined &&
      !Validations.isPositiveAmount(updates.amount)
    ) {
      throw new Error('Valor deve ser positivo');
    }

    return await database.write(async () => {
      const transaction = await database
        .get<Transaction>('transactions')
        .find(transactionId);
      const oldAccountId = transaction.accountId;
      const oldAmount = transaction.amount;

      // ✅ NOVO: Só reverter/aplicar saldo se NÃO for transação de cartão
      if (!transaction.creditCardId) {
        const oldAccount = await database
          .get<Account>('accounts')
          .find(oldAccountId);

        // Reverter saldo antigo
        await oldAccount.update(() => {
          if (transaction.type === TransactionType.INCOME) {
            oldAccount.currentBalance -= oldAmount;
          } else if (transaction.type === TransactionType.EXPENSE) {
            oldAccount.currentBalance += oldAmount;
          }
        });
      }

      // Atualizar transação
      await transaction.update(() => {
        if (updates.accountId !== undefined)
          transaction.accountId = updates.accountId;
        if (updates.categoryId !== undefined)
          transaction.categoryId = updates.categoryId;
        if (updates.amount !== undefined) transaction.amount = updates.amount;
        if (updates.description !== undefined)
          transaction.description = updates.description;
        if (updates.transactionDate !== undefined) {
          transaction.transactionDate = updates.transactionDate.getTime();
        }
        if (updates.bankDate !== undefined) {
          if (updates.bankDate) {
            transaction.bankDate = updates.bankDate.getTime();
          } else {
            // @ts-ignore - limpar campo opcional
            transaction.bankDate = undefined;
          }
        }
        if (updates.attachmentPath !== undefined) {
          transaction.attachmentPath = updates.attachmentPath || undefined;
        }
        transaction.syncStatus = 1;
      });

      // ✅ NOVO: Só aplicar novo saldo se NÃO for transação de cartão
      if (!transaction.creditCardId) {
        // Aplicar novo saldo
        const newAccountId = updates.accountId || oldAccountId;
        const newAmount = updates.amount || oldAmount;
        const newAccount = await database
          .get<Account>('accounts')
          .find(newAccountId);

        await newAccount.update(() => {
          if (transaction.type === TransactionType.INCOME) {
            newAccount.currentBalance += newAmount;
          } else if (transaction.type === TransactionType.EXPENSE) {
            newAccount.currentBalance -= newAmount;
          }
          newAccount.syncStatus = 1;
        });
      } else {
        console.log('💳 Transação de cartão - saldo da conta não afetado');
      }

      return transaction;
    });
  },

  /**
   * Deleta transação (soft delete + recalcula saldo)
   */
  async deleteTransaction(transactionId: string): Promise<void> {
    await database.write(async () => {
      const transaction = await database
        .get<Transaction>('transactions')
        .find(transactionId);

      // ✅ NOVO: Não reverter saldo se for transação de cartão
      if (!transaction.creditCardId) {
        // Reverter saldo antes de deletar
        if (transaction.type !== TransactionType.TRANSFER) {
          const account = await database
            .get<Account>('accounts')
            .find(transaction.accountId);
          await account.update(() => {
            if (transaction.type === TransactionType.INCOME) {
              account.currentBalance -= transaction.amount;
            } else if (transaction.type === TransactionType.EXPENSE) {
              account.currentBalance += transaction.amount;
            }
            account.syncStatus = 1;
          });
        } else {
          // Para transferências, reverter ambas as contas
          const fromAccount = await database
            .get<Account>('accounts')
            .find(transaction.accountId);
          const toAccount = await database
            .get<Account>('accounts')
            .find(transaction.transferToAccountId!);

          await fromAccount.update(() => {
            fromAccount.currentBalance += transaction.amount;
            fromAccount.syncStatus = 1;
          });

          await toAccount.update(() => {
            toAccount.currentBalance -= transaction.amount;
            toAccount.syncStatus = 1;
          });
        }
      } else {
        console.log('💳 Transação de cartão - saldo da conta não afetado');
      }

      // Soft delete
      await transaction.markAsDeleted();
    });
  },

  async getUserTransactions(
    userId: string,
    limit?: number,
  ): Promise<Transaction[]> {
    try {
      const query = database
        .get<Transaction>('transactions')
        .query(
          Q.where('user_id', userId),
          Q.sortBy('transaction_date', Q.desc),
        );

      const results = await query.fetch();

      if (limit) {
        return results.slice(0, limit);
      }

      return results;
    } catch (error) {
      console.error('❌ Error getting transactions:', error);
      return [];
    }
  },

  /**
   * Busca transações de um período específico
   * @param dateFilterType - 'transaction' (padrão) ou 'bank' para filtrar por data bancária
   */
  async getTransactionsByPeriod(
    userId: string,
    startDate: Date,
    endDate: Date,
    dateFilterType: 'transaction' | 'bank' = 'transaction',
  ): Promise<Transaction[]> {
    try {
      const startTimestamp = startDate.getTime();
      const endTimestamp = endDate.getTime();

      if (dateFilterType === 'bank') {
        // Buscar por data bancária (effectiveBankDate)
        // Como WatermelonDB não suporta COALESCE, buscamos mais amplo e filtramos em memória
        const allTransactions = await database
          .get<Transaction>('transactions')
          .query(
            Q.where('user_id', userId),
            Q.sortBy('transaction_date', Q.desc),
          )
          .fetch();

        // Filtrar por effectiveBankDate (bank_date ou transaction_date)
        return allTransactions.filter(txn => {
          const effectiveDate = txn.bankDate || txn.transactionDate;
          return effectiveDate >= startTimestamp && effectiveDate <= endTimestamp;
        });
      }

      // Filtro padrão por transaction_date
      return await database
        .get<Transaction>('transactions')
        .query(
          Q.where('user_id', userId),
          Q.where('transaction_date', Q.gte(startTimestamp)),
          Q.where('transaction_date', Q.lte(endTimestamp)),
          Q.sortBy('transaction_date', Q.desc),
        )
        .fetch();
    } catch (error) {
      console.error('❌ Error getting transactions by period:', error);
      return [];
    }
  },

  /**
   * Cria transferência entre contas com validações
   */
  async createTransfer(transferData: {
    userId: string;
    fromAccountId: string;
    toAccountId: string;
    amount: number;
    description: string;
    transactionDate?: Date;
  }): Promise<Transaction> {
    // Validações
    if (!Validations.isPositiveAmount(transferData.amount)) {
      throw new Error('Valor deve ser positivo');
    }

    if (
      !Validations.areDifferentAccounts(
        transferData.fromAccountId,
        transferData.toAccountId,
      )
    ) {
      throw new Error('As contas de origem e destino devem ser diferentes');
    }

    return await database.write(async () => {
      const fromAccount = await database
        .get<Account>('accounts')
        .find(transferData.fromAccountId);

      if (
        !Validations.hasSufficientBalance(
          fromAccount.currentBalance,
          transferData.amount,
        )
      ) {
        throw new Error('Saldo insuficiente na conta de origem');
      }

      // Criar a transação de transferência
      const transaction = await database
        .get<Transaction>('transactions')
        .create(txn => {
          txn.userId = transferData.userId;
          txn.accountId = transferData.fromAccountId;
          txn.transferToAccountId = transferData.toAccountId;
          txn.type = TransactionType.TRANSFER;
          txn.amount = transferData.amount;
          txn.description = transferData.description;
          txn.transactionDate = (
            transferData.transactionDate || new Date()
          ).getTime();
          txn.syncStatus = 1;
        });

      // Atualizar saldo da conta de origem (diminui)
      await fromAccount.update(() => {
        fromAccount.currentBalance -= transferData.amount;
        fromAccount.syncStatus = 1;
      });

      // Atualizar saldo da conta de destino (aumenta)
      const toAccount = await database
        .get<Account>('accounts')
        .find(transferData.toAccountId);
      await toAccount.update(() => {
        toAccount.currentBalance += transferData.amount;
        toAccount.syncStatus = 1;
      });

      return transaction;
    });
  },

  async getAccountTransactions(
    accountId: string,
    limit?: number,
  ): Promise<Transaction[]> {
    try {
      const query = database
        .get<Transaction>('transactions')
        .query(
          Q.where('account_id', accountId),
          Q.sortBy('transaction_date', Q.desc),
        );

      const results = await query.fetch();

      if (limit) {
        return results.slice(0, limit);
      }

      return results;
    } catch (error) {
      console.error('❌ Error getting account transactions:', error);
      return [];
    }
  },

  /**
   * Atualiza uma transferência existente
   */
  async updateTransfer(
    transactionId: string,
    updates: {
      fromAccountId?: string;
      toAccountId?: string;
      amount?: number;
      description?: string;
    },
  ): Promise<Transaction> {
    // Validações
    if (
      updates.amount !== undefined &&
      !Validations.isPositiveAmount(updates.amount)
    ) {
      throw new Error('Valor deve ser positivo');
    }

    if (
      updates.fromAccountId &&
      updates.toAccountId &&
      !Validations.areDifferentAccounts(
        updates.fromAccountId,
        updates.toAccountId,
      )
    ) {
      throw new Error('As contas de origem e destino devem ser diferentes');
    }

    return await database.write(async () => {
      const transaction = await database
        .get<Transaction>('transactions')
        .find(transactionId);

      // Validar que é uma transferência
      if (transaction.type !== TransactionType.TRANSFER) {
        throw new Error('Esta transação não é uma transferência');
      }

      // Guardar valores antigos
      const oldFromAccountId = transaction.accountId;
      const oldToAccountId = transaction.transferToAccountId!;
      const oldAmount = transaction.amount;

      // Reverter saldos antigos
      const oldFromAccount = await database
        .get<Account>('accounts')
        .find(oldFromAccountId);
      const oldToAccount = await database
        .get<Account>('accounts')
        .find(oldToAccountId);

      await oldFromAccount.update(() => {
        oldFromAccount.currentBalance += oldAmount; // Devolve o dinheiro
        oldFromAccount.syncStatus = 1;
      });

      await oldToAccount.update(() => {
        oldToAccount.currentBalance -= oldAmount; // Remove o dinheiro
        oldToAccount.syncStatus = 1;
      });

      // Atualizar transação
      await transaction.update(() => {
        if (updates.fromAccountId !== undefined) {
          transaction.accountId = updates.fromAccountId;
        }
        if (updates.toAccountId !== undefined) {
          transaction.transferToAccountId = updates.toAccountId;
        }
        if (updates.amount !== undefined) {
          transaction.amount = updates.amount;
        }
        if (updates.description !== undefined) {
          transaction.description = updates.description;
        }
        transaction.syncStatus = 1;
      });

      // Aplicar novos saldos
      const newFromAccountId = updates.fromAccountId || oldFromAccountId;
      const newToAccountId = updates.toAccountId || oldToAccountId;
      const newAmount = updates.amount || oldAmount;

      const newFromAccount = await database
        .get<Account>('accounts')
        .find(newFromAccountId);
      const newToAccount = await database
        .get<Account>('accounts')
        .find(newToAccountId);

      // Validar saldo suficiente na nova conta de origem
      if (
        !Validations.hasSufficientBalance(
          newFromAccount.currentBalance,
          newAmount,
        )
      ) {
        throw new Error('Saldo insuficiente na conta de origem');
      }

      await newFromAccount.update(() => {
        newFromAccount.currentBalance -= newAmount;
        newFromAccount.syncStatus = 1;
      });

      await newToAccount.update(() => {
        newToAccount.currentBalance += newAmount;
        newToAccount.syncStatus = 1;
      });

      return transaction;
    });
  },

  // ============= RELATÓRIOS E ANÁLISES (OTIMIZADO) =============

  async getMonthlyReport(userId: string, year: number, month: number) {
    try {
      // Calcular primeiro e último dia do mês
      const firstDay = new Date(year, month - 1, 1).getTime();
      const lastDay = new Date(year, month, 0, 23, 59, 59).getTime();

      const transactions = await database
        .get<Transaction>('transactions')
        .query(
          Q.where('user_id', userId),
          Q.where('transaction_date', Q.gte(firstDay)),
          Q.where('transaction_date', Q.lte(lastDay)),
        )
        .fetch();

      let totalIncome = 0;
      let totalExpense = 0;
      let transactionsCount = { income: 0, expense: 0 };

      transactions.forEach(txn => {
        // Ignora transferências e transações de cartão de crédito nos relatórios
        // Transações de cartão só impactam quando a fatura é paga
        if (txn.creditCardId) return;

        if (txn.type === TransactionType.INCOME) {
          totalIncome += txn.amount;
          transactionsCount.income++;
        } else if (txn.type === TransactionType.EXPENSE) {
          totalExpense += txn.amount;
          transactionsCount.expense++;
        }
      });

      // ✅ CORRIGIDO: Arredondar para evitar problemas de precisão
      totalIncome = Math.round(totalIncome * 100) / 100;
      totalExpense = Math.round(totalExpense * 100) / 100;
      const balance = Math.round((totalIncome - totalExpense) * 100) / 100;

      return {
        totalIncome,
        totalExpense,
        balance,
        transactionsCount,
        period: { year, month },
      };
    } catch (error) {
      console.error('❌ Error getting monthly report:', error);
      return {
        totalIncome: 0,
        totalExpense: 0,
        balance: 0,
        transactionsCount: { income: 0, expense: 0 },
        period: { year, month },
      };
    }
  },

  async getExpensesByCategory(userId: string, year: number, month: number) {
    try {
      const firstDay = new Date(year, month - 1, 1).getTime();
      const lastDay = new Date(year, month, 0, 23, 59, 59).getTime();

      const expenses = await database
        .get<Transaction>('transactions')
        .query(
          Q.where('user_id', userId),
          Q.where('type', TransactionType.EXPENSE),
          Q.where('transaction_date', Q.gte(firstDay)),
          Q.where('transaction_date', Q.lte(lastDay)),
        )
        .fetch();

      const categories = await this.getUserCategories(
        userId,
        CategoryType.EXPENSE,
      );
      const categoryMap = new Map(categories.map(c => [c.id, c]));

      // Agrupar por categoria (INCLUINDO cartões de crédito)
      const grouped: {
        [key: string]: { total: number; fromAccount: number; fromCard: number };
      } = {};
      let withoutCategory = { total: 0, fromAccount: 0, fromCard: 0 };
      let billPayments = { total: 0, fromAccount: 0, fromCard: 0 };

      expenses.forEach(txn => {
        const amount = txn.amount;
        const isCard = !!txn.creditCardId;

        const description = txn.description.toLowerCase();
        const isBillPayment =
          (description.includes('pagamento') &&
            description.includes('fatura')) ||
          (description.includes('pgto') && description.includes('fatura'));

        if (isBillPayment) {
          billPayments.total += amount;
          if (isCard) {
            billPayments.fromCard += amount;
          } else {
            billPayments.fromAccount += amount;
          }
        } else if (txn.categoryId) {
          if (!grouped[txn.categoryId]) {
            grouped[txn.categoryId] = { total: 0, fromAccount: 0, fromCard: 0 };
          }
          grouped[txn.categoryId].total += amount;
          if (isCard) {
            grouped[txn.categoryId].fromCard += amount;
          } else {
            grouped[txn.categoryId].fromAccount += amount;
          }
        } else {
          withoutCategory.total += amount;
          if (isCard) {
            withoutCategory.fromCard += amount;
          } else {
            withoutCategory.fromAccount += amount;
          }
        }
      });

      // ✅ NOVO: Agrupar por categoria pai
      const parentGroups: { [key: string]: any } = {};
      const standaloneCategories: any[] = [];

      Object.entries(grouped).forEach(([categoryId, amounts]) => {
        const category = categoryMap.get(categoryId);
        if (!category) return;

        const categoryData = {
          categoryId,
          categoryName: category.name,
          categoryIcon: category.icon,
          categoryColor: category.color,
          amount: Math.round(amounts.total * 100) / 100,
          fromAccount: Math.round(amounts.fromAccount * 100) / 100,
          fromCard: Math.round(amounts.fromCard * 100) / 100,
          percentage: 0,
        };

        // Se tem categoria pai, agrupar
        if (category.parentCategoryId) {
          const parentId = category.parentCategoryId;
          const parent = categoryMap.get(parentId);

          if (parent) {
            if (!parentGroups[parentId]) {
              // Inicializar grupo da categoria pai
              const parentAmount = grouped[parentId];
              
              parentGroups[parentId] = {
                categoryId: parentId,
                categoryName: parent.name,
                categoryIcon: parent.icon,
                categoryColor: parent.color,
                amount: 0, // Começar do zero
                fromAccount: 0,
                fromCard: 0,
                percentage: 0,
                subcategories: [],
                hasSubcategories: true,
              };
              
              // Se a categoria pai tem gastos diretos, adicionar como subcategoria
              if (parentAmount) {
                parentGroups[parentId].subcategories.push({
                  categoryId: `${parentId}_direct`,
                  categoryName: `${parent.name} (direto)`,
                  categoryIcon: parent.icon,
                  categoryColor: parent.color,
                  amount: Math.round(parentAmount.total * 100) / 100,
                  fromAccount: Math.round(parentAmount.fromAccount * 100) / 100,
                  fromCard: Math.round(parentAmount.fromCard * 100) / 100,
                  percentage: 0,
                });
                
                // Somar ao total do pai
                parentGroups[parentId].amount += Math.round(parentAmount.total * 100) / 100;
                parentGroups[parentId].fromAccount += Math.round(parentAmount.fromAccount * 100) / 100;
                parentGroups[parentId].fromCard += Math.round(parentAmount.fromCard * 100) / 100;
              }
            }

            // Adicionar subcategoria ao grupo
            parentGroups[parentId].subcategories.push(categoryData);

            // Somar valores da subcategoria ao total do pai
            parentGroups[parentId].amount += categoryData.amount;
            parentGroups[parentId].fromAccount += categoryData.fromAccount;
            parentGroups[parentId].fromCard += categoryData.fromCard;
          } else {
            // Categoria pai não encontrada, tratar como standalone
            standaloneCategories.push(categoryData);
          }
        } else {
          // Categoria sem pai
          // Verificar se já foi adicionada como grupo (tem subcategorias)
          if (!parentGroups[categoryId]) {
            standaloneCategories.push(categoryData);
          }
        }
      });

      // Converter grupos para array
      // Filtrar standaloneCategories para remover as que já estão em parentGroups
      const filteredStandalone = standaloneCategories.filter(
        cat => !parentGroups[cat.categoryId]
      );
      const result = [...Object.values(parentGroups), ...filteredStandalone];

      // Adicionar "Pagto Fatura Cartão" se houver
      if (billPayments.total > 0) {
        result.push({
          categoryId: 'bill_payment',
          categoryName: 'Pagto Fatura Cartão',
          categoryIcon: '💳',
          categoryColor: '#9C27B0',
          amount: Math.round(billPayments.total * 100) / 100,
          fromAccount: Math.round(billPayments.fromAccount * 100) / 100,
          fromCard: Math.round(billPayments.fromCard * 100) / 100,
          percentage: 0,
          hasSubcategories: false,
        });
      }

      // Adicionar "Sem categoria" se houver
      if (withoutCategory.total > 0) {
        result.push({
          categoryId: 'none',
          categoryName: 'Sem Categoria',
          categoryIcon: '📦',
          categoryColor: '#9E9E9E',
          amount: Math.round(withoutCategory.total * 100) / 100,
          fromAccount: Math.round(withoutCategory.fromAccount * 100) / 100,
          fromCard: Math.round(withoutCategory.fromCard * 100) / 100,
          percentage: 0,
          hasSubcategories: false,
        });
      }

      // Calcular percentuais
      const total = result.reduce((sum, item) => sum + item.amount, 0);
      result.forEach(item => {
        item.percentage = total > 0 ? (item.amount / total) * 100 : 0;
        // Calcular percentual das subcategorias também
        if (item.subcategories) {
          item.subcategories.forEach((sub: any) => {
            sub.percentage = total > 0 ? (sub.amount / total) * 100 : 0;
          });
        }
      });

      // Ordenar por valor decrescente
      result.sort((a, b) => b.amount - a.amount);

      return result;
    } catch (error) {
      console.error('❌ Error getting expenses by category:', error);
      return [];
    }
  },

  /**
   * Retorna resumo de despesas separado por tipo de pagamento (conta vs cartão)
   */
  async getExpensesByPaymentType(
    userId: string,
    year: number,
    month: number,
  ): Promise<{
    fromAccount: number;
    fromCard: number;
    total: number;
  }> {
    try {
      const firstDay = new Date(year, month - 1, 1).getTime();
      const lastDay = new Date(year, month, 0, 23, 59, 59).getTime();

      const expenses = await database
        .get<Transaction>('transactions')
        .query(
          Q.where('user_id', userId),
          Q.where('type', TransactionType.EXPENSE),
          Q.where('transaction_date', Q.gte(firstDay)),
          Q.where('transaction_date', Q.lte(lastDay)),
        )
        .fetch();

      let fromAccount = 0;
      let fromCard = 0;

      expenses.forEach(txn => {
        if (txn.creditCardId) {
          fromCard += txn.amount;
        } else {
          fromAccount += txn.amount;
        }
      });

      // ✅ CORRIGIDO: Arredondar valores
      return {
        fromAccount: Math.round(fromAccount * 100) / 100,
        fromCard: Math.round(fromCard * 100) / 100,
        total: Math.round((fromAccount + fromCard) * 100) / 100,
      };
    } catch (error) {
      console.error('❌ Error getting expenses by payment type:', error);
      return { fromAccount: 0, fromCard: 0, total: 0 };
    }
  },

  async getTopExpenses(userId: string, limit: number = 5) {
    try {
      // Buscar todas as despesas ordenadas por valor
      const allExpenses = await database
        .get<Transaction>('transactions')
        .query(
          Q.where('user_id', userId),
          Q.where('type', TransactionType.EXPENSE),
          Q.sortBy('amount', Q.desc),
        )
        .fetch();

      // Filtrar transações de cartão de crédito e pegar o top N
      return allExpenses.filter(txn => !txn.creditCardId).slice(0, limit);
    } catch (error) {
      console.error('❌ Error getting top expenses:', error);
      return [];
    }
  },

  /**
   * Relatório de múltiplos meses (OTIMIZADO com Promise.all)
   */
  async getLastMonthsReport(userId: string, monthsCount: number = 6) {
    try {
      const today = new Date();

      // Gerar array de promessas
      const promises = [];
      for (let i = monthsCount - 1; i >= 0; i--) {
        const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const year = date.getFullYear();
        const month = date.getMonth() + 1;

        promises.push(
          this.getMonthlyReport(userId, year, month).then(report => ({
            month: month,
            year: year,
            monthName: date
              .toLocaleDateString('pt-BR', { month: 'short' })
              .replace('.', ''),
            totalIncome: Math.round(report.totalIncome * 100) / 100, // ✅ Arredondar
            totalExpense: Math.round(report.totalExpense * 100) / 100, // ✅ Arredondar
            balance: Math.round(report.balance * 100) / 100, // ✅ Arredondar
          })),
        );
      }

      // Executar todas em paralelo
      return await Promise.all(promises);
    } catch (error) {
      console.error('❌ Error getting last months report:', error);
      return [];
    }
  },

  /**
   * Evolução do saldo (OTIMIZADO com Promise.all)
   */
  async getBalanceEvolution(userId: string, monthsCount: number = 6) {
    try {
      const reports = await this.getLastMonthsReport(userId, monthsCount);

      let accumulatedBalance = 0;
      return reports.map(report => {
        accumulatedBalance += report.balance;
        return {
          month: report.month,
          year: report.year,
          monthName: report.monthName,
          balance: Math.round(accumulatedBalance * 100) / 100, // ✅ Arredondar
        };
      });
    } catch (error) {
      console.error('❌ Error getting balance evolution:', error);
      return [];
    }
  },

  // ============= METAS =============

  async getUserGoals(
    userId: string,
    activeOnly: boolean = false,
  ): Promise<Goal[]> {
    try {
      const conditions = [Q.where('user_id', userId)];

      if (activeOnly) {
        conditions.push(Q.where('is_active', true));
      }

      return await database
        .get<Goal>('goals')
        .query(...conditions, Q.sortBy('end_date', Q.asc))
        .fetch();
    } catch (error) {
      console.error('❌ Error getting goals:', error);
      return [];
    }
  },

  async createGoal(goalData: {
    userId: string;
    name: string;
    description?: string;
    type: number;
    targetAmount: number;
    alertThreshold?: number;
    categoryId?: string;
    startDate: Date;
    endDate: Date;
    color?: string;
    icon?: string;
  }): Promise<Goal> {
    // Validações
    if (!Validations.isPositiveAmount(goalData.targetAmount)) {
      throw new Error('Valor da meta deve ser positivo');
    }

    if (!Validations.isValidPeriod(goalData.startDate, goalData.endDate)) {
      throw new Error('Data final deve ser posterior à data inicial');
    }

    const newGoal = await database.write(async () => {
      return await database.get<Goal>('goals').create(goal => {
        goal.userId = goalData.userId;
        goal.name = goalData.name;
        goal.description = goalData.description || '';
        goal.type = goalData.type;
        goal.targetAmount = goalData.targetAmount;
        goal.currentAmount = 0;
        goal.alertThreshold = goalData.alertThreshold;
        goal.categoryId = goalData.categoryId;
        goal.startDate = goalData.startDate.getTime();
        goal.endDate = goalData.endDate.getTime();
        goal.color = goalData.color || '#4CAF50';
        goal.icon = goalData.icon || '🎯';
        goal.isActive = true;
        goal.isCompleted = false;
        goal.syncStatus = 1;
      });
    });

    // Agendar notificação da meta
    try {
      const prefs = await PreferencesService.getNotificationPreferences();
      
      if (prefs.goalNotifications) {
        console.log(`🔔 Agendando notificação para meta "${goalData.name}"`);
        
        NotificationService.scheduleGoalDeadline(
          Number(newGoal.id),
          goalData.name,
          goalData.endDate,
        );
        
        console.log(`✅ Notificação agendada para ${goalData.endDate.toLocaleDateString()}`);
      } else {
        console.log('🔕 Notificações de metas desativadas pelo usuário');
      }
    } catch (error) {
      console.error('❌ Erro ao agendar notificação da meta:', error);
    }

    return newGoal;
  },

  async updateGoalProgress(goalId: string): Promise<void> {
    try {
      const goal = await database.get<Goal>('goals').find(goalId);

      let currentAmount = 0;
      const now = Date.now();

      // Buscar transações no período da meta
      const transactions = await database
        .get<Transaction>('transactions')
        .query(
          Q.where('user_id', goal.userId),
          Q.where('transaction_date', Q.gte(goal.startDate)),
          Q.where('transaction_date', Q.lte(Math.min(goal.endDate, now))),
        )
        .fetch();

      if (goal.type === GoalType.SAVINGS) {
        // Para metas de economia: receitas - despesas
        let income = 0;
        let expense = 0;

        transactions.forEach(txn => {
          // Ignora transações de cartão de crédito
          if (txn.creditCardId) return;

          if (txn.type === TransactionType.INCOME) {
            income += txn.amount;
          } else if (txn.type === TransactionType.EXPENSE) {
            expense += txn.amount;
          }
        });

        currentAmount = income - expense;
      } else if (goal.type === GoalType.CATEGORY_LIMIT) {
        // Para limites de categoria: somar despesas da categoria (INCLUINDO cartões)
        currentAmount = transactions
          .filter(
            txn =>
              txn.type === TransactionType.EXPENSE &&
              txn.categoryId === goal.categoryId,
          )
          .reduce((sum, txn) => sum + txn.amount, 0);
      }

      // Atualizar meta
      await database.write(async () => {
        await goal.update(() => {
          goal.currentAmount = currentAmount;

          // Marcar como completa se atingiu o objetivo
          if (
            goal.type === GoalType.SAVINGS &&
            currentAmount >= goal.targetAmount
          ) {
            goal.isCompleted = true;
          }

          goal.syncStatus = 1;
        });
      });
    } catch (error) {
      console.error('❌ Error updating goal progress:', error);
    }
  },

  /**
   * Atualiza progresso de todas as metas (OTIMIZADO com Promise.all)
   */
  async updateAllGoalsProgress(userId: string): Promise<void> {
    try {
      const goals = await this.getUserGoals(userId, true);

      // Executar atualizações em paralelo
      await Promise.all(goals.map(goal => this.updateGoalProgress(goal.id)));
    } catch (error) {
      console.error('❌ Error updating all goals:', error);
    }
  },

  async updateGoal(
    goalId: string,
    updates: {
      name?: string;
      description?: string;
      targetAmount?: number;
      alertThreshold?: number;
      categoryId?: string;
      endDate?: Date;
      color?: string;
      icon?: string;
    },
  ): Promise<Goal> {
    if (
      updates.targetAmount !== undefined &&
      !Validations.isPositiveAmount(updates.targetAmount)
    ) {
      throw new Error('Valor da meta deve ser positivo');
    }

    return await database.write(async () => {
      const goal = await database.get<Goal>('goals').find(goalId);
      await goal.update(() => {
        if (updates.name !== undefined) goal.name = updates.name;
        if (updates.description !== undefined)
          goal.description = updates.description;
        if (updates.targetAmount !== undefined)
          goal.targetAmount = updates.targetAmount;
        if (updates.alertThreshold !== undefined)
          goal.alertThreshold = updates.alertThreshold;
        if (updates.categoryId !== undefined)
          goal.categoryId = updates.categoryId;
        if (updates.endDate !== undefined)
          goal.endDate = updates.endDate.getTime();
        if (updates.color !== undefined) goal.color = updates.color;
        if (updates.icon !== undefined) goal.icon = updates.icon;
        goal.syncStatus = 1;
      });
      return goal;
    });
  },

  async deleteGoal(goalId: string): Promise<void> {
    await database.write(async () => {
      const goal = await database.get<Goal>('goals').find(goalId);
      await goal.update(() => {
        goal.isActive = false;
        goal.syncStatus = 1;
      });
    });
  },

  // ============= RECORRÊNCIAS =============

  /**
   * Cria regra de recorrência
   */
  async createRecurringRule(ruleData: {
    userId: string;
    accountId: string;
    categoryId?: string;
    creditCardId?: string;
    isCardRecurrence?: boolean;
    name: string;
    description?: string;
    amount: number;
    type: number;
    frequency: number;
    intervalValue?: number;
    dayOfMonth?: number;
    dayOfWeek?: number;
    startDate: Date;
    endDate?: Date;
    maxOccurrences?: number;
    requireConfirmation?: boolean; // NOVO
  }): Promise<RecurringRule> {
    // Validações
    if (!Validations.isPositiveAmount(ruleData.amount)) {
      throw new Error('Valor deve ser positivo');
    }

    if (!Validations.isValidDate(ruleData.startDate)) {
      throw new Error('Data inicial inválida');
    }

    if (
      ruleData.endDate &&
      !Validations.isValidPeriod(ruleData.startDate, ruleData.endDate)
    ) {
      throw new Error('Data final deve ser posterior à data inicial');
    }

    return await database.write(async () => {
      return await database
        .get<RecurringRule>('recurrence_rules')
        .create(rule => {
          rule.userId = ruleData.userId;
          rule.accountId = ruleData.accountId;
          rule.categoryId = ruleData.categoryId || '';
          rule.creditCardId = ruleData.creditCardId;
          rule.isCardRecurrence = ruleData.isCardRecurrence || false;
          rule.name = ruleData.name;
          rule.description = ruleData.description || '';
          rule.amount = ruleData.amount;
          rule.type = ruleData.type;
          rule.frequency = ruleData.frequency;
          rule.intervalValue = ruleData.intervalValue || 1;
          rule.dayOfMonth = ruleData.dayOfMonth;
          rule.dayOfWeek = ruleData.dayOfWeek;
          rule.startDate = ruleData.startDate.getTime();
          rule.endDate = ruleData.endDate
            ? ruleData.endDate.getTime()
            : undefined;
          rule.maxOccurrences = ruleData.maxOccurrences;
          rule.nextOccurrenceDate = ruleData.startDate.getTime();
          rule.lastExecution = undefined;
          rule.requireConfirmation = ruleData.requireConfirmation || false; // NOVO
          rule.isActive = true;
          rule.syncStatus = 1;
        });
    });
  },

  /**
   * Lista regras de recorrência do usuário
   */
  async getUserRecurringRules(
    userId: string,
    activeOnly: boolean = true,
  ): Promise<RecurringRule[]> {
    try {
      const conditions = [Q.where('user_id', userId)];

      if (activeOnly) {
        conditions.push(Q.where('is_active', true));
      }

      return await database
        .get<RecurringRule>('recurrence_rules')
        .query(...conditions, Q.sortBy('next_occurrence_date', Q.asc))
        .fetch();
    } catch (error) {
      console.error('❌ Error getting recurring rules:', error);
      return [];
    }
  },

  /**
   * Busca regras que precisam de confirmação
   */
  async getPendingConfirmationRules(userId: string): Promise<RecurringRule[]> {
    try {
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      const todayTimestamp = today.getTime();

      return await database
        .get<RecurringRule>('recurrence_rules')
        .query(
          Q.where('user_id', userId),
          Q.where('is_active', true),
          Q.where('require_confirmation', true),
          Q.where('next_occurrence_date', Q.lte(todayTimestamp)),
        )
        .fetch();
    } catch (error) {
      console.error('❌ Error getting pending confirmation rules:', error);
      return [];
    }
  },

  /**
   * Confirma e processa regra de recorrência com valor ajustado
   */
  async confirmAndProcessRule(
    ruleId: string,
    confirmedAmount: number,
  ): Promise<Transaction | null> {
    try {
      const rule = await database
        .get<RecurringRule>('recurrence_rules')
        .find(ruleId);

      // Validar se a regra ainda é válida
      if (!rule.isActive) {
        console.log('⏭️ Regra desativada, pulando...');
        return null;
      }

      const now = Date.now();

      // Verificar se já passou da data final
      if (rule.endDate && now > rule.endDate) {
        console.log('⏭️ Regra expirada, desativando...');
        await this.deleteRecurringRule(ruleId);
        return null;
      }

      // Verificar número máximo de ocorrências
      if (rule.maxOccurrences && rule.maxOccurrences > 0) {
        const transactions = await database
          .get<Transaction>('transactions')
          .query(Q.where('recurrence_rule_id', ruleId))
          .fetchCount();

        if (transactions >= rule.maxOccurrences) {
          console.log('⏭️ Limite de ocorrências atingido, desativando...');
          await this.deleteRecurringRule(ruleId);
          return null;
        }
      }

      // Criar transação com valor confirmado
      let transaction: Transaction;

      if (rule.isCardRecurrence && rule.creditCardId) {
        // Recorrência de cartão - usa createCreditCardTransaction
        console.log(`💳 Criando transação recorrente em cartão: ${rule.name}`);
        transaction = await this.createCreditCardTransaction({
          userId: rule.userId,
          creditCardId: rule.creditCardId,
          categoryId: rule.categoryId,
          amount: confirmedAmount,
          description: `${rule.name} (Recorrente)`,
          transactionDate: new Date(rule.nextOccurrenceDate),
        });
      } else {
        // Recorrência de conta - usa createTransaction normal
        console.log(`🏦 Criando transação recorrente em conta: ${rule.name}`);
        transaction = await this.createTransaction({
          userId: rule.userId,
          accountId: rule.accountId,
          categoryId: rule.categoryId,
          type: rule.type,
          amount: confirmedAmount,
          description: `${rule.name} (Recorrente)`,
          transactionDate: new Date(rule.nextOccurrenceDate),
          recurrenceRuleId: ruleId,
        });
      }

      // Atualizar próxima ocorrência
      await database.write(async () => {
        await rule.update(() => {
          const nextDate = this.calculateNextOccurrence(
            new Date(rule.nextOccurrenceDate),
            rule.frequency,
            rule.intervalValue,
          );
          rule.nextOccurrenceDate = nextDate.getTime();
          rule.lastExecution = now;
          rule.syncStatus = 1;
        });
      });

      console.log(`✅ Transação recorrente confirmada e criada: ${rule.name}`);

      // Verificar se atingiu o limite de ocorrências e finalizar
      if (rule.maxOccurrences && rule.maxOccurrences > 0) {
        const totalTransactions = await database
          .get<Transaction>('transactions')
          .query(Q.where('recurrence_rule_id', ruleId))
          .fetchCount();

        if (totalTransactions >= rule.maxOccurrences) {
          console.log(`✅ Recorrência "${rule.name}" finalizada: ${totalTransactions}/${rule.maxOccurrences} ocorrências`);
          await this.deleteRecurringRule(ruleId);
        }
      }

      return transaction;
    } catch (error) {
      console.error('❌ Error confirming and processing rule:', error);
      return null;
    }
  },

  /**
   * Busca regras ativas que devem ser processadas hoje
   */
  async getActiveRecurringRules(userId: string): Promise<RecurringRule[]> {
    try {
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      const todayTimestamp = today.getTime();

      return await database
        .get<RecurringRule>('recurrence_rules')
        .query(
          Q.where('user_id', userId),
          Q.where('is_active', true),
          Q.where('next_occurrence_date', Q.lte(todayTimestamp)),
        )
        .fetch();
    } catch (error) {
      console.error('❌ Error getting active recurring rules:', error);
      return [];
    }
  },

  /**
   * Atualiza regra de recorrência
   */
  async updateRecurringRule(
    ruleId: string,
    updates: {
      name?: string;
      description?: string;
      amount?: number;
      accountId?: string;
      categoryId?: string;
      creditCardId?: string;
      isCardRecurrence?: boolean;
      endDate?: Date;
      maxOccurrences?: number;
      requireConfirmation?: boolean;
      isActive?: boolean;
    },
  ): Promise<RecurringRule> {
    if (
      updates.amount !== undefined &&
      !Validations.isPositiveAmount(updates.amount)
    ) {
      throw new Error('Valor deve ser positivo');
    }

    return await database.write(async () => {
      const rule = await database
        .get<RecurringRule>('recurrence_rules')
        .find(ruleId);
      await rule.update(() => {
        if (updates.name !== undefined) rule.name = updates.name;
        if (updates.description !== undefined)
          rule.description = updates.description;
        if (updates.amount !== undefined) rule.amount = updates.amount;
        if (updates.accountId !== undefined) rule.accountId = updates.accountId;
        if (updates.categoryId !== undefined)
          rule.categoryId = updates.categoryId;
        if (updates.creditCardId !== undefined)
          rule.creditCardId = updates.creditCardId;
        if (updates.isCardRecurrence !== undefined)
          rule.isCardRecurrence = updates.isCardRecurrence;
        if (updates.endDate !== undefined)
          rule.endDate = updates.endDate.getTime();
        if (updates.maxOccurrences !== undefined)
          rule.maxOccurrences = updates.maxOccurrences;
        if (updates.requireConfirmation !== undefined)
          rule.requireConfirmation = updates.requireConfirmation;
        if (updates.isActive !== undefined) rule.isActive = updates.isActive;
        rule.syncStatus = 1;
      });
      return rule;
    });
  },

  /**
   * Desativa regra de recorrência (soft delete)
   */
  async deleteRecurringRule(ruleId: string): Promise<void> {
    await database.write(async () => {
      const rule = await database
        .get<RecurringRule>('recurrence_rules')
        .find(ruleId);
      await rule.update(() => {
        rule.isActive = false;
        rule.syncStatus = 1;
      });
    });
  },

  /**
   * Calcula a data da última ocorrência de uma recorrência com limite
   * @param startDate - Data de início
   * @param frequency - Frequência (1=daily, 2=weekly, 3=monthly, 4=yearly)
   * @param intervalValue - Intervalo entre ocorrências
   * @param maxOccurrences - Número máximo de ocorrências
   * @returns Data da última ocorrência
   */
  calculateLastOccurrenceDate(
    startDate: Date,
    frequency: number,
    intervalValue: number,
    maxOccurrences: number,
  ): Date {
    let lastDate = new Date(startDate);

    // Aplicar (maxOccurrences - 1) vezes o cálculo de próxima ocorrência
    for (let i = 1; i < maxOccurrences; i++) {
      lastDate = this.calculateNextOccurrence(lastDate, frequency, intervalValue);
    }

    return lastDate;
  },

  /**
   * Conta quantas transações já foram geradas para uma recorrência
   */
  async getRecurrenceTransactionCount(ruleId: string): Promise<number> {
    try {
      return await database
        .get<Transaction>('transactions')
        .query(Q.where('recurrence_rule_id', ruleId))
        .fetchCount();
    } catch (error) {
      console.error('❌ Error counting recurrence transactions:', error);
      return 0;
    }
  },

  /**
   * Calcula próxima data de ocorrência baseado na frequência
   */
  calculateNextOccurrence(
    currentDate: Date,
    frequency: number,
    intervalValue: number = 1,
  ): Date {
    const next = new Date(currentDate);

    switch (frequency) {
      case 1: // DAILY
        next.setDate(next.getDate() + intervalValue);
        break;
      case 2: // WEEKLY
        next.setDate(next.getDate() + 7 * intervalValue);
        break;
      case 3: // MONTHLY
        next.setMonth(next.getMonth() + intervalValue);
        break;
      case 4: // YEARLY
        next.setFullYear(next.getFullYear() + intervalValue);
        break;
    }

    return next;
  },

  /**
   * Processa regra de recorrência e cria transação
   */
  async processRecurringRule(ruleId: string): Promise<Transaction | null> {
    try {
      const rule = await database
        .get<RecurringRule>('recurrence_rules')
        .find(ruleId);

      // Validar se a regra ainda é válida
      if (!rule.isActive) {
        console.log('⏭️ Regra desativada, pulando...');
        return null;
      }

      // NOVO: Se requer confirmação, não processa automaticamente
      if (rule.requireConfirmation) {
        console.log(
          `⏳ Regra "${rule.name}" aguardando confirmação do usuário`,
        );
        return null;
      }

      // CORREÇÃO: Verificar se a regra ainda precisa ser processada (evita duplicação por race condition)
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      if (rule.nextOccurrenceDate > today.getTime()) {
        console.log(`⏭️ Regra "${rule.name}" já foi processada (próxima: ${new Date(rule.nextOccurrenceDate).toLocaleDateString('pt-BR')}), pulando...`);
        return null;
      }

      const now = Date.now();

      // Verificar se já passou da data final
      if (rule.endDate && now > rule.endDate) {
        console.log('⏭️ Regra expirada, desativando...');
        await this.deleteRecurringRule(ruleId);
        return null;
      }

      // Verificar número máximo de ocorrências
      if (rule.maxOccurrences && rule.maxOccurrences > 0) {
        const transactions = await database
          .get<Transaction>('transactions')
          .query(Q.where('recurrence_rule_id', ruleId))
          .fetchCount();

        if (transactions >= rule.maxOccurrences) {
          console.log('⏭️ Limite de ocorrências atingido, desativando...');
          await this.deleteRecurringRule(ruleId);
          return null;
        }
      }

      // Criar transação
      let transaction: Transaction;

      if (rule.isCardRecurrence && rule.creditCardId) {
        // Recorrência de cartão - usa createCreditCardTransaction
        console.log(`💳 Processando recorrência em cartão: ${rule.name}`);
        transaction = await this.createCreditCardTransaction({
          userId: rule.userId,
          creditCardId: rule.creditCardId,
          categoryId: rule.categoryId,
          amount: rule.amount,
          description: `${rule.name} (Recorrente)`,
          transactionDate: new Date(rule.nextOccurrenceDate),
        });
      } else {
        // Recorrência de conta - usa createTransaction normal
        console.log(`🏦 Processando recorrência em conta: ${rule.name}`);
        transaction = await this.createTransaction({
          userId: rule.userId,
          accountId: rule.accountId,
          categoryId: rule.categoryId,
          type: rule.type,
          amount: rule.amount,
          description: `${rule.name} (Recorrente)`,
          transactionDate: new Date(rule.nextOccurrenceDate),
          recurrenceRuleId: ruleId,
        });
      }

      // Atualizar próxima ocorrência
      await database.write(async () => {
        await rule.update(() => {
          const nextDate = this.calculateNextOccurrence(
            new Date(rule.nextOccurrenceDate),
            rule.frequency,
            rule.intervalValue,
          );
          rule.nextOccurrenceDate = nextDate.getTime();
          rule.lastExecution = now;
          rule.syncStatus = 1;
        });
      });

      console.log(`✅ Transação recorrente criada: ${rule.name}`);

      // Verificar se atingiu o limite de ocorrências e finalizar
      if (rule.maxOccurrences && rule.maxOccurrences > 0) {
        const totalTransactions = await database
          .get<Transaction>('transactions')
          .query(Q.where('recurrence_rule_id', ruleId))
          .fetchCount();

        if (totalTransactions >= rule.maxOccurrences) {
          console.log(`✅ Recorrência "${rule.name}" finalizada: ${totalTransactions}/${rule.maxOccurrences} ocorrências`);
          await this.deleteRecurringRule(ruleId);
        }
      }

      return transaction;
    } catch (error) {
      console.error('❌ Error processing recurring rule:', error);
      return null;
    }
  },

  /**
   * Processa recorrência antecipadamente com data e valor customizados
   */
  async processRecurrenceEarly(
    ruleId: string,
    customDate: number,
    customAmount: number,
  ): Promise<Transaction | null> {
    try {
      const rule = await database
        .get<RecurringRule>('recurrence_rules')
        .find(ruleId);

      if (!rule.isActive) {
        console.log('⏭️ Regra desativada, pulando...');
        return null;
      }

      let transaction: Transaction;

      if (rule.isCardRecurrence && rule.creditCardId) {
        // Recorrência de cartão - usa createCreditCardTransaction
        console.log(
          `💳 Processando recorrência antecipada em cartão: ${rule.name}`,
        );
        transaction = await this.createCreditCardTransaction({
          userId: rule.userId,
          creditCardId: rule.creditCardId,
          categoryId: rule.categoryId,
          amount: customAmount,
          description: `${rule.name} (Antecipado)`,
          transactionDate: new Date(customDate),
        });
      } else {
        // Recorrência de conta - usa createTransaction normal
        console.log(
          `🏦 Processando recorrência antecipada em conta: ${rule.name}`,
        );
        transaction = await this.createTransaction({
          userId: rule.userId,
          accountId: rule.accountId,
          categoryId: rule.categoryId,
          type: rule.type,
          amount: customAmount,
          description: `${rule.name} (Antecipado)`,
          transactionDate: new Date(customDate),
          recurrenceRuleId: ruleId,
        });
      }

      await database.write(async () => {
        await rule.update(() => {
          const nextDate = this.calculateNextOccurrence(
            new Date(rule.nextOccurrenceDate),
            rule.frequency,
            rule.intervalValue,
          );
          rule.nextOccurrenceDate = nextDate.getTime();
          rule.lastExecution = Date.now();
          rule.syncStatus = 1;
        });
      });

      console.log(`✅ Transação recorrente antecipada: ${rule.name}`);

      // Verificar se atingiu o limite de ocorrências e finalizar
      if (rule.maxOccurrences && rule.maxOccurrences > 0) {
        const totalTransactions = await database
          .get<Transaction>('transactions')
          .query(Q.where('recurrence_rule_id', rule.id))
          .fetchCount();

        if (totalTransactions >= rule.maxOccurrences) {
          console.log(`✅ Recorrência "${rule.name}" finalizada: ${totalTransactions}/${rule.maxOccurrences} ocorrências`);
          await this.deleteRecurringRule(rule.id);
        }
      }

      return transaction;
    } catch (error) {
      console.error('❌ Error processing early recurrence:', error);
      return null;
    }
  },

  /**
   * Processa todas as regras de recorrência pendentes
   */
  async processAllRecurringRules(userId: string): Promise<Transaction[]> {
    try {
      const rules = await this.getActiveRecurringRules(userId);
      console.log(`🔄 Processando ${rules.length} regras de recorrência...`);

      const transactions: Transaction[] = [];

      for (const rule of rules) {
        const transaction = await this.processRecurringRule(rule.id);
        if (transaction) {
          transactions.push(transaction);
        }
      }

      console.log(`✅ ${transactions.length} transações recorrentes criadas`);
      return transactions;
    } catch (error) {
      console.error('❌ Error processing all recurring rules:', error);
      return [];
    }
  },

  // ============= CARTÕES DE CRÉDITO =============

  /**
   * Processa faturas de cartão - fecha automaticamente e marca vencidas
   * @param userId - ID do usuário
   * @returns Número de faturas processadas
   */
  async processCreditCardBills(userId: string): Promise<number> {
    try {
      // Normalizar data atual para meia-noite (00:00:00)
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayTimestamp = today.getTime();

      console.log('💳 Processando faturas de cartão...');

      // Buscar todas as faturas abertas ou fechadas (não pagas e não vencidas)
      const billsToProcess = await database
        .get<CreditCardBill>('credit_card_bills')
        .query(
          Q.where('user_id', userId),
          Q.or(
            Q.where('status', 1), // Abertas
            Q.where('status', 2), // Fechadas (mas não pagas)
          ),
        )
        .fetch();

      console.log(
        `📊 Encontradas ${billsToProcess.length} faturas para processar`,
      );

      let processedCount = 0;

      for (const bill of billsToProcess) {
        let needsUpdate = false;
        let newStatus = bill.status;

        // Normalizar dueDate para meia-noite também
        const dueDate = new Date(bill.dueDate);
        dueDate.setHours(0, 0, 0, 0);
        const dueDateTimestamp = dueDate.getTime();

        // Normalizar closingDate para meia-noite
        const closingDate = new Date(bill.closingDate);
        closingDate.setHours(0, 0, 0, 0);
        const closingDateTimestamp = closingDate.getTime();

        await database.write(async () => {
          await bill.update(() => {
            // ✅ CORRIGIDO: Só vence APÓS a data (dia seguinte)
            if (todayTimestamp > dueDateTimestamp && bill.status !== 4) {
              newStatus = 4; // Vencida
              needsUpdate = true;
              console.log(
                `🔴 Fatura ${bill.monthYearLabel} marcada como VENCIDA`,
              );
            }
            // Se passou do fechamento mas não do vencimento -> FECHADA
            else if (
              todayTimestamp > closingDateTimestamp &&
              bill.status === 1
            ) {
              newStatus = 2; // Fechada
              needsUpdate = true;
              console.log(
                `🟡 Fatura ${bill.monthYearLabel} marcada como FECHADA`,
              );
            }

            if (needsUpdate) {
              bill.status = newStatus;
              bill.syncStatus = 1;
              processedCount++;
            }
          });
        });
      }

      if (processedCount > 0) {
        console.log(`✅ ${processedCount} faturas processadas com sucesso`);
      } else {
        console.log('✅ Nenhuma fatura pendente de processamento');
      }

      return processedCount;
    } catch (error) {
      console.error('❌ Erro ao processar faturas de cartão:', error);
      return 0;
    }
  },

  /**
   * Divide uma compra em parcelas no cartão de crédito
   * @param purchaseData - Dados da compra
   * @param numberOfInstallments - Número de parcelas (ex: 12)
   * @returns Array com todas as transações criadas
   */
  async createInstallmentPurchase(purchaseData: {
    userId: string;
    creditCardId: string;
    categoryId?: string;
    totalAmount: number;
    description: string;
    numberOfInstallments: number;
    firstInstallmentDate?: Date;
  }): Promise<Transaction[]> {
    console.log('💳 Iniciando compra parcelada:', {
      total: purchaseData.totalAmount,
      parcelas: purchaseData.numberOfInstallments,
    });

    // Validações
    if (!Validations.isPositiveAmount(purchaseData.totalAmount)) {
      throw new Error('Valor total deve ser positivo');
    }

    if (purchaseData.numberOfInstallments < 2) {
      throw new Error('Número de parcelas deve ser maior que 1');
    }

    if (purchaseData.numberOfInstallments > 48) {
      throw new Error('Número máximo de parcelas é 48');
    }

    try {
      // Calcular valor de cada parcela
      const installmentAmount =
        purchaseData.totalAmount / purchaseData.numberOfInstallments;
      console.log(`💰 Valor por parcela: R$ ${installmentAmount.toFixed(2)}`);

      // Obter cartão para calcular datas das faturas
      const card = await database
        .get<CreditCard>('credit_cards')
        .find(purchaseData.creditCardId);

      const firstDate = purchaseData.firstInstallmentDate || new Date();
      const transactions: Transaction[] = [];

      // Criar cada parcela
      for (let i = 1; i <= purchaseData.numberOfInstallments; i++) {
        // Calcular data da parcela (mês atual + i-1 meses)
        const installmentDate = new Date(firstDate);
        installmentDate.setMonth(installmentDate.getMonth() + (i - 1));

        // Criar descrição com identificação da parcela
        const installmentDescription = `${purchaseData.description} (${i}/${purchaseData.numberOfInstallments})`;

        console.log(
          `📅 Criando parcela ${i}/${
            purchaseData.numberOfInstallments
          } para ${installmentDate.toLocaleDateString('pt-BR')}`,
        );

        // Calcular período da fatura para esta parcela
        const { referenceMonth } = this.calculateBillPeriod(
          installmentDate,
          card,
        );

        // Obter ou criar fatura (com validação de data de fechamento)
        const bill = await this.getOrCreateBill(
          purchaseData.userId,
          purchaseData.creditCardId,
          referenceMonth,
          installmentDate, // ✅ PASSAR DATA DA PARCELA
        );

        // Criar transação da parcela
        const transaction = await database.write(async () => {
          // Usar primeira conta do usuário como padrão
          const accounts = await this.getUserAccounts(purchaseData.userId);

          if (accounts.length === 0) {
            throw new Error(
              'Nenhuma conta encontrada. Crie uma conta antes de parcelar compras no cartão.',
            );
          }

          const accountId = accounts[0].id;

          return await database.get<Transaction>('transactions').create(txn => {
            txn.userId = purchaseData.userId;
            txn.accountId = accountId;
            txn.creditCardId = purchaseData.creditCardId;
            txn.categoryId = purchaseData.categoryId;
            txn.type = TransactionType.EXPENSE;
            txn.amount = installmentAmount;
            txn.description = installmentDescription;
            txn.transactionDate = installmentDate.getTime();
            txn.installmentNumber = i; // NOVO: Número da parcela
            txn.totalInstallments = purchaseData.numberOfInstallments; // NOVO: Total de parcelas
            txn.syncStatus = 1;
          });
        });

        transactions.push(transaction);

        // Atualizar total da fatura
        await this.updateBillTotal(bill.id);
      }

      console.log(
        `✅ Compra parcelada criada com sucesso: ${purchaseData.numberOfInstallments} parcelas`,
      );
      return transactions;
    } catch (error) {
      console.error('❌ Error creating installment purchase:', error);
      throw error;
    }
  },

  /**
   * Lista cartões de crédito do usuário
   */
  async getUserCreditCards(
    userId: string,
    activeOnly: boolean = true,
  ): Promise<CreditCard[]> {
    try {
      const conditions = [Q.where('user_id', userId)];

      if (activeOnly) {
        conditions.push(Q.where('is_active', true));
      }

      return await database
        .get<CreditCard>('credit_cards')
        .query(...conditions, Q.sortBy('name', Q.asc))
        .fetch();
    } catch (error) {
      console.error('❌ Error getting credit cards:', error);
      return [];
    }
  },

  /**
   * Cria cartão de crédito
   */
  async createCreditCard(cardData: {
    userId: string;
    name: string;
    limitAmount: number;
    monthlyLimit?: number; // 🆕 FASE 11B
    closingDay: number;
    dueDay: number;
    closingType?: string; // 'fixed' | 'relative_end_month'
    daysBeforeEnd?: number; // Dias antes do fim do mês
    brand?: string;
    lastFourDigits?: string;
    color?: string;
  }): Promise<CreditCard> {
    // Validações
    if (!Validations.isPositiveAmount(cardData.limitAmount)) {
      throw new Error('Limite deve ser positivo');
    }

    // 🆕 FASE 11B - Validar limite mensal
    if (cardData.monthlyLimit !== undefined) {
      if (!Validations.isPositiveAmount(cardData.monthlyLimit)) {
        throw new Error('Limite mensal deve ser positivo');
      }
      if (cardData.monthlyLimit > cardData.limitAmount) {
        throw new Error('Limite mensal não pode ser maior que o limite total');
      }
    }

    if (cardData.closingDay < 1 || cardData.closingDay > 31) {
      throw new Error('Dia de fechamento deve estar entre 1 e 31');
    }

    if (cardData.dueDay < 1 || cardData.dueDay > 31) {
      throw new Error('Dia de vencimento deve estar entre 1 e 31');
    }

    return await database.write(async () => {
      return await database.get<CreditCard>('credit_cards').create(card => {
        card.userId = cardData.userId;
        card.name = cardData.name;
        card.limitAmount = cardData.limitAmount;
        card.monthlyLimit = cardData.monthlyLimit; // 🆕 FASE 11B
        card.closingDay = cardData.closingDay;
        card.dueDay = cardData.dueDay;
        card.closingType = cardData.closingType || 'fixed';
        card.daysBeforeEnd = cardData.daysBeforeEnd;
        card.brand = cardData.brand || 'other';
        card.lastFourDigits = cardData.lastFourDigits;
        card.color = cardData.color || '#9C27B0';
        card.isActive = true;
        card.syncStatus = 1;
      });
    });
  },

  /**
   * Atualiza cartão de crédito
   */
  async updateCreditCard(
    cardId: string,
    updates: {
      name?: string;
      limitAmount?: number;
      monthlyLimit?: number; // 🆕 FASE 11B
      closingDay?: number;
      dueDay?: number;
      closingType?: string; // 'fixed' | 'relative_end_month'
      daysBeforeEnd?: number; // Dias antes do fim do mês
      brand?: string;
      lastFourDigits?: string;
      color?: string;
    },
  ): Promise<CreditCard> {
    if (
      updates.limitAmount !== undefined &&
      !Validations.isPositiveAmount(updates.limitAmount)
    ) {
      throw new Error('Limite deve ser positivo');
    }

    // 🆕 FASE 11B - Validar limite mensal
    if (updates.monthlyLimit !== undefined) {
      if (!Validations.isPositiveAmount(updates.monthlyLimit)) {
        throw new Error('Limite mensal deve ser positivo');
      }
      // Se estiver atualizando limite total também, validar contra o novo valor
      const card = await database.get<CreditCard>('credit_cards').find(cardId);
      const finalTotalLimit =
        updates.limitAmount !== undefined
          ? updates.limitAmount
          : card.limitAmount;
      if (updates.monthlyLimit > finalTotalLimit) {
        throw new Error('Limite mensal não pode ser maior que o limite total');
      }
    }

    if (
      updates.closingDay !== undefined &&
      (updates.closingDay < 1 || updates.closingDay > 31)
    ) {
      throw new Error('Dia de fechamento deve estar entre 1 e 31');
    }

    if (
      updates.dueDay !== undefined &&
      (updates.dueDay < 1 || updates.dueDay > 31)
    ) {
      throw new Error('Dia de vencimento deve estar entre 1 e 31');
    }

    return await database.write(async () => {
      const card = await database.get<CreditCard>('credit_cards').find(cardId);
      await card.update(() => {
        if (updates.name !== undefined) card.name = updates.name;
        if (updates.limitAmount !== undefined)
          card.limitAmount = updates.limitAmount;
        if (updates.monthlyLimit !== undefined)
          card.monthlyLimit = updates.monthlyLimit; // 🆕 FASE 11B
        if (updates.closingDay !== undefined)
          card.closingDay = updates.closingDay;
        if (updates.dueDay !== undefined) card.dueDay = updates.dueDay;
        if (updates.closingType !== undefined)
          card.closingType = updates.closingType;
        if (updates.daysBeforeEnd !== undefined)
          card.daysBeforeEnd = updates.daysBeforeEnd;
        if (updates.brand !== undefined) card.brand = updates.brand;
        if (updates.lastFourDigits !== undefined)
          card.lastFourDigits = updates.lastFourDigits;
        if (updates.color !== undefined) card.color = updates.color;
        card.syncStatus = 1;
      });
      return card;
    });
  },

  /**
   * Desativa cartão de crédito
   */
  async deleteCreditCard(cardId: string): Promise<void> {
    await database.write(async () => {
      const card = await database.get<CreditCard>('credit_cards').find(cardId);
      await card.update(() => {
        card.isActive = false;
        card.syncStatus = 1;
      });
    });
  },

  // ============= FATURAS DE CARTÃO =============

  /**
   * Calcula o período da fatura baseado na data e configuração de fechamento do cartão
   * ✅ CORRIGIDO: Considera fechamento relativo ao fim do mês
   */
  calculateBillPeriod(
    transactionDate: Date,
    card: CreditCard,
  ): {
    referenceMonth: number;
    closingDate: Date;
    dueDate: Date;
  } {
    const txDate = new Date(transactionDate);
    const day = txDate.getDate();
    const month = txDate.getMonth();
    const year = txDate.getFullYear();

    let billMonth = month;
    let billYear = year;

    // ✅ NOVO: Calcular o dia de fechamento real baseado no tipo
    let actualClosingDay = card.closingDay;

    if (
      card.closingType === 'relative_end_month' &&
      card.daysBeforeEnd !== undefined
    ) {
      // Calcular último dia do mês
      const lastDayOfMonth = new Date(billYear, billMonth + 1, 0).getDate();
      actualClosingDay = lastDayOfMonth - card.daysBeforeEnd;

      console.log(
        `📅 Fechamento relativo: ${card.daysBeforeEnd} dias antes do fim. Mês tem ${lastDayOfMonth} dias, fecha no dia ${actualClosingDay}`,
      );
    }

    // Se a transação foi depois do fechamento, vai para próxima fatura
    if (day > actualClosingDay) {
      billMonth++;
      if (billMonth > 11) {
        billMonth = 0;
        billYear++;
      }

      // ✅ IMPORTANTE: Recalcular dia de fechamento para o novo mês
      if (
        card.closingType === 'relative_end_month' &&
        card.daysBeforeEnd !== undefined
      ) {
        const lastDayOfBillMonth = new Date(
          billYear,
          billMonth + 1,
          0,
        ).getDate();
        actualClosingDay = lastDayOfBillMonth - card.daysBeforeEnd;
      }
    }

    // Calcular data de fechamento
    const closingDate = new Date(billYear, billMonth, actualClosingDay);

    // Data de vencimento (geralmente 7-10 dias após o fechamento)
    // Vamos usar o dueDay do cartão
    const dueDate = new Date(closingDate);
    dueDate.setDate(dueDate.getDate() + 10); // 10 dias após fechamento

    const referenceMonth = billYear * 100 + (billMonth + 1);

    return { referenceMonth, closingDate, dueDate };
  },

  /**
   * Obtém ou cria fatura para um cartão em um período específico
   * IMPORTANTE: Só busca faturas ABERTAS (status 1)
   * ✅ CORRIGIDO: Valida se transação é posterior ao fechamento da fatura
   */
  async getOrCreateBill(
    userId: string,
    creditCardId: string,
    referenceMonth: number,
    transactionDate?: Date,
  ): Promise<CreditCardBill> {
    try {
      // Buscar fatura existente ABERTA ou FECHADA (status 1 ou 2)
      // ✅ Incluir FECHADA para validar data de fechamento alterada manualmente
      const existingBills = await database
        .get<CreditCardBill>('credit_card_bills')
        .query(
          Q.where('user_id', userId),
          Q.where('credit_card_id', creditCardId),
          Q.where('reference_month', referenceMonth),
          Q.or(
            Q.where('status', 1), // Aberta
            Q.where('status', 2), // Fechada (mas não paga)
          ),
        )
        .fetch();

      // ✅ NOVO: Se encontrou fatura E forneceu data da transação, validar fechamento
      if (existingBills.length > 0 && transactionDate) {
        const existingBill = existingBills[0];
        const txTimestamp = transactionDate.getTime();
        const closingTimestamp = existingBill.closingDate;

        // Se a transação é POSTERIOR ao fechamento, ir para próxima fatura
        if (txTimestamp > closingTimestamp) {
          console.log(
            `⚠️ Transação (${transactionDate.toLocaleDateString(
              'pt-BR',
            )}) é posterior ao fechamento (${new Date(
              closingTimestamp,
            ).toLocaleDateString('pt-BR')}). Movendo para próxima fatura.`,
          );

          // Calcular próximo mês
          const year = Math.floor(referenceMonth / 100);
          let month = referenceMonth % 100;
          let nextYear = year;
          let nextMonth = month + 1;

          if (nextMonth > 12) {
            nextMonth = 1;
            nextYear++;
          }

          const nextReferenceMonth = nextYear * 100 + nextMonth;
          console.log(
            `📅 Próxima competência: ${nextReferenceMonth} (era ${referenceMonth})`,
          );

          // Buscar/criar fatura do próximo mês (RECURSIVAMENTE)
          return await this.getOrCreateBill(
            userId,
            creditCardId,
            nextReferenceMonth,
            transactionDate,
          );
        }

        // Data válida, retornar fatura encontrada
        return existingBill;
      }

      if (existingBills.length > 0) {
        return existingBills[0];
      }

      // Criar nova fatura
      const card = await database
        .get<CreditCard>('credit_cards')
        .find(creditCardId);

      const year = Math.floor(referenceMonth / 100);
      const month = referenceMonth % 100;

      // ✅ CORRIGIDO: Calcular dia de fechamento correto baseado no tipo
      let actualClosingDay = card.closingDay;

      if (
        card.closingType === 'relative_end_month' &&
        card.daysBeforeEnd !== undefined
      ) {
        // Calcular último dia do mês de referência
        const lastDayOfMonth = new Date(year, month, 0).getDate();
        actualClosingDay = lastDayOfMonth - card.daysBeforeEnd;
        console.log(
          `📅 Fatura ${referenceMonth}: Mês tem ${lastDayOfMonth} dias, fechamento em ${actualClosingDay} (${card.daysBeforeEnd} dias antes)`,
        );
      }

      const closingDate = new Date(year, month - 1, actualClosingDay);
      // Se dueDay > closingDay, mantém month - 1, senão usa month
      const dueMonth = card.dueDay > actualClosingDay ? month - 1 : month;
      const dueDate = new Date(year, dueMonth, card.dueDay);

      const newBill = await database.write(async () => {
        return await database
          .get<CreditCardBill>('credit_card_bills')
          .create(bill => {
            bill.userId = userId;
            bill.creditCardId = creditCardId;
            bill.referenceMonth = referenceMonth;
            bill.closingDate = closingDate.getTime();
            bill.dueDate = dueDate.getTime();
            bill.totalAmount = 0;
            bill.paidAmount = 0;
            bill.status = 1; // Open
            bill.syncStatus = 1;
          });
      });

      // Agendar notificações da nova fatura
      try {
        const prefs = await PreferencesService.getNotificationPreferences();
        
        if (prefs.billNotifications) {
          console.log(`🔔 Agendando notificações para fatura ${referenceMonth}`);
          
          NotificationService.scheduleBillDueSoon(
            referenceMonth,
            card.name,
            dueDate,
            0, // Valor inicial zero, será atualizado
          );
          
          NotificationService.scheduleBillDueToday(
            referenceMonth,
            card.name,
            dueDate,
            0,
          );
          
          console.log(`✅ Notificações agendadas para ${card.name}`);
        } else {
          console.log('🔕 Notificações de faturas desativadas pelo usuário');
        }
      } catch (error) {
        console.error('❌ Erro ao agendar notificações da fatura:', error);
      }

      return newBill;
    } catch (error) {
      console.error('❌ Error getting or creating bill:', error);
      throw error;
    }
  },

  /**
   * Lista faturas de um cartão (ordenadas da mais antiga para a mais recente)
   */
  async getCreditCardBills(creditCardId: string): Promise<CreditCardBill[]> {
    try {
      return await database
        .get<CreditCardBill>('credit_card_bills')
        .query(
          Q.where('credit_card_id', creditCardId),
          Q.sortBy('reference_month', Q.asc), // Crescente: mais antigas primeiro
        )
        .fetch();
    } catch (error) {
      console.error('❌ Error getting bills:', error);
      return [];
    }
  },

  /**
   * Busca fatura atual (aberta) de um cartão
   */
  async getCurrentCreditCardBill(
    creditCardId: string,
  ): Promise<CreditCardBill | null> {
    try {
      const now = new Date();
      const currentMonth = now.getMonth() + 1;
      const currentYear = now.getFullYear();
      const referenceMonth = currentYear * 100 + currentMonth;

      const bills = await database
        .get<CreditCardBill>('credit_card_bills')
        .query(
          Q.where('credit_card_id', creditCardId),
          Q.where('reference_month', referenceMonth),
          Q.where('status', 1), // Apenas faturas abertas
        )
        .fetch();

      return bills.length > 0 ? bills[0] : null;
    } catch (error) {
      console.error('❌ Error getting current bill:', error);
      return null;
    }
  },

  /**
   * Atualiza total da fatura baseado nas transações
   * CORRIGIDO: Calcula período correto da fatura
   */
  async updateBillTotal(billId: string): Promise<void> {
    try {
      console.log('🧮 Atualizando total da fatura:', billId);

      const bill = await database
        .get<CreditCardBill>('credit_card_bills')
        .find(billId);

      // ✅ CORRIGIDO: Calcular período correto da fatura
      // Período: do fechamento ANTERIOR até o fechamento ATUAL
      const closingDate = new Date(bill.closingDate);

      // Calcular data de fechamento anterior (1 mês antes)
      const previousClosingDate = new Date(closingDate);
      previousClosingDate.setMonth(previousClosingDate.getMonth() - 1);

      const periodStart = previousClosingDate.getTime();
      const periodEnd = bill.closingDate;

      console.log(
        `📅 Período da fatura: ${previousClosingDate.toLocaleDateString(
          'pt-BR',
        )} até ${closingDate.toLocaleDateString('pt-BR')}`,
      );

      // Buscar transações do cartão no período correto
      const allTransactions = await database
        .get<Transaction>('transactions')
        .query(Q.where('credit_card_id', bill.creditCardId))
        .fetch();

      // Filtrar manualmente pelo período
      const transactions = allTransactions.filter(
        txn =>
          txn.transactionDate > periodStart && txn.transactionDate <= periodEnd,
      );

      console.log(
        `📊 Encontradas ${transactions.length} transações para a fatura`,
      );

      const total = transactions.reduce((sum, txn) => sum + txn.amount, 0);
      console.log(`💰 Total calculado: R$ ${total.toFixed(2)}`);

      await database.write(async () => {
        await bill.update(() => {
          bill.totalAmount = total;
          bill.syncStatus = 1;
        });
      });

      console.log('✅ Total da fatura atualizado com sucesso');
    } catch (error) {
      console.error('❌ Erro ao atualizar total da fatura:', error);
      throw error;
    }
  },

  /**
   * Marca fatura como paga
   */
  async payBill(
    billId: string,
    paidAmount: number,
    paidDate?: Date,
  ): Promise<void> {
    await database.write(async () => {
      const bill = await database
        .get<CreditCardBill>('credit_card_bills')
        .find(billId);
      await bill.update(() => {
        bill.paidAmount = paidAmount;
        bill.paidDate = (paidDate || new Date()).getTime();
        bill.status = paidAmount >= bill.totalAmount ? 3 : 2; // 3=paid, 2=partial
        bill.syncStatus = 1;
      });
    });
  },

  /**
   * Atualiza data de fechamento de uma fatura
   * Só permite alterar se fatura estiver ABERTA (status = 1)
   */
  async updateBillClosingDate(
    billId: string,
    newClosingDate: Date,
  ): Promise<void> {
    await database.write(async () => {
      const bill = await database
        .get<CreditCardBill>('credit_card_bills')
        .find(billId);

      // Validar status: só permite alterar fatura ABERTA
      if (bill.status !== 1) {
        throw new Error(
          'Só é possível alterar a data de fechamento de faturas com status ABERTO',
        );
      }

      // Validar data
      if (!Validations.isValidDate(newClosingDate)) {
        throw new Error('Data de fechamento inválida');
      }

      await bill.update(() => {
        bill.closingDate = newClosingDate.getTime();
        bill.syncStatus = 1;
      });

      console.log(
        `✅ Data de fechamento atualizada: ${newClosingDate.toLocaleDateString(
          'pt-BR',
        )}`,
      );
    });
  },

  /**
   * Atualiza despesa de cartão de crédito
   * Só permite editar se fatura estiver ABERTA (1) ou FECHADA (2)
   */
  async updateCreditCardTransaction(
    transactionId: string,
    updates: {
      amount?: number;
      categoryId?: string;
    },
  ): Promise<void> {
    // Validar valor
    if (
      updates.amount !== undefined &&
      !Validations.isPositiveAmount(updates.amount)
    ) {
      throw new Error('Valor deve ser positivo');
    }

    // Buscar dados FORA do write para evitar conflitos
    const transaction = await database
      .get<Transaction>('transactions')
      .find(transactionId);

    // Validar que é transação de cartão
    if (!transaction.creditCardId) {
      throw new Error('Esta não é uma transação de cartão de crédito');
    }

    // Validar que não é parcela
    if (transaction.installmentNumber) {
      throw new Error(
        'Para editar parcelas, cancele a compra parcelada e recrie',
      );
    }

    // Buscar fatura para validar status
    const card = await database
      .get<CreditCard>('credit_cards')
      .find(transaction.creditCardId);

    const { referenceMonth } = this.calculateBillPeriod(
      new Date(transaction.transactionDate),
      card,
    );

    const bills = await database
      .get<CreditCardBill>('credit_card_bills')
      .query(
        Q.where('credit_card_id', transaction.creditCardId),
        Q.where('reference_month', referenceMonth),
      )
      .fetch();

    if (bills.length === 0) {
      throw new Error('Fatura não encontrada');
    }

    const bill = bills[0];

    // Validar status da fatura (só ABERTA ou FECHADA)
    if (bill.status !== 1 && bill.status !== 2) {
      throw new Error(
        'Não é possível editar despesas de faturas pagas ou vencidas',
      );
    }

    // Buscar todas as transações da fatura FORA do write
    const closingDate = new Date(bill.closingDate);
    const previousClosingDate = new Date(closingDate);
    previousClosingDate.setMonth(previousClosingDate.getMonth() - 1);
    const periodStart = previousClosingDate.getTime();
    const periodEnd = bill.closingDate;

    const allTransactions = await database
      .get<Transaction>('transactions')
      .query(Q.where('credit_card_id', bill.creditCardId))
      .fetch();

    // Fazer TUDO em uma única transação de escrita
    await database.write(async () => {
      // Atualizar transação
      await transaction.update(() => {
        if (updates.amount !== undefined) {
          transaction.amount = updates.amount;
        }
        if (updates.categoryId !== undefined) {
          transaction.categoryId = updates.categoryId || undefined;
        }
        transaction.syncStatus = 1;
      });

      // Recalcular total da fatura manualmente (SEM chamar updateBillTotal)
      const transactions = allTransactions.filter(
        txn =>
          txn.transactionDate > periodStart && txn.transactionDate <= periodEnd,
      );

      const total = transactions.reduce((sum, txn) => {
        // Se for a transação editada, usar o novo valor
        if (txn.id === transactionId && updates.amount !== undefined) {
          return sum + updates.amount;
        }
        return sum + txn.amount;
      }, 0);

      // Atualizar total da fatura
      await bill.update(() => {
        bill.totalAmount = total;
        bill.syncStatus = 1;
      });

      console.log(`✅ Despesa atualizada: ${transaction.description}`);
    });
  },

  /**
   * Cria transação vinculada a cartão de crédito
   */
  async createCreditCardTransaction(transactionData: {
    userId: string;
    creditCardId: string;
    categoryId?: string;
    amount: number;
    description: string;
    transactionDate?: Date;
  }): Promise<Transaction> {
    console.log('🔵 Iniciando createCreditCardTransaction:', transactionData);

    // Validações
    if (!Validations.isPositiveAmount(transactionData.amount)) {
      throw new Error('Valor deve ser positivo');
    }

    const txDate = transactionData.transactionDate || new Date();
    console.log('📅 Data da transação:', txDate);

    // Obter cartão
    const card = await database
      .get<CreditCard>('credit_cards')
      .find(transactionData.creditCardId);
    console.log('💳 Cartão encontrado:', card.name);

    // Calcular período da fatura
    const { referenceMonth } = this.calculateBillPeriod(txDate, card);
    console.log('📆 Período da fatura (referenceMonth):', referenceMonth);

    // Obter ou criar fatura (com validação de data de fechamento)
    const bill = await this.getOrCreateBill(
      transactionData.userId,
      transactionData.creditCardId,
      referenceMonth,
      txDate, // ✅ PASSAR DATA DA TRANSAÇÃO
    );
    console.log('🧾 Fatura obtida/criada:', bill.id);

    // Criar transação
    const transaction = await database.write(async () => {
      // Usar primeira conta do usuário como padrão
      const accounts = await this.getUserAccounts(transactionData.userId);

      if (accounts.length === 0) {
        throw new Error(
          'Nenhuma conta encontrada. Crie uma conta antes de lançar gastos no cartão.',
        );
      }

      const accountId = accounts[0].id;
      console.log('🏦 Conta padrão:', accountId);

      return await database.get<Transaction>('transactions').create(txn => {
        txn.userId = transactionData.userId;
        txn.accountId = accountId; // Conta padrão (não afeta saldo)
        txn.creditCardId = transactionData.creditCardId;
        txn.categoryId = transactionData.categoryId;
        txn.type = TransactionType.EXPENSE;
        txn.amount = transactionData.amount;
        txn.description = transactionData.description;
        txn.transactionDate = txDate.getTime();
        txn.syncStatus = 1;
      });
    });

    console.log('✅ Transação criada:', transaction.id);

    // Atualizar total da fatura
    await this.updateBillTotal(bill.id);
    console.log('✅ Total da fatura atualizado');

    return transaction;
  },

  /**
   * Calcula limite disponível do cartão
   * Retorna: usado, disponível, percentual de uso
   */
  async getCreditCardAvailableLimit(creditCardId: string): Promise<{
    used: number;
    available: number;
    usagePercentage: number;
    formattedUsed: string;
    formattedAvailable: string;
  }> {
    try {
      const card = await database
        .get<CreditCard>('credit_cards')
        .find(creditCardId);

      // Buscar fatura atual (aberta ou fechada mas não paga)
      const now = new Date();
      const currentMonth = now.getMonth() + 1;
      const currentYear = now.getFullYear();
      const referenceMonth = currentYear * 100 + currentMonth;

      // Buscar faturas em aberto
      const openBills = await database
        .get<CreditCardBill>('credit_card_bills')
        .query(
          Q.where('credit_card_id', creditCardId),
          Q.or(
            Q.where('status', 1), // Aberta
            Q.where('status', 2), // Fechada mas não paga
          ),
        )
        .fetch();

      // Somar total das faturas em aberto
      const totalUsed = openBills.reduce(
        (sum, bill) => sum + bill.totalAmount,
        0,
      );
      const available = Math.max(0, card.limitAmount - totalUsed);
      const usagePercentage =
        card.limitAmount > 0 ? (totalUsed / card.limitAmount) * 100 : 0;

      return {
        used: totalUsed,
        available,
        usagePercentage,
        formattedUsed: new Intl.NumberFormat('pt-BR', {
          style: 'currency',
          currency: 'BRL',
        }).format(totalUsed),
        formattedAvailable: new Intl.NumberFormat('pt-BR', {
          style: 'currency',
          currency: 'BRL',
        }).format(available),
      };
    } catch (error) {
      console.error('❌ Error calculating available limit:', error);
      return {
        used: 0,
        available: 0,
        usagePercentage: 0,
        formattedUsed: 'R$ 0,00',
        formattedAvailable: 'R$ 0,00',
      };
    }
  },

  /**
   * Calcula o total da fatura ATUAL de um cartão,
   * somando todas as transações (incluindo parcelas) que cairão nesta fatura
   */
  async getCurrentBillTotal(creditCardId: string): Promise<number> {
    try {
      // Obter cartão para calcular o período correto
      const card = await database
        .get<CreditCard>('credit_cards')
        .find(creditCardId);

      // Calcular qual é a fatura atual baseado na data de hoje
      const today = new Date();
      const { referenceMonth } = this.calculateBillPeriod(today, card);

      console.log(
        `💳 Buscando fatura atual - referenceMonth: ${referenceMonth}`,
      );

      // Buscar a fatura do mês atual (ABERTA, FECHADA ou VENCIDA - não pagas)
      const openBills = await database
        .get<CreditCardBill>('credit_card_bills')
        .query(
          Q.where('credit_card_id', creditCardId),
          Q.where('reference_month', referenceMonth),
          Q.or(
            Q.where('status', 1), // Aberta
            Q.where('status', 2), // Fechada
            Q.where('status', 4), // Vencida
          ),
        )
        .fetch();

      if (openBills.length === 0) {
        console.log('💳 Nenhuma fatura encontrada para o mês atual');
        return 0;
      }

      const currentBill = openBills[0];

      // Retornar o total já calculado da fatura
      console.log(`💳 Fatura atual: ${currentBill.monthYearLabel}`);
      console.log(
        `💰 Total da fatura: R$ ${currentBill.totalAmount.toFixed(2)}`,
      );

      return currentBill.totalAmount;
    } catch (error) {
      console.error('❌ Erro ao calcular total da fatura:', error);
      return 0;
    }
  },

  /**
   * Busca transações de uma fatura específica
   */
  async getBillTransactions(billId: string): Promise<Transaction[]> {
    try {
      const bill = await database
        .get<CreditCardBill>('credit_card_bills')
        .find(billId);

      // Buscar TODAS as transações do cartão (sem filtro de período inicialmente)
      const allTransactions = await database
        .get<Transaction>('transactions')
        .query(
          Q.where('credit_card_id', bill.creditCardId),
          Q.sortBy('transaction_date', Q.desc),
        )
        .fetch();

      console.log(
        `🔍 Total de transações do cartão: ${allTransactions.length}`,
      );
      console.log(
        `📅 Período da fatura: ${new Date(
          bill.closingDate,
        ).toLocaleDateString()}`,
      );

      // Filtrar manualmente pelo período da fatura
      // Período: do último fechamento até este fechamento
      const card = await database
        .get<CreditCard>('credit_cards')
        .find(bill.creditCardId);
      const closingDate = new Date(bill.closingDate);

      // Calcular data de fechamento anterior
      const previousClosingDate = new Date(closingDate);
      previousClosingDate.setMonth(previousClosingDate.getMonth() - 1);

      const periodStart = previousClosingDate.getTime();
      const periodEnd = bill.closingDate;

      const filtered = allTransactions.filter(
        txn =>
          txn.transactionDate > periodStart && txn.transactionDate <= periodEnd,
      );

      console.log(`✅ Transações filtradas: ${filtered.length}`);
      return filtered;
    } catch (error) {
      console.error('❌ Error getting bill transactions:', error);
      return [];
    }
  },

  /**
   * Busca todas as faturas de todos os cartões de um usuário
   */
  async getAllCreditCardBills(userId: string): Promise<CreditCardBill[]> {
    try {
      return await database
        .get<CreditCardBill>('credit_card_bills')
        .query(Q.where('user_id', userId), Q.sortBy('reference_month', Q.desc))
        .fetch();
    } catch (error) {
      console.error('❌ Error getting all credit card bills:', error);
      return [];
    }
  },

  // ============= GESTÃO DE PARCELAS =============

  /**
   * Busca todas as parcelas de uma mesma compra parcelada
   * @param description - Descrição base da compra (sem o número da parcela)
   * @param creditCardId - ID do cartão
   * @returns Array com todas as parcelas da compra
   */
  async getInstallmentGroup(
    description: string,
    creditCardId: string,
  ): Promise<Transaction[]> {
    try {
      // Buscar todas as transações do cartão que contenham a descrição base
      const allTransactions = await database
        .get<Transaction>('transactions')
        .query(
          Q.where('credit_card_id', creditCardId),
          Q.where('installment_number', Q.notEq(null)),
        )
        .fetch();

      // Filtrar manualmente pelas que têm a mesma descrição base
      // Remover o " (X/Y)" do final para comparar
      const filtered = allTransactions.filter(txn => {
        const baseDesc = txn.description
          .replace(/\s*\(\d+\/\d+\)\s*$/, '')
          .trim();
        return baseDesc === description;
      });

      // Ordenar por número da parcela
      return filtered.sort(
        (a, b) => (a.installmentNumber || 0) - (b.installmentNumber || 0),
      );
    } catch (error) {
      console.error('❌ Erro ao buscar grupo de parcelas:', error);
      return [];
    }
  },

  /**
   * Calcula progresso de parcelas pagas
   * @param description - Descrição base da compra
   * @param creditCardId - ID do cartão
   * @returns Objeto com total, pagas e progresso percentual
   */
  async getInstallmentProgress(
    description: string,
    creditCardId: string,
  ): Promise<{
    total: number;
    paid: number;
    percentage: number;
    remaining: number;
  }> {
    try {
      const installments = await this.getInstallmentGroup(
        description,
        creditCardId,
      );

      if (installments.length === 0) {
        return { total: 0, paid: 0, percentage: 0, remaining: 0 };
      }

      const now = Date.now();

      // Contar parcelas que já passaram da data (consideradas pagas)
      const paid = installments.filter(
        inst => inst.transactionDate <= now,
      ).length;
      const total = installments.length;
      const remaining = total - paid;
      const percentage = total > 0 ? (paid / total) * 100 : 0;

      return { total, paid, percentage, remaining };
    } catch (error) {
      console.error('❌ Erro ao calcular progresso de parcelas:', error);
      return { total: 0, paid: 0, percentage: 0, remaining: 0 };
    }
  },

  /**
   * Cancela parcelas de uma compra parcelada
   * Regra: Só permite cancelar parcelas cuja fatura esteja ABERTA (status 1)
   * Faturas FECHADAS (2), PAGAS (3) ou VENCIDAS (4) não permitem cancelamento
   * @param description - Descrição base da compra
   * @param creditCardId - ID do cartão
   * @param fromInstallment - A partir de qual parcela cancelar (opcional, default: 1)
   * @param allowFirstIfOpen - Deprecated, mantido por compatibilidade
   * @returns Número de parcelas canceladas
   */
  async cancelFutureInstallments(
    description: string,
    creditCardId: string,
    fromInstallment?: number,
    allowFirstIfOpen: boolean = false,
  ): Promise<number> {
    try {
      const installments = await this.getInstallmentGroup(
        description,
        creditCardId,
      );

      if (installments.length === 0) {
        console.log('⚠️ Nenhuma parcela encontrada para cancelar');
        return 0;
      }

      let canceledCount = 0;
      const startFrom = fromInstallment || 1;

      console.log(
        `🔴 Verificando parcelas a partir de ${startFrom}/${installments[0].totalInstallments}`,
      );

      // Buscar cartão uma vez só
      const card = await database
        .get<CreditCard>('credit_cards')
        .find(creditCardId);

      for (const installment of installments) {
        // Pular se não atingiu o número mínimo de parcela
        if ((installment.installmentNumber || 0) < startFrom) {
          continue;
        }

        // Buscar fatura da parcela
        const { referenceMonth } = this.calculateBillPeriod(
          new Date(installment.transactionDate),
          card,
        );

        const bills = await database
          .get<CreditCardBill>('credit_card_bills')
          .query(
            Q.where('credit_card_id', creditCardId),
            Q.where('reference_month', referenceMonth),
          )
          .fetch();

        // Verificar status da fatura
        const bill = bills.length > 0 ? bills[0] : null;
        const billStatus = bill ? bill.status : null;

        // Só permite cancelar se fatura estiver ABERTA (status 1) ou não existir
        const canCancel = !bill || billStatus === 1;

        if (!canCancel) {
          const statusName =
            billStatus === 2 ? 'FECHADA' :
            billStatus === 3 ? 'PAGA' :
            billStatus === 4 ? 'VENCIDA' : 'DESCONHECIDO';
          console.log(
            `⏭️ Parcela ${installment.installmentNumber} - Fatura ${statusName}, não pode cancelar`,
          );
          continue;
        }

        // Cancelar a parcela
        await database.write(async () => {
          await installment.markAsDeleted();
        });

        // Recalcular total da fatura se existir
        if (bill) {
          await this.updateBillTotal(bill.id);
        }

        canceledCount++;
        console.log(
          `✅ Parcela ${installment.installmentNumber} cancelada (fatura ${bill ? 'ABERTA' : 'inexistente'})`,
        );
      }

      console.log(`✅ Total de ${canceledCount} parcelas canceladas`);
      return canceledCount;
    } catch (error) {
      console.error('❌ Erro ao cancelar parcelas futuras:', error);
      throw error;
    }
  },

  // ============= UTILITÁRIOS =============

  /**
   * Recalcula o saldo de uma conta baseado no histórico de transações
   */
  async recalculateAccountBalance(accountId: string): Promise<{
    oldBalance: number;
    newBalance: number;
    difference: number;
  }> {
    try {
      const account = await database.get<Account>('accounts').find(accountId);
      const oldBalance = account.currentBalance;

      console.log(`🔄 Recalculando saldo da conta: ${account.name}`);
      console.log(`📊 Saldo atual: R$ ${oldBalance.toFixed(2)}`);

      // Buscar todas as transações da conta
      const transactions = await database
        .get<Transaction>('transactions')
        .query(Q.where('account_id', accountId))
        .fetch();

      console.log(`📝 Total de transações: ${transactions.length}`);

      // Começar com o saldo inicial
      let calculatedBalance = account.initialBalance;

      // Processar cada transação
      transactions.forEach(txn => {
        // Ignorar transações de cartão de crédito
        if (txn.creditCardId) return;

        const txType = Number(txn.type);

        if (txType === TransactionType.INCOME) {
          calculatedBalance += txn.amount;
        } else if (txType === TransactionType.EXPENSE) {
          calculatedBalance -= txn.amount;
        } else if (txType === TransactionType.TRANSFER) {
          calculatedBalance -= txn.amount;
        }
      });

      // Buscar transferências onde esta conta é o destino
      const incomingTransfers = await database
        .get<Transaction>('transactions')
        .query(Q.where('transfer_to_account_id', accountId))
        .fetch();

      incomingTransfers.forEach(txn => {
        calculatedBalance += txn.amount;
      });

      const difference = calculatedBalance - oldBalance;
      console.log(`💰 Saldo calculado: R$ ${calculatedBalance.toFixed(2)}`);
      console.log(`⚖️  Diferença: R$ ${difference.toFixed(2)}`);

      // Atualizar saldo da conta
      await database.write(async () => {
        await account.update(() => {
          account.currentBalance = calculatedBalance;
          account.syncStatus = 1;
        });
      });

      console.log(`✅ Saldo atualizado com sucesso!`);

      return { oldBalance, newBalance: calculatedBalance, difference };
    } catch (error) {
      console.error('❌ Erro ao recalcular saldo:', error);
      throw error;
    }
  },

  /**
   * Recalcula o saldo de todas as contas do usuário
   */
  async recalculateAllAccountBalances(userId: string): Promise<void> {
    try {
      const accounts = await this.getUserAccounts(userId, false);

      console.log(`🔄 Recalculando ${accounts.length} contas...`);

      for (const account of accounts) {
        if (account.isActive) {
          await this.recalculateAccountBalance(account.id);
        }
      }

      console.log(`✅ Todos os saldos recalculados!`);
    } catch (error) {
      console.error('❌ Erro ao recalcular saldos:', error);
      throw error;
    }
  },

  async getDatabaseStats() {
    try {
      // Executar todas as contagens em paralelo
      const [
        usersCount,
        accountsCount,
        categoriesCount,
        transactionsCount,
        goalsCount,
      ] = await Promise.all([
        database.get<User>('users').query().fetchCount(),
        database.get<Account>('accounts').query().fetchCount(),
        database.get<Category>('categories').query().fetchCount(),
        database.get<Transaction>('transactions').query().fetchCount(),
        database.get<Goal>('goals').query().fetchCount(),
      ]);

      return {
        users: usersCount,
        accounts: accountsCount,
        categories: categoriesCount,
        transactions: transactionsCount,
        goals: goalsCount,
        status: '✅ Database OK',
      };
    } catch (error) {
      return {
        users: 0,
        accounts: 0,
        categories: 0,
        transactions: 0,
        goals: 0,
        status: '❌ Database Error',
      };
    }
  },

  async restoreFromBackup(backup: any): Promise<void> {
    try {
      await database.write(async () => {
        console.log('🧹 Limpando base de dados antes da restauração...');

        // PASSO 1: LIMPAR TODAS AS TABELAS (hard delete para evitar duplicação)

        // Limpar transações (hard delete para não deixar rastros)
        const transactions = await database
          .get<Transaction>('transactions')
          .query()
          .fetch();
        for (const txn of transactions) {
          await txn.destroyPermanently();
        }
        console.log(`✅ ${transactions.length} transações removidas`);

        // Limpar metas
        const goals = await database.get<Goal>('goals').query().fetch();
        for (const goal of goals) {
          await goal.destroyPermanently();
        }
        console.log(`✅ ${goals.length} metas removidas`);

        // Limpar regras de recorrência
        const recurrenceRules = await database
          .get<RecurringRule>('recurrence_rules')
          .query()
          .fetch();
        for (const rule of recurrenceRules) {
          await rule.destroyPermanently();
        }
        console.log(`✅ ${recurrenceRules.length} recorrências removidas`);

        // Limpar faturas de cartão
        const bills = await database
          .get<CreditCardBill>('credit_card_bills')
          .query()
          .fetch();
        for (const bill of bills) {
          await bill.destroyPermanently();
        }
        console.log(`✅ ${bills.length} faturas removidas`);

        // Limpar cartões de crédito
        const cards = await database
          .get<CreditCard>('credit_cards')
          .query()
          .fetch();
        for (const card of cards) {
          await card.destroyPermanently();
        }
        console.log(`✅ ${cards.length} cartões removidos`);

        // Limpar categorias customizadas
        const categories = await database
          .get<Category>('categories')
          .query(Q.where('is_default', false))
          .fetch();
        for (const cat of categories) {
          await cat.destroyPermanently();
        }
        console.log(
          `✅ ${categories.length} categorias personalizadas removidas`,
        );

        // Limpar contas
        const accounts = await database
          .get<Account>('accounts')
          .query()
          .fetch();
        for (const account of accounts) {
          await account.destroyPermanently();
        }
        console.log(`✅ ${accounts.length} contas removidas`);

        // Limpar orçamentos
        const budgets = await database
          .get<Budget>('budgets')
          .query()
          .fetch();
        for (const budget of budgets) {
          await budget.destroyPermanently();
        }
        console.log(`✅ ${budgets.length} orçamentos removidos`);

        // NOVO v3.0: Limpar transações de investimento
        const investmentTransactions = await database
          .get<InvestmentTransaction>('investment_transactions')
          .query()
          .fetch();
        for (const invTxn of investmentTransactions) {
          await invTxn.destroyPermanently();
        }
        console.log(`✅ ${investmentTransactions.length} movimentações de investimento removidas`);

        // NOVO v3.0: Limpar investimentos
        const investments = await database
          .get<Investment>('investments')
          .query()
          .fetch();
        for (const inv of investments) {
          await inv.destroyPermanently();
        }
        console.log(`✅ ${investments.length} investimentos removidos`);

        console.log('✅ Base limpa com sucesso!\n');

        // PASSO 2: RESTAURAR DADOS DO BACKUP
        console.log('📥 Iniciando restauração dos dados...');

        // Restaurar user (atualizar o existente)
        const users = await database.get<User>('users').query().fetch();
        if (users.length > 0) {
          const user = users[0];
          await user.update(() => {
            user.name = backup.data.user.name;
            user.email = backup.data.user.email;
            user.currency = backup.data.user.currency;
          });
        }

        const userId = users.length > 0 ? users[0].id : '';

        // Restaurar accounts
        for (const accData of backup.data.accounts) {
          await database.get<Account>('accounts').create(account => {
            account.userId = userId;
            account.name = accData.name;
            account.type = accData.type;
            account.bankName = accData.bankName || '';
            account.initialBalance = accData.initialBalance;
            account.currentBalance = accData.currentBalance;
            account.color = accData.color;
            account.icon = accData.icon;
            account.isActive = accData.isActive !== false;
            account.includeInTotal = true;
            account.syncStatus = 1;
          });
        }

        // Mapear IDs antigos para novos
        const newAccounts = await database
          .get<Account>('accounts')
          .query(Q.where('user_id', userId), Q.where('is_active', true))
          .fetch();

        const accountIdMap = new Map();
        backup.data.accounts.forEach((oldAcc: any, index: number) => {
          if (newAccounts[index]) {
            accountIdMap.set(oldAcc.id, newAccounts[index].id);
          }
        });

        // Inicializar cardIdMap antecipadamente
        const cardIdMap = new Map();

        // Restaurar categories (apenas as customizadas)
        // FASE 1: Restaurar categorias PRINCIPAIS primeiro (sem parentCategoryId)
        const customCategories = backup.data.categories.filter(
          (c: any) => !c.isDefault,
        );

        const mainCategories = customCategories.filter(
          (c: any) => !c.parentCategoryId,
        );

        console.log(
          `📥 Restaurando ${mainCategories.length} categorias principais...`,
        );

        for (const catData of mainCategories) {
          await database.get<Category>('categories').create(category => {
            category.userId = userId;
            category.name = catData.name;
            category.type = catData.type;
            category.color = catData.color;
            category.icon = catData.icon;
            category.parentCategoryId = undefined;
            category.isDefault = false;
            category.syncStatus = 1;
          });
        }

        // Mapear IDs de categorias PRINCIPAIS
        const allCategories = await database
          .get<Category>('categories')
          .query(Q.where('user_id', userId))
          .fetch();

        const categoryIdMap = new Map();
        backup.data.categories.forEach((oldCat: any) => {
          const newCat = allCategories.find(
            c =>
              c.name === oldCat.name &&
              c.type === oldCat.type &&
              !c.parentCategoryId,
          );
          if (newCat) {
            categoryIdMap.set(oldCat.id, newCat.id);
          }
        });

        // FASE 2: Restaurar SUBCATEGORIAS (com parentCategoryId)
        const subcategories = customCategories.filter(
          (c: any) => c.parentCategoryId,
        );

        if (subcategories.length > 0) {
          console.log(
            `📥 Restaurando ${subcategories.length} subcategorias...`,
          );

          for (const catData of subcategories) {
            const newParentId = categoryIdMap.get(catData.parentCategoryId);

            if (newParentId) {
              await database.get<Category>('categories').create(category => {
                category.userId = userId;
                category.name = catData.name;
                category.type = catData.type;
                category.color = catData.color;
                category.icon = catData.icon;
                category.parentCategoryId = newParentId;
                category.isDefault = false;
                category.syncStatus = 1;
              });
            } else {
              console.warn(
                `⚠️ Categoria pai não encontrada para: ${catData.name}`,
              );
            }
          }

          // Atualizar mapa com subcategorias também
          const allCategoriesUpdated = await database
            .get<Category>('categories')
            .query(Q.where('user_id', userId))
            .fetch();

          subcategories.forEach((oldCat: any) => {
            const newCat = allCategoriesUpdated.find(
              c =>
                c.name === oldCat.name &&
                c.type === oldCat.type &&
                c.parentCategoryId,
            );
            if (newCat) {
              categoryIdMap.set(oldCat.id, newCat.id);
            }
          });
        }

        // Restaurar goals
        for (const goalData of backup.data.goals) {
          const newCategoryId = goalData.categoryId
            ? categoryIdMap.get(goalData.categoryId)
            : undefined;

          await database.get<Goal>('goals').create(goal => {
            goal.userId = userId;
            goal.name = goalData.name;
            goal.description = goalData.description || '';
            goal.type = goalData.type;
            goal.targetAmount = goalData.targetAmount;
            goal.currentAmount = goalData.currentAmount;
            goal.alertThreshold = goalData.alertThreshold;
            goal.categoryId = newCategoryId;
            goal.startDate = goalData.startDate;
            goal.endDate = goalData.endDate;
            goal.color = goalData.color;
            goal.icon = goalData.icon;
            goal.isActive = goalData.isActive !== false;
            goal.isCompleted = goalData.isCompleted || false;
            goal.syncStatus = 1;
          });
        }

        // Restaurar cartões de crédito (se existir no backup)
        if (backup.data.creditCards && backup.data.creditCards.length > 0) {
          console.log(
            `📥 Restaurando ${backup.data.creditCards.length} cartões...`,
          );
          for (const cardData of backup.data.creditCards) {
            await database.get<CreditCard>('credit_cards').create(card => {
              card.userId = userId;
              card.name = cardData.name;
              card.limitAmount = cardData.limitAmount;
              card.monthlyLimit = cardData.monthlyLimit;
              card.closingDay = cardData.closingDay;
              card.dueDay = cardData.dueDay;
              card.closingType = cardData.closingType;
              card.daysBeforeEnd = cardData.daysBeforeEnd;
              card.brand = cardData.brand || 'other';
              card.lastFourDigits = cardData.lastFourDigits;
              card.color = cardData.color || '#9C27B0';
              card.isActive = cardData.isActive !== false;
              card.syncStatus = 1;
            });
          }
          console.log('✅ Cartões restaurados');

          // Mapear IDs de cartões
          const newCards = await database
            .get<CreditCard>('credit_cards')
            .query(Q.where('user_id', userId), Q.where('is_active', true))
            .fetch();

          backup.data.creditCards.forEach((oldCard: any, index: number) => {
            if (newCards[index]) {
              cardIdMap.set(oldCard.id, newCards[index].id);
            }
          });

          // Restaurar faturas (se existir no backup)
          if (
            backup.data.creditCardBills &&
            backup.data.creditCardBills.length > 0
          ) {
            console.log(
              `📥 Restaurando ${backup.data.creditCardBills.length} faturas...`,
            );
            for (const billData of backup.data.creditCardBills) {
              const newCardId = cardIdMap.get(billData.creditCardId);
              if (!newCardId) continue;

              const newDueDate =
                billData.dueDate > billData.closingDate
                  ? billData.dueDate
                  : (() => {
                      const dueDateObj = new Date(billData.dueDate);
                      return new Date(
                        dueDateObj.getFullYear(),
                        dueDateObj.getMonth() + 1,
                        dueDateObj.getDate(),
                      ).getTime(); // Retorna timestamp
                    })();

              await database
                .get<CreditCardBill>('credit_card_bills')
                .create(bill => {
                  bill.userId = userId;
                  bill.creditCardId = newCardId;
                  bill.referenceMonth = billData.referenceMonth;
                  bill.closingDate = billData.closingDate;
                  bill.dueDate = newDueDate;
                  bill.totalAmount = billData.totalAmount;
                  bill.paidAmount = billData.paidAmount || 0;
                  bill.status = billData.status;
                  bill.paidDate = billData.paidDate;
                  bill.syncStatus = 1;
                });
            }
            console.log('✅ Faturas restauradas');
          }
        }

        // Restaurar recorrências (se existir no backup)
        if (
          backup.data.recurrenceRules &&
          backup.data.recurrenceRules.length > 0
        ) {
          console.log(
            `📥 Restaurando ${backup.data.recurrenceRules.length} recorrências...`,
          );
          for (const ruleData of backup.data.recurrenceRules) {
            const newAccountId = accountIdMap.get(ruleData.accountId);
            if (!newAccountId) continue;

            const newCategoryId = ruleData.categoryId
              ? categoryIdMap.get(ruleData.categoryId)
              : undefined;

            const newCardId = ruleData.creditCardId
              ? cardIdMap.get(ruleData.creditCardId)
              : undefined;

            await database
              .get<RecurringRule>('recurrence_rules')
              .create(rule => {
                rule.userId = userId;
                rule.accountId = newAccountId;
                rule.categoryId = newCategoryId;
                rule.creditCardId = newCardId;
                rule.isCardRecurrence = ruleData.isCardRecurrence || false;
                rule.name = ruleData.name;
                rule.description = ruleData.description || '';
                rule.amount = ruleData.amount;
                rule.type = ruleData.type;
                rule.frequency = ruleData.frequency;
                rule.intervalValue = ruleData.intervalValue || 1;
                rule.dayOfMonth = ruleData.dayOfMonth;
                rule.dayOfWeek = ruleData.dayOfWeek;
                rule.startDate = ruleData.startDate;
                rule.endDate = ruleData.endDate;
                rule.maxOccurrences = ruleData.maxOccurrences;
                rule.nextOccurrenceDate = ruleData.nextOccurrenceDate;
                rule.lastExecution = ruleData.lastExecution;
                rule.requireConfirmation =
                  ruleData.requireConfirmation || false;
                rule.isActive = ruleData.isActive !== false;
                rule.syncStatus = 1;
              });
          }
          console.log('✅ Recorrências restauradas');
        }

        // Restaurar transactions
        for (const txnData of backup.data.transactions) {
          const newAccountId = accountIdMap.get(txnData.accountId);
          if (!newAccountId) continue;

          const newCategoryId = txnData.categoryId
            ? categoryIdMap.get(txnData.categoryId)
            : undefined;
          const newTransferToId = txnData.transferToAccountId
            ? accountIdMap.get(txnData.transferToAccountId)
            : undefined;
          const newCardId = txnData.creditCardId
            ? cardIdMap.get(txnData.creditCardId)
            : undefined;

          await database.get<Transaction>('transactions').create(txn => {
            txn.userId = userId;
            txn.accountId = newAccountId;
            txn.categoryId = newCategoryId;
            txn.creditCardId = newCardId;
            txn.transferToAccountId = newTransferToId;
            txn.type = txnData.type;
            txn.amount = txnData.amount;
            txn.description = txnData.description;
            txn.transactionDate = txnData.transactionDate;
            txn.bankDate = txnData.bankDate;
            txn.installmentNumber = txnData.installmentNumber;
            txn.totalInstallments = txnData.totalInstallments;
            txn.attachmentPath = txnData.attachmentPath;
            txn.syncStatus = 1;
          });
        }

        // Restaurar orçamentos (se existir no backup)
        if (backup.data.budgets && backup.data.budgets.length > 0) {
          console.log(
            `📥 Restaurando ${backup.data.budgets.length} orçamentos...`,
          );
          for (const budgetData of backup.data.budgets) {
            const newCategoryId = categoryIdMap.get(budgetData.categoryId);
            if (!newCategoryId) {
              console.warn(
                `⚠️ Categoria não encontrada para orçamento, pulando...`,
              );
              continue;
            }

            await database.get<Budget>('budgets').create(budget => {
              budget.userId = userId;
              budget.categoryId = newCategoryId;
              budget.budgetedAmount = budgetData.budgetedAmount;
              budget.alertAmount = budgetData.alertAmount;
              budget.isActive = budgetData.isActive !== false;
              budget.syncStatus = 1;
            });
          }
          console.log('✅ Orçamentos restaurados');
        }

        // NOVO v3.0: Restaurar investimentos
        const investmentIdMap = new Map();
        if (backup.data.investments && backup.data.investments.length > 0) {
          console.log(
            `📥 Restaurando ${backup.data.investments.length} investimentos...`,
          );
          for (const invData of backup.data.investments) {
            const newInvestment = await database.get<Investment>('investments').create(inv => {
              inv.userId = userId;
              inv.name = invData.name;
              inv.description = invData.description || '';
              inv.targetAmount = invData.targetAmount;
              inv.monthlyTarget = invData.monthlyTarget;
              inv.currentBalance = invData.currentBalance || 0;
              inv.interestRate = invData.interestRate;
              inv.startDate = invData.startDate;
              inv.targetDate = invData.targetDate;
              inv.isIndefinite = invData.isIndefinite || false;
              inv.color = invData.color || '#4CAF50';
              inv.icon = invData.icon || '💰';
              inv.isActive = invData.isActive !== false;
              inv.isCompleted = invData.isCompleted || false;
              inv.syncStatus = 1;
            });
            investmentIdMap.set(invData.id, newInvestment.id);
          }
          console.log('✅ Investimentos restaurados');

          // Restaurar transações de investimento
          if (
            backup.data.investmentTransactions &&
            backup.data.investmentTransactions.length > 0
          ) {
            console.log(
              `📥 Restaurando ${backup.data.investmentTransactions.length} movimentações de investimento...`,
            );
            for (const txnData of backup.data.investmentTransactions) {
              const newInvestmentId = investmentIdMap.get(txnData.investmentId);
              if (!newInvestmentId) {
                console.warn(
                  `⚠️ Investimento não encontrado para transação, pulando...`,
                );
                continue;
              }

              await database
                .get<InvestmentTransaction>('investment_transactions')
                .create(txn => {
                  txn.userId = userId;
                  txn.investmentId = newInvestmentId;
                  txn.type = txnData.type;
                  txn.amount = txnData.amount;
                  txn.description = txnData.description || '';
                  txn.transactionDate = txnData.transactionDate;
                  txn.balanceAfter = txnData.balanceAfter;
                  txn.syncStatus = 1;
                });
            }
            console.log('✅ Movimentações de investimento restauradas');
          }
        }
      });

      console.log('✅ Backup restaurado com sucesso');
    } catch (error) {
      console.error('❌ Erro ao restaurar backup:', error);
      throw error;
    }
  },

  // ============= PROJEÇÃO FINANCEIRA =============

  /**
   * Calcula projeção financeira para os próximos meses
   * @param userId - ID do usuário
   * @param monthsCount - Número de meses a projetar (6 ou 12)
   * @returns Array com dados de projeção mensal
   */
  async getProjectionData(
    userId: string,
    monthsCount: number = 6,
  ): Promise<any[]> {
    try {
      console.log(`📊 Calculando projeção para ${monthsCount} meses...`);

      // 1. Buscar saldo inicial (soma de todas as contas ativas)
      const accounts = await this.getUserAccounts(userId, true);
      const initialBalance = accounts.reduce(
        (sum, acc) => sum + acc.currentBalance,
        0,
      );
      console.log(`💰 Saldo inicial: R$ ${initialBalance.toFixed(2)}`);

      // 2. Buscar recorrências ativas
      const recurrences = await this.getUserRecurringRules(userId, true);
      console.log(`🔄 ${recurrences.length} recorrências ativas`);

      // 3. Buscar limites estimados (Goals tipo CATEGORY_LIMIT)
      const limitGoals = await this.getUserGoals(userId, true);
      const categoryLimits = limitGoals.filter(
        g => g.type === GoalType.CATEGORY_LIMIT,
      );
      const totalEstimatedLimits = categoryLimits.reduce(
        (sum, goal) => sum + goal.targetAmount,
        0,
      );
      console.log(
        `💸 Total de limites estimados (Goals): R$ ${totalEstimatedLimits.toFixed(
          2,
        )}`,
      );

      // 4. Calcular projeção mês a mês
      const projections = [];
      let currentBalance = initialBalance;
      const today = new Date();

      for (let i = 0; i < monthsCount; i++) {
        const projectionDate = new Date(
          today.getFullYear(),
          today.getMonth() + i,
          1,
        );
        const year = projectionDate.getFullYear();
        const month = projectionDate.getMonth() + 1;

        const monthData = await this.calculateMonthlyProjection(
          userId,
          year,
          month,
          currentBalance,
          recurrences,
          categoryLimits,
        );

        projections.push(monthData);
        currentBalance = monthData.projectedBalance;
      }

      console.log(`✅ Projeção calculada: ${projections.length} meses`);
      return projections;
    } catch (error) {
      console.error('❌ Erro ao calcular projeção:', error);
      return [];
    }
  },

  /**
   * Calcula quantas ocorrências de uma recorrência acontecem em um mês específico
   * Considera endDate e maxOccurrences para limitar
   */
  calculateRecurrenceOccurrencesInMonth(
    rule: RecurringRule,
    year: number,
    month: number,
  ): { count: number; totalAmount: number } {
    const firstDay = new Date(year, month - 1, 1);
    const lastDay = new Date(year, month, 0);
    const firstDayTimestamp = firstDay.getTime();
    const lastDayTimestamp = lastDay.getTime();

    // Verificar se a recorrência já começou
    if (rule.startDate > lastDayTimestamp) {
      return { count: 0, totalAmount: 0 };
    }

    // Verificar se a recorrência já terminou (por data)
    if (rule.endDate && rule.endDate < firstDayTimestamp) {
      return { count: 0, totalAmount: 0 };
    }

    // Calcular quantas ocorrências já aconteceram (para verificar maxOccurrences)
    let occurrencesSoFar = 0;
    if (rule.maxOccurrences && rule.maxOccurrences > 0) {
      // Calcular desde startDate até o início do mês atual
      let checkDate = new Date(rule.startDate);
      while (checkDate.getTime() < firstDayTimestamp) {
        occurrencesSoFar++;

        // Calcular próxima data
        const nextTimestamp = this.calculateNextOccurrence(
          checkDate,
          rule.frequency,
          rule.intervalValue,
        ).getTime();

        // Evitar loop infinito
        if (nextTimestamp <= checkDate.getTime()) {
          break;
        }

        checkDate = new Date(nextTimestamp);
      }

      // Se já atingiu o máximo, não há mais ocorrências
      if (occurrencesSoFar >= rule.maxOccurrences) {
        return { count: 0, totalAmount: 0 };
      }
    }

    // Calcular ocorrências neste mês
    let count = 0;
    let currentDate = new Date(Math.max(rule.startDate, firstDayTimestamp));

    // Se a recorrência começou antes deste mês, ajustar para a próxima ocorrência no mês
    if (rule.startDate < firstDayTimestamp) {
      // Começar da primeira ocorrência deste mês
      while (currentDate.getTime() < firstDayTimestamp) {
        const nextTimestamp = this.calculateNextOccurrence(
          currentDate,
          rule.frequency,
          rule.intervalValue,
        ).getTime();

        // Evitar loop infinito
        if (nextTimestamp <= currentDate.getTime()) {
          return { count: 0, totalAmount: 0 };
        }

        currentDate = new Date(nextTimestamp);
      }
    }

    // Contar ocorrências dentro do mês
    const maxIterations = 100; // Segurança contra loops infinitos
    let iterations = 0;

    while (
      currentDate.getTime() <= lastDayTimestamp &&
      iterations < maxIterations
    ) {
      iterations++;

      // Verificar se não ultrapassou endDate
      if (rule.endDate && currentDate.getTime() > rule.endDate) {
        break;
      }

      // Verificar se não ultrapassou maxOccurrences
      if (rule.maxOccurrences && rule.maxOccurrences > 0) {
        if (occurrencesSoFar + count >= rule.maxOccurrences) {
          break;
        }
      }

      count++;

      const nextTimestamp = this.calculateNextOccurrence(
        currentDate,
        rule.frequency,
        rule.intervalValue,
      ).getTime();

      // Evitar loop infinito
      if (nextTimestamp <= currentDate.getTime()) {
        break;
      }

      currentDate = new Date(nextTimestamp);
    }

    return {
      count,
      totalAmount: count * rule.amount,
    };
  },

  /**
   * Retorna detalhamento da projeção de um mês específico
   * Usado para exibir o que compõe receitas e despesas
   */
  async getProjectionMonthDetails(
    userId: string,
    year: number,
    month: number,
  ): Promise<{
    revenues: Array<{ name: string; amount: number; type: 'recurrence'; icon?: string }>;
    expenses: Array<{ name: string; amount: number; type: 'recurrence' | 'bill' | 'budget'; icon?: string; cardName?: string }>;
    totalRevenues: number;
    totalExpenses: number;
  }> {
    try {
      const revenues: Array<{ name: string; amount: number; type: 'recurrence'; icon?: string }> = [];
      const expenses: Array<{ name: string; amount: number; type: 'recurrence' | 'bill' | 'budget'; icon?: string; cardName?: string }> = [];

      // Período do mês
      const firstDay = new Date(year, month - 1, 1);
      const lastDay = new Date(year, month, 0);
      const lastDayTimestamp = lastDay.getTime();

      // 1. Buscar recorrências ativas
      const recurrences = await this.getUserRecurringRules(userId, true);
      const today = new Date();
      const isPastOrCurrentMonth =
        year < today.getFullYear() ||
        (year === today.getFullYear() && month <= today.getMonth() + 1);

      recurrences.forEach(rule => {
        if (isPastOrCurrentMonth && rule.nextOccurrenceDate > lastDayTimestamp) {
          return;
        }

        const { count, totalAmount } = this.calculateRecurrenceOccurrencesInMonth(rule, year, month);

        if (totalAmount > 0) {
          const item = {
            name: rule.name + (count > 1 ? ` (${count}x)` : ''),
            amount: totalAmount,
            type: 'recurrence' as const,
            icon: rule.type === TransactionType.INCOME ? '💰' : '📋',
          };

          if (rule.type === TransactionType.INCOME) {
            revenues.push(item);
          } else if (rule.type === TransactionType.EXPENSE) {
            expenses.push(item);
          }
        }
      });

      // 2. Buscar faturas de cartão com vencimento neste mês
      const allBills = await this.getAllCreditCardBills(userId);
      const billsInMonth = allBills.filter(bill => {
        const dueDate = new Date(bill.dueDate);
        return (
          dueDate.getFullYear() === year &&
          dueDate.getMonth() + 1 === month &&
          bill.status !== 3
        );
      });

      for (const bill of billsInMonth) {
        const card = await database.get<CreditCard>('credit_cards').find(bill.creditCardId);
        expenses.push({
          name: `Fatura ${bill.monthYearLabel}`,
          amount: bill.totalAmount,
          type: 'bill',
          icon: '💳',
          cardName: card.name,
        });
      }

      // 3. Buscar orçamentos ativos
      const budgets = await this.getUserBudgets(userId, true);
      const categories = await this.getUserCategories(userId);
      const categoryMap = new Map(categories.map(c => [c.id, c]));

      const todayYear = today.getFullYear();
      const todayMonth = today.getMonth() + 1;
      const isCurrentOrPastMonth = (year < todayYear) || (year === todayYear && month <= todayMonth);

      for (const budget of budgets) {
        const category = categoryMap.get(budget.categoryId);
        let budgetValue: number;

        if (isCurrentOrPastMonth) {
          const consumption = await this.getBudgetConsumption(budget.id, year, month);
          budgetValue = consumption.remaining;
        } else {
          budgetValue = budget.budgetedAmount;
        }

        if (budgetValue > 0) {
          expenses.push({
            name: category ? category.name : 'Orçamento',
            amount: budgetValue,
            type: 'budget',
            icon: category?.icon || '📊',
          });
        }
      }

      // Calcular totais
      const totalRevenues = revenues.reduce((sum, r) => sum + r.amount, 0);
      const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

      // Ordenar por valor (maior primeiro)
      revenues.sort((a, b) => b.amount - a.amount);
      expenses.sort((a, b) => b.amount - a.amount);

      return {
        revenues,
        expenses,
        totalRevenues: Math.round(totalRevenues * 100) / 100,
        totalExpenses: Math.round(totalExpenses * 100) / 100,
      };
    } catch (error) {
      console.error('❌ Erro ao buscar detalhes da projeção:', error);
      return { revenues: [], expenses: [], totalRevenues: 0, totalExpenses: 0 };
    }
  },

  /**
   * Calcula projeção para um mês específico
   */
  async calculateMonthlyProjection(
    userId: string,
    year: number,
    month: number,
    initialBalance: number,
    recurrences: RecurringRule[],
    categoryLimits: Goal[],
  ): Promise<any> {
    try {
      // Período do mês
      const firstDay = new Date(year, month - 1, 1);
      const lastDay = new Date(year, month, 0);
      const firstDayTimestamp = firstDay.getTime();
      const lastDayTimestamp = lastDay.getTime();

      // Calcular receitas e despesas recorrentes do mês
      let revenues = 0;
      let expenses = 0;

      // 🔴 CORREÇÃO: Filtrar recorrências que já foram processadas
      // Se nextOccurrenceDate está APÓS o final do mês, a recorrência já foi processada neste mês
      const today = new Date();
      const isPastOrCurrentMonth =
        year < today.getFullYear() ||
        (year === today.getFullYear() && month <= today.getMonth() + 1);

      recurrences.forEach(rule => {
        // Se estamos projetando um mês passado ou atual
        // E a próxima ocorrência já está no futuro (após este mês)
        // Significa que a recorrência deste mês já foi processada
        if (
          isPastOrCurrentMonth &&
          rule.nextOccurrenceDate > lastDayTimestamp
        ) {
          // Já foi processada neste mês, não contar
          return;
        }

        const { totalAmount } = this.calculateRecurrenceOccurrencesInMonth(
          rule,
          year,
          month,
        );

        if (totalAmount > 0) {
          if (rule.type === TransactionType.INCOME) {
            revenues += totalAmount;
          } else if (rule.type === TransactionType.EXPENSE) {
            expenses += totalAmount;
          }
        }
      });

      // Adicionar limites das metas ativas no período
      const limitsInMonth = categoryLimits.filter(goal => {
        return (
          goal.startDate <= lastDayTimestamp &&
          goal.endDate >= firstDayTimestamp
        );
      });
      // Verificar se estamos projetando o mês atual ou passado (reutilizar variável today)
      const todayYear = today.getFullYear();
      const todayMonth = today.getMonth() + 1; // 1-12
      const isCurrentOrPastMonth = (year < todayYear) || (year === todayYear && month <= todayMonth);

      const estimatedLimits = limitsInMonth.reduce(
        (sum, goal) => {
          let remaining;
          
          if (isCurrentOrPastMonth) {
            // Mês atual ou passado: usar o que ainda resta (descontar o já gasto)
            remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
          } else {
            // Mês futuro: usar valor total (ainda não gastou nada neste mês)
            remaining = goal.targetAmount;
          }
          
          return sum + remaining;
        },
        0,
      );
      expenses += estimatedLimits;

      // Buscar orçamentos ativos e adicionar à projeção
      const budgets = await this.getUserBudgets(userId, true);
      let budgetExpenses = 0;

      for (const budget of budgets) {
        if (isCurrentOrPastMonth) {
          // Mês atual ou passado: usar o que ainda resta (orçamento - consumido)
          const consumption = await this.getBudgetConsumption(budget.id, year, month);
          budgetExpenses += consumption.remaining;
        } else {
          // Mês futuro: usar valor total do orçamento
          budgetExpenses += budget.budgetedAmount;
        }
      }
      expenses += budgetExpenses;

      // Buscar faturas de cartão com vencimento neste mês
      const allBills = await this.getAllCreditCardBills(userId);
      const billsInMonth = allBills.filter(bill => {
        const dueDate = new Date(bill.dueDate);
        return (
          dueDate.getFullYear() === year &&
          dueDate.getMonth() + 1 === month &&
          bill.status !== 3 // Não considerar faturas já pagas
        );
      });

      const billsTotal = billsInMonth.reduce(
        (sum, bill) => sum + bill.totalAmount,
        0,
      );
      expenses += billsTotal;

      // Calcular saldo projetado
      const projectedBalance = initialBalance + revenues - expenses;
      const isPositive = projectedBalance >= 0;

      // Calcular sobra (se houver)
      const surplus =
        projectedBalance > initialBalance
          ? projectedBalance - initialBalance
          : 0;

      // Nome do mês em português
      const monthNames = [
        'Jan',
        'Fev',
        'Mar',
        'Abr',
        'Mai',
        'Jun',
        'Jul',
        'Ago',
        'Set',
        'Out',
        'Nov',
        'Dez',
      ];
      const monthName = monthNames[month - 1];

      return {
        month,
        year,
        monthName,
        revenues: Math.round(revenues * 100) / 100,
        expenses: Math.round(expenses * 100) / 100,
        projectedBalance: Math.round(projectedBalance * 100) / 100,
        isPositive,
        surplus: Math.round(surplus * 100) / 100,
      };
    } catch (error) {
      console.error('❌ Erro ao calcular projeção mensal:', error);
      return {
        month,
        year,
        monthName: 'Erro',
        revenues: 0,
        expenses: 0,
        projectedBalance: 0,
        isPositive: false,
        surplus: 0,
      };
    }
  },

  // ============= RE-AGENDAMENTO DE NOTIFICAÇÕES =============

  /**
   * Re-agenda todas as notificações de faturas, metas e recorrências
   * Útil para registros antigos ou quando o usuário ativa/desativa notificações
   */
  async rescheduleAllNotifications(userId: string): Promise<{
    bills: number;
    goals: number;
    recurrences: number;
  }> {
    try {
      console.log('🔔 Iniciando re-agendamento de todas as notificações...');

      const prefs = await PreferencesService.getNotificationPreferences();
      let billsCount = 0;
      let goalsCount = 0;
      let recurrencesCount = 0;

      // 1. Re-agendar notificações de FATURAS
      if (prefs.billNotifications) {
        console.log('💳 Re-agendando notificações de faturas...');
        
        const allBills = await this.getAllCreditCardBills(userId);
        const openBills = allBills.filter(
          bill => bill.status === 1 || bill.status === 2, // Abertas ou Fechadas (não pagas)
        );

        for (const bill of openBills) {
          const card = await database
            .get<CreditCard>('credit_cards')
            .find(bill.creditCardId);
          
          const dueDate = new Date(bill.dueDate);
          
          // Cancelar notificações antigas
          NotificationService.cancelBillNotifications(bill.referenceMonth);
          
          // Agendar novas notificações
          NotificationService.scheduleBillDueSoon(
            bill.referenceMonth,
            card.name,
            dueDate,
            bill.totalAmount,
          );
          
          NotificationService.scheduleBillDueToday(
            bill.referenceMonth,
            card.name,
            dueDate,
            bill.totalAmount,
          );
          
          billsCount++;
        }
        
        console.log(`✅ ${billsCount} faturas re-agendadas`);
      }

      // 2. Re-agendar notificações de METAS
      if (prefs.goalNotifications) {
        console.log('🎯 Re-agendando notificações de metas...');
        
        const activeGoals = await this.getUserGoals(userId, true);
        const now = Date.now();

        for (const goal of activeGoals) {
          // Só agendar se o prazo ainda não passou
          if (goal.endDate > now) {
            // Cancelar notificação antiga
            NotificationService.cancelGoalNotification(Number(goal.id));
            
            // Agendar nova notificação
            NotificationService.scheduleGoalDeadline(
              Number(goal.id),
              goal.name,
              new Date(goal.endDate),
            );
            
            goalsCount++;
          }
        }
        
        console.log(`✅ ${goalsCount} metas re-agendadas`);
      }

      // 3. Re-agendar notificações de RECORRÊNCIAS
      if (prefs.recurringNotifications) {
        console.log('🔄 Re-agendando notificações de recorrências...');
        
        const activeRules = await this.getUserRecurringRules(userId, true);
        const now = Date.now();

        for (const rule of activeRules) {
          // Só agendar se a próxima ocorrência é futura
          if (rule.nextOccurrenceDate > now) {
            // Cancelar notificações antigas
            NotificationService.cancelRecurringNotification(Number(rule.id));
            
            // Agendar novas notificações
            NotificationService.scheduleRecurringReminder(
              Number(rule.id),
              rule.name,
              new Date(rule.nextOccurrenceDate),
              rule.amount,
            );
            
            recurrencesCount++;
          }
        }
        
        console.log(`✅ ${recurrencesCount} recorrências re-agendadas`);
      }

      console.log(`🎉 Re-agendamento concluído: ${billsCount} faturas, ${goalsCount} metas, ${recurrencesCount} recorrências`);

      return {
        bills: billsCount,
        goals: goalsCount,
        recurrences: recurrencesCount,
      };
    } catch (error) {
      console.error('❌ Erro ao re-agendar notificações:', error);
      throw error;
    }
  },

  // ============= ORÇAMENTOS MENSAIS =============

  /**
   * Busca orçamentos do usuário
   */
  async getUserBudgets(userId: string, activeOnly: boolean = true): Promise<Budget[]> {
    try {
      const conditions = [Q.where('user_id', userId)];

      if (activeOnly) {
        conditions.push(Q.where('is_active', true));
      }

      return await database
        .get<Budget>('budgets')
        .query(...conditions)
        .fetch();
    } catch (error) {
      console.error('❌ Error getting budgets:', error);
      return [];
    }
  },

  /**
   * Busca orçamento por categoria
   */
  async getBudgetByCategory(userId: string, categoryId: string): Promise<Budget | null> {
    try {
      const budgets = await database
        .get<Budget>('budgets')
        .query(
          Q.where('user_id', userId),
          Q.where('category_id', categoryId),
          Q.where('is_active', true),
        )
        .fetch();

      return budgets.length > 0 ? budgets[0] : null;
    } catch (error) {
      console.error('❌ Error getting budget by category:', error);
      return null;
    }
  },

  /**
   * Cria novo orçamento
   * Validações:
   * - budgetedAmount deve ser positivo
   * - alertAmount deve ser positivo e menor que budgetedAmount
   * - Não pode ter dois orçamentos ativos para mesma categoria
   */
  async createBudget(budgetData: {
    userId: string;
    categoryId: string;
    budgetedAmount: number;
    alertAmount?: number;
  }): Promise<Budget> {
    // Validações
    if (!Validations.isPositiveAmount(budgetData.budgetedAmount)) {
      throw new Error('Valor do orçamento deve ser positivo');
    }

    if (budgetData.alertAmount !== undefined) {
      if (!Validations.isPositiveAmount(budgetData.alertAmount)) {
        throw new Error('Valor de alerta deve ser positivo');
      }
      if (budgetData.alertAmount >= budgetData.budgetedAmount) {
        throw new Error('Valor de alerta deve ser menor que o valor do orçamento');
      }
    }

    // Verificar se já existe orçamento ativo para esta categoria
    const existingBudget = await this.getBudgetByCategory(
      budgetData.userId,
      budgetData.categoryId,
    );

    if (existingBudget) {
      throw new Error('Já existe um orçamento ativo para esta categoria');
    }

    return await database.write(async () => {
      return await database.get<Budget>('budgets').create(budget => {
        budget.userId = budgetData.userId;
        budget.categoryId = budgetData.categoryId;
        budget.budgetedAmount = budgetData.budgetedAmount;
        budget.alertAmount = budgetData.alertAmount;
        budget.isActive = true;
        budget.syncStatus = 1;
      });
    });
  },

  /**
   * Atualiza orçamento existente
   */
  async updateBudget(
    budgetId: string,
    updates: {
      budgetedAmount?: number;
      alertAmount?: number | null;
    },
  ): Promise<Budget> {
    // Validações
    if (
      updates.budgetedAmount !== undefined &&
      !Validations.isPositiveAmount(updates.budgetedAmount)
    ) {
      throw new Error('Valor do orçamento deve ser positivo');
    }

    return await database.write(async () => {
      const budget = await database.get<Budget>('budgets').find(budgetId);

      // Validar alertAmount
      const finalBudgetedAmount = updates.budgetedAmount ?? budget.budgetedAmount;
      if (updates.alertAmount !== undefined && updates.alertAmount !== null) {
        if (!Validations.isPositiveAmount(updates.alertAmount)) {
          throw new Error('Valor de alerta deve ser positivo');
        }
        if (updates.alertAmount >= finalBudgetedAmount) {
          throw new Error('Valor de alerta deve ser menor que o valor do orçamento');
        }
      }

      await budget.update(() => {
        if (updates.budgetedAmount !== undefined) {
          budget.budgetedAmount = updates.budgetedAmount;
        }
        if (updates.alertAmount !== undefined) {
          budget.alertAmount = updates.alertAmount === null ? undefined : updates.alertAmount;
        }
        budget.syncStatus = 1;
      });

      return budget;
    });
  },

  /**
   * Desativa orçamento (soft delete)
   */
  async deleteBudget(budgetId: string): Promise<void> {
    await database.write(async () => {
      const budget = await database.get<Budget>('budgets').find(budgetId);
      await budget.update(() => {
        budget.isActive = false;
        budget.syncStatus = 1;
      });
    });
  },

  /**
   * Calcula consumo do orçamento em um mês específico
   * Considera:
   * - Despesas em conta pela transactionDate
   * - Despesas no cartão pela competência da fatura (referenceMonth)
   */
  async getBudgetConsumption(
    budgetId: string,
    year: number,
    month: number,
  ): Promise<{
    budgetedAmount: number;
    alertAmount?: number;
    consumed: number;
    remaining: number;
    percentage: number;
    status: 'ok' | 'alert' | 'exceeded';
    transactions: Transaction[];
  }> {
    try {
      const budget = await database.get<Budget>('budgets').find(budgetId);
      const referenceMonth = year * 100 + month;

      // 1. Buscar despesas em CONTA no mês (pela transactionDate)
      const firstDay = new Date(year, month - 1, 1).getTime();
      const lastDay = new Date(year, month, 0, 23, 59, 59).getTime();

      const accountExpenses = await database
        .get<Transaction>('transactions')
        .query(
          Q.where('user_id', budget.userId),
          Q.where('category_id', budget.categoryId),
          Q.where('type', TransactionType.EXPENSE),
          Q.where('credit_card_id', null),
          Q.where('transaction_date', Q.gte(firstDay)),
          Q.where('transaction_date', Q.lte(lastDay)),
        )
        .fetch();

      // 2. Buscar despesas em CARTÃO pela competência da fatura
      const cardExpenses = await database
        .get<Transaction>('transactions')
        .query(
          Q.where('user_id', budget.userId),
          Q.where('category_id', budget.categoryId),
          Q.where('type', TransactionType.EXPENSE),
          Q.where('credit_card_id', Q.notEq(null)),
        )
        .fetch();

      // Filtrar despesas de cartão pela competência da fatura
      const filteredCardExpenses: Transaction[] = [];
      for (const txn of cardExpenses) {
        if (!txn.creditCardId) continue;
        try {
          const card = await database
            .get<CreditCard>('credit_cards')
            .find(txn.creditCardId);
          const { referenceMonth: txnRefMonth } = this.calculateBillPeriod(
            new Date(txn.transactionDate),
            card,
          );
          if (txnRefMonth === referenceMonth) {
            filteredCardExpenses.push(txn);
          }
        } catch (e) {
          // Cartão não encontrado, ignorar transação
        }
      }

      // 3. Calcular totais
      const allTransactions = [...accountExpenses, ...filteredCardExpenses];
      const consumed = allTransactions.reduce((sum, txn) => sum + txn.amount, 0);
      const remaining = Math.max(0, budget.budgetedAmount - consumed);
      const percentage =
        budget.budgetedAmount > 0 ? (consumed / budget.budgetedAmount) * 100 : 0;

      // 4. Determinar status
      let status: 'ok' | 'alert' | 'exceeded' = 'ok';
      if (consumed >= budget.budgetedAmount) {
        status = 'exceeded';
      } else if (budget.alertAmount && consumed >= budget.alertAmount) {
        status = 'alert';
      }

      return {
        budgetedAmount: budget.budgetedAmount,
        alertAmount: budget.alertAmount,
        consumed: Math.round(consumed * 100) / 100,
        remaining: Math.round(remaining * 100) / 100,
        percentage: Math.round(percentage * 100) / 100,
        status,
        transactions: allTransactions,
      };
    } catch (error) {
      console.error('❌ Error getting budget consumption:', error);
      throw error;
    }
  },

  /**
   * Valida se um novo lançamento ultrapassa orçamento
   * Retorna status e mensagens de alerta
   */
  async validateBudgetForTransaction(
    userId: string,
    categoryId: string,
    amount: number,
    competenceYear: number,
    competenceMonth: number,
  ): Promise<{
    hasBudget: boolean;
    currentConsumed: number;
    newTotal: number;
    budgetedAmount: number;
    alertAmount?: number;
    status: 'ok' | 'alert' | 'exceeded';
    message?: string;
  }> {
    try {
      // Buscar orçamento para a categoria
      const budget = await this.getBudgetByCategory(userId, categoryId);

      if (!budget) {
        return {
          hasBudget: false,
          currentConsumed: 0,
          newTotal: amount,
          budgetedAmount: 0,
          status: 'ok',
        };
      }

      // Calcular consumo atual
      const consumption = await this.getBudgetConsumption(
        budget.id,
        competenceYear,
        competenceMonth,
      );

      const newTotal = consumption.consumed + amount;

      // Determinar status após o lançamento
      let status: 'ok' | 'alert' | 'exceeded' = 'ok';
      let message: string | undefined;

      if (newTotal >= budget.budgetedAmount) {
        status = 'exceeded';
        message = `Orçamento será ultrapassado! Limite: R$ ${budget.budgetedAmount.toFixed(2)}, Total após lançamento: R$ ${newTotal.toFixed(2)}`;
      } else if (budget.alertAmount && newTotal >= budget.alertAmount) {
        status = 'alert';
        message = `Alerta de orçamento! Alerta em: R$ ${budget.alertAmount.toFixed(2)}, Total após lançamento: R$ ${newTotal.toFixed(2)}`;
      }

      return {
        hasBudget: true,
        currentConsumed: consumption.consumed,
        newTotal: Math.round(newTotal * 100) / 100,
        budgetedAmount: budget.budgetedAmount,
        alertAmount: budget.alertAmount,
        status,
        message,
      };
    } catch (error) {
      console.error('❌ Error validating budget for transaction:', error);
      return {
        hasBudget: false,
        currentConsumed: 0,
        newTotal: amount,
        budgetedAmount: 0,
        status: 'ok',
      };
    }
  },

  // ============= INVESTIMENTOS =============

  /**
   * Lista investimentos do usuário
   */
  async getUserInvestments(
    userId: string,
    includeInactive: boolean = false,
  ): Promise<Investment[]> {
    try {
      const conditions = [Q.where('user_id', userId)];

      if (!includeInactive) {
        conditions.push(Q.where('is_active', true));
      }

      return await database
        .get<Investment>('investments')
        .query(...conditions, Q.sortBy('name', Q.asc))
        .fetch();
    } catch (error) {
      console.error('❌ Error getting investments:', error);
      return [];
    }
  },

  /**
   * Busca investimento por ID
   */
  async getInvestmentById(investmentId: string): Promise<Investment | null> {
    try {
      return await database.get<Investment>('investments').find(investmentId);
    } catch (error) {
      console.error('❌ Error getting investment:', error);
      return null;
    }
  },

  /**
   * Cria novo investimento
   */
  async createInvestment(investmentData: {
    userId: string;
    name: string;
    description?: string;
    targetAmount?: number;
    monthlyTarget?: number;
    interestRate?: number;
    startDate?: Date;
    targetDate?: Date;
    isIndefinite?: boolean;
    color?: string;
    icon?: string;
  }): Promise<Investment> {
    // Validações
    if (!investmentData.name || investmentData.name.trim() === '') {
      throw new Error('Nome do investimento é obrigatório');
    }

    if (
      investmentData.targetAmount !== undefined &&
      investmentData.targetAmount <= 0
    ) {
      throw new Error('Valor alvo deve ser positivo');
    }

    if (
      investmentData.monthlyTarget !== undefined &&
      investmentData.monthlyTarget <= 0
    ) {
      throw new Error('Aporte mensal deve ser positivo');
    }

    if (
      investmentData.interestRate !== undefined &&
      investmentData.interestRate < 0
    ) {
      throw new Error('Taxa de juros não pode ser negativa');
    }

    const startDate = investmentData.startDate || new Date();

    // Se tem data alvo, validar que é futura
    if (investmentData.targetDate && investmentData.targetDate <= startDate) {
      throw new Error('Data alvo deve ser posterior à data de início');
    }

    return await database.write(async () => {
      return await database.get<Investment>('investments').create(inv => {
        inv.userId = investmentData.userId;
        inv.name = investmentData.name.trim();
        inv.description = investmentData.description || '';
        inv.targetAmount = investmentData.targetAmount;
        inv.monthlyTarget = investmentData.monthlyTarget;
        inv.currentBalance = 0;
        inv.interestRate = investmentData.interestRate;
        inv.startDate = startDate.getTime();
        inv.targetDate = investmentData.targetDate?.getTime();
        inv.isIndefinite = investmentData.isIndefinite ?? !investmentData.targetDate;
        inv.color = investmentData.color || '#4CAF50';
        inv.icon = investmentData.icon || '💰';
        inv.isActive = true;
        inv.isCompleted = false;
        inv.syncStatus = 1;
      });
    });
  },

  /**
   * Atualiza investimento
   */
  async updateInvestment(
    investmentId: string,
    updates: {
      name?: string;
      description?: string;
      targetAmount?: number | null;
      monthlyTarget?: number | null;
      interestRate?: number | null;
      targetDate?: Date | null;
      isIndefinite?: boolean;
      color?: string;
      icon?: string;
    },
  ): Promise<Investment> {
    // Validações
    if (updates.name !== undefined && updates.name.trim() === '') {
      throw new Error('Nome do investimento é obrigatório');
    }

    if (
      updates.targetAmount !== undefined &&
      updates.targetAmount !== null &&
      updates.targetAmount <= 0
    ) {
      throw new Error('Valor alvo deve ser positivo');
    }

    if (
      updates.monthlyTarget !== undefined &&
      updates.monthlyTarget !== null &&
      updates.monthlyTarget <= 0
    ) {
      throw new Error('Aporte mensal deve ser positivo');
    }

    if (
      updates.interestRate !== undefined &&
      updates.interestRate !== null &&
      updates.interestRate < 0
    ) {
      throw new Error('Taxa de juros não pode ser negativa');
    }

    return await database.write(async () => {
      const investment = await database
        .get<Investment>('investments')
        .find(investmentId);

      await investment.update(() => {
        if (updates.name !== undefined) investment.name = updates.name.trim();
        if (updates.description !== undefined)
          investment.description = updates.description;
        if (updates.targetAmount !== undefined)
          investment.targetAmount = updates.targetAmount ?? undefined;
        if (updates.monthlyTarget !== undefined)
          investment.monthlyTarget = updates.monthlyTarget ?? undefined;
        if (updates.interestRate !== undefined)
          investment.interestRate = updates.interestRate ?? undefined;
        if (updates.targetDate !== undefined)
          investment.targetDate = updates.targetDate?.getTime();
        if (updates.isIndefinite !== undefined)
          investment.isIndefinite = updates.isIndefinite;
        if (updates.color !== undefined) investment.color = updates.color;
        if (updates.icon !== undefined) investment.icon = updates.icon;
        investment.syncStatus = 1;
      });

      return investment;
    });
  },

  /**
   * Desativa investimento (soft delete)
   * Só permite se saldo for zero
   */
  async deleteInvestment(investmentId: string): Promise<void> {
    const investment = await database
      .get<Investment>('investments')
      .find(investmentId);

    if (investment.currentBalance > 0) {
      throw new Error(
        'Não é possível excluir investimento com saldo. Resgate o valor primeiro.',
      );
    }

    await database.write(async () => {
      await investment.update(() => {
        investment.isActive = false;
        investment.syncStatus = 1;
      });
    });
  },

  // ============= TRANSAÇÕES DE INVESTIMENTO =============

  /**
   * Lista transações de um investimento
   */
  async getInvestmentTransactions(
    investmentId: string,
  ): Promise<InvestmentTransaction[]> {
    try {
      return await database
        .get<InvestmentTransaction>('investment_transactions')
        .query(
          Q.where('investment_id', investmentId),
          Q.sortBy('transaction_date', Q.desc),
        )
        .fetch();
    } catch (error) {
      console.error('❌ Error getting investment transactions:', error);
      return [];
    }
  },

  /**
   * Lista transações de um investimento em um mês específico
   */
  async getInvestmentTransactionsByMonth(
    investmentId: string,
    year: number,
    month: number,
  ): Promise<InvestmentTransaction[]> {
    try {
      const firstDay = new Date(year, month - 1, 1).getTime();
      const lastDay = new Date(year, month, 0, 23, 59, 59).getTime();

      return await database
        .get<InvestmentTransaction>('investment_transactions')
        .query(
          Q.where('investment_id', investmentId),
          Q.where('transaction_date', Q.gte(firstDay)),
          Q.where('transaction_date', Q.lte(lastDay)),
          Q.sortBy('transaction_date', Q.desc),
        )
        .fetch();
    } catch (error) {
      console.error('❌ Error getting investment transactions by month:', error);
      return [];
    }
  },

  /**
   * Cria aporte (contribution)
   * Se accountId for informado, cria uma transação de DESPESA na conta (dinheiro sai da conta -> investimento)
   */
  async createContribution(
    investmentId: string,
    amount: number,
    description?: string,
    transactionDate?: Date,
    accountId?: string,
  ): Promise<InvestmentTransaction> {
    if (!Validations.isPositiveAmount(amount)) {
      throw new Error('Valor do aporte deve ser positivo');
    }

    const investment = await database
      .get<Investment>('investments')
      .find(investmentId);

    // Se tiver conta, verificar saldo
    let account: Account | null = null;
    if (accountId) {
      account = await database.get<Account>('accounts').find(accountId);
      if (account.currentBalance < amount) {
        throw new Error(`Saldo insuficiente na conta. Disponível: R$ ${account.currentBalance.toFixed(2)}`);
      }
    }

    const txDate = transactionDate || new Date();
    const newBalance = investment.currentBalance + amount;
    const descText = description || `Aporte - ${investment.name}`;

    return await database.write(async () => {
      // Criar transação de investimento
      const invTransaction = await database
        .get<InvestmentTransaction>('investment_transactions')
        .create(txn => {
          txn.userId = investment.userId;
          txn.investmentId = investmentId;
          txn.type = InvestmentTransactionType.CONTRIBUTION;
          txn.amount = amount;
          txn.description = descText;
          txn.transactionDate = txDate.getTime();
          txn.balanceAfter = newBalance;
          txn.syncStatus = 1;
        });

      // Se tiver conta, criar transação de DESPESA e atualizar saldo
      if (account) {
        // Criar transação na conta (DESPESA - dinheiro sai da conta)
        await database.get<Transaction>('transactions').create(txn => {
          txn.userId = investment.userId;
          txn.accountId = accountId!;
          txn.type = TransactionType.EXPENSE;
          txn.amount = amount;
          txn.description = descText;
          txn.transactionDate = txDate.getTime();
          txn.syncStatus = 1;
        });

        // Atualizar saldo da conta
        await account.update(() => {
          account!.currentBalance -= amount;
          account!.syncStatus = 1;
        });
      }

      // Atualizar saldo do investimento
      await investment.update(() => {
        investment.currentBalance = newBalance;
        if (
          investment.targetAmount &&
          newBalance >= investment.targetAmount
        ) {
          investment.isCompleted = true;
        }
        investment.syncStatus = 1;
      });

      console.log(`✅ Aporte criado: R$ ${amount.toFixed(2)}${account ? ` (da conta ${account.name})` : ''}`);
      return invTransaction;
    });
  },

  /**
   * Cria resgate (withdrawal)
   * Se accountId for informado, cria uma transação de RECEITA na conta (dinheiro entra na conta <- investimento)
   */
  async createWithdrawal(
    investmentId: string,
    amount: number,
    description?: string,
    transactionDate?: Date,
    accountId?: string,
  ): Promise<InvestmentTransaction> {
    if (!Validations.isPositiveAmount(amount)) {
      throw new Error('Valor do resgate deve ser positivo');
    }

    const investment = await database
      .get<Investment>('investments')
      .find(investmentId);

    if (amount > investment.currentBalance) {
      throw new Error(
        `Saldo insuficiente no investimento. Disponível: R$ ${investment.currentBalance.toFixed(2)}`,
      );
    }

    // Se tiver conta, buscar para atualizar
    let account: Account | null = null;
    if (accountId) {
      account = await database.get<Account>('accounts').find(accountId);
    }

    const txDate = transactionDate || new Date();
    const newBalance = investment.currentBalance - amount;
    const descText = description || `Resgate - ${investment.name}`;

    return await database.write(async () => {
      // Criar transação de investimento
      const invTransaction = await database
        .get<InvestmentTransaction>('investment_transactions')
        .create(txn => {
          txn.userId = investment.userId;
          txn.investmentId = investmentId;
          txn.type = InvestmentTransactionType.WITHDRAWAL;
          txn.amount = amount;
          txn.description = descText;
          txn.transactionDate = txDate.getTime();
          txn.balanceAfter = newBalance;
          txn.syncStatus = 1;
        });

      // Se tiver conta, criar transação de RECEITA e atualizar saldo
      if (account) {
        // Criar transação na conta (RECEITA - dinheiro entra na conta)
        await database.get<Transaction>('transactions').create(txn => {
          txn.userId = investment.userId;
          txn.accountId = accountId!;
          txn.type = TransactionType.INCOME;
          txn.amount = amount;
          txn.description = descText;
          txn.transactionDate = txDate.getTime();
          txn.syncStatus = 1;
        });

        // Atualizar saldo da conta
        await account.update(() => {
          account!.currentBalance += amount;
          account!.syncStatus = 1;
        });
      }

      // Atualizar saldo do investimento
      await investment.update(() => {
        investment.currentBalance = newBalance;
        if (investment.isCompleted && investment.targetAmount) {
          if (newBalance < investment.targetAmount) {
            investment.isCompleted = false;
          }
        }
        investment.syncStatus = 1;
      });

      console.log(`✅ Resgate criado: R$ ${amount.toFixed(2)}${account ? ` (para conta ${account.name})` : ''}`);
      return invTransaction;
    });
  },

  /**
   * Registra juros (interest)
   */
  async createInterest(
    investmentId: string,
    amount: number,
    description?: string,
    transactionDate?: Date,
  ): Promise<InvestmentTransaction> {
    if (!Validations.isPositiveAmount(amount)) {
      throw new Error('Valor dos juros deve ser positivo');
    }

    const investment = await database
      .get<Investment>('investments')
      .find(investmentId);

    const txDate = transactionDate || new Date();
    const newBalance = investment.currentBalance + amount;

    return await database.write(async () => {
      // Criar transação
      const transaction = await database
        .get<InvestmentTransaction>('investment_transactions')
        .create(txn => {
          txn.userId = investment.userId;
          txn.investmentId = investmentId;
          txn.type = InvestmentTransactionType.INTEREST;
          txn.amount = amount;
          txn.description = description || 'Juros';
          txn.transactionDate = txDate.getTime();
          txn.balanceAfter = newBalance;
          txn.syncStatus = 1;
        });

      // Atualizar saldo do investimento
      await investment.update(() => {
        investment.currentBalance = newBalance;
        // Verificar se atingiu a meta
        if (
          investment.targetAmount &&
          newBalance >= investment.targetAmount
        ) {
          investment.isCompleted = true;
        }
        investment.syncStatus = 1;
      });

      console.log(`✅ Juros registrado: R$ ${amount.toFixed(2)}`);
      return transaction;
    });
  },

  /**
   * Registra correção monetária (adjustment)
   * Pode ser positiva ou negativa
   */
  async createAdjustment(
    investmentId: string,
    amount: number,
    description?: string,
    transactionDate?: Date,
  ): Promise<InvestmentTransaction> {
    if (amount === 0) {
      throw new Error('Valor da correção não pode ser zero');
    }

    const investment = await database
      .get<Investment>('investments')
      .find(investmentId);

    const txDate = transactionDate || new Date();
    const newBalance = investment.currentBalance + amount;

    // Não permitir saldo negativo
    if (newBalance < 0) {
      throw new Error(
        `Correção inválida. Saldo não pode ficar negativo. Atual: R$ ${investment.currentBalance.toFixed(2)}`,
      );
    }

    return await database.write(async () => {
      // Criar transação
      const transaction = await database
        .get<InvestmentTransaction>('investment_transactions')
        .create(txn => {
          txn.userId = investment.userId;
          txn.investmentId = investmentId;
          txn.type = InvestmentTransactionType.ADJUSTMENT;
          txn.amount = amount;
          txn.description = description || 'Correção monetária';
          txn.transactionDate = txDate.getTime();
          txn.balanceAfter = newBalance;
          txn.syncStatus = 1;
        });

      // Atualizar saldo do investimento
      await investment.update(() => {
        investment.currentBalance = newBalance;
        // Verificar se atingiu a meta
        if (
          investment.targetAmount &&
          newBalance >= investment.targetAmount
        ) {
          investment.isCompleted = true;
        } else if (investment.isCompleted && investment.targetAmount) {
          if (newBalance < investment.targetAmount) {
            investment.isCompleted = false;
          }
        }
        investment.syncStatus = 1;
      });

      console.log(`✅ Correção registrada: R$ ${amount.toFixed(2)}`);
      return transaction;
    });
  },

  // ============= CÁLCULOS DE INVESTIMENTO =============

  /**
   * Calcula total de aportes de um investimento
   */
  async getTotalContributions(investmentId: string): Promise<number> {
    try {
      const transactions = await database
        .get<InvestmentTransaction>('investment_transactions')
        .query(
          Q.where('investment_id', investmentId),
          Q.where('type', InvestmentTransactionType.CONTRIBUTION),
        )
        .fetch();

      return transactions.reduce((sum, txn) => sum + txn.amount, 0);
    } catch (error) {
      console.error('❌ Error calculating total contributions:', error);
      return 0;
    }
  },

  /**
   * Calcula total de resgates de um investimento
   */
  async getTotalWithdrawals(investmentId: string): Promise<number> {
    try {
      const transactions = await database
        .get<InvestmentTransaction>('investment_transactions')
        .query(
          Q.where('investment_id', investmentId),
          Q.where('type', InvestmentTransactionType.WITHDRAWAL),
        )
        .fetch();

      return transactions.reduce((sum, txn) => sum + txn.amount, 0);
    } catch (error) {
      console.error('❌ Error calculating total withdrawals:', error);
      return 0;
    }
  },

  /**
   * Calcula total de juros de um investimento
   */
  async getTotalInterest(investmentId: string): Promise<number> {
    try {
      const transactions = await database
        .get<InvestmentTransaction>('investment_transactions')
        .query(
          Q.where('investment_id', investmentId),
          Q.where('type', InvestmentTransactionType.INTEREST),
        )
        .fetch();

      return transactions.reduce((sum, txn) => sum + txn.amount, 0);
    } catch (error) {
      console.error('❌ Error calculating total interest:', error);
      return 0;
    }
  },

  /**
   * Retorna resumo completo de um investimento
   */
  async getInvestmentSummary(investmentId: string): Promise<{
    currentBalance: number;
    totalContributions: number;
    totalWithdrawals: number;
    totalInterest: number;
    totalAdjustments: number;
    netContributions: number;
    earnings: number;
    progress: number;
    daysRemaining: number | null;
  }> {
    try {
      const investment = await database
        .get<Investment>('investments')
        .find(investmentId);

      const transactions = await this.getInvestmentTransactions(investmentId);

      let totalContributions = 0;
      let totalWithdrawals = 0;
      let totalInterest = 0;
      let totalAdjustments = 0;

      transactions.forEach(txn => {
        switch (txn.type) {
          case InvestmentTransactionType.CONTRIBUTION:
            totalContributions += txn.amount;
            break;
          case InvestmentTransactionType.WITHDRAWAL:
            totalWithdrawals += txn.amount;
            break;
          case InvestmentTransactionType.INTEREST:
            totalInterest += txn.amount;
            break;
          case InvestmentTransactionType.ADJUSTMENT:
            totalAdjustments += txn.amount;
            break;
        }
      });

      const netContributions = totalContributions - totalWithdrawals;
      const earnings = totalInterest + totalAdjustments;

      // Calcular progresso
      let progress = 0;
      if (investment.targetAmount && investment.targetAmount > 0) {
        progress = (investment.currentBalance / investment.targetAmount) * 100;
      }

      // Calcular dias restantes
      let daysRemaining: number | null = null;
      if (investment.targetDate && !investment.isIndefinite) {
        const now = Date.now();
        const remaining = investment.targetDate - now;
        daysRemaining = Math.max(0, Math.ceil(remaining / (1000 * 60 * 60 * 24)));
      }

      return {
        currentBalance: Math.round(investment.currentBalance * 100) / 100,
        totalContributions: Math.round(totalContributions * 100) / 100,
        totalWithdrawals: Math.round(totalWithdrawals * 100) / 100,
        totalInterest: Math.round(totalInterest * 100) / 100,
        totalAdjustments: Math.round(totalAdjustments * 100) / 100,
        netContributions: Math.round(netContributions * 100) / 100,
        earnings: Math.round(earnings * 100) / 100,
        progress: Math.round(progress * 100) / 100,
        daysRemaining,
      };
    } catch (error) {
      console.error('❌ Error getting investment summary:', error);
      return {
        currentBalance: 0,
        totalContributions: 0,
        totalWithdrawals: 0,
        totalInterest: 0,
        totalAdjustments: 0,
        netContributions: 0,
        earnings: 0,
        progress: 0,
        daysRemaining: null,
      };
    }
  },
};
