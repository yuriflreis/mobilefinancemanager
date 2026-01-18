// src/components/RecurringRuleModal.tsx
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
} from 'react-native';
import { DatabaseService } from '../database';
import type RecurringRule from '../database/models/RecurringRule';
import type { Account } from '../database/models/Account';
import type { Category } from '../database/models/Category';
import type CreditCard from '../database/models/CreditCard';
import { TransactionType, CategoryType, RecurrenceFrequency } from '../constants/enums';
import { Colors, Spacing, BorderRadius, FontSizes, FontWeights } from '../constants/themes';
import { ToastService } from '../services/ToastService';
import { useTheme } from '../hooks/useTheme';
import BaseModal from './common/BaseModal';
import { AccountDropdown, CategoryDropdown, CreditCardDropdown } from './common';
import FormInput from './common/FormInput';
import MoneyInput from './common/MoneyInput';
import FormButtons from './common/FormButtons';
import CategoryModal from './CategoryModal';

interface RecurringRuleModalProps {
  visible: boolean;
  userId: string;
  rule: RecurringRule | null;
  accounts: Account[];
  creditCards: CreditCard[];
  categories: Category[];
  onClose: () => void;
  onSave: () => void;
}

const FREQUENCY_OPTIONS = [
  { id: RecurrenceFrequency.DAILY, label: 'Diária', emoji: '📅' },
  { id: RecurrenceFrequency.WEEKLY, label: 'Semanal', emoji: '📆' },
  { id: RecurrenceFrequency.MONTHLY, label: 'Mensal', emoji: '🗓️' },
  { id: RecurrenceFrequency.YEARLY, label: 'Anual', emoji: '📋' },
];

