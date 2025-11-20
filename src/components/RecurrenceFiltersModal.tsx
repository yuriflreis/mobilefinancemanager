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
import type CreditCard from '../database/models/CreditCard';

interface RecurrenceFiltersModalProps {
  visible: boolean;
  onClose: () => void;
  onApply: (filters: RecurrenceFilterValues) => void;
  categories: Category[];
  accounts: Account[];
  creditCards: CreditCard[];
  currentFilters: RecurrenceFilterValues;
}

export interface RecurrenceFilterValues {
  searchText?: string;
  categoryId?: string;
  accountId?: string;
  creditCardId?: string;
}

export default function RecurrenceFiltersModal({
  visible,
  onClose,
  onApply,
  categories,
  accounts,
  creditCards,
  currentFilters,
}: RecurrenceFiltersModalProps) {
  const { theme } = useTheme();
  const [searchText, setSearchText] = useState(currentFilters.searchText || '');
  const [categoryId, setCategoryId] = useState(currentFilters.categoryId || '');
  const [accountId, setAccountId] = useState(currentFilters.accountId || '');
  const [creditCardId, setCreditCardId] = useState(currentFilters.creditCardId || '');

  const handleApply = () => {
    const filters: RecurrenceFilterValues = {
      searchText: searchText.trim() || undefined,
      categoryId: categoryId || undefined,
      accountId: accountId || undefined,
      creditCardId: creditCardId || undefined,
    };

    onApply(filters);
    onClose();
  };

  const handleClear = () => {
    setSearchText('');
    setCategoryId('');
    setAccountId('');
    setCreditCardId('');
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (searchText.trim()) count++;
    if (categoryId) count++;
    if (accountId) count++;
    if (creditCardId) count++;
    return count;
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.card }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>🔍 Filtros de Recorrências</Text>
            {getActiveFiltersCount() > 0 && (
              <View style={[styles.badge, { backgroundColor: theme.colors.primary }]}>
                <Text style={styles.badgeText}>{getActiveFiltersCount()}</Text>
              </View>
            )}
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={[styles.label, { color: theme.colors.text }]}>Buscar por descrição</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border }]}
              placeholder="Digite o nome ou descrição..."
              placeholderTextColor={theme.colors.textSecondary}
              value={searchText}
              onChangeText={setSearchText}
            />

            {categories.length > 0 && (
              <>
                <Text style={[styles.label, { color: theme.colors.text }]}>Categoria</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                  <TouchableOpacity
                    style={[
                      styles.chip,
                      { borderColor: theme.colors.border, backgroundColor: theme.colors.background },
                      !categoryId && { borderColor: theme.colors.primary, backgroundColor: theme.colors.primary + '20' },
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
                <Text style={[styles.label, { color: theme.colors.text }]}>Carteira (Conta)</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                  <TouchableOpacity
                    style={[
                      styles.chip,
                      { borderColor: theme.colors.border, backgroundColor: theme.colors.background },
                      !accountId && { borderColor: theme.colors.primary, backgroundColor: theme.colors.primary + '20' },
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
                        💼 {acc.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            {creditCards.length > 0 && (
              <>
                <Text style={[styles.label, { color: theme.colors.text }]}>Cartão de Crédito</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                  <TouchableOpacity
                    style={[
                      styles.chip,
                      { borderColor: theme.colors.border, backgroundColor: theme.colors.background },
                      !creditCardId && { borderColor: theme.colors.primary, backgroundColor: theme.colors.primary + '20' },
                    ]}
                    onPress={() => setCreditCardId('')}
                  >
                    <Text style={[styles.chipText, { color: theme.colors.text }, !creditCardId && { color: theme.colors.primary, fontWeight: 'bold' }]}>
                      Todos
                    </Text>
                  </TouchableOpacity>
                  {creditCards.map(card => (
                    <TouchableOpacity
                      key={card.id}
                      style={[
                        styles.chip,
                        { borderColor: card.color, backgroundColor: theme.colors.background },
                        creditCardId === card.id && { borderColor: card.color, backgroundColor: card.color + '20' },
                      ]}
                      onPress={() => setCreditCardId(card.id)}
                    >
                      <Text style={[styles.chipText, { color: theme.colors.text }]}>
                        💳 {card.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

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
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#212121',
  },
  badge: {
    marginLeft: 12,
    backgroundColor: '#9C27B0',
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFF',
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#424242',
    marginBottom: 10,
    marginTop: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#FAFAFA',
    marginBottom: 8,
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
    color: '#424242',
    fontWeight: '600',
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
    backgroundColor: '#9C27B0',
  },
  applyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
});
