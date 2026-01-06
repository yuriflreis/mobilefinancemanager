// src/components/ContributionModal.tsx
import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { DatabaseService } from '../database';
import type { Investment } from '../database/models/Investment';
import type { Account } from '../database/models/Account';
import {
  InvestmentTransactionType,
  InvestmentTransactionTypeLabels,
} from '../constants/enums';
import {
  Spacing,
  BorderRadius,
  FontSizes,
  FontWeights,
} from '../constants/themes';
import { ToastService } from '../services/ToastService';
import { useTheme } from '../hooks/useTheme';
import BaseModal from './common/BaseModal';
import MoneyInput from './common/MoneyInput';
import FormInput from './common/FormInput';
import FormButtons from './common/FormButtons';
import AccountDropdown from './common/AccountDropdown';

interface ContributionModalProps {
  visible: boolean;
  investment: Investment | null;
  onClose: () => void;
  onSuccess: () => void;
}

type OperationType = 1 | 2 | 3 | 4;

const OPERATION_CONFIG: Record<
  OperationType,
  { icon: string; color: string; label: string }
> = {
  [InvestmentTransactionType.CONTRIBUTION]: {
    icon: '📥',
    color: '#4CAF50',
    label: 'Aporte',
  },
  [InvestmentTransactionType.WITHDRAWAL]: {
    icon: '📤',
    color: '#F44336',
    label: 'Resgate',
  },
  [InvestmentTransactionType.INTEREST]: {
    icon: '💰',
    color: '#FF9800',
    label: 'Juros',
  },
  [InvestmentTransactionType.ADJUSTMENT]: {
    icon: '📊',
    color: '#2196F3',
    label: 'Correção',
  },
};

