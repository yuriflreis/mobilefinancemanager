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
}

export default function FiltersModal({
  visible,
  onClose,
  onApply,
  categories,
  accounts,
  currentFilters,
}: FiltersModalProps) {
  const [period, setPeriod] = useState(currentFilters.period);
  const [categoryId, setCategoryId] = useState(currentFilters.categoryId || '');
  const [accountId, setAccountId] = useState(currentFilters.accountId || '');
  const [searchText, setSearchText] = useState(currentFilters.searchText || '');
  const [minAmount, setMinAmount] = useState(currentFilters.minAmount?.toString() || '');
  const [maxAmount, setMaxAmount] = useState(currentFilters.maxAmount?.toString() || '');

  const handleApply = () => {
    const filters: FilterValues = {
      period,
      categoryId: categoryId || undefined,
      accountId: accountId || undefined,
      searchText: searchText.trim() || undefined,
      minAmount: minAmount ? parseFloat(minAmount.replace(',', '.')) : undefined,
      maxAmount: maxAmount ? parseFloat(maxAmount.replace(',', '.')) : undefined,
    };

    onApply(filters);
    onClose();
  };

  const handleClear = () => {
    setPeriod('all');
    setCategoryId('');
    setAccountId('');
    setSearchText('');
    setMinAmount('');
    setMaxAmount('');
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (period !== 'all') count++;
    if (categoryId) count++;
    if (accountId) count++;
    if (searchText.trim()) count++;
    if (minAmount) count++;
    if (maxAmount) count++;
    return count;
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>🔍 Filtros</Text>
            {getActiveFiltersCount() > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{getActiveFiltersCount()}</Text>
              </View>
            )}
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Período */}
            <Text style={styles.label}>Período</Text>
            <View style={styles.periodContainer}>
              {[
                { value: 'all', label: 'Tudo' },
                { value: 'today', label: 'Hoje' },
                { value: 'week', label: 'Semana' },
                { value: 'month', label: 'Mês' },
              ].map(p => (
                <TouchableOpacity
                  key={p.value}
                  style={[styles.periodChip, period === p.value && styles.periodChipActive]}
                  onPress={() => setPeriod(p.value as any)}
                >
                  <Text style={[styles.periodText, period === p.value && styles.periodTextActive]}>
                    {p.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Busca */}
            <Text style={styles.label}>Buscar</Text>
            <TextInput
              style={styles.input}
              placeholder="Buscar por descrição..."
              value={searchText}
              onChangeText={setSearchText}
            />

            {/* Categoria */}
            {categories.length > 0 && (
              <>
                <Text style={styles.label}>Categoria</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                  <TouchableOpacity
                    style={[styles.chip, !categoryId && styles.chipActive]}
                    onPress={() => setCategoryId('')}
                  >
                    <Text style={[styles.chipText, !categoryId && styles.chipTextActive]}>
                      Todas
                    </Text>
                  </TouchableOpacity>
                  {categories.map(cat => (
                    <TouchableOpacity
                      key={cat.id}
                      style={[
                        styles.chip,
                        categoryId === cat.id && styles.chipActive,
                        { borderColor: cat.color },
                      ]}
                      onPress={() => setCategoryId(cat.id)}
                    >
                      <Text style={[styles.chipText, categoryId === cat.id && styles.chipTextActive]}>
                        {cat.icon} {cat.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            {/* Conta */}
            {accounts.length > 0 && (
              <>
                <Text style={styles.label}>Conta</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                  <TouchableOpacity
                    style={[styles.chip, !accountId && styles.chipActive]}
                    onPress={() => setAccountId('')}
                  >
                    <Text style={[styles.chipText, !accountId && styles.chipTextActive]}>
                      Todas
                    </Text>
                  </TouchableOpacity>
                  {accounts.map(acc => (
                    <TouchableOpacity
                      key={acc.id}
                      style={[
                        styles.chip,
                        accountId === acc.id && styles.chipActive,
                        { borderColor: acc.color },
                      ]}
                      onPress={() => setAccountId(acc.id)}
                    >
                      <Text style={[styles.chipText, accountId === acc.id && styles.chipTextActive]}>
                        {acc.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            {/* Valor */}
            <Text style={styles.label}>Valor (R$)</Text>
            <View style={styles.rangeContainer}>
              <TextInput
                style={[styles.input, styles.rangeInput]}
                placeholder="Mínimo"
                keyboardType="decimal-pad"
                value={minAmount}
                onChangeText={setMinAmount}
              />
              <Text style={styles.rangeSeparator}>até</Text>
              <TextInput
                style={[styles.input, styles.rangeInput]}
                placeholder="Máximo"
                keyboardType="decimal-pad"
                value={maxAmount}
                onChangeText={setMaxAmount}
              />
            </View>

            {/* Botões */}
            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.modalButton, styles.clearButton]} onPress={handleClear}>
                <Text style={styles.clearButtonText}>Limpar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.cancelButton]} onPress={onClose}>
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.applyButton]} onPress={handleApply}>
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
  periodContainer: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  periodChip: {
    flex: 1,
    minWidth: '22%',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
  },
  periodChipActive: {
    borderColor: '#F57C00',
    backgroundColor: '#FFF3E0',
  },
  periodText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#757575',
  },
  periodTextActive: {
    color: '#F57C00',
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
  chipActive: {
    backgroundColor: '#FFF',
    borderColor: '#F57C00',
  },
  chipText: {
    fontSize: 14,
    color: '#757575',
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#212121',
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
