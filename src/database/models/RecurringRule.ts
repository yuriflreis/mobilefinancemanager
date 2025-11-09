// src/database/models/RecurringRule.ts
import {Model} from '@nozbe/watermelondb';
import {
  field,
  text,
  readonly,
  date,
  relation,
} from '@nozbe/watermelondb/decorators';
import {RecurrenceFrequency} from '../../constants/enums';

/**
 * Model para regras de recorrência de transações
 * Representa um "template" de transação que se repete periodicamente
 */
export default class RecurringRule extends Model {
  static table = 'recurrence_rules';

  static associations = {
    users: {type: 'belongs_to', key: 'user_id'},
    accounts: {type: 'belongs_to', key: 'account_id'},
    categories: {type: 'belongs_to', key: 'category_id'},
    credit_cards: {type: 'belongs_to', key: 'credit_card_id'},
  };

  // Relacionamentos
  @field('user_id') userId!: string;
  @field('account_id') accountId!: string;
  @field('category_id') categoryId!: string;
  @field('credit_card_id') creditCardId!: string | undefined;
  @field('is_card_recurrence') isCardRecurrence!: boolean;

  // Informações da transação recorrente
  @text('name') name!: string; // Ex: "Aluguel", "Salário"
  @text('description') description!: string;
  @field('amount') amount!: number; // Valor em reais
  @field('type') type!: number; // 1=income, 2=expense (TransactionType)

  // Configurações de recorrência
  @field('frequency') frequency!: number; // 1=daily, 2=weekly, 3=monthly, 4=yearly
  @field('interval_value') intervalValue!: number; // A cada X dias/semanas/meses (default: 1)
  @field('day_of_month') dayOfMonth!: number; // Para mensal: dia do mês (1-31)
  @field('day_of_week') dayOfWeek!: number; // Para semanal: dia da semana (0=dom, 6=sáb)

  // Período de validade
  @date('start_date') startDate!: Date; // Quando começa a recorrência
  @date('end_date') endDate!: Date | null; // Quando termina (null = infinito)
  @field('max_occurrences') maxOccurrences!: number | null; // Máximo de ocorrências (null = infinito)

  // Controle de execução
  @date('next_occurrence_date') nextOccurrenceDate!: Date; // Próxima data de geração
  @date('last_execution') lastExecution!: Date | null; // Última vez que gerou transação
  @field('require_confirmation') requireConfirmation!: boolean; // NOVO: Solicita confirmação antes de criar

  // Status
  @field('is_active') isActive!: boolean;

  // Metadata
  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;
  @field('sync_status') syncStatus!: number;

  // Relations
  @relation('users', 'user_id') user: any;
  @relation('accounts', 'account_id') account: any;
  @relation('categories', 'category_id') category: any;
  @relation('credit_cards', 'credit_card_id') creditCard: any;

  /**
   * Verifica se a recorrência deve gerar uma transação hoje
   */
  shouldGenerateToday(): boolean {
    if (!this.isActive) return false;
    if (!this.nextOccurrenceDate) return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const nextDate = new Date(this.nextOccurrenceDate);
    nextDate.setHours(0, 0, 0, 0);

    return nextDate <= today;
  }

  /**
   * Verifica se a recorrência ainda está dentro do período válido
   */
  isValid(): boolean {
    if (!this.isActive) return false;

    const now = new Date();

    // Verifica data de término
    if (this.endDate && now > this.endDate) {
      return false;
    }

    // Verifica máximo de ocorrências (implementar contagem futuramente)
    // if (this.maxOccurrences && this.executionCount >= this.maxOccurrences) {
    //   return false;
    // }

    return true;
  }

  /**
   * Retorna label de frequência em português
   */
  getFrequencyLabel(): string {
    switch (this.frequency) {
      case RecurrenceFrequency.DAILY:
        return this.intervalValue > 1
          ? `A cada ${this.intervalValue} dias`
          : 'Diária';
      case RecurrenceFrequency.WEEKLY:
        return this.intervalValue > 1
          ? `A cada ${this.intervalValue} semanas`
          : 'Semanal';
      case RecurrenceFrequency.MONTHLY:
        return this.intervalValue > 1
          ? `A cada ${this.intervalValue} meses`
          : 'Mensal';
      case RecurrenceFrequency.YEARLY:
        return this.intervalValue > 1
          ? `A cada ${this.intervalValue} anos`
          : 'Anual';
      default:
        return 'Desconhecida';
    }
  }

  /**
   * Retorna informação adicional sobre quando ocorre
   */
  getScheduleInfo(): string {
    switch (this.frequency) {
      case RecurrenceFrequency.WEEKLY:
        const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
        return `${days[this.dayOfWeek]}`;
      case RecurrenceFrequency.MONTHLY:
        return `Dia ${this.dayOfMonth}`;
      case RecurrenceFrequency.YEARLY:
        return `${this.dayOfMonth}/${this.startDate.getMonth() + 1}`;
      default:
        return '';
    }
  }
}
