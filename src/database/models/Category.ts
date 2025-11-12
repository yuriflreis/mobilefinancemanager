// src/database/models/Category.ts
import { Model } from '@nozbe/watermelondb';
import {
  field,
  date,
  readonly,
  relation,
} from '@nozbe/watermelondb/decorators';
import { CategoryType } from '../../constants/enums';
import type { User } from './User';

export default class Category extends Model {
  static table = 'categories';

  @field('user_id') userId!: string;
  @field('name') name!: string;
  @field('type') type!: number;
  @field('color') color!: string;
  @field('icon') icon?: string;
  @field('parent_category_id') parentCategoryId?: string;
  @field('is_default') isDefault!: boolean;
  @field('sync_status') syncStatus!: number;

  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;

  // Relations
  @relation('users', 'user_id') user!: User;

  // Computed properties
  get typeLabel(): string {
    return this.type === CategoryType.INCOME ? 'Receita' : 'Despesa';
  }

  get isIncome(): boolean {
    return this.type === CategoryType.INCOME;
  }

  get isExpense(): boolean {
    return this.type === CategoryType.EXPENSE;
  }

  get isSubcategory(): boolean {
    return !!this.parentCategoryId;
  }

  get isMainCategory(): boolean {
    return !this.parentCategoryId;
  }
}
