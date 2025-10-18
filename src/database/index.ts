// src/database/index.ts
import { Database, Q } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';

import { schemas } from './schemas';
import { User } from './models/User';
import { Account } from './models/Account';
import { Category } from './models/Category';
import { Transaction } from './models/Transaction';
import { Goal } from './models/Goal';
import RecurringRule from './models/RecurringRule';
import { AccountType, TransactionType, CategoryType, GoalType } from '../constants/enums';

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
  modelClasses: [User, Account, Category, Transaction, Goal, RecurringRule],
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

  async createTransfer(transferData: {
    userId: string;
    fromAccountId: string;
    toAccountId: string;
    amount: number;
    description: string;
    transactionDate?: Date;
  }): Promise<Transaction> {
    return await database.write(async () => {
      // Criar a transação de transferência
      const transaction = await database.get<Transaction>('transactions').create(txn => {
        txn.userId = transferData.userId;
        txn.accountId = transferData.fromAccountId;
        txn.transferToAccountId = transferData.toAccountId;
        txn.type = TransactionType.TRANSFER;
        txn.amount = transferData.amount;
        txn.description = transferData.description;
        txn.transactionDate = (transferData.transactionDate || new Date()).getTime();
        txn.syncStatus = 1;
      });

      // Atualizar saldo da conta de origem (diminui)
      const fromAccount = await database.get<Account>('accounts').find(transferData.fromAccountId);
      await fromAccount.update(() => {
        fromAccount.currentBalance -= transferData.amount;
        fromAccount.syncStatus = 1;
      });

      // Atualizar saldo da conta de destino (aumenta)
      const toAccount = await database.get<Account>('accounts').find(transferData.toAccountId);
      await toAccount.update(() => {
        toAccount.currentBalance += transferData.amount;
        toAccount.syncStatus = 1;
      });

      return transaction;
    });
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
        // Ignora transferências nos relatórios
        if (txn.type === TransactionType.INCOME) {
          totalIncome += txn.amount;
          transactionsCount.income++;
        } else if (txn.type === TransactionType.EXPENSE) {
          totalExpense += txn.amount;
          transactionsCount.expense++;
        }
        // TransactionType.TRANSFER é ignorado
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

  async getLastMonthsReport(userId: string, monthsCount: number = 6) {
    try {
      const result = [];
      const today = new Date();
      
      // Buscar dados dos últimos N meses
      for (let i = monthsCount - 1; i >= 0; i--) {
        const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        
        const report = await this.getMonthlyReport(userId, year, month);
        
        result.push({
          month: month,
          year: year,
          monthName: date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
          totalIncome: report.totalIncome,
          totalExpense: report.totalExpense,
          balance: report.balance,
        });
      }
      
      return result;
    } catch (error) {
      console.error('❌ Error getting last months report:', error);
      return [];
    }
  },

  async getBalanceEvolution(userId: string, monthsCount: number = 6) {
    try {
      const result = [];
      const today = new Date();
      let accumulatedBalance = 0;
      
      // Calcular saldo acumulado mês a mês
      for (let i = monthsCount - 1; i >= 0; i--) {
        const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        
        const report = await this.getMonthlyReport(userId, year, month);
        accumulatedBalance += report.balance;
        
        result.push({
          month: month,
          year: year,
          monthName: date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
          balance: accumulatedBalance,
        });
      }
      
      return result;
    } catch (error) {
      console.error('❌ Error getting balance evolution:', error);
      return [];
    }
  },

  // ============= METAS =============

  async getUserGoals(userId: string, activeOnly: boolean = false): Promise<Goal[]> {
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
    categoryId?: string;
    startDate: Date;
    endDate: Date;
    color?: string;
    icon?: string;
  }): Promise<Goal> {
    return await database.write(async () => {
      return await database.get<Goal>('goals').create(goal => {
        goal.userId = goalData.userId;
        goal.name = goalData.name;
        goal.description = goalData.description || '';
        goal.type = goalData.type;
        goal.targetAmount = goalData.targetAmount;
        goal.currentAmount = 0;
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
          Q.where('transaction_date', Q.lte(Math.min(goal.endDate, now)))
        )
        .fetch();

      if (goal.type === GoalType.SAVINGS) {
        // Para metas de economia: receitas - despesas
        let income = 0;
        let expense = 0;
        
        transactions.forEach(txn => {
          if (txn.type === TransactionType.INCOME) {
            income += txn.amount;
          } else if (txn.type === TransactionType.EXPENSE) {
            expense += txn.amount;
          }
        });
        
        currentAmount = income - expense;
      } else if (goal.type === GoalType.CATEGORY_LIMIT) {
        // Para limites de categoria: somar despesas da categoria
        currentAmount = transactions
          .filter(txn => 
            txn.type === TransactionType.EXPENSE && 
            txn.categoryId === goal.categoryId
          )
          .reduce((sum, txn) => sum + txn.amount, 0);
      }

      // Atualizar meta
      await database.write(async () => {
        await goal.update(() => {
          goal.currentAmount = currentAmount;
          
          // Marcar como completa se atingiu o objetivo
          if (goal.type === GoalType.SAVINGS && currentAmount >= goal.targetAmount) {
            goal.isCompleted = true;
          }
          
          goal.syncStatus = 1;
        });
      });
    } catch (error) {
      console.error('❌ Error updating goal progress:', error);
    }
  },

  async updateAllGoalsProgress(userId: string): Promise<void> {
    try {
      const goals = await this.getUserGoals(userId, true);
      
      for (const goal of goals) {
        await this.updateGoalProgress(goal.id);
      }
    } catch (error) {
      console.error('❌ Error updating all goals:', error);
    }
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

  async getDatabaseStats() {
    try {
      const usersCount = await database.get<User>('users').query().fetchCount();
      const accountsCount = await database.get<Account>('accounts').query().fetchCount();
      const categoriesCount = await database.get<Category>('categories').query().fetchCount();
      const transactionsCount = await database.get<Transaction>('transactions').query().fetchCount();
      const goalsCount = await database.get<Goal>('goals').query().fetchCount();
      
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
        // Limpar dados existentes (soft delete)
        const accounts = await database.get<Account>('accounts').query().fetch();
        const transactions = await database.get<Transaction>('transactions').query().fetch();
        const goals = await database.get<Goal>('goals').query().fetch();
        
        for (const account of accounts) {
          await account.update(() => {
            account.isActive = false;
          });
        }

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
        const newAccounts = await database.get<Account>('accounts')
          .query(Q.where('user_id', userId), Q.where('is_active', true))
          .fetch();
        
        const accountIdMap = new Map();
        backup.data.accounts.forEach((oldAcc: any, index: number) => {
          if (newAccounts[index]) {
            accountIdMap.set(oldAcc.id, newAccounts[index].id);
          }
        });

        // Restaurar categories (apenas as customizadas)
        const customCategories = backup.data.categories.filter((c: any) => !c.isDefault);
        for (const catData of customCategories) {
          await database.get<Category>('categories').create(category => {
            category.userId = userId;
            category.name = catData.name;
            category.type = catData.type;
            category.color = catData.color;
            category.icon = catData.icon;
            category.isDefault = false;
            category.syncStatus = 1;
          });
        }

        // Mapear IDs de categorias
        const allCategories = await database.get<Category>('categories')
          .query(Q.where('user_id', userId))
          .fetch();
        
        const categoryIdMap = new Map();
        backup.data.categories.forEach((oldCat: any) => {
          const newCat = allCategories.find(c => 
            c.name === oldCat.name && c.type === oldCat.type
          );
          if (newCat) {
            categoryIdMap.set(oldCat.id, newCat.id);
          }
        });

        // Restaurar transactions
        for (const txnData of backup.data.transactions) {
          const newAccountId = accountIdMap.get(txnData.accountId);
          if (!newAccountId) continue;

          const newCategoryId = txnData.categoryId ? categoryIdMap.get(txnData.categoryId) : undefined;
          const newTransferToId = txnData.transferToAccountId ? accountIdMap.get(txnData.transferToAccountId) : undefined;

          await database.get<Transaction>('transactions').create(txn => {
            txn.userId = userId;
            txn.accountId = newAccountId;
            txn.categoryId = newCategoryId;
            txn.transferToAccountId = newTransferToId;
            txn.type = txnData.type;
            txn.amount = txnData.amount;
            txn.description = txnData.description;
            txn.transactionDate = txnData.transactionDate;
            txn.syncStatus = 1;
          });
        }

        // Restaurar goals
        for (const goalData of backup.data.goals) {
          const newCategoryId = goalData.categoryId ? categoryIdMap.get(goalData.categoryId) : undefined;

          await database.get<Goal>('goals').create(goal => {
            goal.userId = userId;
            goal.name = goalData.name;
            goal.description = goalData.description || '';
            goal.type = goalData.type;
            goal.targetAmount = goalData.targetAmount;
            goal.currentAmount = goalData.currentAmount;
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
      });

      console.log('✅ Backup restaurado com sucesso');
    } catch (error) {
      console.error('❌ Erro ao restaurar backup:', error);
      throw error;
    }
  },
};
