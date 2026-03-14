// src/components/TransactionModal.tsx (REFATORADO)
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Switch,
  Platform,
  Image,
  ActionSheetIOS,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { DatabaseService } from '../database';
import type { Transaction } from '../database/models/Transaction';
import type { Account } from '../database/models/Account';
import type { Category } from '../database/models/Category';
import { TransactionType, CategoryType } from '../constants/enums';
import { Colors, Spacing, BorderRadius, FontSizes, FontWeights } from '../constants/themes';
import { ToastService } from '../services/ToastService';
import AttachmentService from '../services/AttachmentService';
import { useTheme } from '../hooks/useTheme';
import BaseModal from './common/BaseModal';
import { CategoryDropdown } from './common';
import AccountDropdown from './common/AccountDropdown';
import FormInput from './common/FormInput';
import MoneyInput from './common/MoneyInput';
import FormButtons from './common/FormButtons';
import CategoryModal from './CategoryModal';
import AttachmentViewer from './AttachmentViewer';

interface TransactionModalProps {
  visible: boolean;
  transaction: Transaction | null;
  accounts: Account[];
  categories: Category[];
  onClose: () => void;
  onSave: () => void;
}

export default function TransactionModal({
  visible,
  transaction,
  accounts,
  categories,
  onClose,
  onSave,
}: TransactionModalProps) {
  const { theme } = useTheme();
  const [selectedAccount, setSelectedAccount] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [transactionType, setTransactionType] = useState(TransactionType.EXPENSE);
  const [amount, setAmount] = useState<number>(0); // CORRIGIDO: number em vez de string
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showBankDate, setShowBankDate] = useState(false);
  const [bankDate, setBankDate] = useState<Date | null>(null);
  const [showBankDatePicker, setShowBankDatePicker] = useState(false);
  const [attachmentPath, setAttachmentPath] = useState<string | null>(null);
  const [attachmentLoading, setAttachmentLoading] = useState(false);
  const [showAttachmentViewer, setShowAttachmentViewer] = useState(false);

  React.useEffect(() => {
    if (transaction) {
      setSelectedAccount(transaction.accountId);
      setSelectedCategory(transaction.categoryId || '');
      setTransactionType(transaction.type);
      setAmount(transaction.amount); // CORRIGIDO: usar valor direto como number
      setDescription(transaction.description);
      // Carregar data bancária se existir
      if (transaction.bankDate) {
        setShowBankDate(true);
        setBankDate(new Date(transaction.bankDate));
      } else {
        setShowBankDate(false);
        setBankDate(null);
      }
      // Carregar anexo se existir
      setAttachmentPath(transaction.attachmentPath || null);
    } else {
      resetForm();
    }
  }, [transaction, visible]);

  const resetForm = useCallback(() => {
    setSelectedAccount(accounts.length > 0 ? accounts[0].id : '');
    setSelectedCategory('');
    setTransactionType(TransactionType.EXPENSE);
    setAmount(0); // CORRIGIDO: 0 em vez de ''
    setDescription('');
    setShowBankDate(false);
    setBankDate(null);
    setShowBankDatePicker(false);
    setAttachmentPath(null);
    setAttachmentLoading(false);
    setShowAttachmentViewer(false);
  }, [accounts]);

  const getFilteredCategories = useCallback(() => {
    return categories.filter(c => 
      c.type === (transactionType === TransactionType.INCOME ? CategoryType.INCOME : CategoryType.EXPENSE)
    );
  }, [categories, transactionType]);

  const validateForm = useCallback(() => {
    if (!selectedAccount) {
      Alert.alert('Erro', 'Selecione uma conta');
      return false;
    }

    // CORRIGIDO: validar direto como number
    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Erro', 'Informe um valor válido');
      return false;
    }

    if (!description.trim()) {
      Alert.alert('Erro', 'Informe uma descrição');
      return false;
    }

    return true;
  }, [selectedAccount, amount, description]);

  const handleSave = useCallback(async () => {
    if (!transaction || !validateForm()) return;

    // CORRIGIDO: amount já é number, não precisa parsear

    try {
      setLoading(true);

      // Se mudou o anexo, excluir o antigo
      if (transaction.attachmentPath && transaction.attachmentPath !== attachmentPath) {
        await AttachmentService.deleteAttachment(transaction.attachmentPath);
      }

      await DatabaseService.updateTransaction(transaction.id, {
        accountId: selectedAccount,
        categoryId: selectedCategory || undefined,
        amount: amount, // CORRIGIDO: usar direto
        description: description.trim(),
        bankDate: showBankDate ? bankDate : null,
        attachmentPath: attachmentPath || undefined,
      });

      ToastService.success('Transação atualizada!');
      onSave();
      onClose();
      resetForm();
    } catch (error) {
      console.error('❌ Erro ao salvar transação:', error);
      Alert.alert('Erro', error instanceof Error ? error.message : 'Não foi possível salvar a transação');
    } finally {
      setLoading(false);
    }
  }, [transaction, selectedAccount, selectedCategory, amount, description, showBankDate, bankDate, validateForm, onSave, onClose, resetForm]);

  const handleDelete = useCallback(async () => {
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
              await DatabaseService.deleteTransaction(transaction.id);
              ToastService.success('Transação excluída!');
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
  }, [transaction, onSave, onClose]);

  const handleCancel = useCallback(() => {
    onClose();
    resetForm();
  }, [onClose, resetForm]);

  const handleTypeChange = useCallback((type: number) => {
    setTransactionType(type);
    setSelectedCategory(''); // Limpar categoria ao mudar tipo
  }, []);

  const handleAddCategory = useCallback(() => {
    setShowCategoryModal(true);
  }, []);

  const handleCategoryCreated = useCallback((categoryId: string) => {
    setSelectedCategory(categoryId);
  }, []);

  const handleCategoryModalClose = useCallback(() => {
    setShowCategoryModal(false);
  }, []);

  // ===== FUNÇÕES DE ANEXO =====
  const handleAttachmentPress = useCallback(() => {
    const options = ['Tirar Foto', 'Escolher da Galeria', 'Cancelar'];
    const cancelButtonIndex = 2;

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options,
          cancelButtonIndex,
        },
        async (buttonIndex) => {
          if (buttonIndex === 0) {
            await handleTakePhoto();
          } else if (buttonIndex === 1) {
            await handlePickFromGallery();
          }
        },
      );
    } else {
      // Android: usar Alert como fallback
      Alert.alert(
        '📎 Anexar Comprovante',
        'Escolha uma opção',
        [
          { text: 'Tirar Foto', onPress: handleTakePhoto },
          { text: 'Escolher da Galeria', onPress: handlePickFromGallery },
          { text: 'Cancelar', style: 'cancel' },
        ],
      );
    }
  }, []);

  const handleTakePhoto = useCallback(async () => {
    setAttachmentLoading(true);
    try {
      const filePath = await AttachmentService.takePhoto();
      if (filePath) {
        setAttachmentPath(filePath);
        ToastService.success('Foto anexada!');
      }
    } catch (error) {
      console.error('❌ Erro ao tirar foto:', error);
    } finally {
      setAttachmentLoading(false);
    }
  }, []);

  const handlePickFromGallery = useCallback(async () => {
    setAttachmentLoading(true);
    try {
      const filePath = await AttachmentService.pickFromGallery();
      if (filePath) {
        setAttachmentPath(filePath);
        ToastService.success('Imagem anexada!');
      }
    } catch (error) {
      console.error('❌ Erro ao selecionar imagem:', error);
    } finally {
      setAttachmentLoading(false);
    }
  }, []);

  const handleRemoveAttachment = useCallback(() => {
    Alert.alert(
      'Remover Comprovante',
      'Deseja remover o comprovante anexado?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            // Se for um novo anexo (não salvo ainda), excluir arquivo
            if (attachmentPath && transaction?.attachmentPath !== attachmentPath) {
              await AttachmentService.deleteAttachment(attachmentPath);
            }
            setAttachmentPath(null);
            ToastService.info('Comprovante removido');
          },
        },
      ],
    );
  }, [attachmentPath, transaction]);

  // ✅ NOVO: Calcular impacto no saldo
  const calculateBalanceImpact = useCallback(() => {
    const account = accounts.find(a => a.id === selectedAccount);
    if (!account || !amount || amount <= 0) {
      return null;
    }

    let currentBalance = account.currentBalance;

    // Se estiver editando, reverter o valor da transação antiga
    if (transaction) {
      if (transaction.type === TransactionType.INCOME) {
        currentBalance -= transaction.amount;
      } else if (transaction.type === TransactionType.EXPENSE) {
        currentBalance += transaction.amount;
      }
    }

    // Calcular novo saldo
    let projectedBalance = currentBalance;
    if (transactionType === TransactionType.INCOME) {
      projectedBalance += amount;
    } else if (transactionType === TransactionType.EXPENSE) {
      projectedBalance -= amount;
    }

    return {
      current: currentBalance,
      projected: projectedBalance,
      willBeNegative: projectedBalance < 0,
      difference: Math.abs(projectedBalance - currentBalance),
    };
  }, [accounts, selectedAccount, amount, transactionType, transaction]);

  const balanceImpact = calculateBalanceImpact();

  if (!transaction) return null;

  const filteredCategories = getFilteredCategories();

  return (
    <BaseModal
      visible={visible}
      title="Editar Transação"
      onClose={onClose}
    >
      <Text style={[styles.label, { color: theme.colors.text }]}>Tipo</Text>
      <View style={styles.typeContainer}>
        <TouchableOpacity
          style={[
            styles.typeButton,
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

      <AccountDropdown
        label="Conta"
        accounts={accounts}
        selectedAccountId={selectedAccount}
        onSelect={setSelectedAccount}
      />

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

      <MoneyInput
        label="Valor (R$)"
        value={amount}
        onChangeText={setAmount}
      />

      {/* ✅ NOVO: Prévia do impacto no saldo */}
      {balanceImpact && (
        <View
          style={[
            styles.impactBox,
            balanceImpact.willBeNegative
              ? styles.impactBoxNegative
              : styles.impactBoxPositive,
          ]}
        >
          <Text style={styles.impactTitle}>
            {balanceImpact.willBeNegative ? '⚠️' : '💰'} Impacto no Saldo
          </Text>
          <View style={styles.impactRow}>
            <Text style={[styles.impactLabel, { color: theme.colors.textSecondary }]}>Saldo atual:</Text>
            <Text style={[styles.impactValue, { color: theme.colors.text }]}>
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(balanceImpact.current)}
            </Text>
          </View>
          <View style={styles.impactRow}>
            <Text style={[styles.impactLabel, { color: theme.colors.textSecondary }]}>Após lançamento:</Text>
            <Text
              style={[
                styles.impactValue,
                styles.impactValueBold,
                {
                  color: balanceImpact.willBeNegative
                    ? '#F44336'
                    : '#4CAF50',
                },
              ]}
            >
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(balanceImpact.projected)}{' '}
              {balanceImpact.willBeNegative ? '❌' : '✅'}
            </Text>
          </View>
          {balanceImpact.willBeNegative && (
            <View style={styles.warningBox}>
              <Text style={styles.warningText}>
                ⚠️ A conta ficará negativa!
              </Text>
            </View>
          )}
        </View>
      )}

      <FormInput
        label="Descrição"
        placeholder="Ex: Salário, Mercado, etc..."
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={3}
      />

      {/* ===== SEÇÃO DE ANEXO ===== */}
      <View style={styles.attachmentSection}>
        <Text style={[styles.label, { color: theme.colors.text, marginTop: 0 }]}>📎 Comprovante</Text>
        
        {attachmentPath ? (
          <View style={styles.attachmentPreview}>
            <TouchableOpacity onPress={() => setShowAttachmentViewer(true)}>
              <Image
                source={{ uri: AttachmentService.getFullPath(attachmentPath) }}
                style={styles.attachmentImage}
                resizeMode="cover"
              />
              <View style={styles.tapToViewHint}>
                <Text style={styles.tapToViewText}>🔍 Toque para ampliar</Text>
              </View>
            </TouchableOpacity>
            <View style={styles.attachmentActions}>
              <TouchableOpacity
                style={[styles.attachmentButton, styles.attachmentButtonChange]}
                onPress={handleAttachmentPress}
                disabled={attachmentLoading}
              >
                <Text style={styles.attachmentButtonText}>🔄 Trocar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.attachmentButton, styles.attachmentButtonRemove]}
                onPress={handleRemoveAttachment}
                disabled={attachmentLoading}
              >
                <Text style={styles.attachmentButtonText}>🗑️ Remover</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.attachButton, { borderColor: theme.colors.primary }]}
            onPress={handleAttachmentPress}
            disabled={attachmentLoading}
          >
            <Text style={[styles.attachButtonText, { color: theme.colors.primary }]}>
              {attachmentLoading ? '⏳ Processando...' : '📷 Anexar Comprovante'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={[styles.info, { color: theme.colors.textSecondary, backgroundColor: theme.colors.background }]}>
        📅 Data: {transaction.formattedDate}
      </Text>

      <View style={styles.bankDateContainer}>
        <View style={styles.bankDateRow}>
          <Text style={[styles.bankDateLabel, { color: theme.colors.text }]}>
            🏦 Data bancária diferente
          </Text>
          <Switch
            value={showBankDate}
            onValueChange={(value) => {
              setShowBankDate(value);
              if (value && !bankDate) {
                setBankDate(new Date(transaction.transactionDate));
              }
            }}
            trackColor={{ false: theme.colors.border, true: theme.colors.primary + '80' }}
            thumbColor={showBankDate ? theme.colors.primary : '#f4f3f4'}
          />
        </View>
        <Text style={[styles.bankDateHint, { color: theme.colors.textSecondary }]}>
          Use quando a transação aparece no extrato em outra data
        </Text>
      </View>

      {showBankDate && (
        <View style={styles.bankDatePickerContainer}>
          <Text style={[styles.label, { color: theme.colors.text }]}>Data no Extrato</Text>
          <TouchableOpacity
            style={[styles.dateButton, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}
            onPress={() => setShowBankDatePicker(true)}
          >
            <Text style={[styles.dateButtonText, { color: theme.colors.text }]}>
              🏦 {bankDate ? bankDate.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : 'Selecionar data'}
            </Text>
          </TouchableOpacity>
          {showBankDatePicker && (
            <DateTimePicker
              value={bankDate || new Date()}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(event, selectedDate) => {
                setShowBankDatePicker(Platform.OS === 'ios');
                if (selectedDate) {
                  setBankDate(selectedDate);
                }
              }}
            />
          )}
        </View>
      )}

      <FormButtons
        onCancel={handleCancel}
        onSave={handleSave}
        onDelete={handleDelete}
        saveLabel="Salvar"
        deleteLabel="Excluir"
        loading={loading}
      />

      <CategoryModal
        visible={showCategoryModal}
        category={null}
        categories={categories}
        onClose={handleCategoryModalClose}
        onSave={onSave}
        onCategoryCreated={handleCategoryCreated}
      />

      <AttachmentViewer
        visible={showAttachmentViewer}
        attachmentPath={attachmentPath}
        onClose={() => setShowAttachmentViewer(false)}
      />
    </BaseModal>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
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
  info: {
    fontSize: FontSizes.sm,
    marginTop: Spacing.lg,
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  impactBox: {
    marginTop: Spacing.md,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
  },
  impactBoxPositive: {
    backgroundColor: '#E8F5E9',
    borderColor: '#4CAF50',
  },
  impactBoxNegative: {
    backgroundColor: '#FFEBEE',
    borderColor: '#F44336',
  },
  impactTitle: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold,
    marginBottom: Spacing.sm,
    color: Colors.darkGray,
  },
  impactRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  impactLabel: {
    fontSize: FontSizes.sm,
  },
  impactValue: {
    fontSize: FontSizes.md,
  },
  impactValueBold: {
    fontWeight: FontWeights.bold,
    fontSize: FontSizes.md + 1,
  },
  warningBox: {
    marginTop: Spacing.sm,
    padding: Spacing.sm,
    backgroundColor: '#FFF',
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
  },
  warningText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    color: '#F44336',
  },
  bankDateContainer: {
    marginTop: Spacing.lg,
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  bankDateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bankDateLabel: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  bankDateHint: {
    fontSize: FontSizes.xs,
    marginTop: Spacing.xs,
  },
  bankDatePickerContainer: {
    marginTop: Spacing.md,
  },
  dateButton: {
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    alignItems: 'center',
  },
  dateButtonText: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.medium,
  },
  // ===== ESTILOS DE ANEXO =====
  attachmentSection: {
    marginTop: Spacing.lg,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderStyle: 'dashed',
  },
  attachButton: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.sm,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachButtonText: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
  },
  attachmentPreview: {
    alignItems: 'center',
  },
  attachmentImage: {
    width: '100%',
    height: 200,
    borderRadius: BorderRadius.md,
    backgroundColor: '#F5F5F5',
  },
  attachmentActions: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  attachmentButton: {
    flex: 1,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
  },
  attachmentButtonChange: {
    backgroundColor: '#2196F3',
  },
  attachmentButtonRemove: {
    backgroundColor: '#F44336',
  },
  attachmentButtonText: {
    color: Colors.white,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  tapToViewHint: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingVertical: Spacing.xs,
    borderBottomLeftRadius: BorderRadius.md,
    borderBottomRightRadius: BorderRadius.md,
  },
  tapToViewText: {
    color: Colors.white,
    fontSize: FontSizes.xs,
    textAlign: 'center',
  },
});
