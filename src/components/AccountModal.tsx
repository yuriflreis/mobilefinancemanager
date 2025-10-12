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
import { DatabaseService, database } from '../database';
import type { Account } from '../database/models/Account';
import { AccountType, AccountTypeLabels } from '../constants/enums';

interface AccountModalProps {
  visible: boolean;
  account: Account | null;
  onClose: () => void;
  onSave: () => void;
}

const COLORS = [
  '#4CAF50', // Verde
  '#2196F3', // Azul
  '#FF9800', // Laranja
  '#9C27B0', // Roxo
  '#F44336', // Vermelho
  '#00BCD4', // Ciano
  '#FFC107', // Amarelo
  '#795548', // Marrom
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
      setInitialBalance(account.initialBalance.toString());
      setColor(account.color);
    } else {
      resetForm();
    }
  }, [account, visible]);

  const resetForm = () => {
    setName('');
    setType(AccountType.CHECKING);
    setBankName('');
    setInitialBalance('0');
    setColor('#2196F3');
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Erro', 'Informe o nome da conta');
      return;
    }

    const balance = parseFloat(initialBalance.replace(',', '.')) || 0;

    try {
      setLoading(true);

      if (account) {
        // Editar conta existente
        await database.write(async () => {
          await account.update(() => {
            account.name = name.trim();
            account.type = type;
            account.bankName = bankName.trim() || undefined;
            account.color = color;
            
            // Se mudou o saldo inicial, ajustar o saldo atual pela diferença
            const difference = balance - account.initialBalance;
            account.initialBalance = balance;
            account.currentBalance += difference;
            account.syncStatus = 1;
          });
        });

        Alert.alert('✅ Sucesso', 'Conta atualizada!');
      } else {
        // Criar nova conta
        const user = await DatabaseService.getCurrentUser();
        if (!user) {
          Alert.alert('Erro', 'Usuário não encontrado');
          return;
        }

        await database.write(async () => {
          await database.get<Account>('accounts').create(newAccount => {
            newAccount.userId = user.id;
            newAccount.name = name.trim();
            newAccount.type = type;
            newAccount.bankName = bankName.trim() || undefined;
            newAccount.initialBalance = balance;
            newAccount.currentBalance = balance;
            newAccount.color = color;
            newAccount.icon = 'account-balance';
            newAccount.isActive = true;
            newAccount.includeInTotal = true;
            newAccount.syncStatus = 1;
          });
        });

        Alert.alert('✅ Sucesso', 'Conta criada!');
      }

      onSave();
      onClose();
      resetForm();
    } catch (error) {
      console.error('❌ Erro ao salvar conta:', error);
      Alert.alert('Erro', 'Não foi possível salvar a conta');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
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
              await database.write(async () => {
                await account.update(() => {
                  account.isActive = false;
                  account.syncStatus = 1;
                });
              });

              Alert.alert('✅ Sucesso', 'Conta desativada!');
              onSave();
              onClose();
            } catch (error) {
              console.error('❌ Erro ao desativar conta:', error);
              Alert.alert('Erro', 'Não foi possível desativar a conta');
            }
          },
        },
      ]
    );
  };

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
            <Text style={styles.modalTitle}>
              {account ? 'Editar Conta' : 'Nova Conta'}
            </Text>

            {/* Nome */}
            <Text style={styles.label}>Nome da Conta *</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Conta Corrente, Carteira, etc."
              value={name}
              onChangeText={setName}
            />

            {/* Tipo de Conta */}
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

            {/* Nome do Banco (opcional) */}
            {(type === AccountType.CHECKING || type === AccountType.SAVINGS) && (
              <>
                <Text style={styles.label}>Banco (opcional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex: Nubank, Inter, Caixa..."
                  value={bankName}
                  onChangeText={setBankName}
                />
              </>
            )}

            {/* Saldo Inicial */}
            <Text style={styles.label}>
              Saldo Inicial (R$) *
              {account && (
                <Text style={styles.labelHint}>
                  {' '}
                  - Atual: {account.formattedInitialBalance}
                </Text>
              )}
            </Text>
            <TextInput
              style={styles.input}
              placeholder="0,00"
              keyboardType="decimal-pad"
              value={initialBalance}
              onChangeText={setInitialBalance}
            />

            {/* Cor */}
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

            {/* Preview */}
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

            {/* Botões */}
            <View style={styles.modalButtons}>
              {account && (
                <TouchableOpacity
                  style={[styles.modalButton, styles.deleteButton]}
                  onPress={handleDelete}
                  disabled={loading}
                >
                  <Text style={styles.deleteButtonText}>Desativar</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton, account && { flex: 1 }]}
                onPress={() => {
                  onClose();
                  resetForm();
                }}
                disabled={loading}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton, account && { flex: 1 }]}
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
    maxHeight: '90%',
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
  labelHint: {
    fontSize: 12,
    fontWeight: 'normal',
    color: '#757575',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#FAFAFA',
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    backgroundColor: '#F5F5F5',
  },
  typeChipActive: {
    borderColor: '#1976D2',
    backgroundColor: '#E3F2FD',
  },
  typeChipText: {
    fontSize: 14,
    color: '#757575',
    fontWeight: '600',
  },
  typeChipTextActive: {
    color: '#1976D2',
  },
  colorContainer: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 8,
  },
  colorCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  colorCircleActive: {
    borderColor: '#212121',
  },
  preview: {
    marginTop: 24,
    padding: 16,
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
  },
  previewLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#757575',
    marginBottom: 12,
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
    marginRight: 12,
  },
  previewEmoji: {
    fontSize: 24,
  },
  previewInfo: {
    flex: 1,
  },
  previewName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 2,
  },
  previewType: {
    fontSize: 14,
    color: '#757575',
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
    backgroundColor: '#1976D2',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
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
});
