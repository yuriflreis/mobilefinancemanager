// src/database/models/Account.ts
import { Model } from '@nozbe/watermelondb';
import {
  field,
  date,
  readonly,
  relation,
} from '@nozbe/watermelondb/decorators';
import { AccountType, AccountTypeLabels } from '../../constants/enums';
import type { User } from './User';

export class Account extends Model {
  static table = 'accounts';

  @field('user_id') userId!: string;
  @field('name') name!: string;
  @field('type') type!: number;
  @field('bank_name') bankName?: string;
  @field('initial_balance') initialBalance!: number;
  @field('current_balance') currentBalance!: number;
  @field('color') color!: string;
  @field('icon') icon!: string;
  @field('is_active') isActive!: boolean;
  @field('include_in_total') includeInTotal!: boolean;
  @field('sync_status') syncStatus!: number;

  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;

  // Relations
  @relation('users', 'user_id') user!: User;

  // Computed properties
  get typeLabel(): string {
    return (
      AccountTypeLabels[this.type as keyof typeof AccountTypeLabels] || 'Outros'
    );
  }

  get formattedBalance(): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(this.currentBalance);
  }

  get formattedInitialBalance(): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(this.initialBalance);
  }

  get balanceVariation(): number {
    return this.currentBalance - this.initialBalance;
  }

  get balanceVariationFormatted(): string {
    const variation = this.balanceVariation;
    const formatted = new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(Math.abs(variation));

    if (variation > 0) return `+${formatted}`;
    if (variation < 0) return `-${formatted}`;
    return formatted;
  }

  // Helper methods
  async updateBalance(newBalance: number): Promise<void> {
    await this.update(() => {
      this.currentBalance = newBalance;
      this.syncStatus = 1; // Mark as pending sync
    });
  }

  async toggleActive(): Promise<void> {
    await this.update(() => {
      this.isActive = !this.isActive;
      this.syncStatus = 1;
    });
  }
}
