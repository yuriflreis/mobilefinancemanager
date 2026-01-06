// src/components/TransferModal.tsx (COM SUPORTE A EDIÇÃO)
import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
} from 'react-native';
import { DatabaseService } from '../database';
import type { Account } from '../database/models/Account';
import type { Transaction } from '../database/models/Transaction';
import { Colors, Spacing, BorderRadius, FontSizes, FontWeights } from '../constants/themes';
import { ToastService } from '../services/ToastService';
import BaseModal from './common/BaseModal';
import ChipSelector from './common/ChipSelector';
import MoneyInput from './common/MoneyInput';
import FormInput from './common/FormInput';
import FormButtons from './common/FormButtons';

interface TransferModalProps {
  visible: boolean;
  accounts: Account[];
  userId: string;
  transfer?: Transaction | null; // NOVO: transferência para edição
  onClose: () => void;
  onSuccess: () => void;
}

export default function TransferModal({
  visible,
  accounts,
  userId,
  transfer, // NOVO
  onClose,
  onSuccess,
}: TransferModalProps) {
  const [fromAccountId, setFromAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [amount, setAmount] = useState<number>(0);
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const isEditMode = !!transfer; // NOVO: detecta modo de edição

  useEffect(() => {
    if (visible) {
      if (transfer) {
        // MODO EDIÇÃO: Preencher com dados da transferência
        setFromAccountId(transfer.accountId);
        setToAccountId(transfer.transferToAccountId || '');
        setAmount(transfer.amount);
        setDescription(transfer.description);
      } else if (accounts.length > 0) {
        // MODO CRIAÇÃO: Valores padrão
        setFromAccountId(accounts[0].id);
        if (accounts.length > 1) {
          setToAccountId(accounts[1].id);
        }
      }
    }
  }, [visible, transfer, accounts]);

  const resetForm = useCallback(() => {
    setAmount(0);
    setDescription('');
  }, []);

  const validateForm = useCallback(() => {
    if (!fromAccountId || !toAccountId) {
      Alert.alert('Erro', 'Selecione as contas de origem e destino');
      return false;
    }

    if (fromAccountId === toAccountId) {
      Alert.alert('Erro', 'As contas de origem e destino devem ser diferentes');
      return false;
    }

    if (!amount || amount <= 0) {
      Alert.alert('Erro', 'Informe um valor válido');
      return false;
    }

    // VALIDAÇÃO DE SALDO: Apenas no modo criação ou se mudou o valor/conta origem
    if (!isEditMode || transfer?.accountId !== fromAccountId || transfer?.amount !== amount) {
      const fromAccount = accounts.find(a => a.id === fromAccountId);
      // Se estiver editando, adicionar o valor antigo de volta antes de validar
      const availableBalance = isEditMode && transfer?.accountId === fromAccountId
        ? fromAccount!.currentBalance + transfer.amount
        : fromAccount!.currentBalance;

      if (fromAccount && availableBalance < amount) {
        Alert.alert(
          'Saldo Insuficiente',
          `A conta ${fromAccount.name} não possui saldo suficiente para esta transferência.\n\nSaldo disponível: R$ ${availableBalance.toFixed(2)}`
        );
        return false;
      }
    }

    return true;
  }, [fromAccountId, toAccountId, amount, accounts, isEditMode, transfer]);

  const handleSave = useCallback(async () => {
    if (!validateForm()) return;

    try {
      setLoading(true);

      if (isEditMode && transfer) {
        // MODO EDIÇÃO: Atualizar transferência existente
        await DatabaseService.updateTransfer(transfer.id, {
          fromAccountId,
          toAccountId,
          amount,
          description: description.trim() || 'Transferência entre contas',
        });

        ToastService.success('Transferência atualizada!');
      } else {
        // MODO CRIAÇÃO: Criar nova transferência
        await DatabaseService.createTransfer({
          userId,
          fromAccountId,
          toAccountId,
          amount,
          description: description.trim() || 'Transferência entre contas',
        });

        ToastService.success('Transferência realizada!');
      }

      resetForm();
      onSuccess();
      onClose();
    } catch (error) {
      console.error('❌ Erro ao salvar transferência:', error);
      Alert.alert('Erro', error instanceof Error ? error.message : 'Não foi possível salvar a transferência');
    } finally {
      setLoading(false);
    }
  }, [isEditMode, transfer, userId, fromAccountId, toAccountId, amount, description, validateForm, onSuccess, onClose, resetForm]);

  const handleDelete = useCallback(async () => {
    if (!transfer) return;

    Alert.alert(
      'Confirmar exclusão',
      'Deseja realmente excluir esta transferência?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await DatabaseService.deleteTransaction(transfer.id);
              ToastService.success('Transferência excluída!');
              onSuccess();
              onClose();
            } catch (error) {
              console.error('❌ Erro ao excluir transferência:', error);
              Alert.alert('Erro', 'Não foi possível excluir a transferência');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  }, [transfer, onSuccess, onClose]);

  const handleCancel = useCallback(() => {
    resetForm();
    onClose();
  }, [onClose, resetForm]);

  const handleFromAccountChange = useCallback((accountId: string) => {
    setFromAccountId(accountId);
    // Se a conta de destino é igual, mudar para outra
    if (toAccountId === accountId && accounts.length > 1) {
      const otherAccount = accounts.find(a => a.id !== accountId);
      if (otherAccount) setToAccountId(otherAccount.id);
    }
  }, [toAccountId, accounts]);

  const getAvailableDestinationAccounts = useCallback(() => {
    return accounts.filter(a => a.id !== fromAccountId);
  }, [accounts, fromAccountId]);

  const fromAccount = accounts.find(a => a.id === fromAccountId);
  const toAccount = accounts.find(a => a.id === toAccountId);
  const availableDestinations = getAvailableDestinationAccounts();

  return (
    <BaseModal
      visible={visible}
      title={isEditMode ? "✏️ Editar Transferência" : "🔄 Transferir entre Contas"}
      subtitle={isEditMode ? undefined : "Mova dinheiro de uma conta para outra"}
      onClose={onClose}
    >
      <ChipSelector
        label="De (Origem)"
        items={accounts.map(acc => ({
          id: acc.id,
          label: `${acc.name}\n${acc.formattedBalance}`,
          color: acc.color,
        }))}
        selectedId={fromAccountId}
        onSelect={handleFromAccountChange}
      />

      <View style={styles.transferIndicator}>
        <View style={styles.transferLine} />
        <Text style={styles.transferArrow}>↓</Text>
      </View>

      <ChipSelector
        label="Para (Destino)"
        items={availableDestinations.map(acc => ({
          id: acc.id,
          label: `${acc.name}\n${acc.formattedBalance}`,
          color: acc.color,
        }))}
        selectedId={toAccountId}
        onSelect={setToAccountId}
      />

      {fromAccount && toAccount && (
        <View style={styles.previewBox}>
          <Text style={styles.previewTitle}>Preview:</Text>
          <Text style={styles.previewText}>
            📤 {fromAccount.name} → 📥 {toAccount.name}
          </Text>
        </View>
      )}

      <MoneyInput
        label="Valor (R$)"
        value={amount}
        onChangeText={setAmount}
      />

      <FormInput
        label="Descrição (opcional)"
        placeholder="Ex: Transferência para poupança"
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={2}
      />

      {isEditMode && transfer && (
        <View style={styles.dateInfo}>
          <Text style={styles.dateLabel}>📅 Data: {transfer.formattedDate}</Text>
        </View>
      )}

      {!isEditMode && (
        <View style={styles.infoBox}>
          <Text style={styles.infoIcon}>ℹ️</Text>
          <Text style={styles.infoText}>
            Transferências não aparecem como receitas ou despesas nos relatórios
          </Text>
        </View>
      )}

      <FormButtons
        onCancel={handleCancel}
        onSave={handleSave}
        onDelete={isEditMode ? handleDelete : undefined}
        saveLabel={isEditMode ? "Salvar" : "Transferir"}
        deleteLabel="Excluir"
        loading={loading}
      />
    </BaseModal>
  );
}

const styles = StyleSheet.create({
  transferIndicator: {
    alignItems: 'center',
    marginVertical: Spacing.sm,
  },
  transferLine: {
    width: 2,
    height: 20,
    backgroundColor: Colors.lightGray,
  },
  transferArrow: {
    fontSize: 24,
    color: Colors.primary,
    fontWeight: FontWeights.bold,
    marginTop: -8,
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
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#E3F2FD',
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.lg,
    alignItems: 'center',
  },
  infoIcon: {
    fontSize: 20,
    marginRight: Spacing.sm,
  },
  infoText: {
    flex: 1,
    fontSize: FontSizes.xs + 1,
    color: '#1565C0',
    lineHeight: 18,
  },
  dateInfo: {
    backgroundColor: '#F5F5F5',
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.lg,
  },
  dateLabel: {
    fontSize: FontSizes.sm,
    color: Colors.gray,
  },
});
