import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { DatabaseService } from '../database';
import type { Account } from '../database/models/Account';
import type { Category } from '../database/models/Category';
import { suggestCategory } from '../services/AutoCategoryService';
import { TransactionType, CategoryType } from '../constants/enums';
import { ToastService } from '../services/ToastService';
import { useTheme } from '../hooks/useTheme';
import BaseModal from './common/BaseModal';
import { AccountDropdown, CategoryDropdown } from './common';
import MoneyInput from './common/MoneyInput';
import FormInput from './common/FormInput';
import FormButtons from './common/FormButtons';
import CategoryModal from './CategoryModal';

interface CreateTransactionModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: () => void;
  accounts: Account[];
  categories: Category[];
  userId: string;
  initialType?: TransactionType;
}

export default function CreateTransactionModal({
  visible,
  onClose,
  onSave,
  accounts,
  categories,
  userId,
  initialType = TransactionType.EXPENSE,
}: CreateTransactionModalProps) {
  const { theme, isDark } = useTheme();
  const [selectedAccount, setSelectedAccount] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [transactionType, setTransactionType] = useState<TransactionType>(initialType);
  const [amount, setAmount] = useState<number>(0);
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [autoSuggested, setAutoSuggested] = useState(false);

  useEffect(() => {
    if (visible && accounts.length > 0 && !selectedAccount) {
      setSelectedAccount(accounts[0].id);
    }
  }, [visible, accounts]);

  useEffect(() => {
    setTransactionType(initialType);
  }, [initialType]);

  const resetForm = useCallback(() => {
    if (accounts.length > 0) {
      setSelectedAccount(accounts[0].id);
    }
    setSelectedCategory('');
    setTransactionType(initialType);
    setAmount(0);
    setDescription('');
    setAutoSuggested(false);
  }, [accounts, initialType]);

  const getFilteredCategories = useCallback(() => {
    return categories.filter(c => 
      c.type === (transactionType === TransactionType.INCOME ? CategoryType.INCOME : CategoryType.EXPENSE)
    );
  }, [categories, transactionType]);

  const calculateBalanceImpact = useCallback(() => {
    const account = accounts.find(a => a.id === selectedAccount);
    if (!account || !amount || amount <= 0) {
      return null;
    }

    const currentBalance = account.currentBalance;

    let projectedBalance = currentBalance;
    if (transactionType === TransactionType.INCOME) {
      projectedBalance += amount;
    } else if (transactionType === TransactionType.EXPENSE) {
      projectedBalance -= amount;
    }

    return {
      current: currentBalance,
      projected: projectedBalance,
      willBeNegative: projectedBalance < 0,
    };
  }, [accounts, selectedAccount, amount, transactionType]);

  const validateForm = useCallback(() => {
    if (!selectedAccount) {
      Alert.alert('Erro', 'Selecione uma conta');
      return false;
    }

    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Erro', 'Informe um valor válido');
      return false;
    }

    if (!description.trim()) {
      Alert.alert('Erro', 'Informe uma descrição');
      return false;
    }

    return true;
  }, [selectedAccount, amount, description]);

  const handleSave = useCallback(async () => {
    if (!validateForm()) return;

    try {
      setLoading(true);

      // Validar orçamento da categoria (se for despesa com categoria)
      if (transactionType === TransactionType.EXPENSE && selectedCategory) {
        const today = new Date();
        const competenceYear = today.getFullYear();
        const competenceMonth = today.getMonth() + 1;

        const budgetValidation = await DatabaseService.validateBudgetForTransaction(
          userId,
          selectedCategory,
          amount,
          competenceYear,
          competenceMonth,
        );

        if (budgetValidation.hasBudget) {
          const categoryName = categories.find(c => c.id === selectedCategory)?.name || 'categoria';

          if (budgetValidation.status === 'exceeded') {
            const shouldContinue = await new Promise<boolean>(resolve => {
              Alert.alert(
                '🔴 Orçamento Ultrapassado',
                `Esta despesa fará o orçamento de "${categoryName}" ultrapassar o limite!\n\n` +
                  `Orçamento: ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(budgetValidation.budgetedAmount)}\n` +
                  `Já gasto: ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(budgetValidation.currentConsumed)}\n` +
                  `Este lançamento: ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(amount)}\n` +
                  `Total: ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(budgetValidation.newTotal)}`,
                [
                  { text: 'Cancelar', style: 'cancel', onPress: () => resolve(false) },
                  { text: 'Lançar Mesmo Assim', onPress: () => resolve(true) },
                ],
              );
            });

            if (!shouldContinue) {
              setLoading(false);
              return;
            }
          } else if (budgetValidation.status === 'alert') {
            const shouldContinue = await new Promise<boolean>(resolve => {
              Alert.alert(
                '🟡 Atenção: Alerta de Orçamento',
                `Esta despesa atingirá o alerta do orçamento de "${categoryName}"!\n\n` +
                  `Orçamento: ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(budgetValidation.budgetedAmount)}\n` +
                  `Alerta em: ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(budgetValidation.alertAmount || 0)}\n` +
                  `Já gasto: ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(budgetValidation.currentConsumed)}\n` +
                  `Este lançamento: ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(amount)}\n` +
                  `Total: ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(budgetValidation.newTotal)}`,
                [
                  { text: 'Cancelar', style: 'cancel', onPress: () => resolve(false) },
                  { text: 'Continuar', onPress: () => resolve(true) },
                ],
              );
            });

            if (!shouldContinue) {
              setLoading(false);
              return;
            }
          }
        }
      }

      await DatabaseService.createTransaction({
        userId: userId,
        accountId: selectedAccount,
        categoryId: selectedCategory || undefined,
        type: transactionType,
        amount: amount,
        description: description.trim(),
      });

      ToastService.success('Transação criada!');
      onSave();
      onClose();
      resetForm();
    } catch (error) {
      console.error('❌ Erro ao criar transação:', error);
      Alert.alert('Erro', 'Não foi possível criar a transação');
    } finally {
      setLoading(false);
    }
  }, [userId, selectedAccount, selectedCategory, transactionType, amount, description, validateForm, onSave, onClose, resetForm]);

  const handleCancel = useCallback(() => {
    onClose();
    resetForm();
  }, [onClose, resetForm]);

  const handleTypeChange = useCallback((type: TransactionType) => {
    setTransactionType(type);
    setSelectedCategory('');
    setAutoSuggested(false);
  }, []);

  const handleCategorySelect = useCallback((id: string) => {
    setSelectedCategory(id);
    setAutoSuggested(false);
  }, []);

  const handleDescriptionChange = useCallback((text: string) => {
    setDescription(text);
    if (!text.trim()) {
      if (autoSuggested) {
        setSelectedCategory('');
        setAutoSuggested(false);
      }
      return;
    }
    const suggestion = suggestCategory(text, getFilteredCategories());
    if (suggestion) {
      setSelectedCategory(suggestion.id);
      setAutoSuggested(true);
    } else if (autoSuggested) {
      setSelectedCategory('');
      setAutoSuggested(false);
    }
  }, [getFilteredCategories, autoSuggested]);

  const handleAddCategory = useCallback(() => {
    setShowCategoryModal(true);
  }, []);

  const handleCategoryCreated = useCallback((categoryId: string) => {
    setSelectedCategory(categoryId);
  }, []);

  const handleCategoryModalClose = useCallback(() => {
    setShowCategoryModal(false);
  }, []);

  const balanceImpact = calculateBalanceImpact();
  const filteredCategories = getFilteredCategories();

  return (
    <BaseModal
      visible={visible}
      title="Nova Transação"
      onClose={onClose}
    >
      <Text style={[styles.label, { color: theme.colors.text }]}>Tipo</Text>
      <View style={styles.typeContainer}>
        <TouchableOpacity
          style={[
            styles.typeButton,
            transactionType === TransactionType.INCOME && styles.typeButtonIncome,
          ]}
          onPress={() => handleTypeChange(TransactionType.INCOME)}
        >
          <Text
            style={[
              styles.typeButtonText,
              transactionType === TransactionType.INCOME && styles.typeButtonTextActive,
            ]}
          >
            ↑ Receita
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.typeButton,
            transactionType === TransactionType.EXPENSE && styles.typeButtonExpense,
          ]}
          onPress={() => handleTypeChange(TransactionType.EXPENSE)}
        >
          <Text
            style={[
              styles.typeButtonText,
              transactionType === TransactionType.EXPENSE && styles.typeButtonTextActive,
            ]}
          >
            ↓ Despesa
          </Text>
        </TouchableOpacity>
      </View>

      <AccountDropdown
        label="Conta"
        accounts={accounts}
        selectedAccountId={selectedAccount}
        onSelect={setSelectedAccount}
      />

      {filteredCategories.length > 0 && (
        <>
          <CategoryDropdown
            label="Categoria (opcional)"
            categories={filteredCategories}
            selectedCategoryId={selectedCategory}
            onSelect={handleCategorySelect}
            allowEmpty={true}
            emptyLabel="Sem categoria"
            onAddCategory={handleAddCategory}
          />
          {autoSuggested && selectedCategory ? (
            <Text style={[styles.autoSuggestHint, { color: theme.colors.primary }]}>
              Categoria sugerida automaticamente
            </Text>
          ) : null}
        </>
      )}

      <MoneyInput
        label="Valor (R$)"
        value={amount}
        onChangeText={setAmount}
      />

      {balanceImpact && (
        <View
          style={[
            styles.impactBox,
            {
              backgroundColor: balanceImpact.willBeNegative
                ? (isDark ? '#4A1C1C' : '#FFEBEE')
                : (isDark ? '#1B3A2F' : '#E8F5E9'),
              borderColor: balanceImpact.willBeNegative ? '#F44336' : '#4CAF50',
            },
          ]}
        >
          <Text style={[styles.impactTitle, { color: theme.colors.text }]}>
            {balanceImpact.willBeNegative ? '⚠️' : '💰'} Impacto no Saldo
          </Text>
          <View style={styles.impactRow}>
            <Text style={[styles.impactLabel, { color: theme.colors.textSecondary }]}>Saldo atual:</Text>
            <Text style={[styles.impactValue, { color: theme.colors.text }]}>
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(balanceImpact.current)}
            </Text>
          </View>
          <View style={styles.impactRow}>
            <Text style={[styles.impactLabel, { color: theme.colors.textSecondary }]}>Após lançamento:</Text>
            <Text
              style={[
                styles.impactValue,
                styles.impactValueBold,
                {
                  color: balanceImpact.willBeNegative
                    ? '#F44336'
                    : '#4CAF50',
                },
              ]}
            >
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(balanceImpact.projected)}{' '}
              {balanceImpact.willBeNegative ? '❌' : '✅'}
            </Text>
          </View>
          {balanceImpact.willBeNegative && (
            <View style={[styles.warningBox, { backgroundColor: isDark ? '#3D1F1F' : '#FFF' }]}>
              <Text style={styles.warningText}>
                ⚠️ A conta ficará negativa!
              </Text>
            </View>
          )}
        </View>
      )}

      <FormInput
        label="Descrição"
        placeholder="Ex: Salário, Mercado, etc..."
        value={description}
        onChangeText={handleDescriptionChange}
        multiline
        numberOfLines={3}
      />

      <FormButtons
        onCancel={handleCancel}
        onSave={handleSave}
        saveLabel="Salvar"
        loading={loading}
      />

      <CategoryModal
        visible={showCategoryModal}
        category={null}
        categories={categories}
        onClose={handleCategoryModalClose}
        onSave={onSave}
        onCategoryCreated={handleCategoryCreated}
      />
    </BaseModal>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 16,
  },
  typeContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    alignItems: 'center',
  },
  typeButtonIncome: {
    borderColor: '#4CAF50',
    backgroundColor: '#4CAF50',
  },
  typeButtonExpense: {
    borderColor: '#F44336',
    backgroundColor: '#F44336',
  },
  typeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#757575',
  },
  typeButtonTextActive: {
    color: '#FFF',
  },
  impactBox: {
    marginTop: 16,
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
  },
  impactTitle: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  impactRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  impactLabel: {
    fontSize: 13,
  },
  impactValue: {
    fontSize: 14,
  },
  impactValueBold: {
    fontWeight: '700',
    fontSize: 15,
  },
  warningBox: {
    marginTop: 8,
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  warningText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#F44336',
  },
  autoSuggestHint: {
    fontSize: 11,
    marginTop: -4,
    marginBottom: 8,
  },
});
