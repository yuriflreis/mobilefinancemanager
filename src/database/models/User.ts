// src/database/models/User.ts
import { Model } from '@nozbe/watermelondb';
import { field, date, readonly } from '@nozbe/watermelondb/decorators';

export default class User extends Model {
  static table = 'users';

  @field('email') email!: string;
  @field('name') name!: string;
  @field('currency') currency!: string;
  @field('theme') theme!: number;
  @field('sync_status') syncStatus!: number;

  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;

  // Helper methods
  get currencySymbol(): string {
    const symbols: Record<string, string> = {
      BRL: 'R$',
      USD: '$',
      EUR: '€',
    };
    return symbols[this.currency] || 'R$';
  }

  get themeLabel(): string {
    const themes: Record<number, string> = {
      1: 'Claro',
      2: 'Escuro',
      3: 'Automático',
    };
    return themes[this.theme] || 'Claro';
  }
}
