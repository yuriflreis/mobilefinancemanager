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
import type { CreditCard } from '../database/models/CreditCard';
import type { Category } from '../database/models/Category';
import { CategoryType } from '../constants/enums';
import { Colors, Spacing, BorderRadius, FontSizes, FontWeights } from '../constants/theme';
import BaseModal from './common/BaseModal';
import FormInput from './common/FormInput';
import MoneyInput from './common/MoneyInput';
import FormButtons from './common/FormButtons';
import ChipSelector from './common/ChipSelector';
import { ToastService } from '../services/ToastService';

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
  const [creditCards, setCreditCards] = useState<CreditCard[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCardId, setSelectedCardId] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [amount, setAmount] = useState<number>(0); // CORRIGIDO: number em vez de string
  const [description, setDescription] = useState('');
  const [transactionDate, setTransactionDate] = useState(new Date());
  const [loading, setLoading] = useState(false);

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

  const loadData = async () => {
    try {
      const user = await DatabaseService.getCurrentUser();
      if (!user) return;

      const userCards = await DatabaseService.getUserCreditCards(user.id);
      setCreditCards(userCards);

      const expenseCategories = await DatabaseService.getUserCategories(
        user.id,
        CategoryType.EXPENSE
      );
      setCategories(expenseCategories);

      if (userCards.length > 0 && !selectedCardId && !preSelectedCardId) {
        setSelectedCardId(userCards[0].id);
      }
    } catch (error) {
      console.error('❌ Erro ao carregar dados:', error);
    }
  };

  const resetForm = useCallback(() => {
    setSelectedCardId(preSelectedCardId || '');
    setSelectedCategoryId('');
    setAmount(0); // CORRIGIDO: 0 em vez de ''
    setDescription('');
    setTransactionDate(new Date());
  }, [preSelectedCardId]);

  const validateForm = useCallback(() => {
    try {
      console.log('🔍 Validando formulário...');
      console.log('selectedCardId:', selectedCardId);
      console.log('amount:', amount);
      console.log('amount type:', typeof amount);
      console.log('description:', description);
      
      if (!selectedCardId) {
        console.log('❌ Validação falhou: cartão não selecionado');
        Alert.alert('Erro', 'Selecione um cartão');
        return false;
      }

      // Já é number, só validar
      if (isNaN(amount) || amount <= 0) {
        console.log('❌ Validação falhou: valor inválido');
        Alert.alert('Erro', 'Informe um valor válido');
        return false;
      }

      if (!description.trim()) {
        console.log('❌ Validação falhou: descrição vazia');
        Alert.alert('Erro', 'Informe uma descrição');
        return false;
      }

      console.log('✅ Validação passou!');
      return true;
    } catch (error) {
      console.error('❌ Erro na validação:', error);
      Alert.alert('Erro', 'Erro ao validar formulário');
      return false;
    }
  }, [selectedCardId, amount, description]);

  const handleSave = useCallback(async () => {
    console.log('🔴 handleSave foi chamado!');
    console.log('loading atual:', loading);
    
    if (!validateForm()) return;

    try {
      setLoading(true);

      console.log('💵 Valor a ser salvo:', amount); // Já é number

      const user = await DatabaseService.getCurrentUser();
      if (!user) {
        Alert.alert('Erro', 'Usuário não encontrado');
        return;
      }

      console.log('🟢 Tentando criar transação de cartão...');
      
      await DatabaseService.createCreditCardTransaction({
        userId: user.id,
        creditCardId: selectedCardId,
        categoryId: selectedCategoryId || undefined,
        amount: amount, // Já é number
        description: description.trim(),
        transactionDate,
      });

      console.log('✅ Gasto lançado com sucesso!');
      ToastService.success('Gasto lançado no cartão!');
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
    validateForm,
    onSave,
    onClose,
    resetForm,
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

  return (
    <BaseModal
      visible={visible}
      title="Lançar Gasto no Cartão"
      subtitle="Registre uma compra no cartão de crédito"
      onClose={onClose}
    >
      <Text style={styles.label}>Cartão de Crédito *</Text>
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
          <Text style={styles.label}>Categoria (opcional)</Text>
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

      <FormInput
        label="Descrição *"
        placeholder="Ex: Compras no mercado, Restaurante..."
        value={description}
        onChangeText={setDescription}
        maxLength={100}
      />

      <Text style={styles.label}>Data da Compra</Text>
      <View style={styles.dateButtons}>
        <TouchableOpacity
          style={[
            styles.dateButton,
            transactionDate.toDateString() === new Date().toDateString() && styles.dateButtonActive,
          ]}
          onPress={() => handleDateChange(0)}
        >
          <Text
            style={[
              styles.dateButtonText,
              transactionDate.toDateString() === new Date().toDateString() && styles.dateButtonTextActive,
            ]}
          >
            Hoje
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.dateButton,
            transactionDate.toDateString() === new Date(Date.now() - 86400000).toDateString() &&
              styles.dateButtonActive,
          ]}
          onPress={() => handleDateChange(-1)}
        >
          <Text
            style={[
              styles.dateButtonText,
              transactionDate.toDateString() === new Date(Date.now() - 86400000).toDateString() &&
                styles.dateButtonTextActive,
            ]}
          >
            Ontem
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.dateButton,
            transactionDate.toDateString() === new Date(Date.now() - 172800000).toDateString() &&
              styles.dateButtonActive,
          ]}
          onPress={() => handleDateChange(-2)}
        >
          <Text
            style={[
              styles.dateButtonText,
              transactionDate.toDateString() === new Date(Date.now() - 172800000).toDateString() &&
                styles.dateButtonTextActive,
            ]}
          >
            Anteontem
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.dateSelected}>
        📅 {transactionDate.toLocaleDateString('pt-BR', {
          weekday: 'long',
          day: '2-digit',
          month: 'long',
        })}
      </Text>

      {/* Info sobre fatura */}
      {selectedCardId && creditCards.length > 0 && (
        <View style={styles.infoBox}>
          <Text style={styles.infoEmoji}>ℹ️</Text>
          <Text style={styles.infoText}>
            Este gasto será incluído na fatura do cartão automaticamente
          </Text>
        </View>
      )}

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
    marginTop: Spacing.lg,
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
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#E3F2FD',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.lg,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  infoEmoji: {
    fontSize: 20,
  },
  infoText: {
    flex: 1,
    fontSize: FontSizes.sm,
    color: '#1976D2',
  },
});
