// src/database/models/Goal.ts
import { Model } from '@nozbe/watermelondb';
import {
  field,
  date,
  readonly,
  relation,
} from '@nozbe/watermelondb/decorators';
import { GoalType, GoalTypeLabels } from '../../constants/enums';
import type { User } from './User';

export default class Goal extends Model {
  static table = 'goals';

  @field('user_id') userId!: string;
  @field('name') name!: string;
  @field('description') description?: string;
  @field('type') type!: number;
  @field('target_amount') targetAmount!: number;
  @field('current_amount') currentAmount!: number;
  @field('alert_threshold') alertThreshold?: number;
  @field('category_id') categoryId?: string;
  @field('start_date') startDate!: number;
  @field('end_date') endDate!: number;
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
  get typeLabel(): string {
    return (
      GoalTypeLabels[this.type as keyof typeof GoalTypeLabels] || 'Desconhecido'
    );
  }

  get formattedTarget(): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(this.targetAmount);
  }

  get formattedCurrent(): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(this.currentAmount);
  }

  get formattedAlert(): string | null {
    if (!this.alertThreshold) return null;
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(this.alertThreshold);
  }

  get progress(): number {
    if (this.targetAmount === 0) return 0;
    return Math.min((this.currentAmount / this.targetAmount) * 100, 100);
  }

  get progressStatus(): 'success' | 'warning' | 'danger' {
    const progress = this.progress;

    if (this.type === GoalType.SAVINGS) {
      // Para metas de economia, quanto mais próximo de 100% melhor
      if (progress >= 100) return 'success';
      if (progress >= 70) return 'warning';
      return 'danger';
    } else {
      // Para limites de gastos, ultrapassar é ruim
      if (progress < 80) return 'success';
      if (progress < 100) return 'warning';
      return 'danger';
    }
  }

  get daysRemaining(): number {
    const now = Date.now();
    const end = this.endDate;
    const diff = end - now;
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  get isExpired(): boolean {
    return Date.now() > this.endDate;
  }

  get formattedStartDate(): string {
    const date = new Date(this.startDate);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  get formattedEndDate(): string {
    const date = new Date(this.endDate);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  get isSavings(): boolean {
    return this.type === GoalType.SAVINGS;
  }

  get isCategoryLimit(): boolean {
    return this.type === GoalType.CATEGORY_LIMIT;
  }
}
