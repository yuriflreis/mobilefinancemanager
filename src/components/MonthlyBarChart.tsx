import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { BarChart } from 'react-native-chart-kit';

interface MonthData {
  month: number;
  year: number;
  monthName: string;
  totalIncome: number;
  totalExpense: number;
  balance: number;
}

interface Props {
  data: MonthData[];
}

const SCREEN_WIDTH = Dimensions.get('window').width;

function MonthlyBarChart({ data }: Props) {
  // Se não houver dados, não renderizar
  if (data.length === 0) {
    return null;
  }

  // Preparar dados para o gráfico (arredondar para evitar problemas de precisão)
  const labels = data.map(item => item.monthName);
  const incomeData = data.map(item => Math.round(item.totalIncome * 100) / 100);
  const expenseData = data.map(item => Math.round(item.totalExpense * 100) / 100);

  const chartData = {
    labels,
    datasets: [
      {
        data: incomeData,
        color: (opacity = 1) => `rgba(76, 175, 80, ${opacity})`, // Verde para receitas
      },
      {
        data: expenseData,
        color: (opacity = 1) => `rgba(244, 67, 54, ${opacity})`, // Vermelho para despesas
      },
    ],
  };

  return (
    <View style={styles.container}>
      <Text style={styles.chartTitle}>Evolução Mensal (Últimos 6 Meses)</Text>
      
      <BarChart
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
          color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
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
        }}
        style={styles.chart}
        fromZero
        showValuesOnTopOfBars={false}
        withInnerLines={true}
      />

      {/* Legenda */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendColor, { backgroundColor: '#4CAF50' }]} />
          <Text style={styles.legendText}>Receitas</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendColor, { backgroundColor: '#F44336' }]} />
          <Text style={styles.legendText}>Despesas</Text>
        </View>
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
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 12,
    gap: 24,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendColor: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 6,
  },
  legendText: {
    fontSize: 14,
    color: '#424242',
  },
});

export default React.memo(MonthlyBarChart);
