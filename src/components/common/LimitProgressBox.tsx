import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Spacing, BorderRadius, FontSizes, FontWeights } from '../../constants/themes';
import { useTheme } from '../../hooks/useTheme';

interface LimitProgressBoxProps {
  available: number;
  total: number;
  currentPurchase?: number;
}

export default function LimitProgressBox({
  available,
  total,
  currentPurchase = 0,
}: LimitProgressBoxProps) {
  const { theme } = useTheme();

  const getUsedAmount = (): number => {
    if (total === 0) return 0;
    const used = total - available;
    return isNaN(used) ? 0 : used;
  };

  const getLimitPercentage = (): number => {
    if (total === 0) return 0;
    const used = getUsedAmount();
    const percentage = (used / total) * 100;
    return isNaN(percentage) ? 0 : Math.min(percentage, 100);
  };

  const exceedsLimit = (): boolean => {
    return currentPurchase > 0 && currentPurchase > available;
  };

  const getProgressColor = (): string => {
    const percentage = getLimitPercentage();
    if (percentage >= 95) return '#F44336';
    if (percentage >= 85) return '#FF9800';
    if (percentage >= 70) return '#FFC107';
    return '#4CAF50';
  };

  const getBoxColors = () => {
    if (exceedsLimit()) {
      return {
        background: theme.isDark ? '#4A1C1C' : '#FFEBEE',
        border: '#F44336',
        text: '#F44336',
      };
    }
    return {
      background: theme.isDark ? '#1B3A2F' : '#E8F5E9',
      border: '#81C784',
      text: '#2E7D32',
    };
  };

  const colors = getBoxColors();
  const percentage = getLimitPercentage();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.label, { color: colors.text }]}>
          {exceedsLimit() ? '🚫 Limite Insuficiente' : '💳 Limite Disponível'}
        </Text>
        <Text
          style={[
            styles.value,
            { color: exceedsLimit() ? '#F44336' : colors.text },
          ]}
        >
          {new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL',
          }).format(available)}
        </Text>
      </View>

      <View style={[styles.progressBar, { backgroundColor: theme.isDark ? '#2C2C2C' : '#C8E6C9' }]}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${percentage}%`,
              backgroundColor: getProgressColor(),
            },
          ]}
        />
      </View>

      <Text style={[styles.subtext, { color: colors.text }]}>
        {new Intl.NumberFormat('pt-BR', {
          style: 'currency',
          currency: 'BRL',
        }).format(getUsedAmount())}{' '}
        usado de{' '}
        {new Intl.NumberFormat('pt-BR', {
          style: 'currency',
          currency: 'BRL',
        }).format(total)}
        {percentage > 0 && ` (${Math.round(percentage)}%)`}
      </Text>

      {exceedsLimit() && (
        <View style={[styles.warningBox, { backgroundColor: theme.isDark ? '#3D1F1F' : '#FFFFFF' }]}>
          <Text style={styles.warningText}>
            ⚠️ Valor acima do limite disponível! A compra será bloqueada.
          </Text>
        </View>
      )}

      {!exceedsLimit() && percentage >= 70 && (
        <View style={[styles.alertBox, { backgroundColor: theme.isDark ? '#3D2E1F' : '#FFF8E1' }]}>
          <Text style={[styles.alertText, { color: percentage >= 85 ? '#E65100' : '#F57C00' }]}>
            {percentage >= 95 && '🔴 Limite crítico! Você atingiu ' + Math.round(percentage) + '% do limite.'}
            {percentage >= 85 && percentage < 95 && '🟠 Atenção! Você atingiu ' + Math.round(percentage) + '% do limite.'}
            {percentage >= 70 && percentage < 85 && '🟡 Você está usando ' + Math.round(percentage) + '% do limite.'}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  label: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  value: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: Spacing.xs,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  subtext: {
    fontSize: FontSizes.xs,
    textAlign: 'center',
  },
  warningBox: {
    marginTop: Spacing.md,
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
  },
  warningText: {
    fontSize: FontSizes.sm,
    color: '#F44336',
    fontWeight: FontWeights.semibold,
    textAlign: 'center',
  },
  alertBox: {
    marginTop: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  alertText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
    textAlign: 'center',
  },
});