export default function RecurringRuleModal({
  visible,
  userId,
  rule,
  accounts,
  creditCards,
  categories,
  onClose,
  onSave,
}: RecurringRuleModalProps) {
  const { theme } = useTheme();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isCardRecurrence, setIsCardRecurrence] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState('');
  const [selectedCard, setSelectedCard] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [transactionType, setTransactionType] = useState(TransactionType.EXPENSE);
  const [amount, setAmount] = useState<number>(0);
  const [frequency, setFrequency] = useState(RecurrenceFrequency.MONTHLY);
  const [intervalValue, setIntervalValue] = useState('1');
  const [startDate, setStartDate] = useState(new Date());
  const [hasEndDate, setHasEndDate] = useState(false);
  const [hasMaxOccurrences, setHasMaxOccurrences] = useState(false);
  const [maxOccurrences, setMaxOccurrences] = useState('');
  const [requireConfirmation, setRequireConfirmation] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [categoriesState, setCategoriesState] = useState<Category[]>(categories);
  const [transactionCount, setTransactionCount] = useState(0);

  React.useEffect(() => {
    setCategoriesState(categories);
  }, [categories]);

  React.useEffect(() => {
    if (rule) {
      setName(rule.name);
      setDescription(rule.description || '');
      setIsCardRecurrence(rule.isCardRecurrence || false);
      setSelectedAccount(rule.accountId);
      setSelectedCard(rule.creditCardId || '');
      setSelectedCategory(rule.categoryId || '');
      setTransactionType(rule.type);
      setAmount(rule.amount);
      setFrequency(rule.frequency);
      setIntervalValue(rule.intervalValue.toString());
      setStartDate(new Date(rule.startDate));
      setHasEndDate(!!rule.endDate);
      setHasMaxOccurrences(!!rule.maxOccurrences);
      setMaxOccurrences(rule.maxOccurrences ? rule.maxOccurrences.toString() : '');
      setRequireConfirmation(rule.requireConfirmation || false);
      
      // Carregar contagem de transações geradas
      DatabaseService.getRecurrenceTransactionCount(rule.id).then(count => {
        setTransactionCount(count);
      });
    } else {
      resetForm();
      setTransactionCount(0);
    }
  }, [rule, visible, accounts, creditCards]);

  const resetForm = useCallback(() => {
    setName('');
    setDescription('');
    setIsCardRecurrence(false);
    setSelectedAccount(accounts.length > 0 ? accounts[0].id : '');
    setSelectedCard(creditCards.length > 0 ? creditCards[0].id : '');
    setSelectedCategory('');
    setTransactionType(TransactionType.EXPENSE);
    setAmount(0);
    setFrequency(RecurrenceFrequency.MONTHLY);
    setIntervalValue('1');
    setStartDate(new Date());
    setHasEndDate(false);
    setHasMaxOccurrences(false);
    setMaxOccurrences('');
    setRequireConfirmation(false);
  }, [accounts, creditCards]);

  const getFilteredCategories = useCallback(() => {
    return categoriesState.filter(c => 
      c.type === (transactionType === TransactionType.INCOME ? CategoryType.INCOME : CategoryType.EXPENSE)
    );
  }, [categoriesState, transactionType]);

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

  const validateForm = useCallback(() => {
    if (!name.trim()) {
      Alert.alert('Erro', 'Informe o nome da recorrência');
      return false;
    }

    if (isCardRecurrence) {
      if (!selectedCard) {
        Alert.alert('Erro', 'Selecione um cartão de crédito');
        return false;
      }
    } else {
      if (!selectedAccount) {
        Alert.alert('Erro', 'Selecione uma conta');
        return false;
      }
    }

    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Erro', 'Informe um valor válido');
      return false;
    }

    const interval = parseInt(intervalValue, 10);
    if (!interval || interval < 1 || interval > 99) {
      Alert.alert('Erro', 'Intervalo deve ser entre 1 e 99');
      return false;
    }

    if (hasMaxOccurrences) {
      const max = parseInt(maxOccurrences, 10);
      if (!max || max < 1) {
        Alert.alert('Erro', 'Número de ocorrências deve ser maior que 0');
        return false;
      }
    }

    return true;
  }, [name, isCardRecurrence, selectedAccount, selectedCard, amount, intervalValue, hasMaxOccurrences, maxOccurrences]);

  const handleSave = useCallback(async () => {
    if (!validateForm()) return;

    const interval = parseInt(intervalValue, 10);
    const max = hasMaxOccurrences && maxOccurrences ? parseInt(maxOccurrences, 10) : undefined;

    try {
      setLoading(true);

      if (rule) {
        await DatabaseService.updateRecurringRule(rule.id, {
          name: name.trim(),
          description: description.trim(),
          amount: amount,
          accountId: selectedAccount,
          categoryId: selectedCategory || undefined,
          creditCardId: selectedCard || undefined,
          isCardRecurrence: isCardRecurrence,
          maxOccurrences: max,
          requireConfirmation,
        });
        ToastService.success('Recorrência atualizada!');
      } else {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);

        await DatabaseService.createRecurringRule({
          userId,
          accountId: selectedAccount,
          categoryId: selectedCategory || undefined,
          creditCardId: selectedCard || undefined,
          isCardRecurrence: isCardRecurrence,
          name: name.trim(),
          description: description.trim(),
          amount: amount,
          type: transactionType,
          frequency,
          intervalValue: interval,
          startDate: start,
          endDate: undefined,
          maxOccurrences: max,
          requireConfirmation,
        });
        ToastService.success('Recorrência criada!');
      }

      onSave();
      onClose();
      resetForm();
    } catch (error) {
      console.error('❌ Erro ao salvar recorrência:', error);
      Alert.alert('Erro', error instanceof Error ? error.message : 'Não foi possível salvar a recorrência');
    } finally {
      setLoading(false);
    }
  }, [
    validateForm,
    rule,
    name,
    description,
    amount,
    isCardRecurrence,
    selectedAccount,
    selectedCard,
    selectedCategory,
    transactionType,
    frequency,
    intervalValue,
    startDate,
    hasMaxOccurrences,
    maxOccurrences,
    requireConfirmation,
    userId,
    onSave,
    onClose,
    resetForm,
  ]);

  const handleDelete = useCallback(async () => {
    if (!rule) return;

    Alert.alert(
      'Desativar Recorrência',
      `Deseja realmente desativar "${rule.name}"?\n\nAs transações já criadas não serão afetadas.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Desativar',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await DatabaseService.deleteRecurringRule(rule.id);
              ToastService.success('Recorrência desativada!');
              onSave();
              onClose();
            } catch (error) {
              console.error('❌ Erro ao desativar recorrência:', error);
              Alert.alert('Erro', 'Não foi possível desativar a recorrência');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  }, [rule, onSave, onClose]);

  const handleCancel = useCallback(() => {
    onClose();
    resetForm();
  }, [onClose, resetForm]);

  const handleTypeChange = useCallback((type: number) => {
    setTransactionType(type);
    setSelectedCategory('');
  }, []);

  const getFrequencyLabel = useCallback(() => {
    const option = FREQUENCY_OPTIONS.find(opt => opt.id === frequency);
    return option ? option.label : '';
  }, [frequency]);

  const getIntervalHint = useCallback(() => {
    const interval = parseInt(intervalValue, 10) || 1;
    const freqLabel = getFrequencyLabel().toLowerCase();
    
    if (interval === 1) {
      return `Repetir ${freqLabel}`;
    } else {
      return `Repetir a cada ${interval} ${frequency === RecurrenceFrequency.DAILY ? 'dias' : 
        frequency === RecurrenceFrequency.WEEKLY ? 'semanas' : 
        frequency === RecurrenceFrequency.MONTHLY ? 'meses' : 'anos'}`;
    }
  }, [intervalValue, frequency, getFrequencyLabel]);

  const adjustStartDate = useCallback((days: number) => {
    const newDate = new Date(startDate);
    newDate.setDate(newDate.getDate() + days);
    setStartDate(newDate);
  }, [startDate]);

  const formatStartDate = useCallback(() => {
    return startDate.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }, [startDate]);

  const getWeekDay = useCallback(() => {
    const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    return days[startDate.getDay()];
  }, [startDate]);

  const filteredCategories = getFilteredCategories();
  const title = rule ? 'Editar Recorrência' : 'Nova Recorrência';

  return (
    <BaseModal
      visible={visible}
      title={title}
      onClose={onClose}
    >
      <ScrollView showsVerticalScrollIndicator={false}>
        <FormInput
          label="Nome da Recorrência *"
          placeholder="Ex: Salário, Aluguel, Netflix..."
          value={name}
          onChangeText={setName}
          maxLength={50}
        />

        <FormInput
          label="Descrição (opcional)"
          placeholder="Detalhes sobre esta recorrência..."
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={2}
          maxLength={200}
        />

        {/* SEMPRE mostrar toggle Conta/Cartão */}
        <Text style={[styles.label, { color: theme.colors.text }]}>Lançar em *</Text>
        <View style={[styles.typeContainer, { gap: Spacing.md }]}>
          <TouchableOpacity
            style={[
              styles.typeButton,
              { borderColor: theme.colors.border },
              !isCardRecurrence && styles.typeButtonAccount,
            ]}
            onPress={() => setIsCardRecurrence(false)}
          >
            <Text
              style={[
                styles.typeButtonText,
                !isCardRecurrence && styles.typeButtonTextActive,
              ]}
            >
              🏦 Conta
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.typeButton,
              { borderColor: theme.colors.border },
              isCardRecurrence && styles.typeButtonCard,
            ]}
            onPress={() => setIsCardRecurrence(true)}
          >
            <Text
              style={[
                styles.typeButtonText,
                isCardRecurrence && styles.typeButtonTextActive,
              ]}
            >
              💳 Cartão
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tipo apenas na criação */}
        {!rule && (
          <>
            <Text style={styles.label}>Tipo *</Text>
            <View style={[styles.typeContainer, { gap: Spacing.md }]}>
              <TouchableOpacity
                style={[
                  styles.typeButton,
                  { borderColor: theme.colors.border },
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
                  { borderColor: theme.colors.border },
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
          </>
        )}

        <MoneyInput
          label="Valor (R$) *"
          value={amount}
          onChangeText={setAmount}
        />

        {isCardRecurrence ? (
          <CreditCardDropdown
            label="Cartão de Crédito *"
            creditCards={creditCards}
            selectedCardId={selectedCard}
            onSelect={setSelectedCard}
          />
        ) : (
          <AccountDropdown
            label="Conta *"
            accounts={accounts}
            selectedAccountId={selectedAccount}
            onSelect={setSelectedAccount}
          />
        )}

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

        {/* Frequência apenas na criação */}
        {!rule && (
          <>
            <Text style={[styles.label, { color: theme.colors.text }]}>Frequência *</Text>
            <View style={styles.frequencyContainer}>
              {FREQUENCY_OPTIONS.map(option => (
                <TouchableOpacity
                  key={option.id}
                  style={[
                    styles.frequencyButton,
                    { borderColor: theme.colors.border, backgroundColor: theme.colors.card },
                    frequency === option.id && { borderColor: theme.colors.primary, backgroundColor: theme.colors.primary },
                  ]}
                  onPress={() => setFrequency(option.id)}
                >
                  <Text style={styles.frequencyEmoji}>{option.emoji}</Text>
                  <Text
                    style={[
                      styles.frequencyLabel,
                      { color: theme.colors.textSecondary },
                      frequency === option.id && { color: '#FFFFFF' },
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <FormInput
              label="Intervalo de Repetição *"
              placeholder="1"
              value={intervalValue}
              onChangeText={setIntervalValue}
              keyboardType="numeric"
              maxLength={2}
            />
            <Text style={[styles.hint, { color: theme.colors.textSecondary }]}>{getIntervalHint()}</Text>

            {/* Seletor de data de início */}
            <Text style={[styles.label, { color: theme.colors.text }]}>Primeira Ocorrência *</Text>
            <View style={[styles.dateSelector, { backgroundColor: theme.colors.card, borderColor: theme.colors.primary }]}>
              <TouchableOpacity
                style={styles.dateSelectorButton}
                onPress={() => adjustStartDate(-1)}
              >
                <Text style={styles.dateSelectorButtonText}>◀</Text>
              </TouchableOpacity>
              
              <View style={styles.dateSelectorCenter}>
                <Text style={[styles.dateSelectorDate, { color: theme.colors.text }]}>{formatStartDate()}</Text>
                <Text style={[styles.dateSelectorWeekday, { color: theme.colors.textSecondary }]}>{getWeekDay()}</Text>
              </View>
              
              <TouchableOpacity
                style={styles.dateSelectorButton}
                onPress={() => adjustStartDate(1)}
              >
                <Text style={styles.dateSelectorButtonText}>▶</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.quickDateButtons}>
              <TouchableOpacity
                style={[styles.quickDateButton, { backgroundColor: theme.colors.card, borderColor: theme.colors.primary }]}
                onPress={() => setStartDate(new Date())}
              >
                <Text style={[styles.quickDateButtonText, { color: theme.colors.primary }]}>Hoje</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.quickDateButton, { backgroundColor: theme.colors.card, borderColor: theme.colors.primary }]}
                onPress={() => adjustStartDate(7)}
              >
                <Text style={[styles.quickDateButtonText, { color: theme.colors.primary }]}>+7 dias</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.quickDateButton, { backgroundColor: theme.colors.card, borderColor: theme.colors.primary }]}
                onPress={() => adjustStartDate(30)}
              >
                <Text style={[styles.quickDateButtonText, { color: theme.colors.primary }]}>+30 dias</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        <TouchableOpacity
          style={styles.checkboxRow}
          onPress={() => setRequireConfirmation(!requireConfirmation)}
        >
          <View style={[styles.checkbox, { borderColor: theme.colors.border }, requireConfirmation && styles.checkboxActive]}>
            {requireConfirmation && <Text style={styles.checkMark}>✓</Text>}
          </View>
          <View style={styles.checkboxLabelContainer}>
            <Text style={[styles.checkboxLabel, { color: theme.colors.text }]}>Solicitar confirmação do valor</Text>
            <Text style={[styles.checkboxHint, { color: theme.colors.textSecondary }]}>
              📝 Útil para valores que variam (ex: salário com horas extras)
            </Text>
          </View>
        </TouchableOpacity>

        {/* Opções avançadas */}
        <View style={[styles.advancedSection, { backgroundColor: theme.colors.background }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Opções Avançadas</Text>

          <TouchableOpacity
            style={styles.checkboxRow}
            onPress={() => setHasMaxOccurrences(!hasMaxOccurrences)}
          >
            <View style={[styles.checkbox, { borderColor: theme.colors.border }, hasMaxOccurrences && styles.checkboxActive]}>
              {hasMaxOccurrences && <Text style={styles.checkMark}>✓</Text>}
            </View>
            <Text style={[styles.checkboxLabel, { color: theme.colors.text }]}>Limitar número de ocorrências</Text>
          </TouchableOpacity>

          {hasMaxOccurrences && (
            <FormInput
              label="Número Máximo de Ocorrências"
              placeholder="Ex: 12"
              value={maxOccurrences}
              onChangeText={setMaxOccurrences}
              keyboardType="numeric"
              maxLength={3}
            />
          )}
        </View>

        {rule && (
          <View style={[styles.infoBox, { backgroundColor: theme.colors.card, borderColor: theme.colors.primary }]}>
            <Text style={[styles.infoText, { color: theme.colors.primary }]}>
              📅 Início: {new Date(rule.startDate).toLocaleDateString('pt-BR')}
            </Text>
            <Text style={[styles.infoText, { color: theme.colors.primary }]}>
              📅 Próxima: {new Date(rule.nextOccurrenceDate).toLocaleDateString('pt-BR')}
            </Text>
            {rule.maxOccurrences && rule.maxOccurrences > 0 && (
              <>
                <Text style={[styles.infoText, { color: theme.colors.primary }]}>
                  📅 Última: {DatabaseService.calculateLastOccurrenceDate(
                    new Date(rule.startDate),
                    rule.frequency,
                    rule.intervalValue,
                    rule.maxOccurrences,
                  ).toLocaleDateString('pt-BR')}
                </Text>
                <Text style={[styles.infoText, { color: theme.colors.primary }]}>
                  📊 Ocorrências: {transactionCount}/{rule.maxOccurrences}
                </Text>
              </>
            )}
            <Text style={[styles.infoText, { color: theme.colors.primary }]}>
              🔄 {rule.getFrequencyLabel()}
            </Text>
            <Text style={[styles.infoText, { color: theme.colors.primary }]}>
              {rule.isCardRecurrence ? '💳 Lançamento em cartão' : '🏦 Lançamento em conta'}
            </Text>
            {rule.requireConfirmation && (
              <Text style={[styles.infoText, { color: theme.colors.primary }]}>
                ✏️ Confirmação obrigatória
              </Text>
            )}
          </View>
        )}

        <FormButtons
          onCancel={handleCancel}
          onSave={handleSave}
          onDelete={rule ? handleDelete : undefined}
          saveLabel={rule ? 'Salvar' : 'Criar'}
          deleteLabel="Desativar"
          loading={loading}
        />
      </ScrollView>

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
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
    borderWidth: 2,
    borderColor: Colors.veryLightGray,
    alignItems: 'center',
  },
  typeButtonAccount: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  typeButtonCard: {
    borderColor: '#9C27B0',
    backgroundColor: '#9C27B0',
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
  frequencyContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  frequencyButton: {
    flex: 1,
    minWidth: '45%',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 2,
    alignItems: 'center',
  },
  frequencyButtonActive: {
    // Estilos aplicados inline com theme.colors
  },
  frequencyEmoji: {
    fontSize: 24,
    marginBottom: Spacing.xs,
  },
  frequencyLabel: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    color: Colors.gray,
  },
  frequencyLabelActive: {
    // Estilos aplicados inline com theme.colors
  },
  hint: {
    fontSize: FontSizes.sm,
    color: Colors.gray,
    fontStyle: 'italic',
    marginTop: -Spacing.sm,
    marginBottom: Spacing.md,
  },
  advancedSection: {
    marginTop: Spacing.lg,
    padding: Spacing.md,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.sm,
  },
  sectionTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
    color: Colors.darkGray,
    marginBottom: Spacing.md,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: BorderRadius.xs,
    borderWidth: 2,
    borderColor: Colors.gray,
    marginRight: Spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  checkMark: {
    color: Colors.white,
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
  },
  checkboxLabel: {
    fontSize: FontSizes.md,
    color: Colors.darkGray,
  },
  checkboxLabelContainer: {
    flex: 1,
  },
  checkboxHint: {
    fontSize: FontSizes.sm,
    color: Colors.gray,
    marginTop: Spacing.xs,
  },
  infoBox: {
    marginTop: Spacing.lg,
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    gap: Spacing.xs,
  },
  infoText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
  },
  dateSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
    borderColor: Colors.primary,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  dateSelectorButton: {
    padding: Spacing.sm,
    minWidth: 40,
    alignItems: 'center',
  },
  dateSelectorButtonText: {
    fontSize: FontSizes.xl,
    color: Colors.primary,
    fontWeight: FontWeights.bold,
  },
  dateSelectorCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
  },
  dateSelectorDate: {
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.bold,
    color: Colors.darkGray,
    marginBottom: Spacing.xs,
  },
  dateSelectorWeekday: {
    fontSize: FontSizes.sm,
    color: Colors.gray,
    fontWeight: FontWeights.medium,
  },
  quickDateButtons: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  quickDateButton: {
    flex: 1,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.sm,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  quickDateButtonText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
});
