// src/components/CreditCardExpenseModal.tsx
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
import type CreditCard from '../database/models/CreditCard';
import type Category from '../database/models/Category';
import { CategoryType } from '../constants/enums';
import {
  Colors,
  Spacing,
  BorderRadius,
  FontSizes,
  FontWeights,
} from '../constants/theme';
import BaseModal from './common/BaseModal';
import FormInput from './common/FormInput';
import MoneyInput from './common/MoneyInput';
import FormButtons from './common/FormButtons';
import ChipSelector from './common/ChipSelector';
import { ToastService } from '../services/ToastService';
import { useTheme } from '../hooks/useTheme';

interface CreditCardExpenseModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: () => void;
  preSelectedCardId?: string;
}

export default function CreditCardExpenseModal({
  visible,
  onClose,
  onSave,
  preSelectedCardId,
}: CreditCardExpenseModalProps) {
  const { theme } = useTheme();
  const [creditCards, setCreditCards] = useState<CreditCard[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCardId, setSelectedCardId] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [amount, setAmount] = useState<number>(0);
  const [description, setDescription] = useState('');
  const [transactionDate, setTransactionDate] = useState(new Date());
  const [loading, setLoading] = useState(false);
  const [numberOfInstallments, setNumberOfInstallments] = useState<number>(1);
  const [availableLimit, setAvailableLimit] = useState<number | null>(null);
  const [totalLimit, setTotalLimit] = useState<number>(0);

  useEffect(() => {
    if (visible) {
      console.log('🟢 Modal de gasto de cartão aberto');
      loadData();
    }
  }, [visible]);

  useEffect(() => {
    if (preSelectedCardId) {
      setSelectedCardId(preSelectedCardId);
    }
  }, [preSelectedCardId]);

  useEffect(() => {
    if (selectedCardId) {
      loadAvailableLimit(selectedCardId);
    }
  }, [selectedCardId]);

  const loadData = async () => {
    try {
      const user = await DatabaseService.getCurrentUser();
      if (!user) return;

      const userCards = await DatabaseService.getUserCreditCards(user.id);
      setCreditCards(userCards);

      const expenseCategories = await DatabaseService.getUserCategories(
        user.id,
        CategoryType.EXPENSE,
      );
      setCategories(expenseCategories);

      if (userCards.length > 0 && !selectedCardId && !preSelectedCardId) {
        setSelectedCardId(userCards[0].id);
      }
    } catch (error) {
      console.error('❌ Erro ao carregar dados:', error);
    }
  };

  // ✅ CORRIGIDO: Validação de valores para evitar NaN (Fase 11B - Correção)
  const loadAvailableLimit = async (cardId: string) => {
    try {
      const limitInfo = await DatabaseService.getCreditCardAvailableLimit(
        cardId,
      );

      // Validar e garantir que sejam números válidos
      const available =
        typeof limitInfo.available === 'number' && !isNaN(limitInfo.available)
          ? limitInfo.available
          : 0;
      const total =
        typeof limitInfo.total === 'number' && !isNaN(limitInfo.total)
          ? limitInfo.total
          : 0;

      setAvailableLimit(available);
      setTotalLimit(total);
      console.log(
        `💳 Limite carregado: R$ ${available.toFixed(2)} de R$ ${total.toFixed(
          2,
        )}`,
      );
    } catch (error) {
      console.error('❌ Erro ao carregar limite:', error);
      setAvailableLimit(0);
      setTotalLimit(0);
    }
  };

  const resetForm = useCallback(() => {
    setSelectedCardId(preSelectedCardId || '');
    setSelectedCategoryId('');
    setAmount(0);
    setDescription('');
    setTransactionDate(new Date());
    setNumberOfInstallments(1);
    setAvailableLimit(null);
  }, [preSelectedCardId]);

  const validateForm = useCallback(() => {
    try {
      if (!selectedCardId) {
        Alert.alert('Erro', 'Selecione um cartão');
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
    } catch (error) {
      console.error('❌ Erro na validação:', error);
      Alert.alert('Erro', 'Erro ao validar formulário');
      return false;
    }
  }, [selectedCardId, amount, description]);

  const validateLimit = useCallback(async (): Promise<boolean> => {
    if (availableLimit === null) return true;

    const totalAmount = amount;

    if (totalAmount > availableLimit) {
      return new Promise<boolean>(resolve => {
        Alert.alert(
          '🚫 Limite Insuficiente',
          `Você não tem limite disponível para esta compra.\n\n` +
            `Valor da compra: ${new Intl.NumberFormat('pt-BR', {
              style: 'currency',
              currency: 'BRL',
            }).format(totalAmount)}\n\n` +
            `Limite disponível: ${new Intl.NumberFormat('pt-BR', {
              style: 'currency',
              currency: 'BRL',
            }).format(availableLimit)}\n\n` +
            `Pague suas faturas anteriores para liberar limite.`,
          [
            {
              text: 'OK',
              style: 'cancel',
              onPress: () => resolve(false),
            },
          ],
        );
      });
    }

    return true;
  }, [amount, availableLimit]);

  const handleSave = useCallback(async () => {
    if (!validateForm()) return;

    const hasLimit = await validateLimit();
    if (!hasLimit) return;

    try {
      setLoading(true);

      const user = await DatabaseService.getCurrentUser();
      if (!user) {
        Alert.alert('Erro', 'Usuário não encontrado');
        return;
      }

      // Validar limite mensal da fatura
      const selectedCard = creditCards.find(c => c.id === selectedCardId);
      if (selectedCard?.monthlyLimit) {
        // ✅ NOVO: Usar método que calcula corretamente o total da fatura
        const currentBillTotal = await DatabaseService.getCurrentBillTotal(
          selectedCardId,
        );

        // Calcular quanto será adicionado à fatura ATUAL
        // Se for parcelado, apenas a primeira parcela vai para a fatura atual
        const valueToAdd =
          numberOfInstallments > 1 ? amount / numberOfInstallments : amount;

        const newTotal = currentBillTotal + valueToAdd;

        console.log('💳 Validação de Limite Mensal:');
        console.log(`  Fatura atual: R$ ${currentBillTotal.toFixed(2)}`);
        console.log(`  Valor a adicionar: R$ ${valueToAdd.toFixed(2)}`);
        console.log(`  Novo total: R$ ${newTotal.toFixed(2)}`);
        console.log(
          `  Limite mensal: R$ ${selectedCard.monthlyLimit.toFixed(2)}`,
        );

        if (newTotal > selectedCard.monthlyLimit) {
          const shouldContinue = await new Promise<boolean>(resolve => {
            Alert.alert(
              'Limite Mensal Atingido',
              `O valor desta compra ultrapassará o limite mensal da fatura.\n\n` +
                `Valor atual da fatura: ${new Intl.NumberFormat('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                }).format(currentBillTotal)}\n` +
                `Nova compra (valor na fatura atual): ${new Intl.NumberFormat(
                  'pt-BR',
                  {
                    style: 'currency',
                    currency: 'BRL',
                  },
                ).format(valueToAdd)}\n` +
                `Total: ${new Intl.NumberFormat('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                }).format(newTotal)}\n` +
                `Limite mensal: ${new Intl.NumberFormat('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                }).format(selectedCard.monthlyLimit)}\n\n` +
                `Deseja lançar mesmo assim?`,
              [
                {
                  text: 'Cancelar',
                  style: 'cancel',
                  onPress: () => resolve(false),
                },
                {
                  text: 'Lançar Mesmo Assim',
                  onPress: () => resolve(true),
                },
              ],
            );
          });

          if (!shouldContinue) {
            setLoading(false);
            return;
          }
        }
      }

      // Decidir entre compra à vista ou parcelada
      if (numberOfInstallments > 1) {
        await DatabaseService.createInstallmentPurchase({
          userId: user.id,
          creditCardId: selectedCardId,
          categoryId: selectedCategoryId || undefined,
          totalAmount: amount,
          description: description.trim(),
          numberOfInstallments: numberOfInstallments,
          firstInstallmentDate: transactionDate,
        });
        ToastService.success(`Compra parcelada em ${numberOfInstallments}x!`);
      } else {
        await DatabaseService.createCreditCardTransaction({
          userId: user.id,
          creditCardId: selectedCardId,
          categoryId: selectedCategoryId || undefined,
          amount: amount,
          description: description.trim(),
          transactionDate,
        });
        ToastService.success('Gasto lançado no cartão!');
      }

      // Verificar e alertar sobre uso do limite
      try {
        const newLimitInfo = await DatabaseService.getCreditCardAvailableLimit(
          selectedCardId,
        );
        const usedAmount = newLimitInfo.total - newLimitInfo.available;
        const usagePercentage = (usedAmount / newLimitInfo.total) * 100;

        if (usagePercentage >= 95) {
          ToastService.warning(
            `Você atingiu ${Math.round(usagePercentage)}% do limite!`,
            '🔴 Limite Crítico',
          );
        } else if (usagePercentage >= 85) {
          ToastService.warning(
            `Você atingiu ${Math.round(usagePercentage)}% do limite!`,
            '🟠 Alerta de Limite',
          );
        } else if (usagePercentage >= 70) {
          ToastService.info(
            `Você atingiu ${Math.round(usagePercentage)}% do limite`,
            '🟡 Aviso',
          );
        }
      } catch (error) {
        console.error('❌ Erro ao verificar limite para alerta:', error);
      }

      onSave();
      onClose();
      resetForm();
    } catch (error: any) {
      console.error('❌ Erro ao lançar gasto:', error);
      const errorMessage = error.message || 'Não foi possível lançar o gasto';
      Alert.alert('Erro', errorMessage);
    } finally {
      setLoading(false);
    }
  }, [
    selectedCardId,
    selectedCategoryId,
    amount,
    description,
    transactionDate,
    numberOfInstallments,
    validateForm,
    validateLimit,
    onSave,
    onClose,
    resetForm,
    creditCards,
  ]);

  const handleCancel = useCallback(() => {
    onClose();
    resetForm();
  }, [onClose, resetForm]);

  const handleDateChange = useCallback((days: number) => {
    const newDate = new Date();
    newDate.setDate(newDate.getDate() + days);
    setTransactionDate(newDate);
  }, []);

  // ✅ CORRIGIDO: Garantir que valores sejam números válidos (Fase 11B - Correção)
  const getLimitPercentage = useCallback(() => {
    if (availableLimit === null || totalLimit === 0) return 0;
    const used = totalLimit - availableLimit;
    const percentage = (used / totalLimit) * 100;
    return isNaN(percentage) ? 0 : percentage;
  }, [availableLimit, totalLimit]);

  const exceedsLimit = useCallback(() => {
    if (availableLimit === null || amount === 0) return false;
    return amount > availableLimit;
  }, [amount, availableLimit]);

  // ✅ CORRIGIDO: Calcular valor usado com segurança (Fase 11B - Correção)
  const getUsedAmount = useCallback(() => {
    if (availableLimit === null || totalLimit === 0) return 0;
    const used = totalLimit - availableLimit;
    return isNaN(used) ? 0 : used;
  }, [availableLimit, totalLimit]);

  return (
    <BaseModal
      visible={visible}
      title="Lançar Gasto no Cartão"
      subtitle="Registre uma compra no cartão de crédito"
      onClose={onClose}
    >
      {availableLimit !== null && totalLimit > 0 && (
        <View style={[styles.limitBox, { backgroundColor: theme.colors.successLight, borderColor: theme.colors.success }]}>
          <View style={styles.limitHeader}>
            <Text style={[styles.limitLabel, { color: theme.colors.success }]}>💳 Limite Disponível</Text>
            <Text
              style={[
                styles.limitValue,
                { color: theme.colors.success },
                exceedsLimit() && styles.limitValueDanger,
              ]}
            >
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(availableLimit)}
            </Text>
          </View>
          <View style={[styles.limitProgressBar, { backgroundColor: theme.colors.successLight }]}>
            <View
              style={[
                styles.limitProgressFill,
                { width: `${Math.min(getLimitPercentage(), 100)}%` },
                getLimitPercentage() > 85 && styles.limitProgressDanger,
                getLimitPercentage() > 70 &&
                  getLimitPercentage() <= 85 &&
                  styles.limitProgressWarning,
              ]}
            />
          </View>
          <Text style={[styles.limitSubtext, { color: theme.colors.success }]}>
            {new Intl.NumberFormat('pt-BR', {
              style: 'currency',
              currency: 'BRL',
            }).format(getUsedAmount())}{' '}
            usado de{' '}
            {new Intl.NumberFormat('pt-BR', {
              style: 'currency',
              currency: 'BRL',
            }).format(totalLimit)}
          </Text>
        </View>
      )}

      <Text style={[styles.label, { color: theme.colors.text }]}>Cartão de Crédito *</Text>
      <ChipSelector
        items={creditCards.map(card => ({
          id: card.id,
          label: card.displayName,
          color: card.color,
        }))}
        selectedId={selectedCardId}
        onSelect={setSelectedCardId}
      />

      {categories.length > 0 && (
        <>
          <Text style={[styles.label, { color: theme.colors.text }]}>Categoria (opcional)</Text>
          <ChipSelector
            items={[
              { id: '', label: 'Sem categoria', color: '#9E9E9E' },
              ...categories.map(cat => ({
                id: cat.id,
                label: `${cat.icon} ${cat.name}`,
                color: cat.color,
              })),
            ]}
            selectedId={selectedCategoryId}
            onSelect={setSelectedCategoryId}
            collapsible={true}
            initialVisibleItems={3}
          />
        </>
      )}

      <MoneyInput
        label="Valor (R$) *"
        value={amount}
        onChangeText={setAmount}
      />

      {exceedsLimit() && (
        <View style={[styles.warningBox, { backgroundColor: theme.colors.warningLight, borderColor: theme.colors.warning }]}>
          <Text style={styles.warningEmoji}>⚠️</Text>
          <Text style={styles.warningText}>
            Valor acima do limite disponível! A compra será bloqueada.
          </Text>
        </View>
      )}

      <Text style={[styles.label, { color: theme.colors.text }]}>Número de Parcelas</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.installmentsScroll}
      >
        <View style={styles.installmentsContainer}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 18, 24].map(num => (
            <TouchableOpacity
              key={num}
              style={[
                styles.installmentButton,
                { borderColor: theme.colors.border, backgroundColor: theme.colors.background },
                numberOfInstallments === num && [
                  styles.installmentButtonActive,
                  { borderColor: theme.colors.primary, backgroundColor: theme.colors.primaryLight }
                ],
              ]}
              onPress={() => setNumberOfInstallments(num)}
            >
              <Text
                style={[
                  styles.installmentButtonText,
                  { color: theme.colors.textSecondary },
                  numberOfInstallments === num && [
                    styles.installmentButtonTextActive,
                    { color: theme.colors.primary }
                  ],
                ]}
              >
                {num === 1 ? 'À vista' : `${num}x`}
              </Text>
              {num > 1 && amount > 0 && (
                <Text
                  style={[
                    styles.installmentValue,
                    { color: theme.colors.textSecondary },
                    numberOfInstallments === num && [
                      styles.installmentValueActive,
                      { color: theme.colors.primary }
                    ],
                  ]}
                >
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(amount / num)}
                </Text>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {numberOfInstallments > 1 && amount > 0 && (
        <View style={[styles.previewBox, { backgroundColor: theme.colors.primaryLight, borderColor: theme.colors.primary }]}>
          <Text style={[styles.previewTitle, { color: theme.colors.primary }]}>📊 Preview das Parcelas</Text>
          <Text style={[styles.previewTotal, { color: theme.colors.text }]}>
            Valor total:{' '}
            {new Intl.NumberFormat('pt-BR', {
              style: 'currency',
              currency: 'BRL',
            }).format(amount)}
          </Text>
          <Text style={[styles.previewInstallment, { color: theme.colors.primary }]}>
            {numberOfInstallments}x de{' '}
            {new Intl.NumberFormat('pt-BR', {
              style: 'currency',
              currency: 'BRL',
            }).format(amount / numberOfInstallments)}
          </Text>
          <Text style={[styles.previewSubtitle, { color: theme.colors.text }]}>
            Primeira parcela:{' '}
            {new Date(transactionDate).toLocaleDateString('pt-BR', {
              month: 'short',
              year: 'numeric',
            })}
          </Text>
          <Text style={[styles.previewSubtitle, { color: theme.colors.text }]}>
            Última parcela:{' '}
            {(() => {
              const lastDate = new Date(transactionDate);
              lastDate.setMonth(lastDate.getMonth() + numberOfInstallments - 1);
              return lastDate.toLocaleDateString('pt-BR', {
                month: 'short',
                year: 'numeric',
              });
            })()}
          </Text>
        </View>
      )}

      <FormInput
        label="Descrição *"
        placeholder="Ex: Compras no mercado, Restaurante..."
        value={description}
        onChangeText={setDescription}
        maxLength={100}
      />

      <Text style={[styles.label, { color: theme.colors.text }]}>Data da Compra</Text>
      <View style={styles.dateButtons}>
        <TouchableOpacity
          style={[
            styles.dateButton,
            { borderColor: theme.colors.border, backgroundColor: theme.colors.background },
            transactionDate.toDateString() === new Date().toDateString() && [
              styles.dateButtonActive,
              { borderColor: theme.colors.primary, backgroundColor: theme.colors.primaryLight }
            ],
          ]}
          onPress={() => handleDateChange(0)}
        >
          <Text
            style={[
              styles.dateButtonText,
              { color: theme.colors.textSecondary },
              transactionDate.toDateString() === new Date().toDateString() && [
                styles.dateButtonTextActive,
                { color: theme.colors.primary }
              ],
            ]}
          >
            Hoje
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.dateButton,
            { borderColor: theme.colors.border, backgroundColor: theme.colors.background },
            transactionDate.toDateString() ===
              new Date(Date.now() - 86400000).toDateString() && [
                styles.dateButtonActive,
                { borderColor: theme.colors.primary, backgroundColor: theme.colors.primaryLight }
              ],
          ]}
          onPress={() => handleDateChange(-1)}
        >
          <Text
            style={[
              styles.dateButtonText,
              { color: theme.colors.textSecondary },
              transactionDate.toDateString() ===
                new Date(Date.now() - 86400000).toDateString() && [
                  styles.dateButtonTextActive,
                  { color: theme.colors.primary }
                ],
            ]}
          >
            Ontem
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.dateButton,
            { borderColor: theme.colors.border, backgroundColor: theme.colors.background },
            transactionDate.toDateString() ===
              new Date(Date.now() - 172800000).toDateString() && [
                styles.dateButtonActive,
                { borderColor: theme.colors.primary, backgroundColor: theme.colors.primaryLight }
              ],
          ]}
          onPress={() => handleDateChange(-2)}
        >
          <Text
            style={[
              styles.dateButtonText,
              { color: theme.colors.textSecondary },
              transactionDate.toDateString() ===
                new Date(Date.now() - 172800000).toDateString() && [
                  styles.dateButtonTextActive,
                  { color: theme.colors.primary }
                ],
            ]}
          >
            Anteontem
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.dateSelected, { color: theme.colors.textSecondary }]}>
        📅{' '}
        {transactionDate.toLocaleDateString('pt-BR', {
          weekday: 'long',
          day: '2-digit',
          month: 'long',
        })}
      </Text>

      <FormButtons
        onCancel={handleCancel}
        onSave={handleSave}
        saveLabel="Lançar Gasto"
        loading={loading}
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
  },
  limitBox: {
    backgroundColor: '#E8F5E9',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: '#81C784',
  },
  limitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  limitLabel: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    color: '#2E7D32',
  },
  limitValue: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
    color: '#2E7D32',
  },
  limitValueDanger: {
    color: '#C62828',
  },
  limitProgressBar: {
    height: 8,
    backgroundColor: '#C8E6C9',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: Spacing.xs,
  },
  limitProgressFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 4,
  },
  limitProgressWarning: {
    backgroundColor: '#FF9800',
  },
  limitProgressDanger: {
    backgroundColor: '#F44336',
  },
  limitSubtext: {
    fontSize: FontSizes.xs,
    color: '#558B2F',
    textAlign: 'center',
  },
  warningBox: {
    flexDirection: 'row',
    backgroundColor: '#FFF3E0',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    alignItems: 'center',
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: '#FFB74D',
  },
  warningEmoji: {
    fontSize: 20,
  },
  warningText: {
    flex: 1,
    fontSize: FontSizes.sm,
    color: '#E65100',
    fontWeight: FontWeights.semibold,
  },
  dateButtons: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  dateButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
    borderColor: Colors.veryLightGray,
    backgroundColor: Colors.background,
    alignItems: 'center',
  },
  dateButtonActive: {
    borderColor: '#9C27B0',
    backgroundColor: '#F3E5F5',
  },
  dateButtonText: {
    fontSize: FontSizes.sm,
    color: Colors.gray,
    fontWeight: FontWeights.semibold,
  },
  dateButtonTextActive: {
    color: '#9C27B0',
  },
  dateSelected: {
    fontSize: FontSizes.sm,
    color: Colors.gray,
    textAlign: 'center',
    marginTop: Spacing.md,
    textTransform: 'capitalize',
  },
  installmentsScroll: {
    marginBottom: Spacing.md,
  },
  installmentsContainer: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  installmentButton: {
    minWidth: 90,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
    borderColor: Colors.veryLightGray,
    backgroundColor: Colors.background,
    alignItems: 'center',
  },
  installmentButtonActive: {
    borderColor: '#9C27B0',
    backgroundColor: '#F3E5F5',
  },
  installmentButtonText: {
    fontSize: FontSizes.sm,
    color: Colors.gray,
    fontWeight: FontWeights.semibold,
  },
  installmentButtonTextActive: {
    color: '#9C27B0',
  },
  installmentValue: {
    fontSize: FontSizes.xs,
    color: Colors.lightGray,
    marginTop: 2,
  },
  installmentValueActive: {
    color: '#7B1FA2',
  },
  previewBox: {
    backgroundColor: '#F3E5F5',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: '#CE93D8',
  },
  previewTitle: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold,
    color: '#7B1FA2',
    marginBottom: Spacing.xs,
  },
  previewTotal: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
    color: '#4A148C',
    marginBottom: Spacing.xs,
  },
  previewInstallment: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
    color: '#7B1FA2',
    marginBottom: Spacing.md,
  },
  previewSubtitle: {
    fontSize: FontSizes.sm,
    color: '#6A1B9A',
    marginTop: Spacing.xs,
  },
});
