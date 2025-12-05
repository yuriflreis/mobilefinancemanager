// src/database/models/InvestmentTransaction.ts
import { Model } from '@nozbe/watermelondb';
import {
  field,
  date,
  readonly,
  relation,
} from '@nozbe/watermelondb/decorators';
import { InvestmentTransactionType, InvestmentTransactionTypeLabels } from '../../constants/enums';
import type User from './User';
import type Investment from './Investment';

export default class InvestmentTransaction extends Model {
  static table = 'investment_transactions';

  @field('user_id') userId!: string;
  @field('investment_id') investmentId!: string;
  @field('type') type!: number;
  @field('amount') amount!: number;
  @field('description') description?: string;
  @field('transaction_date') transactionDate!: number;
  @field('balance_after') balanceAfter!: number;
  @field('sync_status') syncStatus!: number;

  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;

  // Relations
  @relation('users', 'user_id') user!: User;
  @relation('investments', 'investment_id') investment!: Investment;

  // Computed properties
  get typeLabel(): string {
    return (
      InvestmentTransactionTypeLabels[this.type as keyof typeof InvestmentTransactionTypeLabels] || 'Desconhecido'
    );
  }

  get formattedAmount(): string {
    const prefix = this.isWithdrawal ? '-' : '+';
    return prefix + new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(Math.abs(this.amount));
  }

  get formattedBalanceAfter(): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(this.balanceAfter);
  }

  get formattedDate(): string {
    const date = new Date(this.transactionDate);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  get formattedDateTime(): string {
    const date = new Date(this.transactionDate);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  get isContribution(): boolean {
    return this.type === InvestmentTransactionType.CONTRIBUTION;
  }

  get isWithdrawal(): boolean {
    return this.type === InvestmentTransactionType.WITHDRAWAL;
  }

  get isInterest(): boolean {
    return this.type === InvestmentTransactionType.INTEREST;
  }

  get isAdjustment(): boolean {
    return this.type === InvestmentTransactionType.ADJUSTMENT;
  }

  get typeIcon(): string {
    switch (this.type) {
      case InvestmentTransactionType.CONTRIBUTION:
        return '📥';
      case InvestmentTransactionType.WITHDRAWAL:
        return '📤';
      case InvestmentTransactionType.INTEREST:
        return '💰';
      case InvestmentTransactionType.ADJUSTMENT:
        return '📊';
      default:
        return '💵';
    }
  }

  get typeColor(): string {
    switch (this.type) {
      case InvestmentTransactionType.CONTRIBUTION:
        return '#4CAF50'; // Verde
      case InvestmentTransactionType.WITHDRAWAL:
        return '#F44336'; // Vermelho
      case InvestmentTransactionType.INTEREST:
        return '#2196F3'; // Azul
      case InvestmentTransactionType.ADJUSTMENT:
        return '#FF9800'; // Laranja
      default:
        return '#757575'; // Cinza
    }
  }
}
