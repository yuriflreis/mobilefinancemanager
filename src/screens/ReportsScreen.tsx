import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { DatabaseService } from '../database';
import { ExportService } from '../services/ExportService';
import type { User } from '../database/models/User';
import type { Transaction } from '../database/models/Transaction';
import type { Category } from '../database/models/Category';
import type { Account } from '../database/models/Account';
import ExpensesPieChart from '../components/ExpensesPieChart';
import MonthlyBarChart from '../components/MonthlyBarChart';
import BalanceLineChart from '../components/BalanceLineChart';
import { useTheme } from '../hooks/useTheme';
import { useSubscription } from '../contexts/SubscriptionContext';

export default function ReportsScreen({ navigation }: any) {
  const { theme } = useTheme();
  const { isPremium } = useSubscription();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  const [monthlyReport, setMonthlyReport] = useState<any>(null);
  const [expensesByCategory, setExpensesByCategory] = useState<any[]>([]);
  const [expensesByPaymentType, setExpensesByPaymentType] = useState<any>(null);
  const [topExpenses, setTopExpenses] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [lastMonthsData, setLastMonthsData] = useState<any[]>([]);
  const [balanceEvolution, setBalanceEvolution] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);

  useEffect(() => {
    loadData();

    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });

    return unsubscribe;
  }, [navigation, selectedMonth, selectedYear]);

  const loadData = async () => {
    try {
      setLoading(true);

      const currentUser = await DatabaseService.getCurrentUser();
      if (!currentUser) return;

      setUser(currentUser);

      // Carregar relatório mensal
      const report = await DatabaseService.getMonthlyReport(
        currentUser.id,
        selectedYear,
        selectedMonth
      );
      setMonthlyReport(report);

      // Carregar despesas por categoria
      const byCategory = await DatabaseService.getExpensesByCategory(
        currentUser.id,
        selectedYear,
        selectedMonth
      );
      setExpensesByCategory(byCategory);

      // Carregar despesas por tipo de pagamento
      const byPaymentType = await DatabaseService.getExpensesByPaymentType(
        currentUser.id,
        selectedYear,
        selectedMonth
      );
      setExpensesByPaymentType(byPaymentType);

      // Carregar top 5 despesas
      const top = await DatabaseService.getTopExpenses(currentUser.id, 5);
      setTopExpenses(top);

      // Carregar categorias
      const cats = await DatabaseService.getUserCategories(currentUser.id);
      setCategories(cats);

      // Carregar transações e contas para exportação
      const firstDay = new Date(selectedYear, selectedMonth - 1, 1);
      const lastDay = new Date(selectedYear, selectedMonth, 0, 23, 59, 59);
      const txns = await DatabaseService.getTransactionsByPeriod(currentUser.id, firstDay, lastDay);
      setTransactions(txns);
      const accs = await DatabaseService.getUserAccounts(currentUser.id);
      setAccounts(accs);

      // Carregar dados dos últimos 6 meses
      const lastMonths = await DatabaseService.getLastMonthsReport(currentUser.id, 6);
      setLastMonthsData(lastMonths);

      // Carregar evolução do saldo
      const balanceEvo = await DatabaseService.getBalanceEvolution(currentUser.id, 6);
      setBalanceEvolution(balanceEvo);

    } catch (error) {
      console.error('❌ Erro ao carregar relatórios:', error);
      Alert.alert('Erro', 'Não foi possível carregar os relatórios');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const getMonthName = (month: number) => {
    const months = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];
    return months[month - 1];
  };

  const changeMonth = (direction: number) => {
    let newMonth = selectedMonth + direction;
    let newYear = selectedYear;

    if (newMonth > 12) {
      newMonth = 1;
      newYear++;
    } else if (newMonth < 1) {
      newMonth = 12;
      newYear--;
    }

    setSelectedMonth(newMonth);
    setSelectedYear(newYear);
    setExpandedCategories(new Set()); // Limpar expansões ao mudar de mês
  };

  const toggleCategory = (categoryId: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId);
    } else {
      newExpanded.add(categoryId);
    }
    setExpandedCategories(newExpanded);
  };

  const handleExportPDF = async () => {
    if (!isPremium) {
      Alert.alert(
        'Funcionalidade Premium',
        'A exportacao de relatorios esta disponivel no plano Premium.',
        [
          { text: 'Agora nao', style: 'cancel' },
          { text: 'Ativar Premium', onPress: () => navigation.navigate('Settings') },
        ],
      );
      return;
    }
    if (!hasData) {
      Alert.alert('Aviso', 'Não há dados para exportar neste mês');
      return;
    }

    try {
      await ExportService.exportToPDF(
        getMonthName(selectedMonth),
        selectedYear,
        monthlyReport.totalIncome,
        monthlyReport.totalExpense,
        monthlyReport.balance,
        expensesByCategory,
        topExpenses,
        categories
      );
    } catch (error) {
      console.error('❌ Erro ao exportar PDF:', error);
    }
  };

  const handleExportExcel = async () => {
    if (!isPremium) {
      Alert.alert(
        'Funcionalidade Premium',
        'A exportacao de relatorios esta disponivel no plano Premium.',
        [
          { text: 'Agora nao', style: 'cancel' },
          { text: 'Ativar Premium', onPress: () => navigation.navigate('Settings') },
        ],
      );
      return;
    }
    if (!hasData) {
      Alert.alert('Aviso', 'Não há dados para exportar neste mês');
      return;
    }

    try {
      await ExportService.exportToExcel(
        getMonthName(selectedMonth),
        selectedYear,
        selectedMonth,
        transactions,
        accounts,
        categories,
        monthlyReport.totalIncome,
        monthlyReport.totalExpense,
        expensesByCategory
      );
    } catch (error) {
      console.error('❌ Erro ao exportar Excel:', error);
    }
  };

  if (loading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>Gerando relatórios...</Text>
      </View>
    );
  }

  const hasData = monthlyReport && (monthlyReport.totalIncome > 0 || monthlyReport.totalExpense > 0);

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]} contentContainerStyle={styles.scrollContent}>
      {/* Seletor de Mês */}
      <View style={styles.monthSelector}>
        <TouchableOpacity style={styles.monthButton} onPress={() => changeMonth(-1)}>
          <Text style={styles.monthButtonText}>←</Text>
        </TouchableOpacity>
        <View style={styles.monthDisplay}>
          <Text style={styles.monthText}>{getMonthName(selectedMonth)}</Text>
          <Text style={styles.yearText}>{selectedYear}</Text>
        </View>
        <TouchableOpacity style={styles.monthButton} onPress={() => changeMonth(1)}>
          <Text style={styles.monthButtonText}>→</Text>
        </TouchableOpacity>
      </View>

      {/* Botões de Exportar */}
      {hasData && (
        <View style={styles.exportContainer}>
          <TouchableOpacity
            style={[styles.exportButton, styles.exportButtonPDF]}
            onPress={handleExportPDF}
          >
            <Text style={styles.exportButtonIcon}>📄</Text>
            <Text style={styles.exportButtonText}>PDF</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.exportButton, styles.exportButtonExcel]}
            onPress={handleExportExcel}
          >
            <Text style={styles.exportButtonIcon}>📊</Text>
            <Text style={styles.exportButtonText}>Excel</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Gráfico de Evolução do Saldo */}
      {balanceEvolution.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📈 Tendência Financeira</Text>
          <BalanceLineChart data={balanceEvolution} />
        </View>
      )}

      {/* Gráfico de Evolução Mensal */}
      {lastMonthsData.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📊 Receitas vs Despesas</Text>
          <MonthlyBarChart data={lastMonthsData} />
        </View>
      )}

      {hasData ? (
        <>
          {/* Resumo Mensal */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>📊 Resumo do Mês</Text>
            <View style={[styles.summaryCard, { backgroundColor: theme.colors.card }]}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Receitas</Text>
                <Text style={[styles.summaryValue, styles.incomeValue]}>
                  {formatCurrency(monthlyReport.totalIncome)}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Despesas</Text>
                <Text style={[styles.summaryValue, styles.expenseValue]}>
                  {formatCurrency(monthlyReport.totalExpense)}
                </Text>
              </View>
              <View style={[styles.summaryRow, styles.balanceRow]}>
                <Text style={styles.balanceLabel}>Saldo</Text>
                <Text
                  style={[
                    styles.balanceValue,
                    { color: monthlyReport.balance >= 0 ? '#4CAF50' : '#F44336' },
                  ]}
                >
                  {formatCurrency(monthlyReport.balance)}
                </Text>
              </View>
            </View>
          </View>

          {/* Despesas por Categoria */}
          {expensesByCategory.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>🍕 Despesas por Categoria</Text>
              
              {/* Resumo por Tipo de Pagamento */}
              {expensesByPaymentType && expensesByPaymentType.total > 0 && (
                <View style={styles.paymentTypeCard}>
                  <Text style={styles.paymentTypeTitle}>💳 Resumo por Tipo de Pagamento</Text>
                  <View style={styles.paymentTypeRow}>
                    <View style={styles.paymentTypeItem}>
                      <Text style={styles.paymentTypeLabel}>💵 Conta/Carteira</Text>
                      <Text style={[styles.paymentTypeValue, { color: '#2196F3' }]}>
                        {formatCurrency(expensesByPaymentType.fromAccount)}
                      </Text>
                      <Text style={styles.paymentTypePercent}>
                        {expensesByPaymentType.total > 0 
                          ? ((expensesByPaymentType.fromAccount / expensesByPaymentType.total) * 100).toFixed(0)
                          : 0}%
                      </Text>
                    </View>
                    <View style={styles.paymentTypeDivider} />
                    <View style={styles.paymentTypeItem}>
                      <Text style={styles.paymentTypeLabel}>💳 Cartão de Crédito</Text>
                      <Text style={[styles.paymentTypeValue, { color: '#9C27B0' }]}>
                        {formatCurrency(expensesByPaymentType.fromCard)}
                      </Text>
                      <Text style={styles.paymentTypePercent}>
                        {expensesByPaymentType.total > 0
                          ? ((expensesByPaymentType.fromCard / expensesByPaymentType.total) * 100).toFixed(0)
                          : 0}%
                      </Text>
                    </View>
                  </View>
                </View>
              )}
              
              {/* Gráfico de Pizza */}
              <ExpensesPieChart data={expensesByCategory} />
              
              <View style={styles.categoryCard}>
                {expensesByCategory.map((item, index) => {
                  const isExpanded = expandedCategories.has(item.categoryId);
                  const hasSubcategories = item.hasSubcategories && item.subcategories && item.subcategories.length > 0;
                  const categoryColor = item.categoryColor?.startsWith('#') ? item.categoryColor : `#${item.categoryColor || '9E9E9E'}`;
                  
                  return (
                    <View key={index}>
                      {/* Categoria Principal */}
                      <TouchableOpacity
                        style={styles.categoryItem}
                        onPress={() => hasSubcategories ? toggleCategory(item.categoryId) : null}
                        activeOpacity={hasSubcategories ? 0.7 : 1}
                      >
                        <View style={styles.categoryHeader}>
                          {hasSubcategories && (
                            <Text style={styles.expandIcon}>
                              {isExpanded ? '▼' : '▶'}
                            </Text>
                          )}
                          <View style={[styles.categoryIcon, { backgroundColor: categoryColor }]}>
                            <Text style={styles.categoryEmoji}>{item.categoryIcon}</Text>
                          </View>
                          <View style={[styles.categoryInfo, !hasSubcategories && styles.categoryInfoNoToggle]}>
                            <Text style={[styles.categoryName, { color: theme.colors.text }]}>
                              {item.categoryName}
                              {hasSubcategories && (
                                <Text style={[styles.subcategoryCount, { color: theme.colors.textSecondary }]}>
                                  {' '}({item.subcategories.length})
                                </Text>
                              )}
                            </Text>
                            <Text style={[styles.categoryPercentage, { color: theme.colors.textSecondary }]}>
                              {item.percentage.toFixed(1)}%
                            </Text>
                            {/* Mostrar breakdown por tipo de pagamento */}
                            {(item.fromAccount > 0 || item.fromCard > 0) && (
                              <Text style={[styles.categoryBreakdown, { color: theme.colors.textSecondary }]}>
                                {item.fromAccount > 0 && `💵 ${formatCurrency(item.fromAccount)}`}
                                {item.fromAccount > 0 && item.fromCard > 0 && ' • '}
                                {item.fromCard > 0 && `💳 ${formatCurrency(item.fromCard)}`}
                              </Text>
                            )}
                          </View>
                          <Text style={[styles.categoryAmount, { color: theme.colors.error }]}>{formatCurrency(item.amount)}</Text>
                        </View>
                        {/* Barra de progresso */}
                        <View style={[styles.progressBar, { backgroundColor: theme.colors.inputBackground }]}>
                          <View
                            style={[
                              styles.progressFill,
                              {
                                width: `${item.percentage}%`,
                                backgroundColor: categoryColor,
                              },
                            ]}
                          />
                        </View>
                      </TouchableOpacity>

                      {/* Subcategorias (se expandido) */}
                      {hasSubcategories && isExpanded && (
                        <View style={[styles.subcategoriesContainer, { backgroundColor: theme.colors.background }]}>
                          {item.subcategories.map((sub: any, subIndex: number) => {
                            const subColor = sub.categoryColor?.startsWith('#') ? sub.categoryColor : `#${sub.categoryColor || '9E9E9E'}`;
                            return (
                            <View key={subIndex} style={[styles.subcategoryItem, { borderLeftColor: categoryColor }]}>
                              <View style={styles.subcategoryHeader}>
                                <View style={[styles.subcategoryIcon, { backgroundColor: subColor }]}>
                                  <Text style={styles.subcategoryEmoji}>{sub.categoryIcon}</Text>
                                </View>
                                <View style={styles.subcategoryInfo}>
                                  <Text style={[styles.subcategoryName, { color: theme.colors.text }]}>
                                    {sub.categoryName}
                                  </Text>
                                  <Text style={[styles.subcategoryPercentage, { color: theme.colors.textSecondary }]}>
                                    {sub.percentage.toFixed(1)}% do total
                                  </Text>
                                  {(sub.fromAccount > 0 || sub.fromCard > 0) && (
                                    <Text style={[styles.subcategoryBreakdown, { color: theme.colors.textSecondary }]}>
                                      {sub.fromAccount > 0 && `💵 ${formatCurrency(sub.fromAccount)}`}
                                      {sub.fromAccount > 0 && sub.fromCard > 0 && ' • '}
                                      {sub.fromCard > 0 && `💳 ${formatCurrency(sub.fromCard)}`}
                                    </Text>
                                  )}
                                </View>
                                <Text style={[styles.subcategoryAmount, { color: theme.colors.error }]}>
                                  {formatCurrency(sub.amount)}
                                </Text>
                              </View>
                              {/* Barra de progresso da subcategoria */}
                              <View style={[styles.subcategoryProgressBar, { backgroundColor: theme.colors.inputBackground }]}>
                                <View
                                  style={[
                                    styles.subcategoryProgressFill,
                                    {
                                      width: `${sub.percentage}%`,
                                      backgroundColor: subColor,
                                    },
                                  ]}
                                />
                              </View>
                            </View>
                          );
                          })}
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* Top 5 Despesas */}
          {topExpenses.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>💸 Maiores Despesas</Text>
              <View style={styles.topCard}>
                {topExpenses.map((txn, index) => {
                  const category = categories.find(c => c.id === txn.categoryId);
                  return (
                    <View key={txn.id} style={styles.topItem}>
                      <View style={styles.topRank}>
                        <Text style={styles.topRankText}>{index + 1}</Text>
                      </View>
                      <View style={styles.topInfo}>
                        <Text style={styles.topDescription}>{txn.description}</Text>
                        {category && (
                          <Text style={styles.topCategory}>
                            {category.icon} {category.name}
                          </Text>
                        )}
                      </View>
                      <Text style={styles.topAmount}>{formatCurrency(txn.amount)}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}
        </>
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>📊</Text>
          <Text style={[styles.emptyText, { color: theme.colors.text }]}>Sem dados para este mês</Text>
          <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
            Adicione transações para visualizar relatórios
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollContent: {
    padding: 16,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  monthSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#00897B',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  monthButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
  },
  monthButtonText: {
    fontSize: 24,
    color: '#FFF',
    fontWeight: 'bold',
  },
  monthDisplay: {
    alignItems: 'center',
  },
  monthText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
  },
  yearText: {
    fontSize: 14,
    color: '#E0F2F1',
  },
  exportContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  exportButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  exportButtonPDF: {
    backgroundColor: '#F44336',
  },
  exportButtonExcel: {
    backgroundColor: '#4CAF50',
  },
  exportButtonIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  exportButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 12,
  },
  summaryCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  balanceRow: {
    borderBottomWidth: 0,
    paddingTop: 16,
    marginTop: 8,
    borderTopWidth: 2,
    borderTopColor: '#E0E0E0',
  },
  summaryLabel: {
    fontSize: 16,
    color: '#757575',
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  incomeValue: {
    color: '#4CAF50',
  },
  expenseValue: {
    color: '#F44336',
  },
  balanceLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#212121',
  },
  balanceValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  categoryCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  categoryItem: {
    marginBottom: 20,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  categoryEmoji: {
    fontSize: 20,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212121',
  },
  categoryPercentage: {
    fontSize: 14,
    color: '#757575',
  },
  categoryAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#F44336',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#F5F5F5',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  topCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  topItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  topRank: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#00897B',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  topRankText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFF',
  },
  topInfo: {
    flex: 1,
  },
  topDescription: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 2,
  },
  topCategory: {
    fontSize: 13,
    color: '#757575',
  },
  topAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#F44336',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyEmoji: {
    fontSize: 80,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#424242',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#757575',
    textAlign: 'center',
  },
  paymentTypeCard: {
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
  paymentTypeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#424242',
    marginBottom: 16,
    textAlign: 'center',
  },
  paymentTypeRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  paymentTypeItem: {
    flex: 1,
    alignItems: 'center',
  },
  paymentTypeDivider: {
    width: 1,
    backgroundColor: '#E0E0E0',
    marginHorizontal: 16,
  },
  paymentTypeLabel: {
    fontSize: 13,
    color: '#757575',
    marginBottom: 8,
  },
  paymentTypeValue: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  paymentTypePercent: {
    fontSize: 14,
    color: '#757575',
  },
  categoryBreakdown: {
    fontSize: 11,
    color: '#9E9E9E',
    marginTop: 2,
  },
});
