// src/database/models/Transaction.ts
import { Model } from '@nozbe/watermelondb';
import {
  field,
  date,
  readonly,
  relation,
} from '@nozbe/watermelondb/decorators';
import { TransactionType, TransactionTypeLabels } from '../../constants/enums';
import type { User } from './User';
import type { Account } from './Account';

export default class Transaction extends Model {
  static table = 'transactions';

  @field('user_id') userId!: string;
  @field('account_id') accountId!: string;
  @field('category_id') categoryId?: string;
  @field('credit_card_id') creditCardId?: string; // NOVO
  @field('type') type!: number;
  @field('amount') amount!: number;
  @field('description') description!: string;
  @field('transaction_date') transactionDate!: number;
  @field('bank_date') bankDate?: number;
  @field('transfer_to_account_id') transferToAccountId?: string;
  @field('recurrence_rule_id') recurrenceRuleId?: string;
  @field('installment_number') installmentNumber?: number; // NOVO: Número da parcela (ex: 1, 2, 3...)
  @field('total_installments') totalInstallments?: number; // NOVO: Total de parcelas (ex: 12)
  @field('attachment_path') attachmentPath?: string; // Caminho do comprovante anexado
  @field('sync_status') syncStatus!: number;

  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;

  // Relations
  @relation('users', 'user_id') user!: User;
  @relation('accounts', 'account_id') account!: Account;

  // Computed properties
  get typeLabel(): string {
    return (
      TransactionTypeLabels[this.type as keyof typeof TransactionTypeLabels] ||
      'Desconhecido'
    );
  }

  get formattedAmount(): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(this.amount);
  }

  get formattedDate(): string {
    const date = new Date(this.transactionDate);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  get formattedBankDate(): string {
    if (!this.bankDate) return this.formattedDate;
    const date = new Date(this.bankDate);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  get hasDifferentBankDate(): boolean {
    if (!this.bankDate) return false;
    const txDate = new Date(this.transactionDate);
    const bkDate = new Date(this.bankDate);
    return txDate.toDateString() !== bkDate.toDateString();
  }

  get effectiveBankDate(): number {
    return this.bankDate || this.transactionDate;
  }

  get isIncome(): boolean {
    return this.type === TransactionType.INCOME;
  }

  get isExpense(): boolean {
    return this.type === TransactionType.EXPENSE;
  }

  get isTransfer(): boolean {
    return this.type === TransactionType.TRANSFER;
  }

  get isRecurring(): boolean {
    return !!this.recurrenceRuleId;
  }

  get isCreditCard(): boolean {
    return !!this.creditCardId;
  }

  get isInstallment(): boolean {
    return !!this.installmentNumber && !!this.totalInstallments;
  }

  get installmentLabel(): string {
    if (!this.isInstallment) return '';
    return `${this.installmentNumber}/${this.totalInstallments}`;
  }

  get hasAttachment(): boolean {
    return !!this.attachmentPath;
  }
}
