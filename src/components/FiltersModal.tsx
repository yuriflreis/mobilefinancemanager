import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  TextInput,
} from 'react-native';
import { useTheme } from '../hooks/useTheme';
import type { Category } from '../database/models/Category';
import type { Account } from '../database/models/Account';

interface FiltersModalProps {
  visible: boolean;
  onClose: () => void;
  onApply: (filters: FilterValues) => void;
  categories: Category[];
  accounts: Account[];
  currentFilters: FilterValues;
}

export interface FilterValues {
  period: 'all' | 'today' | 'week' | 'month' | 'custom';
  categoryId?: string;
  accountId?: string;
  searchText?: string;
  minAmount?: number;
  maxAmount?: number;
  startDate?: Date;
  endDate?: Date;
  dateFilterType?: 'transaction' | 'bank';
}

export default function FiltersModal({
  visible,
  onClose,
  onApply,
  categories,
  accounts,
  currentFilters,
}: FiltersModalProps) {
  const { theme } = useTheme();
  const [categoryId, setCategoryId] = useState(currentFilters.categoryId || '');
  const [accountId, setAccountId] = useState(currentFilters.accountId || '');
  const [searchText, setSearchText] = useState(currentFilters.searchText || '');
  const [minAmount, setMinAmount] = useState(currentFilters.minAmount?.toString() || '');
  const [maxAmount, setMaxAmount] = useState(currentFilters.maxAmount?.toString() || '');
  const [dateFilterType, setDateFilterType] = useState<'transaction' | 'bank'>(currentFilters.dateFilterType || 'transaction');

  const handleApply = () => {
    const filters: FilterValues = {
      period: 'all',
      categoryId: categoryId || undefined,
      accountId: accountId || undefined,
      searchText: searchText.trim() || undefined,
      minAmount: minAmount ? parseFloat(minAmount.replace(',', '.')) : undefined,
      maxAmount: maxAmount ? parseFloat(maxAmount.replace(',', '.')) : undefined,
      dateFilterType,
    };

    onApply(filters);
    onClose();
  };

  const handleClear = () => {
    setCategoryId('');
    setAccountId('');
    setSearchText('');
    setMinAmount('');
    setMaxAmount('');
    setDateFilterType('transaction');
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (categoryId) count++;
    if (accountId) count++;
    if (searchText.trim()) count++;
    if (minAmount) count++;
    if (maxAmount) count++;
    if (dateFilterType === 'bank') count++;
    return count;
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.card }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>🔍 Filtros</Text>
            {getActiveFiltersCount() > 0 && (
              <View style={[styles.badge, { backgroundColor: theme.colors.primary }]}>
                <Text style={styles.badgeText}>{getActiveFiltersCount()}</Text>
              </View>
            )}
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={[styles.label, { color: theme.colors.text }]}>Buscar</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border }]}
              placeholder="Buscar por descrição..."
              placeholderTextColor={theme.colors.textSecondary}
              value={searchText}
              onChangeText={setSearchText}
            />

            <Text style={[styles.label, { color: theme.colors.text }]}>Filtrar por data</Text>
            <View style={styles.dateTypeContainer}>
              <TouchableOpacity
                style={[
                  styles.dateTypeButton,
                  { borderColor: theme.colors.border, backgroundColor: theme.colors.background },
                  dateFilterType === 'transaction' && { borderColor: theme.colors.primary, backgroundColor: theme.colors.primary + '20' }
                ]}
                onPress={() => setDateFilterType('transaction')}
              >
                <Text style={[
                  styles.dateTypeText,
                  { color: theme.colors.text },
                  dateFilterType === 'transaction' && { color: theme.colors.primary, fontWeight: 'bold' }
                ]}>
                  📅 Data da Transação
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.dateTypeButton,
                  { borderColor: theme.colors.border, backgroundColor: theme.colors.background },
                  dateFilterType === 'bank' && { borderColor: theme.colors.primary, backgroundColor: theme.colors.primary + '20' }
                ]}
                onPress={() => setDateFilterType('bank')}
              >
                <Text style={[
                  styles.dateTypeText,
                  { color: theme.colors.text },
                  dateFilterType === 'bank' && { color: theme.colors.primary, fontWeight: 'bold' }
                ]}>
                  🏦 Data Bancária
                </Text>
              </TouchableOpacity>
            </View>
            <Text style={[styles.dateTypeHint, { color: theme.colors.textSecondary }]}>
              {dateFilterType === 'bank' 
                ? 'Filtra pela data que aparece no extrato bancário'
                : 'Filtra pela data em que a transação foi realizada'}
            </Text>

            {categories.length > 0 && (
              <>
                <Text style={[styles.label, { color: theme.colors.text }]}>Categoria</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                  <TouchableOpacity
                    style={[
                      styles.chip,
                      { borderColor: theme.colors.border, backgroundColor: theme.colors.background },
                      !categoryId && { borderColor: theme.colors.primary, backgroundColor: theme.colors.primary + '20' }
                    ]}
                    onPress={() => setCategoryId('')}
                  >
                    <Text style={[styles.chipText, { color: theme.colors.text }, !categoryId && { color: theme.colors.primary, fontWeight: 'bold' }]}>
                      Todas
                    </Text>
                  </TouchableOpacity>
                  {categories.map(cat => (
                    <TouchableOpacity
                      key={cat.id}
                      style={[
                        styles.chip,
                        { borderColor: cat.color, backgroundColor: theme.colors.background },
                        categoryId === cat.id && { borderColor: cat.color, backgroundColor: cat.color + '20' },
                      ]}
                      onPress={() => setCategoryId(cat.id)}
                    >
                      <Text style={[styles.chipText, { color: theme.colors.text }]}>
                        {cat.icon} {cat.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            {accounts.length > 0 && (
              <>
                <Text style={[styles.label, { color: theme.colors.text }]}>Conta</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                  <TouchableOpacity
                    style={[
                      styles.chip,
                      { borderColor: theme.colors.border, backgroundColor: theme.colors.background },
                      !accountId && { borderColor: theme.colors.primary, backgroundColor: theme.colors.primary + '20' }
                    ]}
                    onPress={() => setAccountId('')}
                  >
                    <Text style={[styles.chipText, { color: theme.colors.text }, !accountId && { color: theme.colors.primary, fontWeight: 'bold' }]}>
                      Todas
                    </Text>
                  </TouchableOpacity>
                  {accounts.map(acc => (
                    <TouchableOpacity
                      key={acc.id}
                      style={[
                        styles.chip,
                        { borderColor: acc.color, backgroundColor: theme.colors.background },
                        accountId === acc.id && { borderColor: acc.color, backgroundColor: acc.color + '20' },
                      ]}
                      onPress={() => setAccountId(acc.id)}
                    >
                      <Text style={[styles.chipText, { color: theme.colors.text }]}>
                        {acc.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            <Text style={[styles.label, { color: theme.colors.text }]}>Valor (R$)</Text>
            <View style={styles.rangeContainer}>
              <TextInput
                style={[styles.input, styles.rangeInput, { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border }]}
                placeholder="Mínimo"
                placeholderTextColor={theme.colors.textSecondary}
                keyboardType="decimal-pad"
                value={minAmount}
                onChangeText={setMinAmount}
              />
              <Text style={[styles.rangeSeparator, { color: theme.colors.textSecondary }]}>até</Text>
              <TextInput
                style={[styles.input, styles.rangeInput, { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border }]}
                placeholder="Máximo"
                placeholderTextColor={theme.colors.textSecondary}
                keyboardType="decimal-pad"
                value={maxAmount}
                onChangeText={setMaxAmount}
              />
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.modalButton, styles.clearButton]} onPress={handleClear}>
                <Text style={styles.clearButtonText}>Limpar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.cancelButton, { backgroundColor: theme.colors.border }]} onPress={onClose}>
                <Text style={[styles.cancelButtonText, { color: theme.colors.text }]}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.applyButton, { backgroundColor: theme.colors.primary }]} onPress={handleApply}>
                <Text style={styles.applyButtonText}>Aplicar</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#212121',
  },
  badge: {
    marginLeft: 12,
    backgroundColor: '#F57C00',
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#FFF',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#424242',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#FAFAFA',
  },
  chipScroll: {
    marginBottom: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    marginRight: 8,
    backgroundColor: '#F5F5F5',
  },
  chipText: {
    fontSize: 14,
    color: '#757575',
    fontWeight: '600',
  },
  rangeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rangeInput: {
    flex: 1,
  },
  rangeSeparator: {
    fontSize: 14,
    color: '#757575',
  },
  dateTypeContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  dateTypeButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
  },
  dateTypeText: {
    fontSize: 14,
    fontWeight: '600',
  },
  dateTypeHint: {
    fontSize: 12,
    marginTop: 6,
    fontStyle: 'italic',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 24,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  clearButton: {
    backgroundColor: '#FF5722',
    flex: 0.8,
  },
  clearButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFF',
  },
  cancelButton: {
    backgroundColor: '#E0E0E0',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#424242',
  },
  applyButton: {
    backgroundColor: '#F57C00',
  },
  applyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
});
