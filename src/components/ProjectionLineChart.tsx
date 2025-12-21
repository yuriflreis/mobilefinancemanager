import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { useTheme } from '../hooks/useTheme';

interface ProjectionData {
  month: number;
  year: number;
  monthName: string;
  revenues: number;
  expenses: number;
  projectedBalance: number;
  isPositive: boolean;
  surplus: number;
}

interface Props {
  data: ProjectionData[];
}

const SCREEN_WIDTH = Dimensions.get('window').width;

function ProjectionLineChart({ data }: Props) {
  const { theme, isDark } = useTheme();

  if (data.length === 0) {
    return null;
  }

  const labels = data.map(item => item.monthName);
  const balances = data.map(
    item => Math.round(item.projectedBalance * 100) / 100,
  );

  // Determinar cor da linha baseado na tendência
  const initialBalance = balances[0];
  const finalBalance = balances[balances.length - 1];
  const isGrowing = finalBalance >= initialBalance;
  const lineColor = isGrowing ? '#4CAF50' : '#F44336';

  const chartData = {
    labels,
    datasets: [
      {
        data: balances,
        color: (opacity = 1) => {
          const r = parseInt(lineColor.slice(1, 3), 16);
          const g = parseInt(lineColor.slice(3, 5), 16);
          const b = parseInt(lineColor.slice(5, 7), 16);
          return `rgba(${r}, ${g}, ${b}, ${opacity})`;
        },
        strokeWidth: 3,
      },
    ],
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  // Cores otimizadas para visualização
  const chartBg = isDark ? '#2A2A2A' : '#FFFFFF';
  const gridColor = isDark ? '#404040' : '#E0E0E0';
  const labelTextColor = isDark ? '#E0E0E0' : '#424242';

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.card }]}>
      <Text style={[styles.chartTitle, { color: theme.colors.text }]}>
        📈 Projeção do Saldo
      </Text>

      <LineChart
        data={chartData}
        width={SCREEN_WIDTH - 64}
        height={220}
        yAxisLabel="R$"
        yAxisSuffix=""
        chartConfig={{
          backgroundColor: chartBg,
          backgroundGradientFrom: chartBg,
          backgroundGradientTo: chartBg,
          decimalPlaces: 0,
          color: (opacity = 1) => {
            const r = parseInt(lineColor.slice(1, 3), 16);
            const g = parseInt(lineColor.slice(3, 5), 16);
            const b = parseInt(lineColor.slice(5, 7), 16);
            return `rgba(${r}, ${g}, ${b}, ${opacity})`;
          },
          labelColor: (opacity = 1) => {
            const r = parseInt(labelTextColor.slice(1, 3), 16);
            const g = parseInt(labelTextColor.slice(3, 5), 16);
            const b = parseInt(labelTextColor.slice(5, 7), 16);
            return `rgba(${r}, ${g}, ${b}, ${opacity})`;
          },
          style: {
            borderRadius: 16,
          },
          propsForLabels: {
            fontSize: 10,
          },
          propsForBackgroundLines: {
            strokeDasharray: '',
            stroke: gridColor,
            strokeWidth: 1,
          },
          propsForDots: {
            r: '5',
            strokeWidth: '2',
            stroke: lineColor,
          },
        }}
        bezier
        style={styles.chart}
        withInnerLines={true}
        withOuterLines={true}
        withVerticalLines={false}
        withHorizontalLines={true}
      />

      {/* Informações de Início e Fim */}
      <View style={styles.infoContainer}>
        <View style={styles.infoBox}>
          <Text
            style={[styles.infoLabel, { color: theme.colors.textSecondary }]}
          >
            Saldo Inicial
          </Text>
          <Text style={[styles.infoValue, { color: theme.colors.text }]}>
            {formatCurrency(initialBalance)}
          </Text>
        </View>

        <View style={styles.arrow}>
          <Text style={styles.arrowIcon}>{isGrowing ? '📈' : '📉'}</Text>
        </View>

        <View style={styles.infoBox}>
          <Text
            style={[styles.infoLabel, { color: theme.colors.textSecondary }]}
          >
            Saldo Final
          </Text>
          <Text style={[styles.infoValue, { color: lineColor }]}>
            {formatCurrency(finalBalance)}
          </Text>
        </View>
      </View>

      {/* Variação */}
      <View
        style={[
          styles.variationBox,
          { backgroundColor: theme.colors.background },
        ]}
      >
        <Text
          style={[styles.variationLabel, { color: theme.colors.textSecondary }]}
        >
          Variação no período:
        </Text>
        <Text style={[styles.variationValue, { color: lineColor }]}>
          {isGrowing ? '+' : ''}
          {formatCurrency(finalBalance - initialBalance)} (
          {isGrowing ? '+' : ''}
          {(((finalBalance - initialBalance) / initialBalance) * 100).toFixed(
            1,
          )}
          %)
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  infoContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  infoBox: {
    flex: 1,
    alignItems: 'center',
  },
  arrow: {
    width: 40,
    alignItems: 'center',
  },
  arrowIcon: {
    fontSize: 24,
  },
  infoLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  variationBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  variationLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  variationValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default React.memo(ProjectionLineChart);