export default function ContributionModal({
  visible,
  investment,
  onClose,
  onSuccess,
}: ContributionModalProps) {
  const { theme } = useTheme();

  const [operationType, setOperationType] = useState<OperationType>(
    InvestmentTransactionType.CONTRIBUTION,
  );
  const [amount, setAmount] = useState<number>(0);
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (visible) {
      resetForm();
      loadAccounts();
    }
  }, [visible]);

  const loadAccounts = async () => {
    try {
      const user = await DatabaseService.getCurrentUser();
      if (user) {
        const userAccounts = await DatabaseService.getUserAccounts(user.id);
        setAccounts(userAccounts);
      }
    } catch (error) {
      console.error('Erro ao carregar contas:', error);
    }
  };

  const resetForm = useCallback(() => {
    setOperationType(InvestmentTransactionType.CONTRIBUTION);
    setAmount(0);
    setDescription('');
    setSelectedAccountId(null);
  }, []);

  const currentBalance = investment?.currentBalance || 0;

  const getBalanceAfter = (): number => {
    if (operationType === InvestmentTransactionType.WITHDRAWAL) {
      return currentBalance - amount;
    }
    return currentBalance + amount;
  };

  const needsAccount =
    operationType === InvestmentTransactionType.CONTRIBUTION ||
    operationType === InvestmentTransactionType.WITHDRAWAL;

  const validateForm = useCallback(() => {
    if (amount <= 0) {
      Alert.alert('Erro', 'Informe um valor válido');
      return false;
    }

    // Validar conta para Aporte e Resgate
    if (needsAccount && !selectedAccountId) {
      Alert.alert('Erro', 'Selecione a conta de origem/destino');
      return false;
    }

    if (operationType === InvestmentTransactionType.WITHDRAWAL) {
      if (amount > currentBalance) {
        Alert.alert(
          'Erro',
          `Saldo insuficiente no investimento. Disponível: R$ ${currentBalance.toFixed(
            2,
          )}`,
        );
        return false;
      }
    }

    if (operationType === InvestmentTransactionType.ADJUSTMENT) {
      const balanceAfter = getBalanceAfter();
      if (balanceAfter < 0) {
        Alert.alert(
          'Erro',
          'Correção inválida. Saldo não pode ficar negativo.',
        );
        return false;
      }
    }

    return true;
  }, [amount, operationType, currentBalance, needsAccount, selectedAccountId]);

  const handleSave = useCallback(async () => {
    if (!validateForm() || !investment) return;

    try {
      setLoading(true);

      const desc = description.trim() || undefined;

      switch (operationType) {
        case InvestmentTransactionType.CONTRIBUTION:
          await DatabaseService.createContribution(
            investment.id,
            amount,
            desc,
            undefined,
            selectedAccountId || undefined,
          );
          ToastService.success(`Aporte de R$ ${amount.toFixed(2)} realizado!`);
          break;
        case InvestmentTransactionType.WITHDRAWAL:
          await DatabaseService.createWithdrawal(
            investment.id,
            amount,
            desc,
            undefined,
            selectedAccountId || undefined,
          );
          ToastService.success(`Resgate de R$ ${amount.toFixed(2)} realizado!`);
          break;
        case InvestmentTransactionType.INTEREST:
          await DatabaseService.createInterest(investment.id, amount, desc);
          ToastService.success(`Juros de R$ ${amount.toFixed(2)} registrado!`);
          break;
        case InvestmentTransactionType.ADJUSTMENT:
          await DatabaseService.createAdjustment(investment.id, amount, desc);
          ToastService.success(
            `Correção de R$ ${amount.toFixed(2)} registrada!`,
          );
          break;
      }

      resetForm();
      onSuccess();
      onClose();
    } catch (error) {
      console.error('❌ Erro ao salvar movimentação:', error);
      Alert.alert(
        'Erro',
        error instanceof Error ? error.message : 'Não foi possível salvar',
      );
    } finally {
      setLoading(false);
    }
  }, [
    investment,
    operationType,
    amount,
    description,
    selectedAccountId,
    validateForm,
    onSuccess,
    onClose,
    resetForm,
  ]);

  const handleCancel = useCallback(() => {
    resetForm();
    onClose();
  }, [onClose, resetForm]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const balanceAfter = getBalanceAfter();
  const isNegativeChange =
    operationType === InvestmentTransactionType.WITHDRAWAL;
  const config = OPERATION_CONFIG[operationType];

  const styles = createStyles(theme);

  if (!investment) return null;

  return (
    <BaseModal
      visible={visible}
      title={`${config.icon} ${config.label}`}
      subtitle={`${investment.icon} ${investment.name}`}
      onClose={onClose}
    >
      {/* Saldo Atual */}
      <View
        style={[
          styles.balanceCard,
          {
            backgroundColor: theme.colors.card,
            borderColor: theme.colors.border,
          },
        ]}
      >
        <Text
          style={[styles.balanceLabel, { color: theme.colors.textSecondary }]}
        >
          Saldo Atual
        </Text>
        <Text style={[styles.balanceValue, { color: theme.colors.text }]}>
          {formatCurrency(currentBalance)}
        </Text>
      </View>

      {/* Tipo de Operação */}
      <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
        Tipo de Operação
      </Text>
      <View style={styles.typeGrid}>
        {(Object.keys(OPERATION_CONFIG) as unknown as OperationType[]).map(
          type => {
            const typeNum = Number(type) as OperationType;
            const cfg = OPERATION_CONFIG[typeNum];
            const isSelected = operationType === typeNum;

            return (
              <TouchableOpacity
                key={type}
                style={[
                  styles.typeButton,
                  {
                    borderColor: theme.colors.border,
                    backgroundColor: theme.colors.card,
                  },
                  isSelected && {
                    borderColor: cfg.color,
                    backgroundColor: cfg.color + '15',
                  },
                ]}
                onPress={() => setOperationType(typeNum)}
              >
                <Text style={styles.typeIcon}>{cfg.icon}</Text>
                <Text
                  style={[
                    styles.typeLabel,
                    { color: theme.colors.textSecondary },
                    isSelected && {
                      color: cfg.color,
                      fontWeight: FontWeights.bold,
                    },
                  ]}
                >
                  {cfg.label}
                </Text>
              </TouchableOpacity>
            );
          },
        )}
      </View>

      {/* Seleção de Conta (apenas para Aporte e Resgate) */}
      {needsAccount && (
        <AccountDropdown
          label={
            operationType === InvestmentTransactionType.CONTRIBUTION
              ? 'Conta de Origem (de onde sai o dinheiro)'
              : 'Conta de Destino (para onde vai o dinheiro)'
          }
          accounts={accounts}
          selectedAccountId={selectedAccountId || ''}
          onSelect={setSelectedAccountId}
        />
      )}

      {/* Valor */}
      <MoneyInput
        label="Valor"
        value={amount}
        onChangeText={setAmount}
        placeholder="Digite o valor da operação"
      />

      {/* Preview do Saldo */}
      {amount > 0 && (
        <View
          style={[
            styles.previewCard,
            { backgroundColor: config.color + '15', borderColor: config.color },
          ]}
        >
          <View style={styles.previewRow}>
            <Text style={[styles.previewLabel, { color: config.color }]}>
              Saldo atual:
            </Text>
            <Text style={[styles.previewValue, { color: config.color }]}>
              {formatCurrency(currentBalance)}
            </Text>
          </View>
          <View style={styles.previewRow}>
            <Text style={[styles.previewLabel, { color: config.color }]}>
              {isNegativeChange ? '(-) Resgate:' : '(+) Valor:'}
            </Text>
            <Text style={[styles.previewValue, { color: config.color }]}>
              {formatCurrency(amount)}
            </Text>
          </View>
          <View
            style={[
              styles.previewDivider,
              { backgroundColor: config.color + '40' },
            ]}
          />
          <View style={styles.previewRow}>
            <Text
              style={[
                styles.previewLabel,
                styles.previewLabelBold,
                { color: config.color },
              ]}
            >
              Saldo após:
            </Text>
            <Text
              style={[
                styles.previewValue,
                styles.previewValueBold,
                { color: config.color },
              ]}
            >
              {formatCurrency(balanceAfter)}
            </Text>
          </View>
        </View>
      )}

      {/* Descrição */}
      <FormInput
        label="Descrição (opcional)"
        placeholder="Ex: Aporte mensal, Rendimento CDI..."
        value={description}
        onChangeText={setDescription}
      />

      {/* Dica por tipo */}
      <View
        style={[
          styles.tipBox,
          {
            backgroundColor: theme.colors.card,
            borderColor: theme.colors.border,
          },
        ]}
      >
        <Text style={[styles.tipIcon]}>{config.icon}</Text>
        <Text style={[styles.tipText, { color: theme.colors.textSecondary }]}>
          {operationType === InvestmentTransactionType.CONTRIBUTION &&
            'Aporte: Adicione dinheiro ao investimento'}
          {operationType === InvestmentTransactionType.WITHDRAWAL &&
            'Resgate: Retire dinheiro do investimento'}
          {operationType === InvestmentTransactionType.INTEREST &&
            'Juros: Registre rendimentos recebidos'}
          {operationType === InvestmentTransactionType.ADJUSTMENT &&
            'Correção: Ajuste o saldo (positivo ou negativo)'}
        </Text>
      </View>

      <FormButtons
        onCancel={handleCancel}
        onSave={handleSave}
        saveLabel={`Confirmar ${config.label}`}
        loading={loading}
      />
    </BaseModal>
  );
}

