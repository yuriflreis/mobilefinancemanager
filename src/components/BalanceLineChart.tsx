import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { LineChart } from 'react-native-chart-kit';

interface BalanceData {
  month: number;
  year: number;
  monthName: string;
  balance: number;
}

interface Props {
  data: BalanceData[];
}

const SCREEN_WIDTH = Dimensions.get('window').width;

function BalanceLineChart({ data }: Props) {
  // Se não houver dados, não renderizar
  if (data.length === 0) {
    return null;
  }

  // Preparar dados para o gráfico (arredondar valores)
  const labels = data.map(item => item.monthName);
  const balances = data.map(item => Math.round(item.balance * 100) / 100);

  // Determinar cor da linha baseado na tendência
  const finalBalance = balances[balances.length - 1];
  const lineColor = finalBalance >= 0 ? '#4CAF50' : '#F44336';

  const chartData = {
    labels,
    datasets: [
      {
        data: balances,
        color: (opacity = 1) => lineColor.replace(')', `, ${opacity})`).replace('#', 'rgba(').replace(/^rgba\(([^,]+)/, 'rgba($1'),
        strokeWidth: 3,
      },
    ],
  };

  // Formatar valor
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.chartTitle}>Evolução do Saldo Acumulado</Text>
      
      <LineChart
        data={chartData}
        width={SCREEN_WIDTH - 64}
        height={220}
        yAxisLabel="R$"
        yAxisSuffix=""
        chartConfig={{
          backgroundColor: '#FFF',
          backgroundGradientFrom: '#FFF',
          backgroundGradientTo: '#FFF',
          decimalPlaces: 0,
          color: (opacity = 1) => lineColor.replace(')', `, ${opacity})`).replace('#', 'rgba(').replace(/^rgba\(([^,]+)/, 'rgba($1'),
          labelColor: (opacity = 1) => `rgba(66, 66, 66, ${opacity})`,
          style: {
            borderRadius: 16,
          },
          propsForLabels: {
            fontSize: 10,
          },
          propsForBackgroundLines: {
            strokeDasharray: '',
            stroke: '#E0E0E0',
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

      {/* Informação do saldo atual */}
      <View style={styles.info}>
        <Text style={styles.infoLabel}>Saldo Acumulado:</Text>
        <Text style={[styles.infoValue, { color: lineColor }]}>
          {formatCurrency(finalBalance)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFF',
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
    color: '#424242',
    marginBottom: 12,
    textAlign: 'center',
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  info: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  infoLabel: {
    fontSize: 14,
    color: '#757575',
    marginRight: 8,
  },
  infoValue: {
    fontSize: 20,
    fontWeight: 'bold',
  },
});

export default React.memo(BalanceLineChart);
