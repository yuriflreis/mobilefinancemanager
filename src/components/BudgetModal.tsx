import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  Alert,
} from 'react-native';
import { DatabaseService } from '../database';
import type { Category } from '../database/models/Category';
import type Budget from '../database/models/Budget';
import { CategoryType } from '../constants/enums';
import { Spacing, BorderRadius, FontSizes, FontWeights } from '../constants/themes';
import { ToastService } from '../services/ToastService';
import { useTheme } from '../hooks/useTheme';
import BaseModal from './common/BaseModal';
import CategoryDropdown from './common/CategoryDropdown';
import MoneyInput from './common/MoneyInput';
import FormButtons from './common/FormButtons';
import CategoryModal from './CategoryModal';

interface BudgetModalProps {
  visible: boolean;
  budget?: Budget | null;
  userId: string;
  categories: Category[];
  onClose: () => void;
  onSave: () => void;
}

export default function BudgetModal({
  visible,
  budget,
  userId,
  categories,
  onClose,
  onSave,
}: BudgetModalProps) {
  const { theme } = useTheme();
  const [categoryId, setCategoryId] = useState('');
  const [budgetedAmount, setBudgetedAmount] = useState<number>(0);
  const [hasAlert, setHasAlert] = useState(false);
  const [alertAmount, setAlertAmount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [categoriesState, setCategoriesState] = useState<Category[]>(categories);

  useEffect(() => {
    setCategoriesState(categories);
  }, [categories]);

  useEffect(() => {
    if (visible) {
      if (budget) {
        setCategoryId(budget.categoryId);
        setBudgetedAmount(budget.budgetedAmount);
        setHasAlert(!!budget.alertAmount && budget.alertAmount > 0);
        setAlertAmount(budget.alertAmount || 0);
      } else {
        resetForm();
      }
    }
  }, [visible, budget]);

  const resetForm = useCallback(() => {
    setCategoryId('');
    setBudgetedAmount(0);
    setHasAlert(false);
    setAlertAmount(0);
  }, []);

  const validateForm = useCallback(() => {
    if (!categoryId) {
      Alert.alert('Erro', 'Selecione uma categoria');
      return false;
    }

    if (isNaN(budgetedAmount) || budgetedAmount <= 0) {
      Alert.alert('Erro', 'Informe um valor provisionado válido');
      return false;
    }

    if (hasAlert) {
      if (isNaN(alertAmount) || alertAmount <= 0) {
        Alert.alert('Erro', 'Informe um valor de alerta válido');
        return false;
      }
      if (alertAmount >= budgetedAmount) {
        Alert.alert('Erro', 'O valor de alerta deve ser menor que o valor provisionado');
        return false;
      }
    }

    return true;
  }, [categoryId, budgetedAmount, hasAlert, alertAmount]);

  const handleSave = useCallback(async () => {
    if (!validateForm()) return;

    try {
      setLoading(true);

      if (budget) {
        await DatabaseService.updateBudget(budget.id, {
          budgetedAmount,
          alertAmount: hasAlert ? alertAmount : undefined,
        });
        ToastService.success('Orçamento atualizado!');
      } else {
        const existingBudget = await DatabaseService.getBudgetByCategory(userId, categoryId);
        if (existingBudget) {
          Alert.alert('Erro', 'Já existe um orçamento ativo para esta categoria');
          return;
        }

        await DatabaseService.createBudget({
          userId,
          categoryId,
          budgetedAmount,
          alertAmount: hasAlert ? alertAmount : undefined,
        });
        ToastService.success('Orçamento criado!');
      }

      resetForm();
      onSave();
      onClose();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Não foi possível salvar o orçamento';
      ToastService.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [budget, userId, categoryId, budgetedAmount, hasAlert, alertAmount, validateForm, onSave, onClose, resetForm]);

  const handleCancel = useCallback(() => {
    resetForm();
    onClose();
  }, [onClose, resetForm]);

  const handleAddCategory = useCallback(() => {
    setShowCategoryModal(true);
  }, []);

  const handleCategoryCreated = useCallback(async (newCategoryId: string) => {
    setCategoryId(newCategoryId);
    const updatedCategories = await DatabaseService.getUserCategories(userId);
    setCategoriesState(updatedCategories);
  }, [userId]);

  const handleCategoryModalClose = useCallback(() => {
    setShowCategoryModal(false);
  }, []);

  const handleAlertToggle = useCallback((value: boolean) => {
    setHasAlert(value);
    if (!value) {
      setAlertAmount(0);
    }
  }, []);

  const expenseCategories = categoriesState.filter(c => c.type === CategoryType.EXPENSE);

  const selectedCategory = expenseCategories.find(c => c.id === categoryId);

  return (
    <BaseModal
      visible={visible}
      title={budget ? '📊 Editar Orçamento' : '📊 Novo Orçamento'}
      subtitle="Defina um limite mensal para uma categoria"
      onClose={onClose}
    >
      <CategoryDropdown
        label="Categoria *"
        categories={expenseCategories}
        selectedCategoryId={categoryId}
        onSelect={setCategoryId}
        allowEmpty={false}
        emptyLabel="Selecione uma categoria"
        onAddCategory={!budget ? handleAddCategory : undefined}
      />

      <MoneyInput
        label="Valor Provisionado *"
        placeholder="Quanto pretende gastar por mês"
        value={budgetedAmount}
        onChangeText={setBudgetedAmount}
      />

      <View style={styles.alertToggleContainer}>
        <View style={styles.alertToggleInfo}>
          <Text style={[styles.alertToggleLabel, { color: theme.colors.text }]}>
            Valor de Alerta
          </Text>
          <Text style={[styles.alertToggleHint, { color: theme.colors.textSecondary }]}>
            Avisa antes de atingir o limite
          </Text>
        </View>
        <Switch
          value={hasAlert}
          onValueChange={handleAlertToggle}
          trackColor={{ false: theme.colors.border, true: '#81C784' }}
          thumbColor={hasAlert ? '#4CAF50' : '#f4f3f4'}
        />
      </View>

      {hasAlert && (
        <MoneyInput
          label="Alertar ao atingir"
          placeholder="Ex: 400 (alerta ao chegar em R$ 400)"
          value={alertAmount}
          onChangeText={setAlertAmount}
        />
      )}

      {budgetedAmount > 0 && selectedCategory && (
        <View style={[styles.previewBox, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}>
          <Text style={[styles.previewTitle, { color: theme.colors.textSecondary }]}>Preview:</Text>
          <Text style={[styles.previewText, { color: theme.colors.text }]}>
            {selectedCategory.icon} {selectedCategory.name}: R$ {budgetedAmount.toFixed(2)}/mês
          </Text>
          {hasAlert && alertAmount > 0 && (
            <Text style={[styles.previewAlert, { color: '#FF9800' }]}>
              🔔 Alerta ao atingir R$ {alertAmount.toFixed(2)}
            </Text>
          )}
        </View>
      )}

      <FormButtons
        onCancel={handleCancel}
        onSave={handleSave}
        saveLabel={budget ? 'Salvar Alterações' : 'Criar Orçamento'}
        loading={loading}
      />

      <CategoryModal
        visible={showCategoryModal}
        category={null}
        categories={categoriesState}
        onClose={handleCategoryModalClose}
        onSave={async () => {
          const updatedCategories = await DatabaseService.getUserCategories(userId);
          setCategoriesState(updatedCategories);
        }}
        onCategoryCreated={handleCategoryCreated}
      />
    </BaseModal>
  );
}

const styles = StyleSheet.create({
  alertToggleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.lg,
    marginBottom: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  alertToggleInfo: {
    flex: 1,
  },
  alertToggleLabel: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
  },
  alertToggleHint: {
    fontSize: FontSizes.xs,
    marginTop: 2,
  },
  previewBox: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginTop: Spacing.lg,
  },
  previewTitle: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
    marginBottom: Spacing.xs,
  },
  previewText: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.medium,
  },
  previewAlert: {
    fontSize: FontSizes.sm,
    marginTop: Spacing.xs,
  },
});
