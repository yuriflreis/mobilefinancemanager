// src/screens/InvestmentsScreen.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { DatabaseService } from '../database';
import type { Investment } from '../database/models/Investment';
import type { User } from '../database/models/User';
import { useTheme } from '../hooks/useTheme';
import InvestmentModal from '../components/InvestmentModal';
import ContributionModal from '../components/ContributionModal';
import { useSubscription } from '../contexts/SubscriptionContext';
import PremiumBanner from '../components/common/PremiumBanner';

export default function InvestmentsScreen({ navigation }: any) {
  const { theme } = useTheme();
  const { isPremium } = useSubscription();
  const [loading, setLoading] = useState(true);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [investmentModalVisible, setInvestmentModalVisible] = useState(false);
  const [contributionModalVisible, setContributionModalVisible] = useState(false);
  const [selectedInvestment, setSelectedInvestment] = useState<Investment | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('active');

  useEffect(() => {
    loadData();

    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });

    return unsubscribe;
  }, [navigation]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);

      const currentUser = await DatabaseService.getCurrentUser();
      if (!currentUser) {
        Alert.alert('Erro', 'Usuário não encontrado');
        return;
      }

      setUser(currentUser);

      const userInvestments = await DatabaseService.getUserInvestments(
        currentUser.id,
        filter === 'active',
      );
      setInvestments(userInvestments);

    } catch (error) {
      console.error('❌ Erro ao carregar investimentos:', error);
      Alert.alert('Erro', 'Não foi possível carregar os investimentos');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [filter]);

  const handleDeleteInvestment = (investment: Investment) => {
    Alert.alert(
      'Excluir Investimento',
      `Tem certeza que deseja excluir "${investment.name}"?\n\nIsso irá desativar o investimento e seu histórico será preservado.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              await DatabaseService.deleteInvestment(investment.id);
              await loadData();
              Alert.alert('✅ Sucesso', 'Investimento desativado!');
            } catch (error) {
              console.error('❌ Erro ao excluir investimento:', error);
              Alert.alert('Erro', 'Não foi possível excluir');
            }
          },
        },
      ],
    );
  };

  const handleEditInvestment = (investment: Investment) => {
    setSelectedInvestment(investment);
    setInvestmentModalVisible(true);
  };

  const handleAddContribution = (investment: Investment) => {
    setSelectedInvestment(investment);
    setContributionModalVisible(true);
  };

  const handleCloseInvestmentModal = () => {
    setInvestmentModalVisible(false);
    setSelectedInvestment(null);
  };

  const handleCloseContributionModal = () => {
    setContributionModalVisible(false);
    setSelectedInvestment(null);
  };

  const getFilteredInvestments = () => {
    let filtered = investments;

    if (filter === 'completed') {
      filtered = filtered.filter(i => i.isCompleted);
    } else if (filter === 'active') {
      filtered = filtered.filter(i => !i.isCompleted && i.isActive);
    }

    return filtered;
  };

  const getProgressColor = (investment: Investment) => {
    if (!investment.targetAmount || investment.targetAmount === 0) {
      return theme.colors.primary;
    }
    const progress = (investment.currentBalance / investment.targetAmount) * 100;
    if (progress >= 100) return '#4CAF50';
    if (progress >= 70) return '#FF9800';
    return theme.colors.primary;
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const getTotalInvested = () => {
    return investments
      .filter(i => i.isActive)
      .reduce((sum, i) => sum + i.currentBalance, 0);
  };

  const renderInvestment = ({ item }: { item: Investment }) => {
    const progressColor = getProgressColor(item);
    const hasTarget = item.targetAmount && item.targetAmount > 0;
    const progress = hasTarget
      ? Math.min((item.currentBalance / item.targetAmount!) * 100, 100)
      : 0;

    return (
      <TouchableOpacity
        style={[styles.investmentCard, { backgroundColor: theme.colors.card, borderLeftColor: item.color }]}
        onPress={() => handleEditInvestment(item)}
        onLongPress={() => handleDeleteInvestment(item)}
        activeOpacity={0.7}
      >
        {/* Header: Nome + Valor */}
        <View style={styles.cardHeader}>
          <Text style={[styles.investmentName, { color: theme.colors.text }]}>
            {item.icon} {item.name}
          </Text>
          <Text style={[styles.balanceValue, { color: item.color }]}>
            {formatCurrency(item.currentBalance)}
          </Text>
        </View>

        {/* Badges */}
        <View style={styles.badgesRow}>
          {item.isCompleted ? (
            <View style={[styles.badge, { backgroundColor: '#4CAF50' }]}>
              <Text style={styles.badgeText}>✓ Concluído</Text>
            </View>
          ) : (
            <View style={[styles.badge, { backgroundColor: item.color }]}>
              <Text style={styles.badgeText}>Ativo</Text>
            </View>
          )}
          {item.monthlyTarget && item.monthlyTarget > 0 && (
            <View style={[styles.badge, { backgroundColor: '#9C27B0' }]}>
              <Text style={styles.badgeText}>📅 Mensal</Text>
            </View>
          )}
          {item.interestRate && item.interestRate > 0 && (
            <View style={[styles.badge, { backgroundColor: '#FF9800' }]}>
              <Text style={styles.badgeText}>📈 {item.interestRate.toFixed(2)}%</Text>
            </View>
          )}
        </View>

        {/* Informações em duas colunas */}
        <View style={styles.infoColumns}>
          <View style={styles.infoColumn}>
            <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>Meta:</Text>
            <Text style={[styles.infoValue, { color: theme.colors.text }]}>
              {hasTarget ? formatCurrency(item.targetAmount!) : 'Sem meta'}
            </Text>
          </View>
          <View style={styles.infoColumn}>
            <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>Aporte:</Text>
            <Text style={[styles.infoValue, { color: theme.colors.text }]}>
              {item.monthlyTarget && item.monthlyTarget > 0 
                ? formatCurrency(item.monthlyTarget) + '/mês'
                : 'Não definido'}
            </Text>
          </View>
        </View>

        {/* Barra de Progresso (se tem meta) */}
        {hasTarget && (
          <View style={styles.progressSection}>
            <View style={[styles.progressBarContainer, { backgroundColor: theme.colors.border }]}>
              <View
                style={[
                  styles.progressBarFill,
                  { width: `${progress}%`, backgroundColor: progressColor },
                ]}
              />
            </View>
            <Text style={[styles.progressPercentage, { color: progressColor }]}>
              {progress.toFixed(0)}%
            </Text>
          </View>
        )}

        {/* Linha de ação */}
        <View style={styles.actionRow}>
          <Text style={[styles.statusText, { color: theme.colors.textSecondary }]}>
            {item.isIndefinite ? '♾️ Sem prazo definido' : 
              item.targetDate ? `📅 Prazo: ${new Date(item.targetDate).toLocaleDateString('pt-BR')}` : ''}
          </Text>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: item.color }]}
            onPress={() => handleAddContribution(item)}
          >
            <Text style={styles.actionButtonText}>📥 Movimentar</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading && investments.length === 0) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
          Carregando...
        </Text>
      </View>
    );
  }

  if (!isPremium) {
    return (
      <PremiumBanner
        feature="Modulo de Investimentos"
        description="Acompanhe CDB, Tesouro Direto, acoes e outros ativos com calculo automatico de rendimento."
        navigation={navigation}
      />
    );
  }

  const filteredInvestments = getFilteredInvestments();
  const totalInvested = getTotalInvested();
  const activeCount = investments.filter(i => i.isActive && !i.isCompleted).length;
  const completedCount = investments.filter(i => i.isCompleted).length;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header com Total */}
      <View style={[styles.totalCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}>
        <Text style={[styles.totalLabel, { color: theme.colors.textSecondary }]}>
          💰 Total Investido
        </Text>
        <Text style={[styles.totalValue, { color: theme.colors.primary }]}>
          {formatCurrency(totalInvested)}
        </Text>
      </View>

      {/* Estatísticas */}
      <View style={[styles.statsContainer, { backgroundColor: theme.colors.card, borderBottomColor: theme.colors.border }]}>
        <View style={[styles.statCard, styles.statCardTotal]}>
          <Text style={[styles.statNumber, { color: theme.colors.text }]}>{investments.length}</Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Total</Text>
        </View>
        <View style={[styles.statCard, styles.statCardActive]}>
          <Text style={[styles.statNumber, { color: theme.colors.text }]}>{activeCount}</Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Ativos</Text>
        </View>
        <View style={[styles.statCard, styles.statCardPending]}>
          <Text style={[styles.statNumber, { color: theme.colors.text }]}>{completedCount}</Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Concluídos</Text>
        </View>
      </View>

      {/* Filtros */}
      <View style={[styles.filterContainer, { backgroundColor: theme.colors.card, borderBottomColor: theme.colors.border }]}>
        <TouchableOpacity
          style={[
            styles.filterButton,
            { backgroundColor: theme.colors.background },
            filter === 'all' && styles.filterButtonActive,
          ]}
          onPress={() => setFilter('all')}
        >
          <Text style={[styles.filterText, { color: theme.colors.textSecondary }, filter === 'all' && styles.filterTextActive]}>
            Todos
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterButton,
            { backgroundColor: theme.colors.background },
            filter === 'active' && styles.filterButtonActive,
          ]}
          onPress={() => setFilter('active')}
        >
          <Text style={[styles.filterText, { color: theme.colors.textSecondary }, filter === 'active' && styles.filterTextActive]}>
            Ativos
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterButton,
            { backgroundColor: theme.colors.background },
            filter === 'completed' && styles.filterButtonActive,
          ]}
          onPress={() => setFilter('completed')}
        >
          <Text style={[styles.filterText, { color: theme.colors.textSecondary }, filter === 'completed' && styles.filterTextActive]}>
            Concluídos
          </Text>
        </TouchableOpacity>
      </View>

      {/* Lista de Investimentos */}
      {filteredInvestments.length > 0 ? (
        <FlatList
          data={filteredInvestments}
          keyExtractor={item => item.id}
          renderItem={renderInvestment}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>📊</Text>
          <Text style={[styles.emptyText, { color: theme.colors.text }]}>
            {filter === 'all'
              ? 'Nenhum investimento criado'
              : filter === 'active'
              ? 'Nenhum investimento ativo'
              : 'Nenhum investimento concluído'}
          </Text>
          <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
            {filter === 'all'
              ? 'Crie seu primeiro investimento ou poupança'
              : filter === 'active'
              ? 'Crie novos investimentos para acompanhar'
              : 'Atinja suas metas para completar'}
          </Text>
        </View>
      )}

      {/* FAB - Botão Adicionar */}
      {user && (
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: theme.colors.primary }]}
          onPress={() => {
            setSelectedInvestment(null);
            setInvestmentModalVisible(true);
          }}
        >
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      )}

      {/* Modal de Criar/Editar Investimento */}
      {user && (
        <InvestmentModal
          visible={investmentModalVisible}
          userId={user.id}
          investment={selectedInvestment}
          onClose={handleCloseInvestmentModal}
          onSuccess={loadData}
        />
      )}

      {/* Modal de Movimentação */}
      <ContributionModal
        visible={contributionModalVisible}
        investment={selectedInvestment}
        onClose={handleCloseContributionModal}
        onSuccess={loadData}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  totalCard: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 16,
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 14,
    marginBottom: 8,
  },
  totalValue: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  statsContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    borderBottomWidth: 1,
  },
  statCard: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  statCardTotal: {
    backgroundColor: '#F5F5F5',
  },
  statCardActive: {
    backgroundColor: '#E8F5E9',
  },
  statCardPending: {
    backgroundColor: '#FFF3E0',
  },
  statNumber: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  filterContainer: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
    borderBottomWidth: 1,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 20,
    alignItems: 'center',
  },
  filterButtonActive: {
    backgroundColor: '#4CAF50',
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
  },
  filterTextActive: {
    color: '#FFF',
  },
  listContent: {
    padding: 16,
    paddingBottom: 100,
  },
  investmentCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  investmentName: {
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
  },
  balanceValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    color: '#FFF',
    fontWeight: '600',
  },
  infoColumns: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  infoColumn: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  progressSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  progressBarContainer: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressPercentage: {
    fontSize: 14,
    fontWeight: 'bold',
    minWidth: 40,
    textAlign: 'right',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  statusText: {
    fontSize: 13,
    flex: 1,
  },
  actionButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  actionButtonText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyEmoji: {
    fontSize: 80,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  fabText: {
    fontSize: 32,
    color: '#FFF',
    fontWeight: '300',
  },
});
