// src/screens/RecurrencesScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { DatabaseService } from '../database';
import NotificationService from '../services/NotificationService';
import PreferencesService from '../services/PreferencesService';
import { ToastService } from '../services/ToastService';
import RecurringRuleModal from '../components/RecurringRuleModal';
import RecurrenceFiltersModal, { RecurrenceFilterValues } from '../components/RecurrenceFiltersModal';
import { parseMoneyToNumber, formatNumberToCurrency, formatNumberToMoney } from '../utils/currency';
import MoneyInput from '../components/common/MoneyInput';
import type RecurringRule from '../database/models/RecurringRule';
import type { User } from '../database/models/User';
import type { Account } from '../database/models/Account';
import type { Category } from '../database/models/Category';
import type CreditCard from '../database/models/CreditCard';
import { TransactionType } from '../constants/enums';
import { useTheme } from '../hooks/useTheme';

export default function RecurrencesScreen({ navigation }: any) {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [rules, setRules] = useState<RecurringRule[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [creditCards, setCreditCards] = useState<CreditCard[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive'>('active');
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedRule, setSelectedRule] = useState<RecurringRule | null>(null);
  const [pendingRules, setPendingRules] = useState<RecurringRule[]>([]);
  const [confirmModalVisible, setConfirmModalVisible] = useState(false);
  const [ruleToConfirm, setRuleToConfirm] = useState<RecurringRule | null>(null);
  const [confirmedAmount, setConfirmedAmount] = useState('');
  const [earlyProcessModalVisible, setEarlyProcessModalVisible] = useState(false);
  const [ruleToProcessEarly, setRuleToProcessEarly] = useState<RecurringRule | null>(null);
  const [earlyProcessDate, setEarlyProcessDate] = useState('');
  const [earlyProcessAmount, setEarlyProcessAmount] = useState(0);
  const [filtersModalVisible, setFiltersModalVisible] = useState(false);
  const [activeFilters, setActiveFilters] = useState<RecurrenceFilterValues>({});

  useEffect(() => {
    loadData();

    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });

    return unsubscribe;
  }, [navigation]);

  const scheduleNotificationsForRecurrences = async (activeRules: RecurringRule[]) => {
    try {
      const prefs = await PreferencesService.getNotificationPreferences();
      
      if (!prefs.recurringNotifications) {
        console.log('🔕 Notificações de recorrências desativadas pelo usuário');
        return;
      }

      const now = Date.now();
      const rulesToNotify = activeRules.filter(
        rule => rule.nextOccurrenceDate > now,
      );

      rulesToNotify.forEach(rule => {
        const nextDate = new Date(rule.nextOccurrenceDate);
        
        console.log(
          `🔔 Agendando notificação para recorrência "${rule.name}" em ${nextDate.toLocaleDateString()}`,
        );

        NotificationService.scheduleRecurringReminder(
          rule.id,
          rule.name,
          nextDate,
          rule.amount,
        );
      });

      if (rulesToNotify.length > 0) {
        console.log(`✅ ${rulesToNotify.length} notificações de recorrência agendadas`);
      }
    } catch (error) {
      console.error('❌ Erro ao agendar notificações de recorrência:', error);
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

      const [userAccounts, userCreditCards, userCategories] = await Promise.all([
        DatabaseService.getUserAccounts(currentUser.id, false),
        DatabaseService.getUserCreditCards(currentUser.id, true),
        DatabaseService.getUserCategories(currentUser.id),
      ]);

      setAccounts(userAccounts);
      setCreditCards(userCreditCards);
      setCategories(userCategories);

      const userRules = await DatabaseService.getUserRecurringRules(currentUser.id, false);
      setRules(userRules);

      const pending = await DatabaseService.getPendingConfirmationRules(currentUser.id);
      setPendingRules(pending);

      const activeRules = userRules.filter(r => r.isActive);
      await scheduleNotificationsForRecurrences(activeRules);

      console.log(`🔄 ${userRules.length} regras de recorrência carregadas`);
      console.log(`⏳ ${pending.length} regras aguardando confirmação`);
    } catch (error) {
      console.error('❌ Erro ao carregar recorrências:', error);
      Alert.alert('Erro', 'Não foi possível carregar as recorrências');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteRule = async (ruleId: string, ruleName: string) => {
    Alert.alert(
      'Desativar Recorrência',
      `Tem certeza que deseja desativar "${ruleName}"?\n\nAs transações já criadas não serão afetadas.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Desativar',
          style: 'destructive',
          onPress: async () => {
            try {
              await DatabaseService.deleteRecurringRule(ruleId);
              
              NotificationService.cancelRecurringNotification(ruleId);
              console.log(`🔔 Notificação cancelada para recorrência ${ruleId}`);
              
              await loadData();
              Alert.alert('✅ Sucesso', 'Recorrência desativada!');
            } catch (error) {
              console.error('❌ Erro ao desativar recorrência:', error);
              Alert.alert('Erro', 'Não foi possível desativar a recorrência');
            }
          },
        },
      ]
    );
  };

  const handleEditRule = (rule: RecurringRule) => {
    setSelectedRule(rule);
    setModalVisible(true);
  };

  const handleCreateRule = () => {
    setSelectedRule(null);
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    setSelectedRule(null);
  };

  const handleConfirmRule = (rule: RecurringRule) => {
    setRuleToConfirm(rule);
    setConfirmedAmount(formatNumberToMoney(rule.amount));
    setConfirmModalVisible(true);
  };

  const handleConfirmAndProcess = async () => {
    if (!ruleToConfirm) return;

    const amount = parseMoneyToNumber(confirmedAmount);
    if (!amount || amount <= 0) {
      Alert.alert('Erro', 'Informe um valor válido maior que zero');
      return;
    }

    try {
      setLoading(true);
      await DatabaseService.confirmAndProcessRule(ruleToConfirm.id, amount);
      
      NotificationService.cancelRecurringNotification(ruleToConfirm.id);
      console.log(`🔔 Notificação cancelada para recorrência ${ruleToConfirm.id}`);
      
      Alert.alert('✅ Sucesso', 'Transação criada!');
      setConfirmModalVisible(false);
      setRuleToConfirm(null);
      await loadData();
    } catch (error) {
      console.error('❌ Erro ao confirmar recorrência:', error);
      Alert.alert('Erro', 'Não foi possível criar a transação');
    } finally {
      setLoading(false);
    }
  };

  const handleEarlyProcess = (rule: RecurringRule) => {
    const today = new Date();
    const todayStr = today.toLocaleDateString('pt-BR').split('/').join('/');
    
    setRuleToProcessEarly(rule);
    setEarlyProcessDate(todayStr);
    setEarlyProcessAmount(rule.amount);
    setEarlyProcessModalVisible(true);
  };

  const formatDateInput = (text: string): string => {
    const numbers = text.replace(/\D/g, '');
    
    if (numbers.length <= 2) {
      return numbers;
    } else if (numbers.length <= 4) {
      return `${numbers.slice(0, 2)}/${numbers.slice(2)}`;
    } else {
      return `${numbers.slice(0, 2)}/${numbers.slice(2, 4)}/${numbers.slice(4, 8)}`;
    }
  };

  const parseDateDDMMYYYY = (dateStr: string): Date | null => {
    const parts = dateStr.split('/');
    if (parts.length !== 3) return null;
    
    const day = parseInt(parts[0]);
    const month = parseInt(parts[1]) - 1;
    const year = parseInt(parts[2]);
    
    if (isNaN(day) || isNaN(month) || isNaN(year)) return null;
    if (day < 1 || day > 31 || month < 0 || month > 11 || year < 2000) return null;
    
    return new Date(year, month, day, 12, 0, 0);
  };

  const handleConfirmEarlyProcess = async () => {
    if (!ruleToProcessEarly) return;

    if (!earlyProcessAmount || earlyProcessAmount <= 0) {
      Alert.alert('Erro', 'Informe um valor válido maior que zero');
      return;
    }

    const selectedDate = parseDateDDMMYYYY(earlyProcessDate);
    if (!selectedDate) {
      Alert.alert('Erro', 'Data inválida. Use o formato DD/MM/AAAA');
      return;
    }

    const nextOccurrence = new Date(ruleToProcessEarly.nextOccurrenceDate);
    
    if (selectedDate > nextOccurrence) {
      Alert.alert('Erro', 'A data antecipada deve ser anterior ou igual à próxima ocorrência');
      return;
    }

    try {
      setLoading(true);
      
      await DatabaseService.processRecurrenceEarly(
        ruleToProcessEarly.id,
        selectedDate.getTime(),
        earlyProcessAmount
      );
      
      NotificationService.cancelRecurringNotification(ruleToProcessEarly.id);
      
      ToastService.success('Pagamento antecipado realizado!');
      setEarlyProcessModalVisible(false);
      setRuleToProcessEarly(null);
      await loadData();
    } catch (error) {
      console.error('❌ Erro ao processar antecipadamente:', error);
      Alert.alert('Erro', 'Não foi possível processar o pagamento antecipado');
    } finally {
      setLoading(false);
    }
  };

  const handleProcessRules = async () => {
    if (!user) return;

    Alert.alert(
      'Processar Recorrências',
      'Deseja processar todas as recorrências pendentes agora?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Processar',
          onPress: async () => {
            try {
              setLoading(true);
              const transactions = await DatabaseService.processAllRecurringRules(user.id);
              
              if (transactions.length > 0) {
                transactions.forEach(txn => {
                  if (txn.recurrenceRuleId) {
                    NotificationService.cancelRecurringNotification(txn.recurrenceRuleId);
                  }
                });
                console.log(`🔔 ${transactions.length} notificações de recorrência canceladas`);
              }
              
              if (transactions.length > 0) {
                Alert.alert(
                  '✅ Sucesso',
                  `${transactions.length} transação(ões) criada(s)!`
                );
              } else {
                Alert.alert('ℹ️ Informação', 'Nenhuma recorrência pendente para processar');
              }
              
              await loadData();
            } catch (error) {
              console.error('❌ Erro ao processar recorrências:', error);
              Alert.alert('Erro', 'Não foi possível processar as recorrências');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleApplyFilters = (filters: RecurrenceFilterValues) => {
    setActiveFilters(filters);
  };

  const handleClearFilters = () => {
    setActiveFilters({});
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (activeFilters.searchText) count++;
    if (activeFilters.categoryId) count++;
    if (activeFilters.accountId) count++;
    if (activeFilters.creditCardId) count++;
    return count;
  };

  const getFilteredRules = () => {
    let filtered = rules;

    if (filter === 'active') {
      filtered = filtered.filter(r => r.isActive);
    } else if (filter === 'inactive') {
      filtered = filtered.filter(r => !r.isActive);
    }

    if (activeFilters.searchText) {
      const searchLower = activeFilters.searchText.toLowerCase();
      filtered = filtered.filter(r => 
        r.name.toLowerCase().includes(searchLower) ||
        (r.description && r.description.toLowerCase().includes(searchLower))
      );
    }

    if (activeFilters.categoryId) {
      filtered = filtered.filter(r => r.categoryId === activeFilters.categoryId);
    }

    if (activeFilters.accountId) {
      filtered = filtered.filter(r => r.accountId === activeFilters.accountId);
    }

    if (activeFilters.creditCardId) {
      filtered = filtered.filter(r => r.creditCardId === activeFilters.creditCardId);
    }

    return filtered;
  };

  const getTypeColor = (type: number) => {
    return type === TransactionType.INCOME ? '#4CAF50' : '#F44336';
  };

  const getTypeLabel = (type: number) => {
    return type === TransactionType.INCOME ? 'Receita' : 'Despesa';
  };

  const formatNextDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    today.setHours(0, 0, 0, 0);
    tomorrow.setHours(0, 0, 0, 0);
    date.setHours(0, 0, 0, 0);

    if (date.getTime() === today.getTime()) {
      return 'Hoje';
    } else if (date.getTime() === tomorrow.getTime()) {
      return 'Amanhã';
    } else if (date < today) {
      return 'Vencida';
    } else {
      return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
    }
  };

  const renderRule = ({ item }: { item: RecurringRule }) => {
    const account = accounts.find(a => a.id === item.accountId);
    const creditCard = item.creditCardId ? creditCards.find(c => c.id === item.creditCardId) : null;
    const category = item.categoryId ? categories.find(c => c.id === item.categoryId) : null;
    const typeColor = getTypeColor(item.type);
    const nextDate = formatNextDate(item.nextOccurrenceDate);
    const isOverdue = item.nextOccurrenceDate < Date.now() && item.isActive;

    // Calcular data da última ocorrência se tiver limite
    let lastOccurrenceDate: string | null = null;
    if (item.maxOccurrences && item.maxOccurrences > 0) {
      const lastDate = DatabaseService.calculateLastOccurrenceDate(
        new Date(item.startDate),
        item.frequency,
        item.intervalValue,
        item.maxOccurrences,
      );
      lastOccurrenceDate = lastDate.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    }

    return (
      <TouchableOpacity
        style={[styles.ruleCard, !item.isActive && styles.ruleCardInactive, { backgroundColor: theme.colors.card }]}
        onPress={() => item.isActive && handleEditRule(item)}
        onLongPress={() => item.isActive && handleDeleteRule(item.id, item.name)}
        activeOpacity={0.7}
      >
        <View style={styles.ruleHeader}>
          <View style={styles.ruleInfo}>
            <Text style={[styles.ruleName, { color: theme.colors.text }]}>{item.name}</Text>
            <View style={styles.ruleMetaRow}>
              <View style={[styles.typeBadge, { backgroundColor: typeColor }]}>
                <Text style={styles.typeBadgeText}>{getTypeLabel(item.type)}</Text>
              </View>
              <View style={styles.frequencyBadge}>
                <Text style={styles.frequencyBadgeText}>
                  🔄 {item.getFrequencyLabel()}
                </Text>
              </View>
            </View>
          </View>
          <View style={styles.amountContainer}>
            <Text style={[styles.amount, { color: typeColor }]}>
              {formatNumberToCurrency(item.amount)}
            </Text>
          </View>
        </View>

        {item.description && (
          <Text style={styles.description} numberOfLines={2}>
            {item.description}
          </Text>
        )}

        <View style={styles.detailsRow}>
          {creditCard ? (
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Cartão:</Text>
              <Text style={styles.detailValue} numberOfLines={1}>
                {creditCard.name}
              </Text>
            </View>
          ) : account ? (
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Conta:</Text>
              <Text style={styles.detailValue} numberOfLines={1}>
                {account.name}
              </Text>
            </View>
          ) : null}
          {category && (
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Categoria:</Text>
              <Text style={styles.detailValue} numberOfLines={1}>
                {category.icon} {category.name}
              </Text>
            </View>
          )}
        </View>

        {item.isActive && (
          <View style={styles.nextOccurrenceContainer}>
            <View style={styles.nextOccurrenceInfo}>
              <View style={styles.nextOccurrence}>
                <Text style={styles.nextLabel}>Próxima:</Text>
                <Text style={[styles.nextDate, isOverdue && styles.nextDateOverdue]}>
                  {isOverdue && '⚠️ '}
                  {nextDate}
                </Text>
              </View>
              {lastOccurrenceDate && (
                <View style={styles.nextOccurrence}>
                  <Text style={styles.nextLabel}>Última:</Text>
                  <Text style={styles.lastDate}>{lastOccurrenceDate}</Text>
                  <Text style={styles.occurrenceBadge}>📊 {item.maxOccurrences}x</Text>
                </View>
              )}
            </View>
            
            <TouchableOpacity
              style={styles.earlyProcessButton}
              onPress={() => handleEarlyProcess(item)}
            >
              <Text style={styles.earlyProcessButtonText}>📅 Antecipar</Text>
            </TouchableOpacity>
          </View>
        )}

        {!item.isActive && (
          <View style={styles.inactiveBadge}>
            <Text style={styles.inactiveBadgeText}>❌ Desativada</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  if (loading && rules.length === 0) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>Carregando...</Text>
      </View>
    );
  }

  const filteredRules = getFilteredRules();
  const activeCount = rules.filter(r => r.isActive).length;
  const inactiveCount = rules.filter(r => !r.isActive).length;
  const pendingCount = rules.filter(r => r.isActive && r.nextOccurrenceDate <= Date.now()).length;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.statsContainer, { backgroundColor: theme.colors.card, borderBottomColor: theme.colors.border }]}>
        <View style={[styles.statCard, { backgroundColor: theme.colors.background }]}>
          <Text style={[styles.statNumber, { color: theme.colors.text }]}>{rules.length}</Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Total</Text>
        </View>
        <View style={[styles.statCard, styles.statCardActive, { backgroundColor: theme.colors.successLight }]}>
          <Text style={[styles.statNumber, { color: theme.colors.text }]}>{activeCount}</Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Ativas</Text>
        </View>
        <View style={[styles.statCard, styles.statCardPending, { backgroundColor: theme.colors.warningLight }]}>
          <Text style={[styles.statNumber, { color: theme.colors.text }]}>{pendingCount + pendingRules.length}</Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Pendentes</Text>
        </View>
      </View>

      {getActiveFiltersCount() > 0 && (
        <View style={[styles.activeFiltersBar, { backgroundColor: theme.colors.primary + '20', borderBottomColor: theme.colors.border }]}>
          <Text style={[styles.activeFiltersText, { color: theme.colors.primary }]}>
            🔍 {getActiveFiltersCount()} {getActiveFiltersCount() === 1 ? 'filtro ativo' : 'filtros ativos'}
          </Text>
          <TouchableOpacity onPress={handleClearFilters}>
            <Text style={[styles.clearFiltersText, { color: theme.colors.primary }]}>Limpar</Text>
          </TouchableOpacity>
        </View>
      )}

      {pendingRules.length > 0 && (
        <View style={[styles.confirmationSection, { backgroundColor: theme.colors.warningLight, borderBottomColor: theme.colors.border }]}>
          <Text style={styles.confirmationTitle}>
            ⏳ {pendingRules.length} aguardando confirmação
          </Text>
          {pendingRules.map(rule => {
            const account = accounts.find(a => a.id === rule.accountId);
            const typeColor = getTypeColor(rule.type);
            return (
              <TouchableOpacity
                key={rule.id}
                style={[styles.confirmationCard, { backgroundColor: theme.colors.card }]}
                onPress={() => handleConfirmRule(rule)}
              >
                <View style={styles.confirmationCardContent}>
                  <Text style={[styles.confirmationCardName, { color: theme.colors.text }]}>{rule.name}</Text>
                  <Text style={[styles.confirmationCardAccount, { color: theme.colors.textSecondary }]}>
                    {account?.name} • {rule.getFrequencyLabel()}
                  </Text>
                </View>
                <View style={styles.confirmationCardRight}>
                  <Text style={[styles.confirmationCardAmount, { color: typeColor }]}>
                    {formatNumberToCurrency(rule.amount)}
                  </Text>
                  <Text style={styles.confirmationCardButton}>✏️ Confirmar</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      <View style={[styles.filterContainer, { backgroundColor: theme.colors.card, borderBottomColor: theme.colors.border }]}>
        <View style={styles.filterRow}>
          <View style={styles.filterButtons}>
          <TouchableOpacity
            style={[styles.filterButton, { backgroundColor: theme.colors.background }, filter === 'all' && styles.filterButtonActive]}
            onPress={() => setFilter('all')}
          >
            <Text style={[styles.filterText, { color: theme.colors.textSecondary }, filter === 'all' && styles.filterTextActive]}>
              Todas
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, { backgroundColor: theme.colors.background }, filter === 'active' && styles.filterButtonActive]}
            onPress={() => setFilter('active')}
          >
            <Text style={[styles.filterText, { color: theme.colors.textSecondary }, filter === 'active' && styles.filterTextActive]}>
              Ativas
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, { backgroundColor: theme.colors.background }, filter === 'inactive' && styles.filterButtonActive]}
            onPress={() => setFilter('inactive')}
          >
            <Text style={[styles.filterText, { color: theme.colors.textSecondary }, filter === 'inactive' && styles.filterTextActive]}>
              Inativas
            </Text>
          </TouchableOpacity>
          </View>
          
          <TouchableOpacity 
            style={[styles.filterIconButton, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}
            onPress={() => setFiltersModalVisible(true)}
          >
            <Text style={styles.filterIcon}>🔍</Text>
            {getActiveFiltersCount() > 0 && (
              <View style={[styles.filterBadge, { backgroundColor: theme.colors.primary }]}>
                <Text style={styles.filterBadgeText}>{getActiveFiltersCount()}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {pendingCount > 0 && (
          <TouchableOpacity style={styles.processButton} onPress={handleProcessRules}>
            <Text style={styles.processButtonText}>⚡ Processar Agora</Text>
          </TouchableOpacity>
        )}
      </View>

      {filteredRules.length > 0 ? (
        <FlatList
          data={filteredRules}
          keyExtractor={item => item.id}
          renderItem={renderRule}
          contentContainerStyle={styles.listContent}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>🔄</Text>
          <Text style={[styles.emptyText, { color: theme.colors.text }]}>
            {filter === 'all'
              ? 'Nenhuma recorrência criada'
              : filter === 'active'
              ? 'Nenhuma recorrência ativa'
              : 'Nenhuma recorrência inativa'}
          </Text>
          <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
            {filter === 'all'
              ? 'Crie recorrências para transações que se repetem'
              : filter === 'active'
              ? 'Crie novas recorrências para automatizar suas finanças'
              : 'Suas recorrências desativadas aparecerão aqui'}
          </Text>
        </View>
      )}

      <TouchableOpacity style={[styles.fab, { backgroundColor: theme.colors.primary }]} onPress={handleCreateRule}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {user && (
        <RecurringRuleModal
          visible={modalVisible}
          userId={user.id}
          rule={selectedRule}
          accounts={accounts}
          creditCards={creditCards}
          categories={categories}
          onClose={handleCloseModal}
          onSave={loadData}
        />
      )}

      <RecurrenceFiltersModal
        visible={filtersModalVisible}
        onClose={() => setFiltersModalVisible(false)}
        onApply={handleApplyFilters}
        categories={categories}
        accounts={accounts}
        creditCards={creditCards}
        currentFilters={activeFilters}
      />

      <Modal
        visible={confirmModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.card }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Confirmar Recorrência</Text>
            
            {ruleToConfirm && (
              <>
                <Text style={[styles.modalLabel, { color: theme.colors.text }]}>{ruleToConfirm.name}</Text>
                <Text style={[styles.modalHint, { color: theme.colors.textSecondary }]}>
                  📅 {new Date(ruleToConfirm.nextOccurrenceDate).toLocaleDateString('pt-BR')}
                </Text>
                
                <Text style={[styles.modalInputLabel, { color: theme.colors.text }]}>Valor:</Text>
                <TextInput
                  style={[styles.modalInput, { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.primary }]}
                  value={confirmedAmount}
                  onChangeText={setConfirmedAmount}
                  keyboardType="decimal-pad"
                  placeholder="0,00"
                  placeholderTextColor={theme.colors.textSecondary}
                  autoFocus
                  selectTextOnFocus
                />
                <Text style={[styles.modalInputHint, { color: theme.colors.textSecondary }]}>
                  💡 Use vírgula para centavos (ex: 1234,56)
                </Text>
                
                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.modalButtonCancel]}
                    onPress={() => setConfirmModalVisible(false)}
                  >
                    <Text style={styles.modalButtonText}>Cancelar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.modalButtonConfirm]}
                    onPress={handleConfirmAndProcess}
                    disabled={loading}
                  >
                    <Text style={[styles.modalButtonText, styles.modalButtonTextConfirm]}>
                      {loading ? 'Criando...' : 'Confirmar'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      <Modal
        visible={earlyProcessModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setEarlyProcessModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.card }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Processar Antecipado</Text>
            
            {ruleToProcessEarly && (
              <>
                <Text style={[styles.modalLabel, { color: theme.colors.text }]}>{ruleToProcessEarly.name}</Text>
                <Text style={[styles.modalHint, { color: theme.colors.textSecondary }]}>
                  📅 Vencimento: {new Date(ruleToProcessEarly.nextOccurrenceDate).toLocaleDateString('pt-BR')}
                </Text>
                
                <Text style={[styles.modalInputLabel, { color: theme.colors.text }]}>Data do pagamento:</Text>
                <TextInput
                  style={[styles.modalInput, { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.primary }]}
                  value={earlyProcessDate}
                  onChangeText={(text) => setEarlyProcessDate(formatDateInput(text))}
                  placeholder="DD/MM/AAAA"
                  placeholderTextColor={theme.colors.textSecondary}
                  keyboardType="number-pad"
                  maxLength={10}
                />
                <Text style={[styles.modalInputHint, { color: theme.colors.textSecondary }]}>
                  💡 Digite no formato: 08/11/2025
                </Text>
                
                <View style={{ marginTop: 8 }}>
                  <Text style={[styles.modalInputLabel, { color: theme.colors.text }]}>Valor:</Text>
                  <MoneyInput
                    value={earlyProcessAmount}
                    onChangeText={setEarlyProcessAmount}
                    autoFocus={false}
                    showCurrency={true}
                  />
                </View>
                
                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.modalButtonCancel]}
                    onPress={() => setEarlyProcessModalVisible(false)}
                  >
                    <Text style={styles.modalButtonText}>Cancelar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.modalButtonConfirm]}
                    onPress={handleConfirmEarlyProcess}
                    disabled={loading}
                  >
                    <Text style={[styles.modalButtonText, styles.modalButtonTextConfirm]}>
                      {loading ? 'Processando...' : 'Confirmar'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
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
  statCardPending: {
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
  activeFiltersBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  activeFiltersText: {
    fontSize: 14,
    fontWeight: '600',
  },
  clearFiltersText: {
    fontSize: 14,
    fontWeight: 'bold',
    textDecorationLine: 'underline',
  },
  filterContainer: {
    padding: 16,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    gap: 12,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterButtons: {
    flex: 1,
    flexDirection: 'row',
    gap: 8,
  },
  filterIconButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  filterIcon: {
    fontSize: 20,
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#9C27B0',
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterBadgeText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#FFF',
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
    backgroundColor: '#9C27B0',
  },
  filterText: {
    fontSize: 13,
    color: '#757575',
    fontWeight: '600',
  },
  filterTextActive: {
    color: '#FFF',
  },
  processButton: {
    backgroundColor: '#FF9800',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 24,
    alignItems: 'center',
  },
  processButtonText: {
    fontSize: 14,
    color: '#FFF',
    fontWeight: 'bold',
  },
  listContent: {
    padding: 16,
  },
  ruleCard: {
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
  ruleCardInactive: {
    opacity: 0.6,
  },
  ruleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  ruleInfo: {
    flex: 1,
    marginRight: 12,
  },
  ruleName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 8,
  },
  ruleMetaRow: {
    flexDirection: 'row',
    gap: 8,
  },
  typeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  typeBadgeText: {
    fontSize: 12,
    color: '#FFF',
    fontWeight: '600',
  },
  frequencyBadge: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  frequencyBadgeText: {
    fontSize: 12,
    color: '#1976D2',
    fontWeight: '600',
  },
  amountContainer: {
    justifyContent: 'center',
  },
  amount: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  description: {
    fontSize: 14,
    color: '#616161',
    marginBottom: 12,
    fontStyle: 'italic',
  },
  detailsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    color: '#757575',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 14,
    color: '#424242',
    fontWeight: '600',
  },
  nextOccurrenceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  nextOccurrenceInfo: {
    flex: 1,
    gap: 4,
  },
  nextOccurrence: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nextLabel: {
    fontSize: 13,
    color: '#757575',
  },
  nextDate: {
    fontSize: 14,
    color: '#9C27B0',
    fontWeight: 'bold',
  },
  nextDateOverdue: {
    color: '#F44336',
  },
  lastDate: {
    fontSize: 13,
    color: '#757575',
    fontWeight: '600',
  },
  occurrenceBadge: {
    fontSize: 11,
    color: '#9C27B0',
    fontWeight: 'bold',
    backgroundColor: '#F3E5F5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  earlyProcessButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  earlyProcessButtonText: {
    fontSize: 12,
    color: '#FFF',
    fontWeight: 'bold',
  },
  inactiveBadge: {
    marginTop: 12,
    alignSelf: 'flex-start',
    backgroundColor: '#FFEBEE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  inactiveBadgeText: {
    fontSize: 12,
    color: '#F44336',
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
    color: '#424242',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#757575',
    textAlign: 'center',
  },
  confirmationSection: {
    backgroundColor: '#FFF3E0',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  confirmationTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#F57C00',
    marginBottom: 12,
  },
  confirmationCard: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    alignItems: 'center',
  },
  confirmationCardContent: {
    flex: 1,
  },
  confirmationCardName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 4,
  },
  confirmationCardAccount: {
    fontSize: 13,
    color: '#757575',
  },
  confirmationCardRight: {
    alignItems: 'flex-end',
  },
  confirmationCardAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  confirmationCardButton: {
    fontSize: 13,
    color: '#F57C00',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 24,
    width: '85%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 16,
    textAlign: 'center',
  },
  modalLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#424242',
    marginBottom: 8,
  },
  modalHint: {
    fontSize: 14,
    color: '#757575',
    marginBottom: 20,
  },
  modalInputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#424242',
    marginBottom: 8,
  },
  modalInput: {
    borderWidth: 2,
    borderColor: '#9C27B0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#212121',
    marginBottom: 8,
  },
  modalInputHint: {
    fontSize: 12,
    color: '#757575',
    textAlign: 'center',
    marginBottom: 16,
    fontStyle: 'italic',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalButtonCancel: {
    backgroundColor: '#F5F5F5',
  },
  modalButtonConfirm: {
    backgroundColor: '#9C27B0',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#757575',
  },
  modalButtonTextConfirm: {
    color: '#FFF',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#9C27B0',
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
