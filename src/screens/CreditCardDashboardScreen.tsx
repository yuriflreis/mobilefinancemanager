// src/screens/CreditCardDashboardScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { PieChart, BarChart } from 'react-native-chart-kit';
import { Q } from '@nozbe/watermelondb';
import { DatabaseService } from '../database';
import type CreditCard from '../database/models/CreditCard';
import type Transaction from '../database/models/Transaction';
import type CreditCardBill from '../database/models/CreditCardBill';
import {
  Colors,
  Spacing,
  BorderRadius,
  FontSizes,
  FontWeights,
} from '../constants/themes';
import { useTheme } from '../hooks/useTheme';

const { width } = Dimensions.get('window');

interface CategoryPieData {
  name: string;
  amount: number;
  color: string;
  legendFontColor: string;
  legendFontSize: number;
}

interface MonthlyBarData {
  labels: string[];
  datasets: [
    {
      data: number[];
    }
  ];
}

interface DashboardStats {
  monthlyAverage: number;
  highestExpense: {
    amount: number;
    description: string;
    date: string;
  } | null;
  mostFrequentCategory: {
    name: string;
    icon: string;
    count: number;
  } | null;
  currentVsPrevious: {
    current: number;
    previous: number;
    percentageChange: number;
    isIncrease: boolean;
  };
  totalSpentYear: number;
  averageTransactionValue: number;
  categoryPieData: CategoryPieData[];
  monthlyBarData: MonthlyBarData;
}

