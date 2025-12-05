// src/database/models/Investment.ts
import { Model } from '@nozbe/watermelondb';
import {
  field,
  date,
  readonly,
  relation,
} from '@nozbe/watermelondb/decorators';
import type User from './User';

export default class Investment extends Model {
  static table = 'investments';

  @field('user_id') userId!: string;
  @field('name') name!: string;
  @field('description') description?: string;
  @field('target_amount') targetAmount?: number;
  @field('monthly_target') monthlyTarget?: number;
  @field('current_balance') currentBalance!: number;
  @field('interest_rate') interestRate?: number;
  @field('start_date') startDate!: number;
  @field('target_date') targetDate?: number;
  @field('is_indefinite') isIndefinite!: boolean;
  @field('color') color!: string;
  @field('icon') icon!: string;
  @field('is_active') isActive!: boolean;
  @field('is_completed') isCompleted!: boolean;
  @field('sync_status') syncStatus!: number;

  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;

  // Relations
  @relation('users', 'user_id') user!: User;

  // Computed properties
  get formattedBalance(): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(this.currentBalance);
  }

  get formattedTarget(): string | null {
    if (!this.targetAmount) return null;
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(this.targetAmount);
  }

  get formattedMonthlyTarget(): string | null {
    if (!this.monthlyTarget) return null;
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(this.monthlyTarget);
  }

  get formattedInterestRate(): string | null {
    if (!this.interestRate) return null;
    return `${this.interestRate.toFixed(2)}%`;
  }

  get progress(): number {
    if (!this.targetAmount || this.targetAmount === 0) return 0;
    return Math.min((this.currentBalance / this.targetAmount) * 100, 100);
  }

  get progressStatus(): 'success' | 'warning' | 'danger' {
    const progress = this.progress;
    if (progress >= 100) return 'success';
    if (progress >= 70) return 'warning';
    return 'danger';
  }

  get daysRemaining(): number | null {
    if (this.isIndefinite || !this.targetDate) return null;
    const now = Date.now();
    const diff = this.targetDate - now;
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  get isExpired(): boolean {
    if (this.isIndefinite || !this.targetDate) return false;
    return Date.now() > this.targetDate;
  }

  get formattedStartDate(): string {
    const date = new Date(this.startDate);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  get formattedTargetDate(): string | null {
    if (this.isIndefinite || !this.targetDate) return null;
    const date = new Date(this.targetDate);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  get hasTarget(): boolean {
    return !!this.targetAmount && this.targetAmount > 0;
  }

  get hasMonthlyTarget(): boolean {
    return !!this.monthlyTarget && this.monthlyTarget > 0;
  }

  get hasInterestRate(): boolean {
    return !!this.interestRate && this.interestRate > 0;
  }

  get remainingAmount(): number {
    if (!this.targetAmount) return 0;
    return Math.max(this.targetAmount - this.currentBalance, 0);
  }

  get formattedRemainingAmount(): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(this.remainingAmount);
  }
}
