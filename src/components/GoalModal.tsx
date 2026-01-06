// src/components/GoalModal.tsx (REFATORADO)
import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { DatabaseService } from '../database';
import type { Category } from '../database/models/Category';
import type { Goal } from '../database/models/Goal';
import { GoalType, CategoryType } from '../constants/enums';
import { Colors, Spacing, BorderRadius, FontSizes, FontWeights } from '../constants/themes';
import { ToastService } from '../services/ToastService';
import BaseModal from './common/BaseModal';
import CategoryDropdown from './common/CategoryDropdown';
import MoneyInput from './common/MoneyInput';
import FormInput from './common/FormInput';
import FormButtons from './common/FormButtons';
import CategoryModal from './CategoryModal';

interface GoalModalProps {
  visible: boolean;
  userId: string;
  goal?: Goal | null;
  categories: Category[];
  onClose: () => void;
  onSuccess: () => void;
}

export default function GoalModal({
  visible,
  userId,
  goal,
  categories,
  onClose,
  onSuccess,
}: GoalModalProps) {
  const [goalType, setGoalType] = useState(GoalType.SAVINGS);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [targetAmount, setTargetAmount] = useState<number>(0); // CORRIGIDO: number
  const [alertThreshold, setAlertThreshold] = useState<number>(0);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [durationMonths, setDurationMonths] = useState('6');
  const [loading, setLoading] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [categoriesState, setCategoriesState] = useState<Category[]>(categories);

  useEffect(() => {
    setCategoriesState(categories);
  }, [categories]);

  useEffect(() => {
    if (visible) {
      if (goal) {
        // Carregar dados da meta para edição
        setGoalType(goal.type);
        setName(goal.name);
        setDescription(goal.description || '');
        setTargetAmount(goal.targetAmount);
        setAlertThreshold(goal.alertThreshold || 0);
        setSelectedCategory(goal.categoryId || '');
        
        // Calcular duração em meses
        const start = new Date(goal.startDate);
        const end = new Date(goal.endDate);
        const months = Math.round(
          (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 30)
        );
        setDurationMonths(String(Math.max(1, months)));
      } else {
        resetForm();
      }
    }
  }, [visible, goal]);

  const resetForm = useCallback(() => {
    setGoalType(GoalType.SAVINGS);
    setName('');
    setDescription('');
    setTargetAmount(0); // CORRIGIDO: 0
    setAlertThreshold(0);
    setSelectedCategory('');
    setDurationMonths('6');
  }, []);

  const validateForm = useCallback(() => {
    if (!name.trim()) {
      Alert.alert('Erro', 'Informe o nome da meta');
      return false;
    }

    // CORRIGIDO: validar direto como number
    if (isNaN(targetAmount) || targetAmount <= 0) {
      Alert.alert('Erro', 'Informe um valor válido');
      return false;
    }

    if (goalType === GoalType.CATEGORY_LIMIT && !selectedCategory) {
      Alert.alert('Erro', 'Selecione uma categoria');
      return false;
    }

    const months = parseInt(durationMonths);
    if (!months || months < 1) {
      Alert.alert('Erro', 'Duração deve ser pelo menos 1 mês');
      return false;
    }

    // Validar alertThreshold
    if (alertThreshold > 0 && alertThreshold >= targetAmount) {
      Alert.alert('Erro', 'O valor de alerta deve ser menor que o valor alvo');
      return false;
    }

    return true;
  }, [name, targetAmount, alertThreshold, goalType, selectedCategory, durationMonths]);

  const handleSave = useCallback(async () => {
    if (!validateForm()) return;

    const months = parseInt(durationMonths);

    try {
      setLoading(true);

      if (goal) {
        // EDITAR meta existente
        const endDate = new Date();
        endDate.setMonth(endDate.getMonth() + months);

        await DatabaseService.updateGoal(goal.id, {
          name: name.trim(),
          description: description.trim() || undefined,
          targetAmount: targetAmount,
          alertThreshold: alertThreshold > 0 ? alertThreshold : undefined,
          categoryId: goalType === GoalType.CATEGORY_LIMIT ? selectedCategory : undefined,
          endDate,
        });

        // Atualizar progresso
        await DatabaseService.updateGoalProgress(goal.id);

        ToastService.success('Meta atualizada!');
      } else {
        // CRIAR nova meta
        const startDate = new Date();
        const endDate = new Date();
        endDate.setMonth(endDate.getMonth() + months);

        await DatabaseService.createGoal({
          userId,
          name: name.trim(),
          description: description.trim() || undefined,
          type: goalType,
          targetAmount: targetAmount,
          alertThreshold: alertThreshold > 0 ? alertThreshold : undefined,
          categoryId: goalType === GoalType.CATEGORY_LIMIT ? selectedCategory : undefined,
          startDate,
          endDate,
          color: goalType === GoalType.SAVINGS ? Colors.success : Colors.warning,
          icon: goalType === GoalType.SAVINGS ? '💰' : '🎯',
        });

        // Atualizar progresso inicial
        await DatabaseService.updateAllGoalsProgress(userId);

        ToastService.success('Meta criada com sucesso!');
      }

      resetForm();
      onSuccess();
      onClose();
    } catch (error) {
      console.error('❌ Erro ao salvar meta:', error);
      Alert.alert('Erro', error instanceof Error ? error.message : 'Não foi possível salvar a meta');
    } finally {
      setLoading(false);
    }
  }, [goal, userId, name, description, targetAmount, alertThreshold, goalType, selectedCategory, durationMonths, validateForm, onSuccess, onClose, resetForm]);

  const handleCancel = useCallback(() => {
    resetForm();
    onClose();
  }, [onClose, resetForm]);

  const handleTypeChange = useCallback((type: number) => {
    setGoalType(type);
    setSelectedCategory('');
    setAlertThreshold(0);
  }, []);

  const incrementDuration = useCallback(() => {
    setDurationMonths(String(parseInt(durationMonths || '0') + 1));
  }, [durationMonths]);

  const decrementDuration = useCallback(() => {
    setDurationMonths(String(Math.max(1, parseInt(durationMonths || '1') - 1)));
  }, [durationMonths]);

  const handleAddCategory = useCallback(() => {
    setShowCategoryModal(true);
  }, []);

  const handleCategoryCreated = useCallback(async (categoryId: string) => {
    setSelectedCategory(categoryId);
    const updatedCategories = await DatabaseService.getUserCategories(userId);
    setCategoriesState(updatedCategories);
  }, [userId]);

  const handleCategoryModalClose = useCallback(() => {
    setShowCategoryModal(false);
  }, []);

  const expenseCategories = categoriesState.filter(c => c.type === CategoryType.EXPENSE);

  const getPreviewText = () => {
    if (!targetAmount || !durationMonths) return '';
    
    // CORRIGIDO: targetAmount já é number
    const amount = targetAmount.toFixed(2);
    const months = parseInt(durationMonths);
    const monthLabel = months === 1 ? 'mês' : 'meses';
    
    if (goalType === GoalType.SAVINGS) {
      return `💰 Economize R$ ${amount} em ${months} ${monthLabel}`;
    } else {
      const categoryName = expenseCategories.find(c => c.id === selectedCategory)?.name || 'categoria';
      return `🎯 Gaste no máximo R$ ${amount}/mês em ${categoryName}`;
    }
  };

  return (
    <BaseModal
      visible={visible}
      title={goal ? "🎯 Editar Meta" : "🎯 Nova Meta Financeira"}
      subtitle={goal ? "Atualize sua meta financeira" : "Defina um objetivo e acompanhe seu progresso"}
      onClose={onClose}
    >
      <Text style={styles.label}>Tipo de Meta</Text>
      <View style={styles.typeContainer}>
        <TouchableOpacity
          style={[
            styles.typeButton,
            goalType === GoalType.SAVINGS && styles.typeButtonActive,
            goal && styles.typeButtonDisabled,
          ]}
          onPress={() => !goal && handleTypeChange(GoalType.SAVINGS)}
          disabled={!!goal}
        >
          <Text style={styles.typeIcon}>💰</Text>
          <Text
            style={[
              styles.typeButtonText,
              goalType === GoalType.SAVINGS && styles.typeButtonTextActive,
            ]}
          >
            Economia
          </Text>
          <Text style={styles.typeButtonSubtext}>Guardar dinheiro</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.typeButton,
            goalType === GoalType.CATEGORY_LIMIT && styles.typeButtonActive,
            goal && styles.typeButtonDisabled,
          ]}
          onPress={() => !goal && handleTypeChange(GoalType.CATEGORY_LIMIT)}
          disabled={!!goal}
        >
          <Text style={styles.typeIcon}>🎯</Text>
          <Text
            style={[
              styles.typeButtonText,
              goalType === GoalType.CATEGORY_LIMIT && styles.typeButtonTextActive,
            ]}
          >
            Limite
          </Text>
          <Text style={styles.typeButtonSubtext}>Controlar gastos</Text>
        </TouchableOpacity>
      </View>

      <FormInput
        label="Nome da Meta"
        placeholder={
          goalType === GoalType.SAVINGS
            ? 'Ex: Guardar para viagem'
            : 'Ex: Economizar em alimentação'
        }
        value={name}
        onChangeText={setName}
      />

      {goalType === GoalType.CATEGORY_LIMIT && (
        <CategoryDropdown
          label="Categoria"
          categories={expenseCategories}
          selectedCategoryId={selectedCategory}
          onSelect={setSelectedCategory}
          onAddCategory={handleAddCategory}
        />
      )}

      <MoneyInput
        label={goalType === GoalType.SAVINGS ? 'Quanto quer guardar?' : 'Limite máximo de gastos'}
        value={targetAmount}
        onChangeText={setTargetAmount}
      />

      {goalType === GoalType.CATEGORY_LIMIT && (
        <MoneyInput
          label="Alerta ao atingir (opcional)"
          placeholder="Ex: 800 (alerta quando chegar em R$ 800)"
          value={alertThreshold}
          onChangeText={setAlertThreshold}
        />
      )}

      <Text style={styles.label}>Duração (meses)</Text>
      <View style={styles.durationContainer}>
        <TouchableOpacity
          style={styles.durationButton}
          onPress={decrementDuration}
        >
          <Text style={styles.durationButtonText}>-</Text>
        </TouchableOpacity>
        <TextInput
          style={styles.durationInput}
          keyboardType="number-pad"
          value={durationMonths}
          onChangeText={setDurationMonths}
          textAlign="center"
        />
        <TouchableOpacity
          style={styles.durationButton}
          onPress={incrementDuration}
        >
          <Text style={styles.durationButtonText}>+</Text>
        </TouchableOpacity>
      </View>

      <FormInput
        label="Descrição (opcional)"
        placeholder="Ex: Juntar R$ 5.000 para viajar nas férias"
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={3}
      />

      {getPreviewText() && (
        <View style={styles.previewBox}>
          <Text style={styles.previewTitle}>Preview:</Text>
          <Text style={styles.previewText}>{getPreviewText()}</Text>
        </View>
      )}

      <FormButtons
        onCancel={handleCancel}
        onSave={handleSave}
        saveLabel={goal ? "Salvar Alterações" : "Criar Meta"}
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
  label: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    color: Colors.darkGray,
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
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
    borderColor: Colors.veryLightGray,
    backgroundColor: Colors.background,
    alignItems: 'center',
  },
  typeButtonActive: {
    borderColor: Colors.success,
    backgroundColor: Colors.white,
  },
  typeButtonDisabled: {
    opacity: 0.5,
  },
  typeIcon: {
    fontSize: 32,
    marginBottom: Spacing.sm,
  },
  typeButtonText: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
    color: Colors.gray,
    marginBottom: Spacing.xs,
  },
  typeButtonTextActive: {
    color: Colors.black,
  },
  typeButtonSubtext: {
    fontSize: FontSizes.xs,
    color: Colors.lightGray,
  },
  durationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  durationButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  durationButtonText: {
    fontSize: 24,
    color: Colors.white,
    fontWeight: FontWeights.semibold,
  },
  durationInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.veryLightGray,
    borderRadius: BorderRadius.sm,
    padding: Spacing.md,
    fontSize: 24,
    fontWeight: FontWeights.bold,
    backgroundColor: Colors.backgroundLight,
  },
  previewBox: {
    backgroundColor: '#FFF3E0',
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: '#FFE0B2',
    marginTop: Spacing.lg,
  },
  previewTitle: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
    color: '#E65100',
    marginBottom: Spacing.xs,
  },
  previewText: {
    fontSize: FontSizes.sm,
    color: '#E65100',
    fontWeight: FontWeights.medium,
  },
});
