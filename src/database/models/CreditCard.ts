// src/database/models/CreditCard.ts
import { Model } from '@nozbe/watermelondb';
import { field, date, readonly } from '@nozbe/watermelondb/decorators';

export default class CreditCard extends Model {
  static table = 'credit_cards';

  @field('user_id') userId!: string;
  @field('name') name!: string;
  @field('limit_amount') limitAmount!: number;
  @field('monthly_limit') monthlyLimit?: number;
  @field('closing_day') closingDay!: number;
  @field('due_day') dueDay!: number;
  @field('closing_type') closingType?: string; // 'fixed' | 'relative_end_month'
  @field('days_before_end') daysBeforeEnd?: number; // Para closing_type = 'relative_end_month'
  @field('brand') brand?: string;
  @field('last_four_digits') lastFourDigits?: string;
  @field('color') color!: string;
  @field('is_active') isActive!: boolean;
  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;
  @field('sync_status') syncStatus!: number;

  // Computed properties
  get formattedLimit(): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(this.limitAmount);
  }

  get displayName(): string {
    return this.lastFourDigits
      ? `${this.name} •••• ${this.lastFourDigits}`
      : this.name;
  }

  get brandEmoji(): string {
    const brands: { [key: string]: string } = {
      visa: '💳',
      mastercard: '💳',
      elo: '💳',
      amex: '💳',
      hipercard: '💳',
      other: '💳',
    };
    return brands[this.brand?.toLowerCase() || 'other'] || '💳';
  }
}
