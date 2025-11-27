// src/database/models/Budget.ts
import { Model } from '@nozbe/watermelondb';
import { field, date, readonly, relation } from '@nozbe/watermelondb/decorators';
import type User from './User';

export default class Budget extends Model {
  static table = 'budgets';

  @field('user_id') userId!: string;
  @field('category_id') categoryId!: string;
  @field('budgeted_amount') budgetedAmount!: number;
  @field('alert_amount') alertAmount?: number;
  @field('is_active') isActive!: boolean;
  @field('sync_status') syncStatus!: number;

  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;

  // Relations
  @relation('users', 'user_id') user!: User;

  // Computed properties
  get formattedBudgetedAmount(): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(this.budgetedAmount);
  }

  get formattedAlertAmount(): string | null {
    if (!this.alertAmount) return null;
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(this.alertAmount);
  }

  get hasAlert(): boolean {
    return this.alertAmount !== undefined && this.alertAmount > 0;
  }
}
