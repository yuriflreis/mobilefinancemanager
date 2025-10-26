// src/components/CreditCardModal.tsx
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
import type { CreditCard } from '../database/models/CreditCard';
import { Colors, Spacing, BorderRadius, FontSizes, FontWeights } from '../constants/theme';
import BaseModal from './common/BaseModal';
import FormInput from './common/FormInput';
import MoneyInput from './common/MoneyInput';
import FormButtons from './common/FormButtons';
import { ToastService } from '../services/ToastService';

interface CreditCardModalProps {
  visible: boolean;
  creditCard: CreditCard | null;
  onClose: () => void;
  onSave: () => void;
}

const COLORS = [
  '#9C27B0', '#673AB7', '#3F51B5', '#2196F3',
  '#00BCD4', '#009688', '#4CAF50', '#FF9800',
  '#FF5722', '#795548', '#607D8B', '#E91E63',
];

const BRANDS = [
  { id: 'visa', name: 'Visa', emoji: '💳' },
  { id: 'mastercard', name: 'Mastercard', emoji: '💳' },
  { id: 'elo', name: 'Elo', emoji: '💳' },
  { id: 'amex', name: 'Amex', emoji: '💳' },
  { id: 'hipercard', name: 'Hipercard', emoji: '💳' },
  { id: 'other', name: 'Outro', emoji: '💳' },
];

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

