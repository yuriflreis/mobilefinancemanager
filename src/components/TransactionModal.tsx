// src/components/TransactionModal.tsx (REFATORADO)
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { DatabaseService } from '../database';
import type { Transaction } from '../database/models/Transaction';
import type { Account } from '../database/models/Account';
import type { Category } from '../database/models/Category';
import { TransactionType, CategoryType } from '../constants/enums';
import { Colors, Spacing, BorderRadius, FontSizes, FontWeights } from '../constants/theme';
import { ToastService } from '../services/ToastService';
import { useTheme } from '../hooks/useTheme';
import BaseModal from './common/BaseModal';
import { CategoryDropdown } from './common';
import AccountDropdown from './common/AccountDropdown';
import FormInput from './common/FormInput';
import MoneyInput from './common/MoneyInput';
import FormButtons from './common/FormButtons';
import CategoryModal from './CategoryModal';

interface TransactionModalProps {
  visible: boolean;
  transaction: Transaction | null;
  accounts: Account[];
  categories: Category[];
  onClose: () => void;
  onSave: () => void;
}

export default function TransactionModal({
  visible,
  transaction,
  accounts,
  categories,
  onClose,
  onSave,
}: TransactionModalProps) {
  const { theme } = useTheme();
  const [selectedAccount, setSelectedAccount] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [transactionType, setTransactionType] = useState(TransactionType.EXPENSE);
  const [amount, setAmount] = useState<number>(0); // CORRIGIDO: number em vez de string
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);

  React.useEffect(() => {
    if (transaction) {
      setSelectedAccount(transaction.accountId);
      setSelectedCategory(transaction.categoryId || '');
      setTransactionType(transaction.type);
      setAmount(transaction.amount); // CORRIGIDO: usar valor direto como number
      setDescription(transaction.description);
    } else {
      resetForm();
    }
  }, [transaction, visible]);

  const resetForm = useCallback(() => {
    setSelectedAccount(accounts.length > 0 ? accounts[0].id : '');
    setSelectedCategory('');
    setTransactionType(TransactionType.EXPENSE);
    setAmount(0); // CORRIGIDO: 0 em vez de ''
    setDescription('');
  }, [accounts]);

  const getFilteredCategories = useCallback(() => {
    return categories.filter(c => 
      c.type === (transactionType === TransactionType.INCOME ? CategoryType.INCOME : CategoryType.EXPENSE)
    );
  }, [categories, transactionType]);

  const validateForm = useCallback(() => {
    if (!selectedAccount) {
      Alert.alert('Erro', 'Selecione uma conta');
      return false;
    }

    // CORRIGIDO: validar direto como number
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
    if (!transaction || !validateForm()) return;

    // CORRIGIDO: amount já é number, não precisa parsear

    try {
      setLoading(true);

      await DatabaseService.updateTransaction(transaction.id, {
        accountId: selectedAccount,
        categoryId: selectedCategory || undefined,
        amount: amount, // CORRIGIDO: usar direto
        description: description.trim(),
      });

      ToastService.success('Transação atualizada!');
      onSave();
      onClose();
      resetForm();
    } catch (error) {
      console.error('❌ Erro ao salvar transação:', error);
      Alert.alert('Erro', error instanceof Error ? error.message : 'Não foi possível salvar a transação');
    } finally {
      setLoading(false);
    }
  }, [transaction, selectedAccount, selectedCategory, amount, description, validateForm, onSave, onClose, resetForm]);

  const handleDelete = useCallback(async () => {
    if (!transaction) return;

    Alert.alert(
      'Confirmar exclusão',
      'Deseja realmente excluir esta transação?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await DatabaseService.deleteTransaction(transaction.id);
              ToastService.success('Transação excluída!');
              onSave();
              onClose();
            } catch (error) {
              console.error('❌ Erro ao excluir transação:', error);
              Alert.alert('Erro', 'Não foi possível excluir a transação');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  }, [transaction, onSave, onClose]);

  const handleCancel = useCallback(() => {
    onClose();
    resetForm();
  }, [onClose, resetForm]);

  const handleTypeChange = useCallback((type: number) => {
    setTransactionType(type);
    setSelectedCategory(''); // Limpar categoria ao mudar tipo
  }, []);

  const handleAddCategory = useCallback(() => {
    setShowCategoryModal(true);
  }, []);

  const handleCategoryCreated = useCallback((categoryId: string) => {
    setSelectedCategory(categoryId);
  }, []);

  const handleCategoryModalClose = useCallback(() => {
    setShowCategoryModal(false);
  }, []);

  // ✅ NOVO: Calcular impacto no saldo
  const calculateBalanceImpact = useCallback(() => {
    const account = accounts.find(a => a.id === selectedAccount);
    if (!account || !amount || amount <= 0) {
      return null;
    }

    let currentBalance = account.currentBalance;

    // Se estiver editando, reverter o valor da transação antiga
    if (transaction) {
      if (transaction.type === TransactionType.INCOME) {
        currentBalance -= transaction.amount;
      } else if (transaction.type === TransactionType.EXPENSE) {
        currentBalance += transaction.amount;
      }
    }

    // Calcular novo saldo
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
      difference: Math.abs(projectedBalance - currentBalance),
    };
  }, [accounts, selectedAccount, amount, transactionType, transaction]);

  const balanceImpact = calculateBalanceImpact();

  if (!transaction) return null;

  const filteredCategories = getFilteredCategories();

  return (
    <BaseModal
      visible={visible}
      title="Editar Transação"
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
        <CategoryDropdown
          label="Categoria (opcional)"
          categories={filteredCategories}
          selectedCategoryId={selectedCategory}
          onSelect={setSelectedCategory}
          allowEmpty={true}
          emptyLabel="Sem categoria"
          onAddCategory={handleAddCategory}
        />
      )}

      <MoneyInput
        label="Valor (R$)"
        value={amount}
        onChangeText={setAmount}
      />

      {/* ✅ NOVO: Prévia do impacto no saldo */}
      {balanceImpact && (
        <View
          style={[
            styles.impactBox,
            balanceImpact.willBeNegative
              ? styles.impactBoxNegative
              : styles.impactBoxPositive,
          ]}
        >
          <Text style={styles.impactTitle}>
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
            <View style={styles.warningBox}>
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
        onChangeText={setDescription}
        multiline
        numberOfLines={3}
      />

      <Text style={[styles.info, { color: theme.colors.textSecondary, backgroundColor: theme.colors.background }]}>
        📅 Data: {transaction.formattedDate}
      </Text>

      <FormButtons
        onCancel={handleCancel}
        onSave={handleSave}
        onDelete={handleDelete}
        saveLabel="Salvar"
        deleteLabel="Excluir"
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
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    marginBottom: Spacing.sm,
    marginTop: Spacing.lg,
  },
  typeContainer: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  typeButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
    borderWidth: 2,
    borderColor: Colors.veryLightGray,
    alignItems: 'center',
  },
  typeButtonIncome: {
    borderColor: Colors.success,
    backgroundColor: Colors.success,
  },
  typeButtonExpense: {
    borderColor: Colors.error,
    backgroundColor: Colors.error,
  },
  typeButtonText: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
    color: Colors.gray,
  },
  typeButtonTextActive: {
    color: Colors.white,
  },
  info: {
    fontSize: FontSizes.sm,
    marginTop: Spacing.lg,
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  impactBox: {
    marginTop: Spacing.md,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
  },
  impactBoxPositive: {
    backgroundColor: '#E8F5E9',
    borderColor: '#4CAF50',
  },
  impactBoxNegative: {
    backgroundColor: '#FFEBEE',
    borderColor: '#F44336',
  },
  impactTitle: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold,
    marginBottom: Spacing.sm,
    color: Colors.darkGray,
  },
  impactRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  impactLabel: {
    fontSize: FontSizes.sm,
  },
  impactValue: {
    fontSize: FontSizes.md,
  },
  impactValueBold: {
    fontWeight: FontWeights.bold,
    fontSize: FontSizes.md + 1,
  },
  warningBox: {
    marginTop: Spacing.sm,
    padding: Spacing.sm,
    backgroundColor: '#FFF',
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
  },
  warningText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    color: '#F44336',
  },
});
