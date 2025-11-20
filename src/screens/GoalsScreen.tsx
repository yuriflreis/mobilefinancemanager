// src/screens/GoalsScreen.tsx
import React, { useState, useEffect } from 'react';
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
import NotificationService from '../services/NotificationService';
import PreferencesService from '../services/PreferencesService';
import GoalModal from '../components/GoalModal';
import type { Goal } from '../database/models/Goal';
import type { User } from '../database/models/User';
import type { Category } from '../database/models/Category';
import { GoalType } from '../constants/enums';
import { useTheme } from '../hooks/useTheme';

export default function GoalsScreen({ navigation }: any) {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('active');

  useEffect(() => {
    loadData();

    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });

    return unsubscribe;
  }, [navigation]);

  // 🔔 FASE 12: Agendar notificações para metas
  const scheduleNotificationsForGoals = async (activeGoals: Goal[]) => {
    try {
      // ✅ Verificar preferências antes de agendar
      const prefs = await PreferencesService.getNotificationPreferences();
      
      if (!prefs.goalNotifications) {
        console.log('🔕 Notificações de metas desativadas pelo usuário');
        return;
      }

      // Agendar para metas ativas (não expiradas e não concluídas)
      const goalsToNotify = activeGoals.filter(
        goal => !goal.isCompleted && !goal.isExpired,
      );

      goalsToNotify.forEach(goal => {
        const deadline = new Date(goal.endDate);
        
        console.log(
          `🔔 Agendando notificação para meta "${goal.name}" que expira em ${deadline.toLocaleDateString()}`,
        );

        NotificationService.scheduleGoalDeadline(
          goal.id,
          goal.name,
          deadline,
        );
      });

      if (goalsToNotify.length > 0) {
        console.log(`✅ ${goalsToNotify.length} notificações de metas agendadas`);
      }
    } catch (error) {
      console.error('❌ Erro ao agendar notificações de metas:', error);
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);

      const currentUser = await DatabaseService.getCurrentUser();
      if (!currentUser) {
        Alert.alert('Erro', 'Usuário não encontrado');
        return;
      }

      setUser(currentUser);

      const userCategories = await DatabaseService.getUserCategories(currentUser.id);
      setCategories(userCategories);

      // Atualizar progresso de todas as metas
      await DatabaseService.updateAllGoalsProgress(currentUser.id);

      const userGoals = await DatabaseService.getUserGoals(currentUser.id, true);
      setGoals(userGoals);

      // 🔔 Agendar notificações para metas ativas (verifica preferências)
      await scheduleNotificationsForGoals(userGoals);

      console.log(`🎯 ${userGoals.length} metas carregadas`);
    } catch (error) {
      console.error('❌ Erro ao carregar metas:', error);
      Alert.alert('Erro', 'Não foi possível carregar as metas');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteGoal = async (goalId: string, goalName: string) => {
    Alert.alert(
      'Excluir Meta',
      `Tem certeza que deseja excluir a meta "${goalName}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              await DatabaseService.deleteGoal(goalId);
              
              // 🔔 Cancelar notificação ao excluir meta
              NotificationService.cancelGoalNotification(goalId);
              console.log(`🔔 Notificação cancelada para meta ${goalId}`);
              
              await loadData();
              Alert.alert('✅ Sucesso', 'Meta excluída!');
            } catch (error) {
              console.error('❌ Erro ao excluir meta:', error);
              Alert.alert('Erro', 'Não foi possível excluir a meta');
            }
          },
        },
      ]
    );
  };

  const handleEditGoal = (goal: Goal) => {
    setSelectedGoal(goal);
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    setSelectedGoal(null);
  };

  const getFilteredGoals = () => {
    let filtered = goals;

    if (filter === 'active') {
      filtered = filtered.filter(g => !g.isCompleted && !g.isExpired);
    } else if (filter === 'completed') {
      filtered = filtered.filter(g => g.isCompleted || g.isExpired);
    }

    return filtered;
  };

  const getProgressColor = (goal: Goal) => {
    const status = goal.progressStatus;
    if (status === 'success') return '#4CAF50';
    if (status === 'warning') return '#FF9800';
    return '#F44336';
  };

  const renderGoal = ({ item }: { item: Goal }) => {
    const category = item.categoryId ? categories.find(c => c.id === item.categoryId) : null;
    const progressColor = getProgressColor(item);
    const progress = Math.min(item.progress, 100);

    return (
      <TouchableOpacity
        style={[styles.goalCard, { backgroundColor: theme.colors.card }]}
        onPress={() => handleEditGoal(item)}
        onLongPress={() => handleDeleteGoal(item.id, item.name)}
        activeOpacity={0.7}
      >
        <View style={styles.goalHeader}>
          <View style={styles.goalIcon}>
            <Text style={styles.goalIconText}>{item.icon}</Text>
          </View>
          <View style={styles.goalInfo}>
            <Text style={[styles.goalName, { color: theme.colors.text }]}>{item.name}</Text>
            <Text style={[styles.goalType, { color: theme.colors.textSecondary }]}>{item.typeLabel}</Text>
          </View>
          {item.isCompleted && (
            <View style={styles.completedBadge}>
              <Text style={styles.completedBadgeText}>✓ Concluída</Text>
            </View>
          )}
          {item.isExpired && !item.isCompleted && (
            <View style={[styles.completedBadge, { backgroundColor: '#F44336' }]}>
              <Text style={styles.completedBadgeText}>⏰ Expirada</Text>
            </View>
          )}
        </View>

        {category && (
          <View style={[styles.categoryBadge, { backgroundColor: category.color }]}>
            <Text style={styles.categoryBadgeText}>
              {category.icon} {category.name}
            </Text>
          </View>
        )}

        <View style={styles.goalProgress}>
          <View style={styles.progressHeader}>
            <Text style={[styles.progressText, { color: theme.colors.text }]}>
              {item.formattedCurrent} de {item.formattedTarget}
            </Text>
            <Text style={[styles.progressPercentage, { color: progressColor }]}>
              {progress.toFixed(0)}%
            </Text>
          </View>
          <View style={styles.progressBarContainer}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${progress}%`, backgroundColor: progressColor },
              ]}
            />
          </View>
        </View>

        <View style={styles.goalFooter}>
          <Text style={styles.goalDate}>
            {item.formattedStartDate} até {item.formattedEndDate}
          </Text>
          {!item.isExpired && item.daysRemaining >= 0 && (
            <Text style={styles.goalDays}>
              {item.daysRemaining === 0
                ? 'Termina hoje'
                : item.daysRemaining === 1
                ? '1 dia restante'
                : `${item.daysRemaining} dias restantes`}
            </Text>
          )}
        </View>

        {item.description && (
          <Text style={styles.goalDescription}>{item.description}</Text>
        )}
      </TouchableOpacity>
    );
  };

  if (loading && goals.length === 0) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>Carregando...</Text>
      </View>
    );
  }

  const filteredGoals = getFilteredGoals();
  const activeCount = goals.filter(g => !g.isCompleted && !g.isExpired).length;
  const completedCount = goals.filter(g => g.isCompleted).length;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header com estatísticas */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{goals.length}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
        <View style={[styles.statCard, styles.statCardActive]}>
          <Text style={styles.statNumber}>{activeCount}</Text>
          <Text style={styles.statLabel}>Ativas</Text>
        </View>
        <View style={[styles.statCard, styles.statCardCompleted]}>
          <Text style={styles.statNumber}>{completedCount}</Text>
          <Text style={styles.statLabel}>Concluídas</Text>
        </View>
      </View>

      {/* Filtros */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterButton, filter === 'all' && styles.filterButtonActive]}
          onPress={() => setFilter('all')}
        >
          <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>
            Todas
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterButton, filter === 'active' && styles.filterButtonActive]}
          onPress={() => setFilter('active')}
        >
          <Text style={[styles.filterText, filter === 'active' && styles.filterTextActive]}>
            Ativas
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterButton, filter === 'completed' && styles.filterButtonActive]}
          onPress={() => setFilter('completed')}
        >
          <Text style={[styles.filterText, filter === 'completed' && styles.filterTextActive]}>
            Finalizadas
          </Text>
        </TouchableOpacity>
      </View>

      {/* Lista de metas */}
      {filteredGoals.length > 0 ? (
        <FlatList
          data={filteredGoals}
          keyExtractor={item => item.id}
          renderItem={renderGoal}
          contentContainerStyle={styles.listContent}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>🎯</Text>
          <Text style={[styles.emptyText, { color: theme.colors.text }]}>
            {filter === 'all'
              ? 'Nenhuma meta criada'
              : filter === 'active'
              ? 'Nenhuma meta ativa'
              : 'Nenhuma meta finalizada'}
          </Text>
          <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
            {filter === 'all'
              ? 'Crie sua primeira meta financeira'
              : filter === 'active'
              ? 'Crie novas metas para acompanhar'
              : 'Complete suas metas ativas'}
          </Text>
        </View>
      )}

      {/* Botão adicionar */}
      {user && (
        <TouchableOpacity 
          style={styles.fab} 
          onPress={() => {
            setSelectedGoal(null);
            setModalVisible(true);
          }}
        >
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      )}

      {/* Modal de nova/editar meta */}
      {user && (
        <GoalModal
          visible={modalVisible}
          userId={user.id}
          goal={selectedGoal}
          categories={categories}
          onClose={handleCloseModal}
          onSuccess={loadData}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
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
  statsContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  statCard: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  statCardActive: {
    backgroundColor: '#E8F5E9',
  },
  statCardCompleted: {
    backgroundColor: '#FFF3E0',
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    color: '#757575',
    fontWeight: '600',
  },
  filterContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 8,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  filterButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
  },
  filterButtonActive: {
    backgroundColor: '#F57C00',
  },
  filterText: {
    fontSize: 13,
    color: '#757575',
    fontWeight: '600',
  },
  filterTextActive: {
    color: '#FFF',
  },
  listContent: {
    padding: 16,
  },
  goalCard: {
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
  goalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  goalIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  goalIconText: {
    fontSize: 24,
  },
  goalInfo: {
    flex: 1,
  },
  goalName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 4,
  },
  goalType: {
    fontSize: 13,
    color: '#757575',
  },
  completedBadge: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  completedBadgeText: {
    fontSize: 12,
    color: '#FFF',
    fontWeight: '600',
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginBottom: 12,
  },
  categoryBadgeText: {
    fontSize: 13,
    color: '#FFF',
    fontWeight: '600',
  },
  goalProgress: {
    marginBottom: 12,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressText: {
    fontSize: 14,
    color: '#424242',
    fontWeight: '600',
  },
  progressPercentage: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  goalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  goalDate: {
    fontSize: 13,
    color: '#757575',
  },
  goalDays: {
    fontSize: 13,
    color: '#F57C00',
    fontWeight: '600',
  },
  goalDescription: {
    fontSize: 14,
    color: '#616161',
    marginTop: 12,
    fontStyle: 'italic',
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
    color: '#424242',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#757575',
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F57C00',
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