export default function CreditCardDashboardScreen({ route, navigation }: any) {
  const { creditCardId } = route.params;
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [creditCard, setCreditCard] = useState<CreditCard | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [bills, setBills] = useState<CreditCardBill[]>([]);
  const [currentMonthTransactions, setCurrentMonthTransactions] = useState<Transaction[]>([]);

  useEffect(() => {
    loadData();
  }, [creditCardId]);

  const loadData = async () => {
    try {
      setLoading(true);

      // Carregar cartão
      const card = await DatabaseService.database
        .get<CreditCard>('credit_cards')
        .find(creditCardId);
      setCreditCard(card);

      // Carregar todas as transações do cartão (últimos 12 meses)
      const allTransactions = await DatabaseService.database
        .get<Transaction>('transactions')
        .query(
          Q.where('credit_card_id', creditCardId)
        )
        .fetch();

      // Filtrar últimos 12 meses
      const twelveMonthsAgo = new Date();
      twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

      const recentTransactions = allTransactions.filter(
        t => new Date(t.transactionDate) >= twelveMonthsAgo,
      );

      setTransactions(recentTransactions);

      // Filtrar transações do mês atual
      const now = new Date();
      const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const currentMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      
      const currentMonthTxs = recentTransactions.filter(t => {
        const txDate = new Date(t.transactionDate);
        return txDate >= currentMonthStart && txDate <= currentMonthEnd;
      });
      setCurrentMonthTransactions(currentMonthTxs);

      // Carregar faturas
      const cardBills = await DatabaseService.getCreditCardBills(creditCardId);
      setBills(cardBills);

      // Calcular estatísticas
      const dashboardStats = await calculateStats(recentTransactions, cardBills, currentMonthTxs);
      setStats(dashboardStats);

      console.log('📊 Dashboard carregado:', {
        transactions: recentTransactions.length,
        bills: cardBills.length,
      });
    } catch (error) {
      console.error('❌ Erro ao carregar dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = async (
    txs: Transaction[],
    cardBills: CreditCardBill[],
    currentMonthTxs: Transaction[],
  ): Promise<DashboardStats> => {
    // Média mensal (últimos 6 meses)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const lastSixMonths = txs.filter(
      t => new Date(t.transactionDate) >= sixMonthsAgo,
    );
    const monthlyAverage = Math.round(
      (lastSixMonths.reduce((sum, t) => sum + t.amount, 0) / 6) * 100
    ) / 100; // ✅ Arredondar

    // Maior gasto
    const highestExpense = txs.reduce<DashboardStats['highestExpense']>(
      (max, t) => {
        if (!max || t.amount > max.amount) {
          return {
            amount: Math.round(t.amount * 100) / 100, // ✅ Arredondar
            description: t.description,
            date: new Date(t.transactionDate).toLocaleDateString('pt-BR'),
          };
        }
        return max;
      },
      null,
    );

    // Categoria mais frequente
    const categoryCount = new Map<string, { name: string; icon: string; count: number }>();
    
    for (const t of txs) {
      if (t.categoryId) {
        try {
          const category = await DatabaseService.database
            .get('categories')
            .find(t.categoryId);
          
          const key = t.categoryId;
          const existing = categoryCount.get(key);
          
          if (existing) {
            existing.count++;
          } else {
            categoryCount.set(key, {
              name: category.name,
              icon: category.icon,
              count: 1,
            });
          }
        } catch (error) {
          // Categoria não encontrada
        }
      }
    }

    let mostFrequentCategory: DashboardStats['mostFrequentCategory'] = null;
    let maxCount = 0;
    
    categoryCount.forEach(value => {
      if (value.count > maxCount) {
        maxCount = value.count;
        mostFrequentCategory = value;
      }
    });

    // Comparativo: fatura atual (aberta) vs fatura anterior
    // Para cartões de crédito, o correto é comparar por FATURA, não por data de transação
    const now = new Date();
    const currentMonth = now.getMonth() + 1; // 1-12
    const currentYear = now.getFullYear();
    const currentReferenceMonth = currentYear * 100 + currentMonth;

    // Buscar fatura atual (aberta)
    const currentBill = cardBills.find(
      bill => bill.referenceMonth === currentReferenceMonth && bill.status === 1
    );

    // Buscar fatura anterior (qualquer status, exceto a atual)
    const sortedBills = [...cardBills]
      .filter(bill => bill.referenceMonth < currentReferenceMonth)
      .sort((a, b) => b.referenceMonth - a.referenceMonth);
    const previousBill = sortedBills.length > 0 ? sortedBills[0] : null;

    const current = Math.round((currentBill?.totalAmount || 0) * 100) / 100; // ✅ Arredondar
    const previous = Math.round((previousBill?.totalAmount || 0) * 100) / 100; // ✅ Arredondar

    const percentageChange =
      previous > 0 ? Math.round(((current - previous) / previous) * 100 * 100) / 100 : 0; // ✅ Arredondar
    const isIncrease = current > previous;

    // Total gasto no ano
    const yearStart = new Date(currentYear, 0, 1);
    const totalSpentYear = Math.round(
      txs
        .filter(t => new Date(t.transactionDate) >= yearStart)
        .reduce((sum, t) => sum + t.amount, 0) * 100
    ) / 100; // ✅ Arredondar

    // Valor médio por transação
    const averageTransactionValue = txs.length > 0
      ? Math.round((txs.reduce((sum, t) => sum + t.amount, 0) / txs.length) * 100) / 100 // ✅ Arredondar
      : 0;

    // Dados do gráfico de pizza (categorias do mês atual)
    const categoryPieData = await calculateCategoryPieData(currentMonthTxs);

    // Dados do gráfico de barras (evolução mensal últimos 6 meses)
    const monthlyBarData = calculateMonthlyBarData(txs);

    return {
      monthlyAverage,
      highestExpense,
      mostFrequentCategory,
      currentVsPrevious: {
        current,
        previous,
        percentageChange,
        isIncrease,
      },
      totalSpentYear,
      averageTransactionValue,
      categoryPieData,
      monthlyBarData,
    };
  };

  const calculateCategoryPieData = async (
    txs: Transaction[],
  ): Promise<CategoryPieData[]> => {
    // Paleta de cores para o gráfico
    const colors = [
      '#FF6384', // Rosa
      '#36A2EB', // Azul
      '#FFCE56', // Amarelo
      '#4BC0C0', // Verde-água
      '#9966FF', // Roxo
      '#FF9F40', // Laranja
      '#FF6384', // Rosa (repetir se necessário)
      '#C9CBCF', // Cinza
    ];

    // Agrupar por categoria
    const categoryTotals = new Map<string, { name: string; icon: string; amount: number }>();
    
    for (const t of txs) {
      if (t.categoryId) {
        try {
          const category = await DatabaseService.database
            .get('categories')
            .find(t.categoryId);
          
          const key = t.categoryId;
          const existing = categoryTotals.get(key);
          
          if (existing) {
            existing.amount += t.amount;
          } else {
            categoryTotals.set(key, {
              name: category.name,
              icon: category.icon,
              amount: t.amount,
            });
          }
        } catch (error) {
          // Categoria não encontrada
        }
      } else {
        // Transações sem categoria
        const key = 'sem_categoria';
        const existing = categoryTotals.get(key);
        
        if (existing) {
          existing.amount += t.amount;
        } else {
          categoryTotals.set(key, {
            name: 'Sem Categoria',
            icon: '❓',
            amount: t.amount,
          });
        }
      }
    }

    // Converter para array e ordenar por valor (maior primeiro)
    const sortedCategories = Array.from(categoryTotals.values())
      .sort((a, b) => b.amount - a.amount)
      .map(cat => ({
        ...cat,
        amount: Math.round(cat.amount * 100) / 100, // ✅ Arredondar valores
      }));

    // Limitar a 8 categorias (agrupar o resto em "Outros")
    let pieData: CategoryPieData[] = [];
    let othersAmount = 0;

    sortedCategories.forEach((cat, index) => {
      if (index < 7) {
        pieData.push({
          name: `${cat.icon} ${cat.name}`,
          amount: cat.amount,
          color: colors[index % colors.length],
          legendFontColor: '#333',
          legendFontSize: 13,
        });
      } else {
        othersAmount += cat.amount;
      }
    });

    // Adicionar "Outros" se necessário
    if (othersAmount > 0) {
      pieData.push({
        name: '📦 Outros',
        amount: Math.round(othersAmount * 100) / 100, // ✅ Arredondar
        color: '#C9CBCF',
        legendFontColor: '#333',
        legendFontSize: 13,
      });
    }

    return pieData;
  };

  const calculateMonthlyBarData = (txs: Transaction[]): MonthlyBarData => {
    const now = new Date();
    const monthlyTotals: { [key: string]: number } = {};
    const labels: string[] = [];
    const data: number[] = [];

    // Gerar últimos 6 meses
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const monthLabel = date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
      
      labels.push(monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1));
      monthlyTotals[monthKey] = 0;
    }

    // Somar transações por mês
    txs.forEach(t => {
      const txDate = new Date(t.transactionDate);
      const monthKey = `${txDate.getFullYear()}-${String(txDate.getMonth() + 1).padStart(2, '0')}`;
      
      if (monthlyTotals.hasOwnProperty(monthKey)) {
        monthlyTotals[monthKey] += t.amount;
      }
    });

    // Converter para array de dados (arredondados)
    Object.keys(monthlyTotals).forEach(key => {
      data.push(Math.round(monthlyTotals[key] * 100) / 100); // ✅ Arredondar valores
    });

    return {
      labels,
      datasets: [{ data: data.length > 0 ? data : [0] }],
    };
  };

  const formatMoney = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  if (loading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>Carregando dashboard...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]} contentContainerStyle={styles.content}>
      {/* Header do Cartão */}
      {creditCard && (
        <View
          style={[styles.cardHeader, { backgroundColor: creditCard.color }]}
        >
          <Text style={styles.cardName}>{creditCard.displayName}</Text>
          <Text style={styles.cardLimit}>
            Limite: {creditCard.formattedLimit}
          </Text>
        </View>
      )}

      {/* Gráfico de Pizza - Gastos por Categoria */}
      {stats && stats.categoryPieData.length > 0 && (
        <View style={[styles.chartCard, { backgroundColor: theme.colors.card }]}>
          <Text style={[styles.chartTitle, { color: theme.colors.text }]}>🍕 Gastos por Categoria - Mês Atual</Text>
          <Text style={[styles.chartSubtitle, { color: theme.colors.textSecondary }]}>
            {currentMonthTransactions.length} {currentMonthTransactions.length === 1 ? 'transação' : 'transações'} • Total: {formatMoney(Math.round(currentMonthTransactions.reduce((sum, t) => sum + t.amount, 0) * 100) / 100)}
          </Text>
          <PieChart
            data={stats.categoryPieData}
            width={width - 40}
            height={220}
            chartConfig={{
              color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
              labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
            }}
            accessor="amount"
            backgroundColor="transparent"
            paddingLeft="15"
            absolute
          />
        </View>
      )}

      {/* Mensagem quando não há dados */}
      {stats && stats.categoryPieData.length === 0 && (
        <View style={[styles.emptyChartCard, { backgroundColor: theme.colors.card }]}>
          <Text style={styles.emptyChartEmoji}>📊</Text>
          <Text style={[styles.emptyChartText, { color: theme.colors.text }]}>Nenhuma transação no mês atual</Text>
          <Text style={[styles.emptyChartSubtext, { color: theme.colors.textSecondary }]}>Comece a lançar gastos para ver o gráfico</Text>
        </View>
      )}

      {/* Gráfico de Barras - Evolução Mensal */}
      {stats && stats.monthlyBarData.datasets[0].data.some(v => v > 0) && (
        <View style={[styles.chartCard, { backgroundColor: theme.colors.card }]}>
          <Text style={[styles.chartTitle, { color: theme.colors.text }]}>📊 Evolução Mensal - Últimos 6 Meses</Text>
          <Text style={[styles.chartSubtitle, { color: theme.colors.textSecondary }]}>
            Acompanhe a evolução dos seus gastos
          </Text>
          <BarChart
            data={stats.monthlyBarData}
            width={width - 64}
            height={220}
            chartConfig={{
              backgroundColor: '#FFF',
              backgroundGradientFrom: '#FFF',
              backgroundGradientTo: '#FFF',
              decimalPlaces: 0,
              color: (opacity = 1) => `rgba(156, 39, 176, ${opacity})`,
              labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
              style: {
                borderRadius: 16,
              },
              propsForBackgroundLines: {
                strokeDasharray: '',
                stroke: '#E0E0E0',
                strokeWidth: 1,
              },
            }}
            style={{
              marginVertical: 8,
              borderRadius: 16,
            }}
            showValuesOnTopOfBars
            fromZero
            yAxisLabel="R$"
            yAxisSuffix=""
          />
        </View>
      )}

      {/* Estatísticas Principais */}
      {stats && (
        <>
          {/* Grid de Cards */}
          <View style={styles.statsGrid}>
            {/* Média Mensal */}
            <View style={[styles.statCard, styles.statCardPrimary]}>
              <Text style={styles.statEmoji}>📊</Text>
              <Text style={styles.statLabel}>Média Mensal</Text>
              <Text style={styles.statValue}>{formatMoney(stats.monthlyAverage)}</Text>
              <Text style={styles.statSubtext}>últimos 6 meses</Text>
            </View>

            {/* Total no Ano */}
            <View style={[styles.statCard, styles.statCardSecondary]}>
              <Text style={styles.statEmoji}>💰</Text>
              <Text style={styles.statLabel}>Total em {new Date().getFullYear()}</Text>
              <Text style={styles.statValue}>
                {formatMoney(stats.totalSpentYear)}
              </Text>
              <Text style={styles.statSubtext}>{transactions.filter(t => new Date(t.transactionDate).getFullYear() === new Date().getFullYear()).length} transações</Text>
            </View>
          </View>

          {/* Maior Gasto */}
          {stats.highestExpense && (
            <View style={[styles.infoCard, { backgroundColor: theme.colors.card }]}>
              <Text style={[styles.infoCardTitle, { color: theme.colors.text }]}>🏆 Maior Gasto</Text>
              <Text style={styles.infoCardValue}>
                {formatMoney(stats.highestExpense.amount)}
              </Text>
              <Text style={[styles.infoCardDescription, { color: theme.colors.text }]}>
                {stats.highestExpense.description}
              </Text>
              <Text style={[styles.infoCardDate, { color: theme.colors.textSecondary }]}>
                {stats.highestExpense.date}
              </Text>
            </View>
          )}

          {/* Categoria Mais Frequente */}
          {stats.mostFrequentCategory && (
            <View style={[styles.infoCard, { backgroundColor: theme.colors.card }]}>
              <Text style={[styles.infoCardTitle, { color: theme.colors.text }]}>⭐ Categoria Mais Frequente</Text>
              <Text style={[styles.categoryLabel, { color: theme.colors.text }]}>
                {stats.mostFrequentCategory.icon} {stats.mostFrequentCategory.name}
              </Text>
              <Text style={[styles.categoryCount, { color: theme.colors.textSecondary }]}>
                {stats.mostFrequentCategory.count} transações
              </Text>
            </View>
          )}

          {/* Comparativo: Mês Atual vs Anterior */}
          <View style={[styles.comparisonCard, { backgroundColor: theme.colors.card }]}>
            <Text style={[styles.comparisonTitle, { color: theme.colors.text }]}>📈 Fatura Atual vs Anterior</Text>
            
            <View style={styles.comparisonRow}>
              <View style={styles.comparisonColumn}>
                <Text style={styles.comparisonLabel}>Mês Atual</Text>
                <Text style={[styles.comparisonValue, styles.comparisonCurrent]}>
                  {formatMoney(stats.currentVsPrevious.current)}
                </Text>
              </View>

              <View style={styles.comparisonArrow}>
                <Text style={styles.comparisonArrowText}>
                  {stats.currentVsPrevious.isIncrease ? '↑' : '↓'}
                </Text>
              </View>

              <View style={styles.comparisonColumn}>
                <Text style={styles.comparisonLabel}>Mês Anterior</Text>
                <Text style={[styles.comparisonValue, styles.comparisonPrevious]}>
                  {formatMoney(stats.currentVsPrevious.previous)}
                </Text>
              </View>
            </View>

            <View style={styles.comparisonChange}>
              <Text
                style={[
                  styles.comparisonChangeText,
                  stats.currentVsPrevious.isIncrease
                    ? styles.comparisonIncrease
                    : styles.comparisonDecrease,
                ]}
              >
                {stats.currentVsPrevious.isIncrease ? '+' : ''}
                {stats.currentVsPrevious.percentageChange.toFixed(1)}%
              </Text>
            </View>
          </View>

          {/* Ticket Médio */}
          <View style={[styles.infoCard, { backgroundColor: theme.colors.card }]}>
            <Text style={[styles.infoCardTitle, { color: theme.colors.text }]}>🎯 Valor Médio por Transação</Text>
            <Text style={styles.infoCardValue}>
              {formatMoney(stats.averageTransactionValue)}
            </Text>
            <Text style={[styles.infoCardSubtext, { color: theme.colors.textSecondary }]}>
              baseado em {transactions.length} transações
            </Text>
          </View>
        </>
      )}

      {/* Resumo de Transações */}
      <View style={[styles.summaryCard, { backgroundColor: theme.colors.card }]}>
        <Text style={[styles.summaryTitle, { color: theme.colors.text }]}>📋 Resumo de Transações</Text>
        <View style={styles.summaryRow}>
          <Text style={[styles.summaryLabel, { color: theme.colors.text }]}>Total de transações:</Text>
          <Text style={styles.summaryValue}>{transactions.length}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={[styles.summaryLabel, { color: theme.colors.text }]}>Faturas geradas:</Text>
          <Text style={styles.summaryValue}>{bills.length}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: 40,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: FontSizes.md,
  },
  cardHeader: {
    padding: Spacing.xl,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    marginBottom: Spacing.lg,
  },
  cardName: {
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.bold,
    color: '#FFF',
    marginBottom: Spacing.xs,
  },
  cardLimit: {
    fontSize: FontSizes.md,
    color: '#FFF',
    opacity: 0.9,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  statCard: {
    flex: 1,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statCardPrimary: {
    backgroundColor: '#E3F2FD',
    borderWidth: 2,
    borderColor: '#2196F3',
  },
  statCardSecondary: {
    backgroundColor: '#F3E5F5',
    borderWidth: 2,
    borderColor: '#9C27B0',
  },
  statEmoji: {
    fontSize: 32,
    marginBottom: Spacing.sm,
  },
  statLabel: {
    fontSize: FontSizes.sm,
    color: Colors.darkGray,
    fontWeight: FontWeights.semibold,
    marginBottom: Spacing.xs,
    textAlign: 'center',
  },
  statValue: {
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.bold,
    color: Colors.black,
    marginBottom: Spacing.xs,
  },
  statSubtext: {
    fontSize: FontSizes.xs,
    color: Colors.gray,
  },
  infoCard: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoCardTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
    marginBottom: Spacing.md,
  },
  infoCardValue: {
    fontSize: FontSizes.xxl,
    fontWeight: FontWeights.bold,
    color: '#9C27B0',
    marginBottom: Spacing.xs,
  },
  infoCardDescription: {
    fontSize: FontSizes.md,
    marginBottom: Spacing.xs,
  },
  infoCardDate: {
    fontSize: FontSizes.sm,
  },
  infoCardSubtext: {
    fontSize: FontSizes.sm,
    marginTop: Spacing.xs,
  },
  categoryLabel: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
    marginBottom: Spacing.xs,
  },
  categoryCount: {
    fontSize: FontSizes.md,
  },
  comparisonCard: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  comparisonTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
    marginBottom: Spacing.lg,
    textAlign: 'center',
  },
  comparisonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  comparisonColumn: {
    flex: 1,
    alignItems: 'center',
  },
  comparisonLabel: {
    fontSize: FontSizes.sm,
    color: Colors.gray,
    marginBottom: Spacing.xs,
  },
  comparisonValue: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
  },
  comparisonCurrent: {
    color: '#2196F3',
  },
  comparisonPrevious: {
    color: Colors.darkGray,
  },
  comparisonArrow: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  comparisonArrowText: {
    fontSize: 24,
    fontWeight: FontWeights.bold,
  },
  comparisonChange: {
    alignItems: 'center',
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.veryLightGray,
  },
  comparisonChangeText: {
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.bold,
  },
  comparisonIncrease: {
    color: '#F44336',
  },
  comparisonDecrease: {
    color: '#4CAF50',
  },
  summaryCard: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
    marginBottom: Spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  summaryLabel: {
    fontSize: FontSizes.md,
  },
  summaryValue: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
    color: '#9C27B0',
  },
  chartCard: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  chartTitle: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
    marginBottom: Spacing.xs,
    textAlign: 'center',
  },
  chartSubtitle: {
    fontSize: FontSizes.sm,
    marginBottom: Spacing.lg,
    textAlign: 'center',
  },
  emptyChartCard: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    padding: Spacing.xxl,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  emptyChartEmoji: {
    fontSize: 48,
    marginBottom: Spacing.md,
  },
  emptyChartText: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
    marginBottom: Spacing.xs,
  },
  emptyChartSubtext: {
    fontSize: FontSizes.sm,
    textAlign: 'center',
  },
});
