// src/components/CreditCardModal.tsx
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal,
} from 'react-native';
import { DatabaseService } from '../database';
import type { CreditCard } from '../database/models/CreditCard';
import { Colors, Spacing, BorderRadius, FontSizes, FontWeights } from '../constants/themes';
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
  const [limitAmount, setLimitAmount] = useState<number>(0);
  const [hasMonthlyLimit, setHasMonthlyLimit] = useState(false);
  const [monthlyLimit, setMonthlyLimit] = useState<number>(0);
  const [closingDay, setClosingDay] = useState(10);
  const [closingType, setClosingType] = useState<'fixed' | 'relative_end_month'>('fixed');
  const [daysBeforeEnd, setDaysBeforeEnd] = useState(5);
  const [dueDay, setDueDay] = useState(20);
  const [brand, setBrand] = useState('visa');
  const [lastFourDigits, setLastFourDigits] = useState('');
  const [color, setColor] = useState('#9C27B0');
  const [loading, setLoading] = useState(false);
  const [showClosingDayPicker, setShowClosingDayPicker] = useState(false);
  const [showDueDayPicker, setShowDueDayPicker] = useState(false);

  React.useEffect(() => {
    if (creditCard) {
      setName(creditCard.name);
      setLimitAmount(creditCard.limitAmount);
      setHasMonthlyLimit(!!creditCard.monthlyLimit);
      setMonthlyLimit(creditCard.monthlyLimit || 0);
      setClosingDay(creditCard.closingDay);
      setClosingType(creditCard.closingType as any || 'fixed');
      setDaysBeforeEnd(creditCard.daysBeforeEnd || 5);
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
    setLimitAmount(0);
    setHasMonthlyLimit(false);
    setMonthlyLimit(0);
    setClosingDay(10);
    setClosingType('fixed');
    setDaysBeforeEnd(5);
    setDueDay(20);
    setBrand('visa');
    setLastFourDigits('');
    setColor('#9C27B0');
  }, []);

  const getClosingDayLabel = () => {
    if (closingType === 'fixed') {
      return `Dia ${closingDay}`;
    } else {
      if (daysBeforeEnd === 0) {
        return 'Último dia do mês';
      }
      return `${daysBeforeEnd} ${daysBeforeEnd === 1 ? 'dia' : 'dias'} antes do fim`;
    }
  };

  const validateForm = useCallback(() => {
    if (!name.trim()) {
      Alert.alert('Erro', 'Informe o nome do cartão');
      return false;
    }

    if (isNaN(limitAmount) || limitAmount <= 0) {
      Alert.alert('Erro', 'Informe um limite válido');
      return false;
    }

    if (closingType === 'fixed') {
      if (closingDay < 1 || closingDay > 31) {
        Alert.alert('Erro', 'Dia de fechamento inválido');
        return false;
      }
    } else {
      if (daysBeforeEnd < 0 || daysBeforeEnd > 30) {
        Alert.alert('Erro', 'Dias antes do fim deve estar entre 0 e 30');
        return false;
      }
    }

    if (dueDay < 1 || dueDay > 31) {
      Alert.alert('Erro', 'Dia de vencimento inválido');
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
  }, [name, limitAmount, closingType, closingDay, daysBeforeEnd, dueDay, lastFourDigits, hasMonthlyLimit, monthlyLimit]);

  const handleSave = useCallback(async () => {
    if (!validateForm()) return;

    try {
      setLoading(true);

      if (creditCard) {
        // Editar cartão existente
        await DatabaseService.updateCreditCard(creditCard.id, {
          name: name.trim(),
          limitAmount: limitAmount,
          monthlyLimit: hasMonthlyLimit ? monthlyLimit : undefined,
          closingDay,
          closingType,
          daysBeforeEnd: closingType === 'relative_end_month' ? daysBeforeEnd : undefined,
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
          limitAmount: limitAmount,
          monthlyLimit: hasMonthlyLimit ? monthlyLimit : undefined,
          closingDay,
          closingType,
          daysBeforeEnd: closingType === 'relative_end_month' ? daysBeforeEnd : undefined,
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
    closingType,
    daysBeforeEnd,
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

      {/* Limite Mensal */}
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

      {/* Data de Fechamento - NOVO COMPONENTE COMPACTO */}
      <View style={styles.dateSection}>
        <Text style={styles.label}>Data de Fechamento *</Text>
        
        {/* Toggle Tipo de Fechamento */}
        <View style={styles.closingTypeContainer}>
          <TouchableOpacity
            style={[
              styles.closingTypeChip,
              closingType === 'fixed' && styles.closingTypeChipActive,
            ]}
            onPress={() => setClosingType('fixed')}
          >
            <Text style={[
              styles.closingTypeChipText,
              closingType === 'fixed' && styles.closingTypeChipTextActive,
            ]}>📅 Data Fixa</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.closingTypeChip,
              closingType === 'relative_end_month' && styles.closingTypeChipActive,
            ]}
            onPress={() => setClosingType('relative_end_month')}
          >
            <Text style={[
              styles.closingTypeChipText,
              closingType === 'relative_end_month' && styles.closingTypeChipTextActive,
            ]}>📆 Relativo ao Fim</Text>
          </TouchableOpacity>
        </View>

        {/* Seletor Compacto */}
        <TouchableOpacity
          style={styles.daySelector}
          onPress={() => setShowClosingDayPicker(true)}
        >
          <Text style={styles.daySelectorLabel}>
            {closingType === 'fixed' ? 'Dia do Fechamento' : 'Dias antes do fim do mês'}
          </Text>
          <View style={styles.daySelectorValue}>
            <Text style={styles.daySelectorValueText}>{getClosingDayLabel()}</Text>
            <Text style={styles.daySelectorArrow}>▼</Text>
          </View>
        </TouchableOpacity>

        {closingType === 'relative_end_month' && (
          <View style={styles.infoBox}>
            <Text style={styles.infoEmoji}>💡</Text>
            <Text style={styles.infoText}>
              {daysBeforeEnd === 0 
                ? 'Fecha sempre no último dia do mês'
                : `Fecha ${daysBeforeEnd} ${daysBeforeEnd === 1 ? 'dia' : 'dias'} antes do fim do mês. Ex: dia ${new Date(2025, 0, 31 - daysBeforeEnd).getDate()} em jan (31 dias) ou dia ${new Date(2025, 3, 30 - daysBeforeEnd).getDate()} em abr (30 dias)`
              }
            </Text>
          </View>
        )}
      </View>

      {/* Data de Vencimento - NOVO COMPONENTE COMPACTO */}
      <View style={styles.dateSection}>
        <Text style={styles.label}>Data de Vencimento *</Text>
        <TouchableOpacity
          style={styles.daySelector}
          onPress={() => setShowDueDayPicker(true)}
        >
          <Text style={styles.daySelectorLabel}>Dia do Vencimento</Text>
          <View style={styles.daySelectorValue}>
            <Text style={styles.daySelectorValueText}>Dia {dueDay}</Text>
            <Text style={styles.daySelectorArrow}>▼</Text>
          </View>
        </TouchableOpacity>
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

      {/* Modal de Seleção de Dia de Fechamento */}
      <Modal
        visible={showClosingDayPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowClosingDayPicker(false)}
      >
        <View style={styles.pickerOverlay}>
          <View style={styles.pickerContainer}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>
                {closingType === 'fixed' ? 'Dia do Fechamento' : 'Dias antes do fim do mês'}
              </Text>
              <TouchableOpacity onPress={() => setShowClosingDayPicker(false)}>
                <Text style={styles.pickerClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerScroll}>
              {closingType === 'fixed' ? (
                DAYS.map(day => (
                  <TouchableOpacity
                    key={day}
                    style={[
                      styles.pickerItem,
                      closingDay === day && styles.pickerItemActive,
                    ]}
                    onPress={() => {
                      setClosingDay(day);
                      setShowClosingDayPicker(false);
                    }}
                  >
                    <Text style={[
                      styles.pickerItemText,
                      closingDay === day && styles.pickerItemTextActive,
                    ]}>Dia {day}</Text>
                  </TouchableOpacity>
                ))
              ) : (
                Array.from({ length: 31 }, (_, i) => i).map(days => (
                  <TouchableOpacity
                    key={days}
                    style={[
                      styles.pickerItem,
                      daysBeforeEnd === days && styles.pickerItemActive,
                    ]}
                    onPress={() => {
                      setDaysBeforeEnd(days);
                      setShowClosingDayPicker(false);
                    }}
                  >
                    <Text style={[
                      styles.pickerItemText,
                      daysBeforeEnd === days && styles.pickerItemTextActive,
                    ]}>
                      {days === 0 ? 'Último dia do mês' : `${days} ${days === 1 ? 'dia' : 'dias'} antes`}
                    </Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modal de Seleção de Dia de Vencimento */}
      <Modal
        visible={showDueDayPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDueDayPicker(false)}
      >
        <View style={styles.pickerOverlay}>
          <View style={styles.pickerContainer}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>Dia do Vencimento</Text>
              <TouchableOpacity onPress={() => setShowDueDayPicker(false)}>
                <Text style={styles.pickerClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerScroll}>
              {DAYS.map(day => (
                <TouchableOpacity
                  key={day}
                  style={[
                    styles.pickerItem,
                    dueDay === day && styles.pickerItemActive,
                  ]}
                  onPress={() => {
                    setDueDay(day);
                    setShowDueDayPicker(false);
                  }}
                >
                  <Text style={[
                    styles.pickerItemText,
                    dueDay === day && styles.pickerItemTextActive,
                  ]}>Dia {day}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  // Novos estilos para seleção de data compacta
  dateSection: {
    marginTop: Spacing.lg,
  },
  closingTypeContainer: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  closingTypeChip: {
    flex: 1,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
    borderColor: Colors.veryLightGray,
    backgroundColor: Colors.background,
    alignItems: 'center',
  },
  closingTypeChipActive: {
    borderColor: '#9C27B0',
    backgroundColor: '#F3E5F5',
  },
  closingTypeChipText: {
    fontSize: FontSizes.sm,
    color: Colors.gray,
    fontWeight: FontWeights.semibold,
  },
  closingTypeChipTextActive: {
    color: '#9C27B0',
  },
  daySelector: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.veryLightGray,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },
  daySelectorLabel: {
    fontSize: FontSizes.xs,
    color: Colors.gray,
    marginBottom: 4,
  },
  daySelectorValue: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  daySelectorValueText: {
    fontSize: FontSizes.md,
    color: Colors.darkGray,
    fontWeight: FontWeights.semibold,
  },
  daySelectorArrow: {
    fontSize: 12,
    color: Colors.gray,
  },
  // Estilos do Modal Picker
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  pickerContainer: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '60%',
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.veryLightGray,
  },
  pickerTitle: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
    color: Colors.darkGray,
  },
  pickerClose: {
    fontSize: 24,
    color: Colors.gray,
  },
  pickerScroll: {
    maxHeight: 400,
  },
  pickerItem: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.veryLightGray,
  },
  pickerItemActive: {
    backgroundColor: '#F3E5F5',
  },
  pickerItemText: {
    fontSize: FontSizes.md,
    color: Colors.darkGray,
  },
  pickerItemTextActive: {
    color: '#9C27B0',
    fontWeight: FontWeights.bold,
  },
});
