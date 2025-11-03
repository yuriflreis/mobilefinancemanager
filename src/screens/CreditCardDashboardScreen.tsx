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
} from '../constants/theme';

const { width } = Dimensions.get('window');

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
}

export default function CreditCardDashboardScreen({ route, navigation }: any) {
  const { creditCardId } = route.params;
  const [loading, setLoading] = useState(true);
  const [creditCard, setCreditCard] = useState<CreditCard | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [bills, setBills] = useState<CreditCardBill[]>([]);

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

      // Carregar faturas
      const cardBills = await DatabaseService.getCreditCardBills(creditCardId);
      setBills(cardBills);

      // Calcular estatísticas
      const dashboardStats = await calculateStats(recentTransactions, cardBills);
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
  ): Promise<DashboardStats> => {
    // Média mensal (últimos 6 meses)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const lastSixMonths = txs.filter(
      t => new Date(t.transactionDate) >= sixMonthsAgo,
    );
    const monthlyAverage =
      lastSixMonths.reduce((sum, t) => sum + t.amount, 0) / 6;

    // Maior gasto
    const highestExpense = txs.reduce<DashboardStats['highestExpense']>(
      (max, t) => {
        if (!max || t.amount > max.amount) {
          return {
            amount: t.amount,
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

    const current = currentBill?.totalAmount || 0;
    const previous = previousBill?.totalAmount || 0;

    const percentageChange =
      previous > 0 ? ((current - previous) / previous) * 100 : 0;
    const isIncrease = current > previous;

    // Total gasto no ano
    const yearStart = new Date(currentYear, 0, 1);
    const totalSpentYear = txs
      .filter(t => new Date(t.transactionDate) >= yearStart)
      .reduce((sum, t) => sum + t.amount, 0);

    // Valor médio por transação
    const averageTransactionValue =
      txs.length > 0 ? txs.reduce((sum, t) => sum + t.amount, 0) / txs.length : 0;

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
    };
  };

  const formatMoney = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#9C27B0" />
        <Text style={styles.loadingText}>Carregando dashboard...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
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
            <View style={styles.infoCard}>
              <Text style={styles.infoCardTitle}>🏆 Maior Gasto</Text>
              <Text style={styles.infoCardValue}>
                {formatMoney(stats.highestExpense.amount)}
              </Text>
              <Text style={styles.infoCardDescription}>
                {stats.highestExpense.description}
              </Text>
              <Text style={styles.infoCardDate}>
                {stats.highestExpense.date}
              </Text>
            </View>
          )}

          {/* Categoria Mais Frequente */}
          {stats.mostFrequentCategory && (
            <View style={styles.infoCard}>
              <Text style={styles.infoCardTitle}>⭐ Categoria Mais Frequente</Text>
              <Text style={styles.categoryLabel}>
                {stats.mostFrequentCategory.icon} {stats.mostFrequentCategory.name}
              </Text>
              <Text style={styles.categoryCount}>
                {stats.mostFrequentCategory.count} transações
              </Text>
            </View>
          )}

          {/* Comparativo: Mês Atual vs Anterior */}
          <View style={styles.comparisonCard}>
            <Text style={styles.comparisonTitle}>📈 Fatura Atual vs Anterior</Text>
            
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
          <View style={styles.infoCard}>
            <Text style={styles.infoCardTitle}>🎯 Valor Médio por Transação</Text>
            <Text style={styles.infoCardValue}>
              {formatMoney(stats.averageTransactionValue)}
            </Text>
            <Text style={styles.infoCardSubtext}>
              baseado em {transactions.length} transações
            </Text>
          </View>
        </>
      )}

      {/* Resumo de Transações */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>📋 Resumo de Transações</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Total de transações:</Text>
          <Text style={styles.summaryValue}>{transactions.length}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Faturas geradas:</Text>
          <Text style={styles.summaryValue}>{bills.length}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  content: {
    paddingBottom: 40,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    marginTop: 10,
    fontSize: FontSizes.md,
    color: Colors.gray,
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
    backgroundColor: '#FFF',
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
    color: Colors.darkGray,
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
    color: Colors.black,
    marginBottom: Spacing.xs,
  },
  infoCardDate: {
    fontSize: FontSizes.sm,
    color: Colors.gray,
  },
  infoCardSubtext: {
    fontSize: FontSizes.sm,
    color: Colors.gray,
    marginTop: Spacing.xs,
  },
  categoryLabel: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
    color: Colors.black,
    marginBottom: Spacing.xs,
  },
  categoryCount: {
    fontSize: FontSizes.md,
    color: Colors.gray,
  },
  comparisonCard: {
    backgroundColor: '#FFF',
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
    color: Colors.darkGray,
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
    backgroundColor: '#FFF',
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
    color: Colors.darkGray,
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
    color: Colors.darkGray,
  },
  summaryValue: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
    color: '#9C27B0',
  },
});
