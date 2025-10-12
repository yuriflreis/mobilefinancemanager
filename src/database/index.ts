// src/database/index.ts
import { Database, Q } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';

import { schemas } from './schemas';
import { User } from './models/User';
import { Account } from './models/Account';
import { Category } from './models/Category';
import { Transaction } from './models/Transaction';
import { AccountType, TransactionType } from '../constants/enums';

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
        // Dinheiro em espécie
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

        // Conta Corrente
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

        // Poupança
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

  async createTransaction(transactionData: {
    userId: string;
    accountId: string;
    type: number;
    amount: number;
    description: string;
    transactionDate?: Date;
  }): Promise<Transaction> {
    return await database.write(async () => {
      // Criar transação
      const transaction = await database.get<Transaction>('transactions').create(txn => {
        txn.userId = transactionData.userId;
        txn.accountId = transactionData.accountId;
        txn.type = transactionData.type;
        txn.amount = transactionData.amount;
        txn.description = transactionData.description;
        txn.transactionDate = (transactionData.transactionDate || new Date()).getTime();
        txn.syncStatus = 1;
      });

      // Atualizar saldo da conta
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

  async getDatabaseStats() {
    try {
      const usersCount = await database.get<User>('users').query().fetchCount();
      const accountsCount = await database.get<Account>('accounts').query().fetchCount();
      const transactionsCount = await database.get<Transaction>('transactions').query().fetchCount();
      
      return {
        users: usersCount,
        accounts: accountsCount,
        transactions: transactionsCount,
        status: '✅ Database OK',
      };
    } catch (error) {
      return {
        users: 0,
        accounts: 0,
        transactions: 0,
        status: '❌ Database Error',
      };
    }
  },
};
