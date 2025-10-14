// src/database/index.ts
import { Database, Q } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';

import { schemas } from './schemas';
import { User } from './models/User';
import { Account } from './models/Account';
import { Category } from './models/Category';
import { Transaction } from './models/Transaction';
import { AccountType, TransactionType, CategoryType } from '../constants/enums';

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
  modelClasses: [User, Account, Category, Transaction],
});

// Database helper functions
export const DatabaseService = {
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

  async createDefaultAccounts(userId: string): Promise<Account[]> {
    return await database.write(async () => {
      const accounts = await Promise.all([
        database.get<Account>('accounts').create(account => {
          account.userId = userId;
          account.name = 'Dinheiro';
          account.type = AccountType.CASH;
          account.initialBalance = 0;
          account.currentBalance = 0;
          account.color = '#4CAF50';
          account.icon = 'attach-money';
          account.isActive = true;
          account.includeInTotal = true;
          account.syncStatus = 1;
        }),
        database.get<Account>('accounts').create(account => {
          account.userId = userId;
          account.name = 'Conta Corrente';
          account.type = AccountType.CHECKING;
          account.bankName = 'Banco';
          account.initialBalance = 0;
          account.currentBalance = 0;
          account.color = '#2196F3';
          account.icon = 'account-balance';
          account.isActive = true;
          account.includeInTotal = true;
          account.syncStatus = 1;
        }),
        database.get<Account>('accounts').create(account => {
          account.userId = userId;
          account.name = 'Poupança';
          account.type = AccountType.SAVINGS;
          account.bankName = 'Banco';
          account.initialBalance = 0;
          account.currentBalance = 0;
          account.color = '#FF9800';
          account.icon = 'savings';
          account.isActive = true;
          account.includeInTotal = true;
          account.syncStatus = 1;
        }),
      ]);

      return accounts;
    });
  },

  async getUserAccounts(userId: string): Promise<Account[]> {
    try {
      return await database
        .get<Account>('accounts')
        .query(Q.where('user_id', userId), Q.where('is_active', true))
        .fetch();
    } catch (error) {
      console.error('❌ Error getting user accounts:', error);
      return [];
    }
  },

  // ============= CATEGORIAS =============
  
  async createDefaultCategories(userId: string): Promise<Category[]> {
    return await database.write(async () => {
      const categories = await Promise.all([
        // RECEITAS
        database.get<Category>('categories').create(cat => {
          cat.userId = userId;
          cat.name = 'Salário';
          cat.type = CategoryType.INCOME;
          cat.color = '#4CAF50';
          cat.icon = '💰';
          cat.isDefault = true;
          cat.syncStatus = 1;
        }),
        database.get<Category>('categories').create(cat => {
          cat.userId = userId;
          cat.name = 'Freelance';
          cat.type = CategoryType.INCOME;
          cat.color = '#8BC34A';
          cat.icon = '💼';
          cat.isDefault = true;
          cat.syncStatus = 1;
        }),
        database.get<Category>('categories').create(cat => {
          cat.userId = userId;
          cat.name = 'Investimentos';
          cat.type = CategoryType.INCOME;
          cat.color = '#009688';
          cat.icon = '📈';
          cat.isDefault = true;
          cat.syncStatus = 1;
        }),

        // DESPESAS
        database.get<Category>('categories').create(cat => {
          cat.userId = userId;
          cat.name = 'Alimentação';
          cat.type = CategoryType.EXPENSE;
          cat.color = '#FF9800';
          cat.icon = '🍔';
          cat.isDefault = true;
          cat.syncStatus = 1;
        }),
        database.get<Category>('categories').create(cat => {
          cat.userId = userId;
          cat.name = 'Transporte';
          cat.type = CategoryType.EXPENSE;
          cat.color = '#2196F3';
          cat.icon = '🚗';
          cat.isDefault = true;
          cat.syncStatus = 1;
        }),
        database.get<Category>('categories').create(cat => {
          cat.userId = userId;
          cat.name = 'Saúde';
          cat.type = CategoryType.EXPENSE;
          cat.color = '#F44336';
          cat.icon = '🏥';
          cat.isDefault = true;
          cat.syncStatus = 1;
        }),
        database.get<Category>('categories').create(cat => {
          cat.userId = userId;
          cat.name = 'Educação';
          cat.type = CategoryType.EXPENSE;
          cat.color = '#9C27B0';
          cat.icon = '📚';
          cat.isDefault = true;
          cat.syncStatus = 1;
        }),
        database.get<Category>('categories').create(cat => {
          cat.userId = userId;
          cat.name = 'Lazer';
          cat.type = CategoryType.EXPENSE;
          cat.color = '#E91E63';
          cat.icon = '🎮';
          cat.isDefault = true;
          cat.syncStatus = 1;
        }),
        database.get<Category>('categories').create(cat => {
          cat.userId = userId;
          cat.name = 'Moradia';
          cat.type = CategoryType.EXPENSE;
          cat.color = '#795548';
          cat.icon = '🏠';
          cat.isDefault = true;
          cat.syncStatus = 1;
        }),
        database.get<Category>('categories').create(cat => {
          cat.userId = userId;
          cat.name = 'Vestuário';
          cat.type = CategoryType.EXPENSE;
          cat.color = '#607D8B';
          cat.icon = '👔';
          cat.isDefault = true;
          cat.syncStatus = 1;
        }),
        database.get<Category>('categories').create(cat => {
          cat.userId = userId;
          cat.name = 'Outros';
          cat.type = CategoryType.EXPENSE;
          cat.color = '#9E9E9E';
          cat.icon = '📦';
          cat.isDefault = true;
          cat.syncStatus = 1;
        }),
      ]);

      return categories;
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
  }): Promise<Category> {
    return await database.write(async () => {
      return await database.get<Category>('categories').create(cat => {
        cat.userId = categoryData.userId;
        cat.name = categoryData.name;
        cat.type = categoryData.type;
        cat.color = categoryData.color;
        cat.icon = categoryData.icon || '📌';
        cat.isDefault = false;
        cat.syncStatus = 1;
      });
    });
  },

  // ============= TRANSAÇÕES =============

  async createTransaction(transactionData: {
    userId: string;
    accountId: string;
    categoryId?: string;
    type: number;
    amount: number;
    description: string;
    transactionDate?: Date;
  }): Promise<Transaction> {
    return await database.write(async () => {
      const transaction = await database.get<Transaction>('transactions').create(txn => {
        txn.userId = transactionData.userId;
        txn.accountId = transactionData.accountId;
        txn.categoryId = transactionData.categoryId;
        txn.type = transactionData.type;
        txn.amount = transactionData.amount;
        txn.description = transactionData.description;
        txn.transactionDate = (transactionData.transactionDate || new Date()).getTime();
        txn.syncStatus = 1;
      });

      const account = await database.get<Account>('accounts').find(transactionData.accountId);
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

  async getUserTransactions(userId: string, limit?: number): Promise<Transaction[]> {
    try {
      const query = database
        .get<Transaction>('transactions')
        .query(Q.where('user_id', userId), Q.sortBy('transaction_date', Q.desc));

      if (limit) {
        return await query.take(limit).fetch();
      }

      return await query.fetch();
    } catch (error) {
      console.error('❌ Error getting transactions:', error);
      return [];
    }
  },

  async getAccountTransactions(accountId: string, limit?: number): Promise<Transaction[]> {
    try {
      const query = database
        .get<Transaction>('transactions')
        .query(Q.where('account_id', accountId), Q.sortBy('transaction_date', Q.desc));

      if (limit) {
        return await query.take(limit).fetch();
      }

      return await query.fetch();
    } catch (error) {
      console.error('❌ Error getting account transactions:', error);
      return [];
    }
  },

  // ============= RELATÓRIOS E ANÁLISES =============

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
          Q.where('transaction_date', Q.lte(lastDay))
        )
        .fetch();

      let totalIncome = 0;
      let totalExpense = 0;
      let transactionsCount = { income: 0, expense: 0 };

      transactions.forEach(txn => {
        if (txn.type === TransactionType.INCOME) {
          totalIncome += txn.amount;
          transactionsCount.income++;
        } else if (txn.type === TransactionType.EXPENSE) {
          totalExpense += txn.amount;
          transactionsCount.expense++;
        }
      });

      const balance = totalIncome - totalExpense;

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
          Q.where('transaction_date', Q.lte(lastDay))
        )
        .fetch();

      const categories = await this.getUserCategories(userId, CategoryType.EXPENSE);
      const categoryMap = new Map(categories.map(c => [c.id, c]));

      // Agrupar por categoria
      const grouped: { [key: string]: number } = {};
      let withoutCategory = 0;

      expenses.forEach(txn => {
        if (txn.categoryId) {
          grouped[txn.categoryId] = (grouped[txn.categoryId] || 0) + txn.amount;
        } else {
          withoutCategory += txn.amount;
        }
      });

      // Converter para array com informações da categoria
      const result = Object.entries(grouped).map(([categoryId, amount]) => {
        const category = categoryMap.get(categoryId);
        return {
          categoryId,
          categoryName: category?.name || 'Desconhecida',
          categoryIcon: category?.icon || '📌',
          categoryColor: category?.color || '#9E9E9E',
          amount,
          percentage: 0, // Será calculado depois
        };
      });

      // Adicionar "Sem categoria" se houver
      if (withoutCategory > 0) {
        result.push({
          categoryId: 'none',
          categoryName: 'Sem Categoria',
          categoryIcon: '📦',
          categoryColor: '#9E9E9E',
          amount: withoutCategory,
          percentage: 0,
        });
      }

      // Calcular percentuais
      const total = result.reduce((sum, item) => sum + item.amount, 0);
      result.forEach(item => {
        item.percentage = total > 0 ? (item.amount / total) * 100 : 0;
      });

      // Ordenar por valor decrescente
      result.sort((a, b) => b.amount - a.amount);

      return result;
    } catch (error) {
      console.error('❌ Error getting expenses by category:', error);
      return [];
    }
  },

  async getTopExpenses(userId: string, limit: number = 5) {
    try {
      const transactions = await database
        .get<Transaction>('transactions')
        .query(
          Q.where('user_id', userId),
          Q.where('type', TransactionType.EXPENSE),
          Q.sortBy('amount', Q.desc),
          Q.take(limit)
        )
        .fetch();

      return transactions;
    } catch (error) {
      console.error('❌ Error getting top expenses:', error);
      return [];
    }
  },

  async getDatabaseStats() {
    try {
      const usersCount = await database.get<User>('users').query().fetchCount();
      const accountsCount = await database.get<Account>('accounts').query().fetchCount();
      const categoriesCount = await database.get<Category>('categories').query().fetchCount();
      const transactionsCount = await database.get<Transaction>('transactions').query().fetchCount();
      
      return {
        users: usersCount,
        accounts: accountsCount,
        categories: categoriesCount,
        transactions: transactionsCount,
        status: '✅ Database OK',
      };
    } catch (error) {
      return {
        users: 0,
        accounts: 0,
        categories: 0,
        transactions: 0,
        status: '❌ Database Error',
      };
    }
  },
};
