import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  ScrollView,
  Alert,
} from 'react-native';
import { database } from '../database';
import type { Transaction } from '../database/models/Transaction';
import type { Account } from '../database/models/Account';
import { TransactionType } from '../constants/enums';

interface TransactionModalProps {
  visible: boolean;
  transaction: Transaction | null;
  accounts: Account[];
  onClose: () => void;
  onSave: () => void;
}

export default function TransactionModal({
  visible,
  transaction,
  accounts,
  onClose,
  onSave,
}: TransactionModalProps) {
  const [selectedAccount, setSelectedAccount] = useState('');
  const [transactionType, setTransactionType] = useState(TransactionType.EXPENSE);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (transaction) {
      setSelectedAccount(transaction.accountId);
      setTransactionType(transaction.type);
      setAmount(transaction.amount.toString());
      setDescription(transaction.description);
    } else {
      resetForm();
    }
  }, [transaction, visible]);

  const resetForm = () => {
    setSelectedAccount(accounts.length > 0 ? accounts[0].id : '');
    setTransactionType(TransactionType.EXPENSE);
    setAmount('');
    setDescription('');
  };

  const handleSave = async () => {
    if (!selectedAccount) {
      Alert.alert('Erro', 'Selecione uma conta');
      return;
    }

    const amountValue = parseFloat(amount.replace(',', '.'));

    if (!amountValue || amountValue <= 0) {
      Alert.alert('Erro', 'Informe um valor válido');
      return;
    }

    if (!description.trim()) {
      Alert.alert('Erro', 'Informe uma descrição');
      return;
    }

    try {
      setLoading(true);

      if (transaction) {
        // Editar transação existente
        await database.write(async () => {
          // Reverter o impacto da transação antiga na conta antiga
          const oldAccount = await database.get<Account>('accounts').find(transaction.accountId);
          await oldAccount.update(() => {
            if (transaction.type === TransactionType.INCOME) {
              oldAccount.currentBalance -= transaction.amount;
            } else if (transaction.type === TransactionType.EXPENSE) {
              oldAccount.currentBalance += transaction.amount;
            }
            oldAccount.syncStatus = 1;
          });

          // Atualizar a transação
          await transaction.update(() => {
            transaction.accountId = selectedAccount;
            transaction.type = transactionType;
            transaction.amount = amountValue;
            transaction.description = description.trim();
            transaction.syncStatus = 1;
          });

          // Aplicar o impacto da transação nova na conta nova
          const newAccount = await database.get<Account>('accounts').find(selectedAccount);
          await newAccount.update(() => {
            if (transactionType === TransactionType.INCOME) {
              newAccount.currentBalance += amountValue;
            } else if (transactionType === TransactionType.EXPENSE) {
              newAccount.currentBalance -= amountValue;
            }
            newAccount.syncStatus = 1;
          });
        });

        Alert.alert('✅ Sucesso', 'Transação atualizada!');
      }

      onSave();
      onClose();
      resetForm();
    } catch (error) {
      console.error('❌ Erro ao salvar transação:', error);
      Alert.alert('Erro', 'Não foi possível salvar a transação');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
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

              await database.write(async () => {
                // Reverter o impacto da transação na conta
                const account = await database.get<Account>('accounts').find(transaction.accountId);
                await account.update(() => {
                  if (transaction.type === TransactionType.INCOME) {
                    account.currentBalance -= transaction.amount;
                  } else if (transaction.type === TransactionType.EXPENSE) {
                    account.currentBalance += transaction.amount;
                  }
                  account.syncStatus = 1;
                });

                // Marcar como excluída (soft delete)
                await transaction.markAsDeleted();
              });

              Alert.alert('✅ Sucesso', 'Transação excluída!');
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
  };

  if (!transaction) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.modalTitle}>Editar Transação</Text>

            {/* Tipo de transação */}
            <Text style={styles.label}>Tipo</Text>
            <View style={styles.typeContainer}>
              <TouchableOpacity
                style={[
                  styles.typeButton,
                  transactionType === TransactionType.INCOME && styles.typeButtonIncome,
                ]}
                onPress={() => setTransactionType(TransactionType.INCOME)}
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
                onPress={() => setTransactionType(TransactionType.EXPENSE)}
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

            {/* Conta */}
            <Text style={styles.label}>Conta</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.accountScroll}>
              {accounts.map(account => (
                <TouchableOpacity
                  key={account.id}
                  style={[
                    styles.accountChip,
                    selectedAccount === account.id && styles.accountChipActive,
                    { borderColor: account.color },
                  ]}
                  onPress={() => setSelectedAccount(account.id)}
                >
                  <Text
                    style={[
                      styles.accountChipText,
                      selectedAccount === account.id && styles.accountChipTextActive,
                    ]}
                  >
                    {account.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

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
            <Text style={styles.label}>Descrição</Text>
            <TextInput
              style={[styles.input, styles.inputMultiline]}
              placeholder="Ex: Salário, Mercado, etc..."
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
            />

            {/* Data */}
            <Text style={styles.info}>
              📅 Data: {transaction.formattedDate}
            </Text>

            {/* Botões */}
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.deleteButton]}
                onPress={handleDelete}
                disabled={loading}
              >
                <Text style={styles.deleteButtonText}>Excluir</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  onClose();
                  resetForm();
                }}
                disabled={loading}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleSave}
                disabled={loading}
              >
                <Text style={styles.saveButtonText}>
                  {loading ? 'Salvando...' : 'Salvar'}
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
    maxHeight: '85%',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#424242',
    marginBottom: 8,
    marginTop: 16,
  },
  typeContainer: {
    flexDirection: 'row',
    gap: 12,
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
  accountScroll: {
    marginBottom: 8,
  },
  accountChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    marginRight: 8,
    backgroundColor: '#F5F5F5',
  },
  accountChipActive: {
    backgroundColor: '#FFF',
  },
  accountChipText: {
    fontSize: 14,
    color: '#757575',
    fontWeight: '600',
  },
  accountChipTextActive: {
    color: '#212121',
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
    minHeight: 80,
    textAlignVertical: 'top',
  },
  info: {
    fontSize: 14,
    color: '#757575',
    marginTop: 16,
    padding: 12,
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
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
  deleteButton: {
    backgroundColor: '#F44336',
    flex: 0,
    paddingHorizontal: 20,
  },
  deleteButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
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
});
