// src/components/GoalModal.tsx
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
import type { Category } from '../database/models/Category';
import { GoalType, CategoryType } from '../constants/enums';

interface GoalModalProps {
  visible: boolean;
  userId: string;
  categories: Category[];
  onClose: () => void;
  onSuccess: () => void;
}

export default function GoalModal({
  visible,
  userId,
  categories,
  onClose,
  onSuccess,
}: GoalModalProps) {
  const [goalType, setGoalType] = useState(GoalType.SAVINGS);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [durationMonths, setDurationMonths] = useState('6');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible) {
      resetForm();
    }
  }, [visible]);

  const resetForm = () => {
    setGoalType(GoalType.SAVINGS);
    setName('');
    setDescription('');
    setTargetAmount('');
    setSelectedCategory('');
    setDurationMonths('6');
  };

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert('Erro', 'Informe o nome da meta');
      return;
    }

    const amount = parseFloat(targetAmount.replace(',', '.'));
    if (!amount || amount <= 0) {
      Alert.alert('Erro', 'Informe um valor válido');
      return;
    }

    if (goalType === GoalType.CATEGORY_LIMIT && !selectedCategory) {
      Alert.alert('Erro', 'Selecione uma categoria');
      return;
    }

    const months = parseInt(durationMonths);
    if (!months || months < 1) {
      Alert.alert('Erro', 'Duração deve ser pelo menos 1 mês');
      return;
    }

    try {
      setLoading(true);

      const startDate = new Date();
      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() + months);

      await DatabaseService.createGoal({
        userId,
        name: name.trim(),
        description: description.trim() || undefined,
        type: goalType,
        targetAmount: amount,
        categoryId: goalType === GoalType.CATEGORY_LIMIT ? selectedCategory : undefined,
        startDate,
        endDate,
        color: goalType === GoalType.SAVINGS ? '#4CAF50' : '#FF9800',
        icon: goalType === GoalType.SAVINGS ? '💰' : '🎯',
      });

      // Atualizar progresso inicial
      await DatabaseService.updateAllGoalsProgress(userId);

      Alert.alert('✅ Sucesso', 'Meta criada com sucesso!');
      resetForm();
      onSuccess();
      onClose();
    } catch (error) {
      console.error('❌ Erro ao criar meta:', error);
      Alert.alert('Erro', 'Não foi possível criar a meta');
    } finally {
      setLoading(false);
    }
  };

  const expenseCategories = categories.filter(c => c.type === CategoryType.EXPENSE);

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
              <Text style={styles.modalTitle}>🎯 Nova Meta Financeira</Text>
              <Text style={styles.modalSubtitle}>
                Defina um objetivo e acompanhe seu progresso
              </Text>
            </View>

            {/* Tipo de Meta */}
            <Text style={styles.label}>Tipo de Meta</Text>
            <View style={styles.typeContainer}>
              <TouchableOpacity
                style={[
                  styles.typeButton,
                  goalType === GoalType.SAVINGS && styles.typeButtonActive,
                ]}
                onPress={() => {
                  setGoalType(GoalType.SAVINGS);
                  setSelectedCategory('');
                }}
              >
                <Text style={styles.typeIcon}>💰</Text>
                <Text
                  style={[
                    styles.typeButtonText,
                    goalType === GoalType.SAVINGS && styles.typeButtonTextActive,
                  ]}
                >
                  Economia
                </Text>
                <Text style={styles.typeButtonSubtext}>
                  Guardar dinheiro
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.typeButton,
                  goalType === GoalType.CATEGORY_LIMIT && styles.typeButtonActive,
                ]}
                onPress={() => setGoalType(GoalType.CATEGORY_LIMIT)}
              >
                <Text style={styles.typeIcon}>🎯</Text>
                <Text
                  style={[
                    styles.typeButtonText,
                    goalType === GoalType.CATEGORY_LIMIT && styles.typeButtonTextActive,
                  ]}
                >
                  Limite
                </Text>
                <Text style={styles.typeButtonSubtext}>
                  Controlar gastos
                </Text>
              </TouchableOpacity>
            </View>

            {/* Nome */}
            <Text style={styles.label}>Nome da Meta</Text>
            <TextInput
              style={styles.input}
              placeholder={
                goalType === GoalType.SAVINGS
                  ? 'Ex: Guardar para viagem'
                  : 'Ex: Economizar em alimentação'
              }
              value={name}
              onChangeText={setName}
            />

            {/* Categoria (só para limites) */}
            {goalType === GoalType.CATEGORY_LIMIT && (
              <>
                <Text style={styles.label}>Categoria</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.categoryScroll}
                >
                  {expenseCategories.map(cat => (
                    <TouchableOpacity
                      key={cat.id}
                      style={[
                        styles.categoryChip,
                        selectedCategory === cat.id && styles.categoryChipActive,
                        { borderColor: cat.color },
                      ]}
                      onPress={() => setSelectedCategory(cat.id)}
                    >
                      <Text
                        style={[
                          styles.categoryChipText,
                          selectedCategory === cat.id && styles.categoryChipTextActive,
                        ]}
                      >
                        {cat.icon} {cat.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            {/* Valor */}
            <Text style={styles.label}>
              {goalType === GoalType.SAVINGS ? 'Quanto quer guardar?' : 'Limite máximo de gastos'}
            </Text>
            <View style={styles.amountContainer}>
              <Text style={styles.currencySymbol}>R$</Text>
              <TextInput
                style={styles.amountInput}
                placeholder="0,00"
                keyboardType="decimal-pad"
                value={targetAmount}
                onChangeText={setTargetAmount}
              />
            </View>

            {/* Duração */}
            <Text style={styles.label}>Duração (meses)</Text>
            <View style={styles.durationContainer}>
              <TouchableOpacity
                style={styles.durationButton}
                onPress={() => setDurationMonths(String(Math.max(1, parseInt(durationMonths || '1') - 1)))}
              >
                <Text style={styles.durationButtonText}>-</Text>
              </TouchableOpacity>
              <TextInput
                style={styles.durationInput}
                keyboardType="number-pad"
                value={durationMonths}
                onChangeText={setDurationMonths}
                textAlign="center"
              />
              <TouchableOpacity
                style={styles.durationButton}
                onPress={() => setDurationMonths(String(parseInt(durationMonths || '0') + 1))}
              >
                <Text style={styles.durationButtonText}>+</Text>
              </TouchableOpacity>
            </View>

            {/* Descrição */}
            <Text style={styles.label}>Descrição (opcional)</Text>
            <TextInput
              style={[styles.input, styles.inputMultiline]}
              placeholder="Ex: Juntar R$ 5.000 para viajar nas férias"
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
            />

            {/* Preview */}
            {targetAmount && durationMonths && (
              <View style={styles.previewBox}>
                <Text style={styles.previewTitle}>Preview:</Text>
                <Text style={styles.previewText}>
                  {goalType === GoalType.SAVINGS
                    ? `💰 Economize R$ ${parseFloat(targetAmount.replace(',', '.')).toFixed(2)} em ${durationMonths} ${parseInt(durationMonths) === 1 ? 'mês' : 'meses'}`
                    : `🎯 Gaste no máximo R$ ${parseFloat(targetAmount.replace(',', '.')).toFixed(2)}/mês em ${expenseCategories.find(c => c.id === selectedCategory)?.name || 'categoria'}`
                  }
                </Text>
              </View>
            )}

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
                onPress={handleCreate}
                disabled={loading}
              >
                <Text style={styles.saveButtonText}>
                  {loading ? 'Criando...' : 'Criar Meta'}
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
  typeContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
  },
  typeButtonActive: {
    borderColor: '#4CAF50',
    backgroundColor: '#FFF',
  },
  typeIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  typeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#757575',
    marginBottom: 4,
  },
  typeButtonTextActive: {
    color: '#212121',
  },
  typeButtonSubtext: {
    fontSize: 12,
    color: '#9E9E9E',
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
  categoryScroll: {
    marginBottom: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    marginRight: 8,
    backgroundColor: '#F5F5F5',
  },
  categoryChipActive: {
    backgroundColor: '#FFF',
    borderWidth: 3,
  },
  categoryChipText: {
    fontSize: 14,
    color: '#757575',
    fontWeight: '600',
  },
  categoryChipTextActive: {
    color: '#212121',
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    backgroundColor: '#FAFAFA',
    paddingLeft: 12,
  },
  currencySymbol: {
    fontSize: 18,
    fontWeight: '600',
    color: '#424242',
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    padding: 12,
    fontSize: 18,
    fontWeight: '600',
  },
  durationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  durationButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F57C00',
    justifyContent: 'center',
    alignItems: 'center',
  },
  durationButtonText: {
    fontSize: 24,
    color: '#FFF',
    fontWeight: '600',
  },
  durationInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 24,
    fontWeight: 'bold',
    backgroundColor: '#FAFAFA',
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
