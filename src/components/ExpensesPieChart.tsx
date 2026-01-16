import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import { PieChart } from 'react-native-chart-kit';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../hooks/useTheme';
import { DatabaseService } from '../database';

interface ExpenseData {
  categoryName: string;
  categoryColor: string;
  categoryIcon: string;
  amount: number;
  percentage: number;
}

interface Props {
  month?: number;
  year?: number;
  data?: any[];
}

const SCREEN_WIDTH = Dimensions.get('window').width;

function ExpensesPieChart({ month, year, data: externalData }: Props) {
  const { theme } = useTheme();
  const [data, setData] = useState<ExpenseData[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false); // ✅ NOVO: Estado para controlar expansão

  const loadExpenses = async () => {
    if (externalData) {
      const expenseData: ExpenseData[] = externalData.map(item => ({
        categoryName: item.categoryName,
        categoryColor: item.categoryColor?.startsWith('#')
          ? item.categoryColor
          : `#${item.categoryColor || '9E9E9E'}`,
        categoryIcon: item.categoryIcon,
        amount: item.amount,
        percentage: item.percentage,
      }));

      expenseData.sort((a, b) => b.amount - a.amount);
      setData(expenseData);
      setLoading(false);
      return;
    }

    if (!month || !year) {
      setData([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const user = await DatabaseService.getCurrentUser();
      if (!user) {
        setData([]);
        setLoading(false);
        return;
      }

      // ✅ USAR método corrigido getExpensesByCategory
      const expensesByCategory = await DatabaseService.getExpensesByCategory(
        user.id,
        year,
        month,
      );

      if (expensesByCategory.length === 0) {
        setData([]);
        setLoading(false);
        return;
      }

      // ✅ Mapear para formato do PieChart (apenas categorias principais)
      const expenseData: ExpenseData[] = expensesByCategory.map(item => ({
        categoryName: item.categoryName,
        categoryColor: item.categoryColor?.startsWith('#')
          ? item.categoryColor
          : `#${item.categoryColor || '9E9E9E'}`,
        categoryIcon: item.categoryIcon,
        amount: item.amount,
        percentage: item.percentage,
      }));

      expenseData.sort((a, b) => b.amount - a.amount);

      setData(expenseData);
      setLoading(false);
    } catch (error) {
      console.error('❌ Erro ao carregar despesas:', error);
      setData([]);
      setLoading(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      if (!externalData) {
        loadExpenses();
      }
    }, [month, year, externalData]),
  );

  React.useEffect(() => {
    if (externalData) {
      loadExpenses();
    }
  }, [externalData]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  // ✅ NOVO: Processar dados para Top 4 + Outros quando recolhido
  const processedData = useMemo(() => {
    if (expanded || data.length <= 5) {
      return data; // Mostrar todas
    }

    // Recolhido: Top 4 + "Outros"
    const top4 = data.slice(0, 4);
    const others = data.slice(4);

    if (others.length === 0) return top4;

    const othersTotal = others.reduce((sum, item) => sum + item.amount, 0);
    const totalAmount = data.reduce((sum, item) => sum + item.amount, 0);
    const othersPercentage =
      totalAmount > 0 ? (othersTotal / totalAmount) * 100 : 0;

    return [
      ...top4,
      {
        categoryName: 'Outros',
        categoryColor: '#9E9E9E',
        categoryIcon: '📦',
        amount: othersTotal,
        percentage: othersPercentage,
      },
    ];
  }, [data, expanded]);

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.card }]}>
        <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
          Carregando...
        </Text>
      </View>
    );
  }

  if (data.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.card }]}>
        <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
          Nenhuma despesa registrada neste período
        </Text>
      </View>
    );
  }

  const chartData = processedData.map(item => ({
    // ✅ USAR processedData ao invés de data
    name: item.categoryIcon,
    amount: item.amount,
    color: item.categoryColor,
    legendFontColor: theme.colors.text,
    legendFontSize: 14,
  }));

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.card }]}>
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

      <View style={styles.legend}>
        {processedData.map(
          (
            item,
            index, // ✅ USAR processedData
          ) => (
            <View key={index} style={styles.legendItem}>
              <View
                style={[
                  styles.legendColor,
                  { backgroundColor: item.categoryColor },
                ]}
              />
              <View style={styles.legendTextContainer}>
                <View style={styles.legendHeader}>
                  <Text
                    style={[styles.legendText, { color: theme.colors.text }]}
                    numberOfLines={1}
                  >
                    {item.categoryIcon} {item.categoryName}
                  </Text>
                  <Text
                    style={[
                      styles.legendPercentage,
                      { color: theme.colors.textSecondary },
                    ]}
                  >
                    {item.percentage.toFixed(1)}%
                  </Text>
                </View>
                <Text
                  style={[styles.legendValue, { color: theme.colors.error }]}
                >
                  {formatCurrency(item.amount)}
                </Text>
              </View>
            </View>
          ),
        )}

        {/* ✅ NOVO: Botão de toggle se tiver mais de 5 categorias */}
        {data.length > 5 && (
          <TouchableOpacity
            style={[
              styles.toggleButton,
              {
                backgroundColor: theme.colors.primaryLight,
                borderColor: theme.colors.primary,
              },
            ]}
            onPress={() => setExpanded(!expanded)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.toggleButtonText,
                { color: theme.colors.background },
              ]}
            >
              {expanded ? '▲ Ver menos' : '▼ Ver todas as categorias'}
            </Text>
          </TouchableOpacity>
        )}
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
  emptyText: {
    textAlign: 'center',
    fontSize: 14,
    fontStyle: 'italic',
    paddingVertical: 20,
  },
  legend: {
    marginTop: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  legendColor: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginRight: 12,
    marginTop: 2,
    flexShrink: 0,
  },
  legendTextContainer: {
    flex: 1,
  },
  legendHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  legendText: {
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  },
  legendPercentage: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  legendValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  toggleButton: {
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  toggleButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});

export default React.memo(ExpensesPieChart);