export default function CreditCardModal({
  visible,
  creditCard,
  onClose,
  onSave,
}: CreditCardModalProps) {
  const [name, setName] = useState('');
  const [limitAmount, setLimitAmount] = useState<number>(0); // CORRIGIDO: number
  const [hasMonthlyLimit, setHasMonthlyLimit] = useState(false);
  const [monthlyLimit, setMonthlyLimit] = useState<number>(0);
  const [closingDay, setClosingDay] = useState(10);
  const [dueDay, setDueDay] = useState(20);
  const [brand, setBrand] = useState('visa');
  const [lastFourDigits, setLastFourDigits] = useState('');
  const [color, setColor] = useState('#9C27B0');
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (creditCard) {
      setName(creditCard.name);
      setLimitAmount(creditCard.limitAmount); // CORRIGIDO: usar direto
      setHasMonthlyLimit(!!creditCard.monthlyLimit);
      setMonthlyLimit(creditCard.monthlyLimit || 0);
      setClosingDay(creditCard.closingDay);
      setDueDay(creditCard.dueDay);
      setBrand(creditCard.brand || 'visa');
      setLastFourDigits(creditCard.lastFourDigits || '');
      setColor(creditCard.color);
    } else {
      resetForm();
    }
  }, [creditCard, visible]);

  const resetForm = useCallback(() => {
    setName('');
    setLimitAmount(0); // CORRIGIDO: 0 em vez de ''
    setHasMonthlyLimit(false);
    setMonthlyLimit(0);
    setClosingDay(10);
    setDueDay(20);
    setBrand('visa');
    setLastFourDigits('');
    setColor('#9C27B0');
  }, []);

  const validateForm = useCallback(() => {
    if (!name.trim()) {
      Alert.alert('Erro', 'Informe o nome do cartão');
      return false;
    }

    // CORRIGIDO: validar direto como number
    if (isNaN(limitAmount) || limitAmount <= 0) {
      Alert.alert('Erro', 'Informe um limite válido');
      return false;
    }

    if (closingDay < 1 || closingDay > 31) {
      Alert.alert('Erro', 'Dia de fechamento inválido');
      return false;
    }

    if (dueDay < 1 || dueDay > 31) {
      Alert.alert('Erro', 'Dia de vencimento inválido');
      return false;
    }

    if (closingDay === dueDay) {
      Alert.alert('Erro', 'Os dias de fechamento e vencimento devem ser diferentes');
      return false;
    }

    if (lastFourDigits && (lastFourDigits.length !== 4 || !/^\d+$/.test(lastFourDigits))) {
      Alert.alert('Erro', 'Últimos 4 dígitos devem ter exatamente 4 números');
      return false;
    }

    if (hasMonthlyLimit && (isNaN(monthlyLimit) || monthlyLimit <= 0)) {
      Alert.alert('Erro', 'Informe um limite mensal válido');
      return false;
    }

    if (hasMonthlyLimit && monthlyLimit > limitAmount) {
      Alert.alert('Erro', 'Limite mensal não pode ser maior que o limite total');
      return false;
    }

    return true;
  }, [name, limitAmount, closingDay, dueDay, lastFourDigits, hasMonthlyLimit, monthlyLimit]);

  const handleSave = useCallback(async () => {
    if (!validateForm()) return;

    // CORRIGIDO: limitAmount já é number

    try {
      setLoading(true);

      if (creditCard) {
        // Editar cartão existente
        await DatabaseService.updateCreditCard(creditCard.id, {
          name: name.trim(),
          limitAmount: limitAmount, // CORRIGIDO: usar direto
          monthlyLimit: hasMonthlyLimit ? monthlyLimit : undefined,
          closingDay,
          dueDay,
          brand,
          lastFourDigits: lastFourDigits.trim() || undefined,
          color,
        });

        ToastService.success('Cartão atualizado!');
      } else {
        // Criar novo cartão
        const user = await DatabaseService.getCurrentUser();
        if (!user) {
          Alert.alert('Erro', 'Usuário não encontrado');
          return;
        }

        await DatabaseService.createCreditCard({
          userId: user.id,
          name: name.trim(),
          limitAmount: limitAmount, // CORRIGIDO: usar direto
          monthlyLimit: hasMonthlyLimit ? monthlyLimit : undefined,
          closingDay,
          dueDay,
          brand,
          lastFourDigits: lastFourDigits.trim() || undefined,
          color,
        });

        ToastService.success('Cartão criado!');
      }

      onSave();
      onClose();
      resetForm();
    } catch (error) {
      console.error('❌ Erro ao salvar cartão:', error);
      Alert.alert('Erro', 'Não foi possível salvar o cartão');
    } finally {
      setLoading(false);
    }
  }, [
    creditCard,
    name,
    limitAmount,
    hasMonthlyLimit,
    monthlyLimit,
    closingDay,
    dueDay,
    brand,
    lastFourDigits,
    color,
    validateForm,
    onSave,
    onClose,
    resetForm,
  ]);

  const handleDelete = useCallback(async () => {
    if (!creditCard) return;

    Alert.alert(
      'Confirmar exclusão',
      `Deseja realmente desativar o cartão "${creditCard.name}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Desativar',
          style: 'destructive',
          onPress: async () => {
            try {
              await DatabaseService.deleteCreditCard(creditCard.id);
              ToastService.success('Cartão desativado!');
              onSave();
              onClose();
            } catch (error) {
              console.error('❌ Erro ao desativar cartão:', error);
              Alert.alert('Erro', 'Não foi possível desativar o cartão');
            }
          },
        },
      ]
    );
  }, [creditCard, onSave, onClose]);

  const handleCancel = useCallback(() => {
    onClose();
    resetForm();
  }, [onClose, resetForm]);

  return (
    <BaseModal
      visible={visible}
      title={creditCard ? 'Editar Cartão' : 'Novo Cartão'}
      onClose={onClose}
    >
      <FormInput
        label="Nome do Cartão *"
        placeholder="Ex: Nubank, Itaú Gold, etc."
        value={name}
        onChangeText={setName}
        maxLength={50}
      />

      <MoneyInput
        label="Limite do Cartão (R$) *"
        value={limitAmount}
        onChangeText={setLimitAmount}
      />

      {/* Limite Mensal (NOVO) */}
      <View style={styles.monthlyLimitSection}>
        <View style={styles.monthlyLimitHeader}>
          <View style={styles.monthlyLimitHeaderText}>
            <Text style={styles.label}>Definir Limite Mensal?</Text>
            <Text style={styles.monthlyLimitDescription}>
              Limite de gastos permitido por mês, independente do limite total
            </Text>
          </View>
          <TouchableOpacity
            style={[
              styles.toggle,
              hasMonthlyLimit && styles.toggleActive,
            ]}
            onPress={() => setHasMonthlyLimit(!hasMonthlyLimit)}
          >
            <View
              style={[
                styles.toggleCircle,
                hasMonthlyLimit && styles.toggleCircleActive,
              ]}
            />
          </TouchableOpacity>
        </View>

        {hasMonthlyLimit && (
          <View style={styles.monthlyLimitInputContainer}>
            <MoneyInput
              label="Limite Mensal (R$) *"
              value={monthlyLimit}
              onChangeText={setMonthlyLimit}
            />
            <View style={styles.infoBox}>
              <Text style={styles.infoEmoji}>ℹ️</Text>
              <Text style={styles.infoText}>
                Este limite é renovado a cada mês e impede gastos acima do valor definido, mesmo que haja limite total disponível.
              </Text>
            </View>
          </View>
        )}
      </View>

      <Text style={styles.label}>Bandeira</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scrollView}>
        <View style={styles.brandsContainer}>
          {BRANDS.map(brandOption => (
            <TouchableOpacity
              key={brandOption.id}
              style={[
                styles.brandChip,
                brand === brandOption.id && styles.brandChipActive,
              ]}
              onPress={() => setBrand(brandOption.id)}
            >
              <Text style={styles.brandEmoji}>{brandOption.emoji}</Text>
              <Text
                style={[
                  styles.brandChipText,
                  brand === brandOption.id && styles.brandChipTextActive,
                ]}
              >
                {brandOption.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <FormInput
        label="Últimos 4 Dígitos (opcional)"
        placeholder="1234"
        value={lastFourDigits}
        onChangeText={text => setLastFourDigits(text.replace(/[^0-9]/g, ''))}
        keyboardType="number-pad"
        maxLength={4}
      />

      <View style={styles.daysContainer}>
        <View style={styles.dayColumn}>
          <Text style={styles.label}>Dia do Fechamento *</Text>
          <ScrollView style={styles.dayScroll} nestedScrollEnabled>
            {DAYS.map(day => (
              <TouchableOpacity
                key={`closing-${day}`}
                style={[
                  styles.dayChip,
                  closingDay === day && styles.dayChipActive,
                ]}
                onPress={() => setClosingDay(day)}
              >
                <Text
                  style={[
                    styles.dayChipText,
                    closingDay === day && styles.dayChipTextActive,
                  ]}
                >
                  Dia {day}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.dayColumn}>
          <Text style={styles.label}>Dia do Vencimento *</Text>
          <ScrollView style={styles.dayScroll} nestedScrollEnabled>
            {DAYS.map(day => (
              <TouchableOpacity
                key={`due-${day}`}
                style={[
                  styles.dayChip,
                  dueDay === day && styles.dayChipActive,
                ]}
                onPress={() => setDueDay(day)}
              >
                <Text
                  style={[
                    styles.dayChipText,
                    dueDay === day && styles.dayChipTextActive,
                  ]}
                >
                  Dia {day}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>

      <Text style={styles.label}>Cor do Cartão</Text>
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
        <View style={[styles.previewCard, { backgroundColor: color }]}>
          <Text style={styles.previewBrand}>
            {BRANDS.find(b => b.id === brand)?.emoji || '💳'}
          </Text>
          <Text style={styles.previewNumber}>
            •••• {lastFourDigits || '****'}
          </Text>
          <Text style={styles.previewName}>{name || 'Nome do Cartão'}</Text>
          <Text style={styles.previewLimit}>
            Limite Total: R$ {limitAmount > 0 ? limitAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0,00'}
          </Text>
          {hasMonthlyLimit && monthlyLimit > 0 && (
            <Text style={styles.previewLimit}>
              Limite Mensal: R$ {monthlyLimit.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
          )}
        </View>
      </View>

      <FormButtons
        onCancel={handleCancel}
        onSave={handleSave}
        onDelete={creditCard ? handleDelete : undefined}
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
  scrollView: {
    maxHeight: 100,
  },
  brandsContainer: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  brandChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.xl,
    borderWidth: 2,
    borderColor: Colors.veryLightGray,
    backgroundColor: Colors.background,
    gap: Spacing.xs,
  },
  brandChipActive: {
    borderColor: Colors.accent,
    backgroundColor: '#E3F2FD',
  },
  brandEmoji: {
    fontSize: 20,
  },
  brandChipText: {
    fontSize: FontSizes.sm,
    color: Colors.gray,
    fontWeight: FontWeights.semibold,
  },
  brandChipTextActive: {
    color: Colors.accent,
  },
  daysContainer: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  dayColumn: {
    flex: 1,
  },
  dayScroll: {
    maxHeight: 150,
  },
  dayChip: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.veryLightGray,
    backgroundColor: Colors.background,
    marginBottom: Spacing.xs,
  },
  dayChipActive: {
    borderColor: '#9C27B0',
    backgroundColor: '#F3E5F5',
  },
  dayChipText: {
    fontSize: FontSizes.sm,
    color: Colors.gray,
    fontWeight: FontWeights.semibold,
    textAlign: 'center',
  },
  dayChipTextActive: {
    color: '#9C27B0',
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
    borderRadius: 12,
    padding: 16,
    minHeight: 100,
  },
  previewBrand: {
    fontSize: 24,
    marginBottom: 8,
  },
  previewNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFF',
    letterSpacing: 2,
    marginBottom: 12,
  },
  previewName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 4,
  },
  previewLimit: {
    fontSize: 13,
    color: '#FFF',
    opacity: 0.9,
  },
  // Estilos do Limite Mensal (NOVO)
  monthlyLimitSection: {
    marginTop: Spacing.lg,
    padding: Spacing.md,
    backgroundColor: '#F5F5F5',
    borderRadius: BorderRadius.md,
  },
  monthlyLimitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  monthlyLimitHeaderText: {
    flex: 1,
    marginRight: Spacing.md,
  },
  monthlyLimitDescription: {
    fontSize: FontSizes.xs,
    color: Colors.gray,
    marginTop: Spacing.xs,
  },
  toggle: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#BDBDBD',
    justifyContent: 'center',
    padding: 2,
  },
  toggleActive: {
    backgroundColor: '#4CAF50',
  },
  toggleCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFF',
  },
  toggleCircleActive: {
    alignSelf: 'flex-end',
  },
  monthlyLimitInputContainer: {
    marginTop: Spacing.md,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#E3F2FD',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.sm,
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  infoEmoji: {
    fontSize: 18,
    marginTop: 2,
  },
  infoText: {
    flex: 1,
    fontSize: FontSizes.xs,
    color: '#1976D2',
    lineHeight: 18,
  },
});
