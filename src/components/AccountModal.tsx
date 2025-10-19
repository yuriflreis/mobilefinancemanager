// src/components/AccountModal.tsx (REFATORADO)
import React, { useState, useCallback } from 'react';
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
import { AccountType, AccountTypeLabels } from '../constants/enums';
import { Colors, Spacing, BorderRadius, FontSizes, FontWeights } from '../constants/theme';
import BaseModal from './common/BaseModal';
import FormInput from './common/FormInput';
import MoneyInput from './common/MoneyInput';
import FormButtons from './common/FormButtons';
import { parseMoneyToNumber } from '../utils/currency';
import { formatNumberToMoney } from '../utils/currency';
import { ToastService } from '../services/ToastService';

interface AccountModalProps {
  visible: boolean;
  account: Account | null;
  onClose: () => void;
  onSave: () => void;
}

const COLORS = [
  '#4CAF50', '#2196F3', '#FF9800', '#9C27B0',
  '#F44336', '#00BCD4', '#FFC107', '#795548',
];

export default function AccountModal({ visible, account, onClose, onSave }: AccountModalProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState(AccountType.CHECKING);
  const [bankName, setBankName] = useState('');
  const [initialBalance, setInitialBalance] = useState('');
  const [color, setColor] = useState('#2196F3');
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (account) {
      setName(account.name);
      setType(account.type);
      setBankName(account.bankName || '');
      setInitialBalance(formatNumberToMoney(account.initialBalance)); // Formatar valor
      setColor(account.color);
    } else {
      resetForm();
    }
  }, [account, visible]);

  const resetForm = useCallback(() => {
    setName('');
    setType(AccountType.CHECKING);
    setBankName('');
    setInitialBalance('0');
    setColor('#2196F3');
  }, []);

  const validateForm = useCallback(() => {
    if (!name.trim()) {
      Alert.alert('Erro', 'Informe o nome da conta');
      return false;
    }

    const balance = parseMoneyToNumber(initialBalance);
    if (isNaN(balance)) {
      Alert.alert('Erro', 'Valor inválido');
      return false;
    }

    return true;
  }, [name, initialBalance]);

  const handleSave = useCallback(async () => {
    if (!validateForm()) return;

    const balance = parseMoneyToNumber(initialBalance);

    try {
      setLoading(true);

      if (account) {
        // Editar conta existente usando DatabaseService
        await DatabaseService.updateAccount(account.id, {
          name: name.trim(),
          type,
          bankName: bankName.trim() || undefined,
          color,
          initialBalance: balance,
        });

        ToastService.success('Conta atualizada!');
      } else {
        // Criar nova conta
        const user = await DatabaseService.getCurrentUser();
        if (!user) {
          Alert.alert('Erro', 'Usuário não encontrado');
          return;
        }

        await DatabaseService.createAccount({
          userId: user.id,
          name: name.trim(),
          type,
          bankName: bankName.trim() || undefined,
          initialBalance: balance,
          color,
          icon: 'account-balance',
        });

        ToastService.success('Conta criada!');
      }

      onSave();
      onClose();
      resetForm();
    } catch (error) {
      console.error('❌ Erro ao salvar conta:', error);
      ToastService.error('Não foi possível salvar a conta');
    } finally {
      setLoading(false);
    }
  }, [account, name, type, bankName, initialBalance, color, validateForm, onSave, onClose, resetForm]);

  const handleDelete = useCallback(async () => {
    if (!account) return;

    Alert.alert(
      'Confirmar exclusão',
      `Deseja realmente desativar a conta "${account.name}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Desativar',
          style: 'destructive',
          onPress: async () => {
            try {
              await DatabaseService.deleteAccount(account.id);
              ToastService.success('Conta desativada!');
              onSave();
              onClose();
            } catch (error) {
              console.error('❌ Erro ao desativar conta:', error);
              ToastService.error('Não foi possível desativar a conta');
            }
          },
        },
      ]
    );
  }, [account, onSave, onClose]);

  const handleCancel = useCallback(() => {
    onClose();
    resetForm();
  }, [onClose, resetForm]);

  return (
    <BaseModal
      visible={visible}
      title={account ? 'Editar Conta' : 'Nova Conta'}
      onClose={onClose}
    >
      <FormInput
        label="Nome da Conta *"
        placeholder="Ex: Conta Corrente, Carteira, etc."
        value={name}
        onChangeText={setName}
      />

      <Text style={styles.label}>Tipo de Conta</Text>
      <View style={styles.typeGrid}>
        {Object.entries(AccountTypeLabels).map(([key, label]) => {
          const typeValue = parseInt(key);
          return (
            <TouchableOpacity
              key={key}
              style={[
                styles.typeChip,
                type === typeValue && styles.typeChipActive,
              ]}
              onPress={() => setType(typeValue)}
            >
              <Text
                style={[
                  styles.typeChipText,
                  type === typeValue && styles.typeChipTextActive,
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {(type === AccountType.CHECKING || type === AccountType.SAVINGS) && (
        <FormInput
          label="Banco (opcional)"
          placeholder="Ex: Nubank, Inter, Caixa..."
          value={bankName}
          onChangeText={setBankName}
        />
      )}

      <MoneyInput
        label={`Saldo Inicial (R$) *${account ? ` - Atual: ${account.formattedInitialBalance}` : ''}`}
        value={initialBalance}
        onChangeText={setInitialBalance}
      />

      <Text style={styles.label}>Cor</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.colorContainer}>
          {COLORS.map(colorOption => (
            <TouchableOpacity
              key={colorOption}
              style={[
                styles.colorCircle,
                { backgroundColor: colorOption },
                color === colorOption && styles.colorCircleActive,
              ]}
              onPress={() => setColor(colorOption)}
            />
          ))}
        </View>
      </ScrollView>

      <View style={styles.preview}>
        <Text style={styles.previewLabel}>Preview:</Text>
        <View style={styles.previewCard}>
          <View style={[styles.previewIcon, { backgroundColor: color }]}>
            <Text style={styles.previewEmoji}>
              {type === AccountType.CASH ? '💵' : 
               type === AccountType.CHECKING ? '🏦' : 
               type === AccountType.SAVINGS ? '🐖' : '💼'}
            </Text>
          </View>
          <View style={styles.previewInfo}>
            <Text style={styles.previewName}>{name || 'Nome da conta'}</Text>
            <Text style={styles.previewType}>
              {AccountTypeLabels[type as keyof typeof AccountTypeLabels]}
            </Text>
          </View>
        </View>
      </View>

      <FormButtons
        onCancel={handleCancel}
        onSave={handleSave}
        onDelete={account ? handleDelete : undefined}
        saveLabel="Salvar"
        deleteLabel="Desativar"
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
    marginTop: Spacing.lg,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  typeChip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md - 2,
    borderRadius: BorderRadius.xl,
    borderWidth: 2,
    borderColor: Colors.veryLightGray,
    backgroundColor: Colors.background,
  },
  typeChipActive: {
    borderColor: Colors.accent,
    backgroundColor: '#E3F2FD',
  },
  typeChipText: {
    fontSize: FontSizes.sm,
    color: Colors.gray,
    fontWeight: FontWeights.semibold,
  },
  typeChipTextActive: {
    color: Colors.accent,
  },
  colorContainer: {
    flexDirection: 'row',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  colorCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  colorCircleActive: {
    borderColor: Colors.black,
  },
  preview: {
    marginTop: Spacing.xl,
    padding: Spacing.lg,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
  },
  previewLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
    color: Colors.gray,
    marginBottom: Spacing.md,
  },
  previewCard: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  previewEmoji: {
    fontSize: 24,
  },
  previewInfo: {
    flex: 1,
  },
  previewName: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
    color: Colors.black,
    marginBottom: 2,
  },
  previewType: {
    fontSize: FontSizes.sm,
    color: Colors.gray,
  },
});
