import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { DatabaseService } from '../database';
import type { User } from '../database/models/User';
import type Budget from '../database/models/Budget';
import type { Category } from '../database/models/Category';
import { useTheme } from '../hooks/useTheme';
import { ToastService } from '../services/ToastService';
import { useSubscription } from '../contexts/SubscriptionContext';
import PremiumBanner from '../components/common/PremiumBanner';
import ProjectionLineChart from '../components/ProjectionLineChart';
import BudgetModal from '../components/BudgetModal';
import BudgetDetailsModal from '../components/BudgetDetailsModal';
import ProjectionDetailsModal from '../components/ProjectionDetailsModal';

interface BudgetWithConsumption {
  budget: Budget;
  category: Category;
  consumption: {
    budgetedAmount: number;
    alertAmount?: number;
    consumed: number;
    remaining: number;
    percentage: number;
    status: 'ok' | 'alert' | 'exceeded';
  };
}

export default function ProjectionScreen({ navigation }: any) {
  const { theme } = useTheme();
  const { isPremium } = useSubscription();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [monthsToShow, setMonthsToShow] = useState<6 | 12>(6);
  const [projectionData, setProjectionData] = useState<any[]>([]);

  // Estados para Orçamentos
  const [budgets, setBudgets] = useState<BudgetWithConsumption[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [selectedBudget, setSelectedBudget] = useState<Budget | null>(null);
  const [showBudgetDetails, setShowBudgetDetails] = useState(false);
  const [selectedBudgetItem, setSelectedBudgetItem] =
    useState<BudgetWithConsumption | null>(null);

  // Estados para modal de detalhes da projeção
  const [showProjectionDetails, setShowProjectionDetails] = useState(false);
  const [selectedProjectionMonth, setSelectedProjectionMonth] = useState<{
    year: number;
    month: number;
    monthName: string;
  } | null>(null);

  useEffect(() => {
    loadData();

    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });

    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [monthsToShow]);

  const loadData = async () => {
    try {
      setLoading(true);

      const currentUser = await DatabaseService.getCurrentUser();
      if (!currentUser) return;

      setUser(currentUser);

      // Buscar categorias
      const allCategories = await DatabaseService.getUserCategories(
        currentUser.id,
      );
      setCategories(allCategories);

      // Buscar orçamentos e calcular consumo
      await loadBudgets(currentUser.id, allCategories);

      // Calcular projeção financeira
      const projection = await DatabaseService.getProjectionData(
        currentUser.id,
        monthsToShow,
      );
      setProjectionData(projection);
    } catch (error) {
      console.error('Erro ao carregar dados de projeção:', error);
      Alert.alert('Erro', 'Falha ao carregar projeção financeira');
    } finally {
      setLoading(false);
    }
  };

  const loadBudgets = async (userId: string, allCategories: Category[]) => {
    try {
      const userBudgets = await DatabaseService.getUserBudgets(userId, true);
      const today = new Date();
      const currentYear = today.getFullYear();
      const currentMonth = today.getMonth() + 1;

      const budgetsWithConsumption: BudgetWithConsumption[] = [];

      for (const budget of userBudgets) {
        const category = allCategories.find(c => c.id === budget.categoryId);
        if (!category) continue;

        const consumption = await DatabaseService.getBudgetConsumption(
          budget.id,
          currentYear,
          currentMonth,
        );

        budgetsWithConsumption.push({
          budget,
          category,
          consumption: {
            budgetedAmount: consumption.budgetedAmount,
            alertAmount: consumption.alertAmount,
            consumed: consumption.consumed,
            remaining: consumption.remaining,
            percentage: consumption.percentage,
            status: consumption.status,
          },
        });
      }

      // Ordenar por percentual de consumo (maior primeiro)
      budgetsWithConsumption.sort(
        (a, b) => b.consumption.percentage - a.consumption.percentage,
      );
      setBudgets(budgetsWithConsumption);
    } catch (error) {
      console.error('Erro ao carregar orçamentos:', error);
    }
  };

  const handleAddBudget = useCallback(() => {
    setSelectedBudget(null);
    setShowBudgetModal(true);
  }, []);

  const handleBudgetPress = useCallback((item: BudgetWithConsumption) => {
    setSelectedBudgetItem(item);
    setShowBudgetDetails(true);
  }, []);

  const handleBudgetLongPress = useCallback((item: BudgetWithConsumption) => {
    const { budget, category } = item;
    Alert.alert(`${category.icon} ${category.name}`, 'O que deseja fazer?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Editar',
        onPress: () => {
          setSelectedBudget(budget);
          setShowBudgetModal(true);
        },
      },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => handleDeleteBudget(budget, category.name),
      },
    ]);
  }, []);

  const handleDeleteBudget = async (budget: Budget, categoryName: string) => {
    Alert.alert(
      'Confirmar Exclusão',
      `Deseja excluir o orçamento de "${categoryName}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              await DatabaseService.deleteBudget(budget.id);
              ToastService.success('Orçamento excluído!');
              loadData();
            } catch (error) {
              ToastService.error('Erro ao excluir orçamento');
            }
          },
        },
      ],
    );
  };

  const handleBudgetSave = useCallback(() => {
    loadData();
  }, []);

  const handleBudgetDetailsEdit = useCallback(() => {
    if (selectedBudgetItem) {
      setShowBudgetDetails(false);
      setSelectedBudget(selectedBudgetItem.budget);
      setShowBudgetModal(true);
    }
  }, [selectedBudgetItem]);

  const handleBudgetDetailsDelete = useCallback(async () => {
    if (selectedBudgetItem) {
      try {
        await DatabaseService.deleteBudget(selectedBudgetItem.budget.id);
        ToastService.success('Orçamento excluído!');
        setShowBudgetDetails(false);
        setSelectedBudgetItem(null);
        loadData();
      } catch (error) {
        ToastService.error('Erro ao excluir orçamento');
      }
    }
  }, [selectedBudgetItem]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const getStatusColor = (status: 'ok' | 'alert' | 'exceeded') => {
    switch (status) {
      case 'exceeded':
        return '#F44336';
      case 'alert':
        return '#FF9800';
      default:
        return '#4CAF50';
    }
  };

  const renderBudgetItem = (item: BudgetWithConsumption) => {
    const { budget, category, consumption } = item;
    const barColor = getStatusColor(consumption.status);
    const barWidth = Math.min(100, consumption.percentage);

    return (
      <TouchableOpacity
        key={budget.id}
        style={[
          styles.budgetItem,
          {
            backgroundColor: theme.colors.card,
            borderColor: theme.colors.border,
          },
        ]}
        onPress={() => handleBudgetPress(item)}
        onLongPress={() => handleBudgetLongPress(item)}
        activeOpacity={0.7}
      >
        <View style={styles.budgetHeader}>
          <View style={styles.budgetCategoryInfo}>
            <Text style={styles.budgetIcon}>{category.icon}</Text>
            <Text
              style={[styles.budgetCategoryName, { color: theme.colors.text }]}
              numberOfLines={1}
            >
              {category.name}
            </Text>
          </View>
          <View style={styles.budgetPercentContainer}>
            {consumption.status !== 'ok' && (
              <Text style={styles.budgetStatusIcon}>
                {consumption.status === 'exceeded' ? '🔴' : '🟡'}
              </Text>
            )}
            <Text style={[styles.budgetPercent, { color: barColor }]}>
              {consumption.percentage.toFixed(0)}%
            </Text>
          </View>
        </View>

        {/* Barra de progresso */}
        <View
          style={[
            styles.progressBarContainer,
            { backgroundColor: theme.colors.border },
          ]}
        >
          <View
            style={[
              styles.progressBarFill,
              {
                width: `${barWidth}%`,
                backgroundColor: barColor,
              },
            ]}
          />
        </View>

        <View style={styles.budgetFooter}>
          <Text
            style={[
              styles.budgetConsumed,
              { color: theme.colors.textSecondary },
            ]}
          >
            {formatCurrency(consumption.consumed)} /{' '}
            {formatCurrency(budget.budgetedAmount)}
          </Text>
          <Text
            style={[
              styles.budgetRemaining,
              { color: consumption.remaining > 0 ? '#4CAF50' : '#F44336' },
            ]}
          >
            {consumption.remaining > 0
              ? `Restam ${formatCurrency(consumption.remaining)}`
              : 'Esgotado'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View
        style={[
          styles.loadingContainer,
          { backgroundColor: theme.colors.background },
        ]}
      >
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text
          style={[styles.loadingText, { color: theme.colors.textSecondary }]}
        >
          Calculando projeção...
        </Text>
      </View>
    );
  }

  if (!isPremium) {
    return (
      <PremiumBanner
        feature="Projecao Financeira"
        description="Visualize seu saldo futuro com base em receitas e despesas recorrentes."
        navigation={navigation}
      />
    );
  }

  return (
    <View
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView style={styles.scrollView}>
        {/* Cabeçalho */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            📊 Projeção Financeira
          </Text>
          <Text
            style={[styles.subtitle, { color: theme.colors.textSecondary }]}
          >
            Estimativa baseada em recorrências e limites
          </Text>
        </View>

        {/* Filtros de Período */}
        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={[
              styles.filterButton,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.border,
              },
              monthsToShow === 6 && {
                borderColor: theme.colors.primary,
                backgroundColor: theme.colors.primary + '20',
              },
            ]}
            onPress={() => setMonthsToShow(6)}
          >
            <Text
              style={[
                styles.filterText,
                { color: theme.colors.text },
                monthsToShow === 6 && {
                  color: theme.colors.primary,
                  fontWeight: 'bold',
                },
              ]}
            >
              6 meses
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterButton,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.border,
              },
              monthsToShow === 12 && {
                borderColor: theme.colors.primary,
                backgroundColor: theme.colors.primary + '20',
              },
            ]}
            onPress={() => setMonthsToShow(12)}
          >
            <Text
              style={[
                styles.filterText,
                { color: theme.colors.text },
                monthsToShow === 12 && {
                  color: theme.colors.primary,
                  fontWeight: 'bold',
                },
              ]}
            >
              12 meses
            </Text>
          </TouchableOpacity>
        </View>

        {/* ===== SEÇÃO DE ORÇAMENTOS ===== */}
        <View style={styles.budgetsSection}>
          <View style={styles.budgetsSectionHeader}>
            <Text
              style={[styles.budgetsSectionTitle, { color: theme.colors.text }]}
            >
              💰 Orçamentos do Mês
            </Text>
            <TouchableOpacity
              style={[styles.addBudgetButton, { backgroundColor: '#4CAF50' }]}
              onPress={handleAddBudget}
            >
              <Text style={styles.addBudgetButtonText}>+</Text>
            </TouchableOpacity>
          </View>

          {budgets.length === 0 ? (
            <View
              style={[
                styles.emptyBudgets,
                {
                  backgroundColor: theme.colors.card,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <Text style={styles.emptyBudgetsIcon}>📋</Text>
              <Text
                style={[
                  styles.emptyBudgetsText,
                  { color: theme.colors.textSecondary },
                ]}
              >
                Nenhum orçamento configurado
              </Text>
              <Text
                style={[
                  styles.emptyBudgetsHint,
                  { color: theme.colors.textSecondary },
                ]}
              >
                Defina limites mensais para suas categorias de despesa
              </Text>
              <TouchableOpacity
                style={[
                  styles.emptyBudgetsButton,
                  { backgroundColor: theme.colors.primary },
                ]}
                onPress={handleAddBudget}
              >
                <Text style={styles.emptyBudgetsButtonText}>
                  Criar Orçamento
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.budgetsList}>
              {budgets.map(renderBudgetItem)}
            </View>
          )}
        </View>

        {/* Área do Gráfico */}
        {projectionData.length > 0 && (
          <View style={styles.chartWrapper}>
            <ProjectionLineChart data={projectionData} />
          </View>
        )}

        {/* Lista de Meses Projetados */}
        <View style={styles.monthsList}>
          {projectionData.map((monthData, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.monthCard,
                {
                  backgroundColor: theme.colors.card,
                  borderColor: theme.colors.border,
                },
              ]}
              onPress={() => {
                setSelectedProjectionMonth({
                  year: monthData.year,
                  month: monthData.month,
                  monthName: monthData.monthName,
                });
                setShowProjectionDetails(true);
              }}
              activeOpacity={0.7}
            >
              {/* Cabeçalho do Mês */}
              <View style={styles.monthHeader}>
                <Text style={[styles.monthTitle, { color: theme.colors.text }]}>
                  {monthData.monthName.toUpperCase()}/{monthData.year}
                </Text>
                <Text style={styles.monthIndicator}>
                  {monthData.isPositive ? '🟢' : '🔴'}
                </Text>
              </View>

              {/* Detalhes */}
              <View style={styles.monthDetails}>
                <View style={styles.detailRow}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: theme.colors.textSecondary },
                    ]}
                  >
                    Receitas previstas:
                  </Text>
                  <Text style={[styles.detailValue, { color: '#4CAF50' }]}>
                    {formatCurrency(monthData.revenues)}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: theme.colors.textSecondary },
                    ]}
                  >
                    Despesas previstas:
                  </Text>
                  <Text style={[styles.detailValue, { color: '#F44336' }]}>
                    {formatCurrency(monthData.expenses)}
                  </Text>
                </View>

                <View
                  style={[
                    styles.divider,
                    { backgroundColor: theme.colors.border },
                  ]}
                />

                <View style={styles.detailRow}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: theme.colors.text, fontWeight: 'bold' },
                    ]}
                  >
                    Saldo projetado:
                  </Text>
                  <Text
                    style={[
                      styles.detailValue,
                      styles.balanceValue,
                      { color: monthData.isPositive ? '#4CAF50' : '#F44336' },
                    ]}
                  >
                    {formatCurrency(monthData.projectedBalance)}
                  </Text>
                </View>

                {/* Indicador de Sobra */}
                {monthData.surplus > 0 && (
                  <View
                    style={[
                      styles.surplusBox,
                      {
                        backgroundColor: '#4CAF50' + '20',
                        borderColor: '#4CAF50',
                      },
                    ]}
                  >
                    <Text style={styles.surplusIcon}>✨</Text>
                    <Text style={[styles.surplusText, { color: '#4CAF50' }]}>
                      {formatCurrency(monthData.surplus)} disponível para
                      investir
                    </Text>
                  </View>
                )}

                {/* Indicador de toque */}
                <Text
                  style={[
                    styles.tapHint,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  Toque para ver detalhes
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Placeholder se não houver dados */}
        {projectionData.length === 0 && (
          <View
            style={[
              styles.emptyContainer,
              { backgroundColor: theme.colors.card },
            ]}
          >
            <Text
              style={[styles.emptyText, { color: theme.colors.textSecondary }]}
            >
              📊 Configure suas recorrências para ver a projeção
            </Text>
            <TouchableOpacity
              style={[
                styles.emptyButton,
                { backgroundColor: theme.colors.primary },
              ]}
              onPress={() => navigation.navigate('Recorrências')}
            >
              <Text style={styles.emptyButtonText}>
                Configurar Recorrências
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Modal de Orçamento */}
      {user && (
        <BudgetModal
          visible={showBudgetModal}
          budget={selectedBudget}
          userId={user.id}
          categories={categories}
          onClose={() => {
            setShowBudgetModal(false);
            setSelectedBudget(null);
          }}
          onSave={handleBudgetSave}
        />
      )}

      {/* Modal de Detalhes do Orçamento */}
      {selectedBudgetItem && (
        <BudgetDetailsModal
          visible={showBudgetDetails}
          budget={selectedBudgetItem.budget}
          category={selectedBudgetItem.category}
          year={new Date().getFullYear()}
          month={new Date().getMonth() + 1}
          onClose={() => {
            setShowBudgetDetails(false);
            setSelectedBudgetItem(null);
          }}
          onEdit={handleBudgetDetailsEdit}
          onDelete={handleBudgetDetailsDelete}
        />
      )}

      {/* Modal de Detalhes da Projeção */}
      {user && selectedProjectionMonth && (
        <ProjectionDetailsModal
          visible={showProjectionDetails}
          year={selectedProjectionMonth.year}
          month={selectedProjectionMonth.month}
          monthName={selectedProjectionMonth.monthName}
          userId={user.id}
          onClose={() => {
            setShowProjectionDetails(false);
            setSelectedProjectionMonth(null);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  header: {
    padding: 20,
    paddingBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 12,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
  },
  filterText: {
    fontSize: 14,
  },
  configButton: {
    width: 48,
    height: 48,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  configIcon: {
    fontSize: 20,
  },

  // ===== ESTILOS DA SEÇÃO DE ORÇAMENTOS =====
  budgetsSection: {
    marginHorizontal: 20,
    marginBottom: 16,
  },
  budgetsSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  budgetsSectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  addBudgetButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addBudgetButtonText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
    lineHeight: 26,
  },
  budgetsList: {
    gap: 10,
  },
  budgetItem: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  budgetCategoryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  budgetIcon: {
    fontSize: 20,
  },
  budgetCategoryName: {
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  },
  budgetPercentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  budgetStatusIcon: {
    fontSize: 12,
  },
  budgetPercent: {
    fontSize: 15,
    fontWeight: 'bold',
  },
  progressBarContainer: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  budgetFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  budgetConsumed: {
    fontSize: 12,
  },
  budgetRemaining: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyBudgets: {
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    padding: 24,
    alignItems: 'center',
  },
  emptyBudgetsIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  emptyBudgetsText: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  emptyBudgetsHint: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 16,
  },
  emptyBudgetsButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  emptyBudgetsButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },

  // ===== OUTROS ESTILOS =====
  infoBanner: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
  },
  infoBannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  infoBannerIcon: {
    fontSize: 20,
  },
  infoBannerTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#E65100',
  },
  infoBannerText: {
    fontSize: 13,
    color: '#E65100',
    lineHeight: 18,
    marginBottom: 12,
  },
  infoBannerButton: {
    backgroundColor: '#FF9800',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  infoBannerButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  limitsCounter: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  limitsCounterIcon: {
    fontSize: 18,
  },
  limitsCounterText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  limitsCounterLink: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  chartWrapper: {
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  monthsList: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 12,
  },
  monthCard: {
    borderRadius: 12,
    borderWidth: 2,
    padding: 16,
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  monthTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  monthIndicator: {
    fontSize: 20,
  },
  monthDetails: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 14,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  balanceValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  divider: {
    height: 1,
    marginVertical: 4,
  },
  surplusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
  },
  surplusIcon: {
    fontSize: 16,
  },
  surplusText: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  emptyContainer: {
    marginHorizontal: 20,
    marginTop: 40,
    padding: 30,
    borderRadius: 12,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },
  emptyButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  tapHint: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 12,
    fontStyle: 'italic',
  },
});
