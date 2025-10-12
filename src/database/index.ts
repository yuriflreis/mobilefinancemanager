// src/database/index.ts
import { Database, Q } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';

import { schemas } from './schemas';
import { User } from './models/User';
import { Account } from './models/Account';
import { Category } from './models/Category';
import { AccountType } from '../constants/enums';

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
  modelClasses: [User, Account, Category],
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
        .query(
          Q.where('user_id', userId),
          Q.where('is_active', true)
        )
        .fetch();
    } catch (error) {
      console.error('❌ Error getting user accounts:', error);
      return [];
    }
  },

  async getDatabaseStats() {
    try {
      const usersCount = await database.get<User>('users').query().fetchCount();
      const accountsCount = await database
        .get<Account>('accounts')
        .query()
        .fetchCount();
      return {
        users: usersCount,
        accounts: accountsCount,
        status: '✅ Database OK',
      };
    } catch (error) {
      return {
        users: 0,
        accounts: 0,
        status: '❌ Database Error',
      };
    }
  },
};
