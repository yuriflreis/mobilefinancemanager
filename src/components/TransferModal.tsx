// src/components/TransferModal.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
} from 'react-native';
import { DatabaseService } from '../database';
import type { Account } from '../database/models/Account';

interface TransferModalProps {
  visible: boolean;
  accounts: Account[];
  userId: string;
  onClose: () => void;
  onSuccess: () => void;
}

export default function TransferModal({
  visible,
  accounts,
  userId,
  onClose,
  onSuccess,
}: TransferModalProps) {
  const [fromAccountId, setFromAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible && accounts.length > 0) {
      setFromAccountId(accounts[0].id);
      if (accounts.length > 1) {
        setToAccountId(accounts[1].id);
      }
    }
  }, [visible, accounts]);

  const handleTransfer = async () => {
    if (!fromAccountId || !toAccountId) {
      Alert.alert('Erro', 'Selecione as contas de origem e destino');
      return;
    }

    if (fromAccountId === toAccountId) {
      Alert.alert('Erro', 'As contas de origem e destino devem ser diferentes');
      return;
    }

    const amountValue = parseFloat(amount.replace(',', '.'));

    if (!amountValue || amountValue <= 0) {
      Alert.alert('Erro', 'Informe um valor válido');
      return;
    }

    const fromAccount = accounts.find(a => a.id === fromAccountId);
    if (fromAccount && fromAccount.currentBalance < amountValue) {
      Alert.alert(
        'Saldo Insuficiente',
        `A conta ${fromAccount.name} não possui saldo suficiente para esta transferência.\n\nSaldo disponível: ${fromAccount.formattedBalance}`
      );
      return;
    }

    try {
      setLoading(true);

      await DatabaseService.createTransfer({
        userId,
        fromAccountId,
        toAccountId,
        amount: amountValue,
        description: description.trim() || 'Transferência entre contas',
      });

      Alert.alert('✅ Sucesso', 'Transferência realizada com sucesso!');
      resetForm();
      onSuccess();
      onClose();
    } catch (error) {
      console.error('❌ Erro ao realizar transferência:', error);
      Alert.alert('Erro', 'Não foi possível realizar a transferência');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setAmount('');
    setDescription('');
  };

  const getAvailableDestinationAccounts = () => {
    return accounts.filter(a => a.id !== fromAccountId);
  };

  const fromAccount = accounts.find(a => a.id === fromAccountId);
  const toAccount = accounts.find(a => a.id === toAccountId);
  const availableDestinations = getAvailableDestinationAccounts();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
              <Text style={styles.modalTitle}>🔄 Transferir entre Contas</Text>
              <Text style={styles.modalSubtitle}>
                Mova dinheiro de uma conta para outra
              </Text>
            </View>

            {/* Conta Origem */}
            <Text style={styles.label}>De (Origem)</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.accountScroll}
            >
              {accounts.map(account => (
                <TouchableOpacity
                  key={account.id}
                  style={[
                    styles.accountChip,
                    fromAccountId === account.id && styles.accountChipActive,
                    { borderColor: account.color },
                  ]}
                  onPress={() => {
                    setFromAccountId(account.id);
                    if (toAccountId === account.id && accounts.length > 1) {
                      const otherAccount = accounts.find(a => a.id !== account.id);
                      if (otherAccount) setToAccountId(otherAccount.id);
                    }
                  }}
                >
                  <Text
                    style={[
                      styles.accountChipText,
                      fromAccountId === account.id && styles.accountChipTextActive,
                    ]}
                  >
                    {account.name}
                  </Text>
                  <Text style={styles.accountBalance}>
                    {account.formattedBalance}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Indicador visual de transferência */}
            <View style={styles.transferIndicator}>
              <View style={styles.transferLine} />
              <Text style={styles.transferArrow}>↓</Text>
            </View>

            {/* Conta Destino */}
            <Text style={styles.label}>Para (Destino)</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.accountScroll}
            >
              {availableDestinations.map(account => (
                <TouchableOpacity
                  key={account.id}
                  style={[
                    styles.accountChip,
                    toAccountId === account.id && styles.accountChipActive,
                    { borderColor: account.color },
                  ]}
                  onPress={() => setToAccountId(account.id)}
                >
                  <Text
                    style={[
                      styles.accountChipText,
                      toAccountId === account.id && styles.accountChipTextActive,
                    ]}
                  >
                    {account.name}
                  </Text>
                  <Text style={styles.accountBalance}>
                    {account.formattedBalance}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Preview da transferência */}
            {fromAccount && toAccount && (
              <View style={styles.previewBox}>
                <Text style={styles.previewTitle}>Preview:</Text>
                <Text style={styles.previewText}>
                  📤 {fromAccount.name} → 📥 {toAccount.name}
                </Text>
              </View>
            )}

            {/* Valor */}
            <Text style={styles.label}>Valor (R$)</Text>
            <TextInput
              style={styles.input}
              placeholder="0,00"
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
            />

            {/* Descrição */}
            <Text style={styles.label}>Descrição (opcional)</Text>
            <TextInput
              style={[styles.input, styles.inputMultiline]}
              placeholder="Ex: Transferência para poupança"
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={2}
            />

            {/* Informação */}
            <View style={styles.infoBox}>
              <Text style={styles.infoIcon}>ℹ️</Text>
              <Text style={styles.infoText}>
                Transferências não aparecem como receitas ou despesas nos relatórios
              </Text>
            </View>

            {/* Botões */}
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  resetForm();
                  onClose();
                }}
                disabled={loading}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.saveButton,
                  loading && styles.disabledButton,
                ]}
                onPress={handleTransfer}
                disabled={loading}
              >
                <Text style={styles.saveButtonText}>
                  {loading ? 'Transferindo...' : 'Transferir'}
                </Text>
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
    maxHeight: '90%',
  },
  header: {
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#757575',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#424242',
    marginBottom: 8,
    marginTop: 16,
  },
  accountScroll: {
    marginBottom: 8,
  },
  accountChip: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
    marginRight: 8,
    backgroundColor: '#F5F5F5',
    minWidth: 140,
  },
  accountChipActive: {
    backgroundColor: '#FFF',
    borderWidth: 3,
  },
  accountChipText: {
    fontSize: 14,
    color: '#757575',
    fontWeight: '600',
    marginBottom: 4,
  },
  accountChipTextActive: {
    color: '#212121',
  },
  accountBalance: {
    fontSize: 12,
    color: '#9E9E9E',
    fontWeight: '500',
  },
  transferIndicator: {
    alignItems: 'center',
    marginVertical: 8,
  },
  transferLine: {
    width: 2,
    height: 20,
    backgroundColor: '#BDBDBD',
  },
  transferArrow: {
    fontSize: 24,
    color: '#F57C00',
    fontWeight: 'bold',
    marginTop: -8,
  },
  previewBox: {
    backgroundColor: '#FFF3E0',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FFE0B2',
    marginTop: 16,
  },
  previewTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#E65100',
    marginBottom: 4,
  },
  previewText: {
    fontSize: 14,
    color: '#E65100',
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#FAFAFA',
  },
  inputMultiline: {
    minHeight: 60,
    textAlignVertical: 'top',
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#E3F2FD',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
    alignItems: 'center',
  },
  infoIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#1565C0',
    lineHeight: 18,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#E0E0E0',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#424242',
  },
  saveButton: {
    backgroundColor: '#F57C00',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  disabledButton: {
    opacity: 0.5,
  },
});
