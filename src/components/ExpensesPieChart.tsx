import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { PieChart } from 'react-native-chart-kit';

interface ExpenseData {
  categoryName: string;
  categoryColor: string;
  categoryIcon: string;
  amount: number;
  percentage: number;
}

interface Props {
  data: ExpenseData[];
}

const SCREEN_WIDTH = Dimensions.get('window').width;

function ExpensesPieChart({ data }: Props) {
  // Função para formatar moeda
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  // Preparar dados para o gráfico
  const chartData = data.map((item, index) => ({
    name: item.categoryIcon,
    amount: item.amount,
    color: item.categoryColor,
    legendFontColor: '#424242',
    legendFontSize: 14,
  }));

  // Se não houver dados, não renderizar
  if (data.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.chartTitle}>Distribuição de Gastos</Text>
      
      <PieChart
        data={chartData}
        width={SCREEN_WIDTH - 64}
        height={220}
        chartConfig={{
          color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
        }}
        accessor="amount"
        backgroundColor="transparent"
        paddingLeft="15"
        absolute
        hasLegend={false}
      />

      {/* Legenda personalizada */}
      <View style={styles.legend}>
        {data.map((item, index) => (
          <View key={index} style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: item.categoryColor }]} />
            <View style={styles.legendTextContainer}>
              <Text style={styles.legendText} numberOfLines={1}>
                {item.categoryIcon} {item.categoryName}
              </Text>
              <Text style={styles.legendValue}>
                {formatCurrency(item.amount)} ({item.percentage.toFixed(0)}%)
              </Text>
            </View>
          </View>
        ))}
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
  legend: {
    marginTop: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  legendColor: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 8,
    flexShrink: 0,
  },
  legendTextContainer: {
    flex: 1,
  },
  legendText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#424242',
    marginBottom: 2,
  },
  legendValue: {
    fontSize: 13,
    color: '#757575',
  },
});

export default React.memo(ExpensesPieChart);