const createStyles = (theme: any) =>
  StyleSheet.create({
    balanceCard: {
      padding: Spacing.lg,
      borderRadius: BorderRadius.md,
      borderWidth: 1,
      alignItems: 'center',
      marginBottom: Spacing.md,
    },
    balanceLabel: {
      fontSize: FontSizes.sm,
      marginBottom: Spacing.xs,
    },
    balanceValue: {
      fontSize: 28,
      fontWeight: FontWeights.bold,
    },
    label: {
      fontSize: FontSizes.sm,
      fontWeight: FontWeights.semibold,
      marginBottom: Spacing.sm,
      marginTop: Spacing.md,
    },
    typeGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: Spacing.sm,
      marginBottom: Spacing.md,
    },
    typeButton: {
      flex: 1,
      minWidth: '45%',
      paddingVertical: Spacing.md,
      paddingHorizontal: Spacing.sm,
      borderRadius: BorderRadius.sm,
      borderWidth: 2,
      alignItems: 'center',
    },
    typeIcon: {
      fontSize: 24,
      marginBottom: Spacing.xs,
    },
    typeLabel: {
      fontSize: FontSizes.sm,
    },
    previewCard: {
      padding: Spacing.md,
      borderRadius: BorderRadius.sm,
      borderWidth: 1,
      marginTop: Spacing.md,
    },
    previewRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: Spacing.xs,
    },
    previewLabel: {
      fontSize: FontSizes.sm,
    },
    previewLabelBold: {
      fontWeight: FontWeights.bold,
    },
    previewValue: {
      fontSize: FontSizes.sm,
    },
    previewValueBold: {
      fontWeight: FontWeights.bold,
      fontSize: FontSizes.md,
    },
    previewDivider: {
      height: 1,
      marginVertical: Spacing.sm,
    },
    tipBox: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: Spacing.md,
      borderRadius: BorderRadius.sm,
      borderWidth: 1,
      marginTop: Spacing.lg,
      gap: Spacing.sm,
    },
    tipIcon: {
      fontSize: 20,
    },
    tipText: {
      flex: 1,
      fontSize: FontSizes.xs,
    },
  });
