// src/components/InvestmentModal.tsx
import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  Switch,
  ScrollView,
} from 'react-native';
import { DatabaseService } from '../database';
import type { Investment } from '../database/models/Investment';
import {
  Spacing,
  BorderRadius,
  FontSizes,
  FontWeights,
} from '../constants/themes';
import { ToastService } from '../services/ToastService';
import { useTheme } from '../hooks/useTheme';
import BaseModal from './common/BaseModal';
import MoneyInput from './common/MoneyInput';
import FormInput from './common/FormInput';
import FormButtons from './common/FormButtons';

interface InvestmentModalProps {
  visible: boolean;
  userId: string;
  investment?: Investment | null;
  onClose: () => void;
  onSuccess: () => void;
}

const COLORS = [
  '#4CAF50',
  '#2196F3',
  '#9C27B0',
  '#FF9800',
  '#E91E63',
  '#00BCD4',
  '#795548',
  '#607D8B',
];

const ICONS = [
  '💰',
  '🎯',
  '🏠',
  '🚗',
  '✈️',
  '💻',
  '📱',
  '🎓',
  '💍',
  '🏦',
  '📈',
  '🐷',
];

export default function InvestmentModal({
  visible,
  userId,
  investment,
  onClose,
  onSuccess,
}: InvestmentModalProps) {
  const { theme } = useTheme();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [targetAmount, setTargetAmount] = useState<number>(0);
  const [monthlyTarget, setMonthlyTarget] = useState<number>(0);
  const [interestRate, setInterestRate] = useState('');
  const [isIndefinite, setIsIndefinite] = useState(false);
  const [durationMonths, setDurationMonths] = useState('12');
  const [selectedColor, setSelectedColor] = useState(COLORS[0]);
  const [selectedIcon, setSelectedIcon] = useState(ICONS[0]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible) {
      if (investment) {
        setName(investment.name);
        setDescription(investment.description || '');
        setTargetAmount(investment.targetAmount || 0);
        setMonthlyTarget(investment.monthlyTarget || 0);
        setInterestRate(
          investment.interestRate ? String(investment.interestRate) : '',
        );
        setIsIndefinite(investment.isIndefinite);
        setSelectedColor(investment.color);
        setSelectedIcon(investment.icon);

        if (investment.targetDate && !investment.isIndefinite) {
          const now = Date.now();
          const remaining = investment.targetDate - now;
          const months = Math.max(
            1,
            Math.ceil(remaining / (1000 * 60 * 60 * 24 * 30)),
          );
          setDurationMonths(String(months));
        } else {
          setDurationMonths('12');
        }
      } else {
        resetForm();
      }
    }
  }, [visible, investment]);

  const resetForm = useCallback(() => {
    setName('');
    setDescription('');
    setTargetAmount(0);
    setMonthlyTarget(0);
    setInterestRate('');
    setIsIndefinite(false);
    setDurationMonths('12');
    setSelectedColor(COLORS[0]);
    setSelectedIcon(ICONS[0]);
  }, []);

  const validateForm = useCallback(() => {
    if (!name.trim()) {
      Alert.alert('Erro', 'Informe o nome do investimento');
      return false;
    }

    if (targetAmount > 0 && monthlyTarget > 0 && monthlyTarget > targetAmount) {
      Alert.alert('Erro', 'Aporte mensal não pode ser maior que o valor alvo');
      return false;
    }

    const rate = parseFloat(interestRate.replace(',', '.'));
    if (interestRate && (isNaN(rate) || rate < 0)) {
      Alert.alert('Erro', 'Taxa de juros inválida');
      return false;
    }

    if (!isIndefinite) {
      const months = parseInt(durationMonths);
      if (!months || months < 1) {
        Alert.alert('Erro', 'Duração deve ser pelo menos 1 mês');
        return false;
      }
    }

    return true;
  }, [
    name,
    targetAmount,
    monthlyTarget,
    interestRate,
    isIndefinite,
    durationMonths,
  ]);

  const handleSave = useCallback(async () => {
    if (!validateForm()) return;

    try {
      setLoading(true);

      const rate = interestRate
        ? parseFloat(interestRate.replace(',', '.'))
        : undefined;
      let targetDate: Date | undefined;

      if (!isIndefinite) {
        const months = parseInt(durationMonths);
        targetDate = new Date();
        targetDate.setMonth(targetDate.getMonth() + months);
      }

      if (investment) {
        await DatabaseService.updateInvestment(investment.id, {
          name: name.trim(),
          description: description.trim() || undefined,
          targetAmount: targetAmount > 0 ? targetAmount : null,
          monthlyTarget: monthlyTarget > 0 ? monthlyTarget : null,
          interestRate: rate !== undefined && rate > 0 ? rate : null,
          targetDate: targetDate || null,
          isIndefinite,
          color: selectedColor,
          icon: selectedIcon,
        });
        ToastService.success('Investimento atualizado!');
      } else {
        await DatabaseService.createInvestment({
          userId,
          name: name.trim(),
          description: description.trim() || undefined,
          targetAmount: targetAmount > 0 ? targetAmount : undefined,
          monthlyTarget: monthlyTarget > 0 ? monthlyTarget : undefined,
          interestRate: rate !== undefined && rate > 0 ? rate : undefined,
          targetDate,
          isIndefinite,
          color: selectedColor,
          icon: selectedIcon,
        });
        ToastService.success('Investimento criado!');
      }

      resetForm();
      onSuccess();
      onClose();
    } catch (error) {
      console.error('❌ Erro ao salvar investimento:', error);
      Alert.alert(
        'Erro',
        error instanceof Error ? error.message : 'Não foi possível salvar',
      );
    } finally {
      setLoading(false);
    }
  }, [
    investment,
    userId,
    name,
    description,
    targetAmount,
    monthlyTarget,
    interestRate,
    isIndefinite,
    durationMonths,
    selectedColor,
    selectedIcon,
    validateForm,
    onSuccess,
    onClose,
    resetForm,
  ]);

  const handleCancel = useCallback(() => {
    resetForm();
    onClose();
  }, [onClose, resetForm]);

  const incrementDuration = useCallback(() => {
    setDurationMonths(String(parseInt(durationMonths || '0') + 1));
  }, [durationMonths]);

  const decrementDuration = useCallback(() => {
    setDurationMonths(String(Math.max(1, parseInt(durationMonths || '1') - 1)));
  }, [durationMonths]);

  const getPreviewText = () => {
    if (!name.trim()) return '';

    let text = `${selectedIcon} ${name.trim()}`;

    if (targetAmount > 0) {
      text += ` • Meta: R$ ${targetAmount.toFixed(2)}`;
    }

    if (monthlyTarget > 0) {
      text += ` • Aporte: R$ ${monthlyTarget.toFixed(2)}/mês`;
    }

    if (!isIndefinite && durationMonths) {
      const months = parseInt(durationMonths);
      text += ` • ${months} ${months === 1 ? 'mês' : 'meses'}`;
    } else if (isIndefinite) {
      text += ' • Sem prazo definido';
    }

    return text;
  };

  const styles = createStyles(theme);

  return (
    <BaseModal
      visible={visible}
      title={investment ? '📊 Editar Investimento' : '📊 Novo Investimento'}
      subtitle={
        investment
          ? 'Atualize os dados do investimento'
          : 'Crie uma meta de poupança ou investimento'
      }
      onClose={onClose}
    >
      <ScrollView showsVerticalScrollIndicator={false}>
        <FormInput
          label="Nome do Investimento"
          placeholder="Ex: Reserva de Emergência, Viagem, Carro Novo"
          value={name}
          onChangeText={setName}
        />

        <MoneyInput
          label="Valor Alvo (opcional)"
          value={targetAmount}
          onChangeText={setTargetAmount}
          placeholder="Deixe em branco se não tiver meta definida"
        />

        <MoneyInput
          label="Aporte Mensal Desejado (opcional)"
          value={monthlyTarget}
          onChangeText={setMonthlyTarget}
          placeholder="Quanto pretende guardar por mês"
        />

        <FormInput
          label="Taxa de Juros Mensal % (opcional)"
          placeholder="Ex: 0.5 para 0,5% ao mês"
          value={interestRate}
          onChangeText={setInterestRate}
          keyboardType="decimal-pad"
        />

        <View style={styles.switchContainer}>
          <View style={styles.switchInfo}>
            <Text style={styles.switchLabel}>Prazo Indefinido</Text>
            <Text style={styles.switchSubtext}>
              Ative se não tiver uma data alvo específica
            </Text>
          </View>
          <Switch
            value={isIndefinite}
            onValueChange={setIsIndefinite}
            trackColor={{
              false: theme.colors.border,
              true: theme.colors.primary,
            }}
            thumbColor={isIndefinite ? '#fff' : '#f4f3f4'}
          />
        </View>

        {!isIndefinite && (
          <>
            <Text style={styles.label}>Prazo (meses)</Text>
            <View style={styles.durationContainer}>
              <TouchableOpacity
                style={[
                  styles.durationButton,
                  { backgroundColor: theme.colors.primary },
                ]}
                onPress={decrementDuration}
              >
                <Text style={styles.durationButtonText}>-</Text>
              </TouchableOpacity>
              <TextInput
                style={[
                  styles.durationInput,
                  {
                    backgroundColor: theme.colors.card,
                    color: theme.colors.text,
                    borderColor: theme.colors.border,
                  },
                ]}
                keyboardType="number-pad"
                value={durationMonths}
                onChangeText={setDurationMonths}
                textAlign="center"
              />
              <TouchableOpacity
                style={[
                  styles.durationButton,
                  { backgroundColor: theme.colors.primary },
                ]}
                onPress={incrementDuration}
              >
                <Text style={styles.durationButtonText}>+</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        <Text style={styles.label}>Ícone</Text>
        <View style={styles.iconGrid}>
          {ICONS.map(icon => (
            <TouchableOpacity
              key={icon}
              style={[
                styles.iconButton,
                { borderColor: theme.colors.border },
                selectedIcon === icon && {
                  borderColor: theme.colors.primary,
                  backgroundColor: theme.colors.primary + '20',
                },
              ]}
              onPress={() => setSelectedIcon(icon)}
            >
              <Text style={styles.iconText}>{icon}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Cor</Text>
        <View style={styles.colorGrid}>
          {COLORS.map(color => (
            <TouchableOpacity
              key={color}
              style={[
                styles.colorButton,
                { backgroundColor: color },
                selectedColor === color && styles.colorButtonSelected,
              ]}
              onPress={() => setSelectedColor(color)}
            >
              {selectedColor === color && (
                <Text style={styles.colorCheck}>✓</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>

        <FormInput
          label="Descrição (opcional)"
          placeholder="Adicione detalhes sobre este investimento"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={3}
        />

        {getPreviewText() && (
          <View
            style={[
              styles.previewBox,
              {
                backgroundColor: selectedColor + '20',
                borderColor: selectedColor,
              },
            ]}
          >
            <Text style={[styles.previewTitle, { color: selectedColor }]}>
              Preview:
            </Text>
            <Text style={[styles.previewText, { color: selectedColor }]}>
              {getPreviewText()}
            </Text>
          </View>
        )}

        <FormButtons
          onCancel={handleCancel}
          onSave={handleSave}
          saveLabel={investment ? 'Salvar Alterações' : 'Criar Investimento'}
          loading={loading}
        />

        <View style={{ height: 20 }} />
      </ScrollView>
    </BaseModal>
  );
}

const createStyles = (theme: any) =>
  StyleSheet.create({
    label: {
      fontSize: FontSizes.sm,
      fontWeight: FontWeights.semibold,
      color: theme.colors.textSecondary,
      marginBottom: Spacing.sm,
      marginTop: Spacing.lg,
    },
    switchContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: Spacing.md,
      marginTop: Spacing.md,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
    },
    switchInfo: {
      flex: 1,
    },
    switchLabel: {
      fontSize: FontSizes.md,
      fontWeight: FontWeights.semibold,
      color: theme.colors.text,
    },
    switchSubtext: {
      fontSize: FontSizes.xs,
      color: theme.colors.textSecondary,
      marginTop: 2,
    },
    durationContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      marginBottom: Spacing.sm,
    },
    durationButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      justifyContent: 'center',
      alignItems: 'center',
    },
    durationButtonText: {
      fontSize: 24,
      color: '#fff',
      fontWeight: FontWeights.semibold,
    },
    durationInput: {
      flex: 1,
      borderWidth: 1,
      borderRadius: BorderRadius.sm,
      padding: Spacing.md,
      fontSize: 24,
      fontWeight: FontWeights.bold,
    },
    iconGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: Spacing.sm,
    },
    iconButton: {
      width: 48,
      height: 48,
      borderRadius: BorderRadius.sm,
      borderWidth: 2,
      justifyContent: 'center',
      alignItems: 'center',
    },
    iconText: {
      fontSize: 24,
    },
    colorGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: Spacing.sm,
    },
    colorButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      justifyContent: 'center',
      alignItems: 'center',
    },
    colorButtonSelected: {
      borderWidth: 3,
      borderColor: '#fff',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.3,
      shadowRadius: 4,
      elevation: 4,
    },
    colorCheck: {
      color: '#fff',
      fontSize: 18,
      fontWeight: FontWeights.bold,
    },
    previewBox: {
      padding: Spacing.md,
      borderRadius: BorderRadius.sm,
      borderWidth: 1,
      marginTop: Spacing.lg,
    },
    previewTitle: {
      fontSize: FontSizes.xs,
      fontWeight: FontWeights.semibold,
      marginBottom: Spacing.xs,
    },
    previewText: {
      fontSize: FontSizes.sm,
      fontWeight: FontWeights.medium,
    },
  });
