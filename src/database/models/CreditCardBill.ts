// src/database/models/CreditCardBill.ts
import { Model } from '@nozbe/watermelondb';
import {
  field,
  date,
  readonly,
  relation,
} from '@nozbe/watermelondb/decorators';
import type { CreditCard } from './CreditCard';

export default class CreditCardBill extends Model {
  static table = 'credit_card_bills';

  static associations = {
    credit_cards: { type: 'belongs_to', key: 'credit_card_id' },
  } as const;

  @field('user_id') userId!: string;
  @field('credit_card_id') creditCardId!: string;
  @field('reference_month') referenceMonth!: number; // YYYYMM
  @field('closing_date') closingDate!: number; // Unix timestamp
  @field('due_date') dueDate!: number; // Unix timestamp
  @field('total_amount') totalAmount!: number;
  @field('paid_amount') paidAmount!: number;
  @field('status') status!: number; // 1=open, 2=closed, 3=paid, 4=overdue
  @field('paid_date') paidDate?: number;
  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;
  @field('sync_status') syncStatus!: number;

  @relation('credit_cards', 'credit_card_id') creditCard!: CreditCard;

  // Computed properties
  get formattedTotal(): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(this.totalAmount);
  }

  get formattedPaid(): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(this.paidAmount);
  }

  get remainingAmount(): number {
    return this.totalAmount - this.paidAmount;
  }

  get formattedRemaining(): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(this.remainingAmount);
  }

  get isOverdue(): boolean {
    return (
      this.status === 4 || (this.status !== 3 && Date.now() > this.dueDate)
    );
  }

  get statusLabel(): string {
    const labels: { [key: number]: string } = {
      1: 'Aberta',
      2: 'Fechada',
      3: 'Paga',
      4: 'Vencida',
    };
    return labels[this.status] || 'Desconhecido';
  }

  get statusColor(): string {
    const colors: { [key: number]: string } = {
      1: '#2196F3', // Azul - Aberta
      2: '#FF9800', // Laranja - Fechada
      3: '#4CAF50', // Verde - Paga
      4: '#F44336', // Vermelho - Vencida
    };
    return colors[this.status] || '#9E9E9E';
  }

  get formattedClosingDate(): string {
    return new Date(this.closingDate).toLocaleDateString('pt-BR');
  }

  get formattedDueDate(): string {
    return new Date(this.dueDate).toLocaleDateString('pt-BR');
  }

  get monthYearLabel(): string {
    const year = Math.floor(this.referenceMonth / 100);
    const month = this.referenceMonth % 100;
    const monthNames = [
      'Jan',
      'Fev',
      'Mar',
      'Abr',
      'Mai',
      'Jun',
      'Jul',
      'Ago',
      'Set',
      'Out',
      'Nov',
      'Dez',
    ];
    return `${monthNames[month - 1]}/${year}`;
  }
}
