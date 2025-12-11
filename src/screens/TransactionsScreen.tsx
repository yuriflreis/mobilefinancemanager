import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SectionList,
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
} from 'react-native';
import { DatabaseService } from '../database';
import { ExportService } from '../services/ExportService';
import { ToastService } from '../services/ToastService';
import TransactionModal from '../components/TransactionModal';
import FiltersModal, { FilterValues } from '../components/FiltersModal';
import TransferModal from '../components/TransferModal';
import CategoryModal from '../components/CategoryModal';
import MoneyInput from '../components/common/MoneyInput';
import FormInput from '../components/common/FormInput';
import AccountDropdown from '../components/common/AccountDropdown';
import { AccountsBalanceSummary, CategoryDropdown } from '../components/common';
import type { Transaction } from '../database/models/Transaction';
import type { Account } from '../database/models/Account';
import type { Category } from '../database/models/Category';
import type { User } from '../database/models/User';
import { TransactionType, CategoryType } from '../constants/enums';
import { useTheme } from '../hooks/useTheme';

export default function TransactionsScreen({ navigation }: any) {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [filtersModalVisible, setFiltersModalVisible] = useState(false);
  const [transferModalVisible, setTransferModalVisible] = useState(false);
  const [editTransferModalVisible, setEditTransferModalVisible] = useState(false); // ✅ NOVO
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null);
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>('all');

  // Filtros avançados
  const [appliedFilters, setAppliedFilters] = useState<FilterValues>({
    period: 'all',
  });

  // 📅 PERÍODO DE EXIBIÇÃO (padrão: últimos 7 dias)
  const [startDate, setStartDate] = useState<Date>(() => {
    const date = new Date();
    date.setDate(date.getDate() - 6); // 7 dias atrás (incluindo hoje)
    date.setHours(0, 0, 0, 0);
    return date;
  });
  const [endDate, setEndDate] = useState<Date>(() => {
    const date = new Date();
    date.setHours(23, 59, 59, 999);
    return date;
  });

  // Estados do modal de período
  const [periodModalVisible, setPeriodModalVisible] = useState(false);
  const [tempStartDate, setTempStartDate] = useState<Date>(startDate);
  const [tempEndDate, setTempEndDate] = useState<Date>(endDate);
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());

  // Form states - MUDANÇA: amount agora é number
  const [selectedAccount, setSelectedAccount] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [transactionType, setTransactionType] = useState<number>(
    TransactionType.EXPENSE,
  );
  const [amount, setAmount] = useState<number>(0); // MUDANÇA: de string para number
  const [description, setDescription] = useState('');
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showValues, setShowValues] = useState(false);

  useEffect(() => {
    loadData();

    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });

    return unsubscribe;
  }, [navigation]);

  // 🔄 Recarregar ao mudar período ou tipo de data
  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [startDate, endDate, appliedFilters.dateFilterType]);

  const loadData = async () => {
    try {
      setLoading(true);

      const currentUser = await DatabaseService.getCurrentUser();
      if (!currentUser) {
        Alert.alert('Erro', 'Usuário não encontrado');
        return;
      }

      setUser(currentUser);

      const userAccounts = await DatabaseService.getUserAccounts(
        currentUser.id,
      );
      setAccounts(userAccounts);

      const userCategories = await DatabaseService.getUserCategories(
        currentUser.id,
      );
      setCategories(userCategories);

      if (userAccounts.length > 0 && !selectedAccount) {
        setSelectedAccount(userAccounts[0].id);
      }

      // 🔥 BUSCAR APENAS TRANSAÇÕES DO PERÍODO SELECIONADO
      const userTransactions = await DatabaseService.getTransactionsByPeriod(
        currentUser.id,
        startDate,
        endDate,
        appliedFilters.dateFilterType || 'transaction',
      );
      setTransactions(userTransactions);

      console.log(`📊 ${userTransactions.length} transações carregadas`);
    } catch (error) {
      console.error('❌ Erro ao carregar dados:', error);
      Alert.alert('Erro', 'Não foi possível carregar as transações');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTransaction = async () => {
    if (!user || !selectedAccount) {
      Alert.alert('Erro', 'Selecione uma conta');
      return;
    }

    // MUDANÇA: Validação simplificada - amount já é number
    if (!amount || amount <= 0) {
      Alert.alert('Erro', 'Informe um valor válido');
      return;
    }

    if (!description.trim()) {
      Alert.alert('Erro', 'Informe uma descrição');
      return;
    }

    try {
      setLoading(true);

      await DatabaseService.createTransaction({
        userId: user.id,
        accountId: selectedAccount,
        categoryId: selectedCategory || undefined,
        type: transactionType,
        amount: amount, // MUDANÇA: Usa direto, já é number
        description: description.trim(),
      });

      setModalVisible(false);
      resetForm();
      await loadData();

      ToastService.success('Transação criada!');
    } catch (error) {
      console.error('❌ Erro ao criar transação:', error);
      Alert.alert('Erro', 'Não foi possível criar a transação');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEditModal = (transaction: Transaction) => {
    setSelectedTransaction(transaction);
    
    // ✅ NOVO: Detectar se é transferência e abrir modal correto
    if (transaction.isTransfer) {
      setEditTransferModalVisible(true);
    } else {
      setEditModalVisible(true);
    }
  };

  const handleCloseEditModal = () => {
    setEditModalVisible(false);
    setEditTransferModalVisible(false); // ✅ NOVO
    setSelectedTransaction(null);
  };

  const handleSaveEdit = () => {
    loadData();
  };

  const handleApplyFilters = (filters: FilterValues) => {
    setAppliedFilters(filters);
  };

  const handleExport = async () => {
    if (filteredTransactions.length === 0) {
      Alert.alert('Aviso', 'Não há transações para exportar');
      return;
    }

    try {
      const summary = ExportService.getExportSummary(filteredTransactions);

      Alert.alert(
        'Exportar Transações',
        `Deseja exportar ${filteredTransactions.length} transações?\n\n${summary}`,
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Exportar',
            onPress: async () => {
              setLoading(true);
              await ExportService.exportTransactionsToCSV(
                filteredTransactions,
                accounts,
                categories,
              );
              setLoading(false);
            },
          },
        ],
      );
    } catch (error) {
      console.error('❌ Erro ao exportar:', error);
      Alert.alert('Erro', 'Não foi possível exportar');
    }
  };

  const resetForm = () => {
    setAmount(0); // MUDANÇA: Reseta para 0
    setDescription('');
    setSelectedCategory('');
    setTransactionType(TransactionType.EXPENSE);
  };

  const handleAddCategory = useCallback(() => {
    setShowCategoryModal(true);
  }, []);

  const handleCategoryCreated = useCallback((categoryId: string) => {
    setSelectedCategory(categoryId);
  }, []);

  const handleCategoryModalClose = useCallback(() => {
    setShowCategoryModal(false);
  }, []);

  // 📅 Funções de formatação e controle de período
  const formatDateShort = (date: Date) => {
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
    });
  };

  const formatDateFull = (date: Date) => {
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const getDaysDifference = (start: Date, end: Date) => {
    const diff = end.getTime() - start.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1;
  };

  const handleQuickPeriod = (days: number) => {
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    const start = new Date();
    start.setDate(start.getDate() - (days - 1));
    start.setHours(0, 0, 0, 0);

    setTempStartDate(start);
    setTempEndDate(end);
  };

  const handleCurrentMonth = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    setTempStartDate(start);
    setTempEndDate(end);
  };

  const handleClosedMonth = () => {
    const start = new Date(selectedYear, selectedMonth, 1, 0, 0, 0, 0);
    const end = new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59, 999);

    setTempStartDate(start);
    setTempEndDate(end);
  };

  const handleApplyPeriod = () => {
    const daysDiff = getDaysDifference(tempStartDate, tempEndDate);

    if (daysDiff > 31) {
      Alert.alert('Período inválido', 'O período máximo é de 31 dias');
      return;
    }

    if (tempStartDate > tempEndDate) {
      Alert.alert(
        'Período inválido',
        'A data inicial deve ser anterior à data final',
      );
      return;
    }

    setStartDate(tempStartDate);
    setEndDate(tempEndDate);
    setPeriodModalVisible(false);
  };

  const getFilteredTransactions = () => {
    let filtered = transactions;

    // FILTRO PRINCIPAL: Excluir transações de cartão de crédito
    filtered = filtered.filter(t => !t.isCreditCard);

    // Filtro por tipo (receita/despesa)
    if (filter === 'income') {
      filtered = filtered.filter(t => t.type === TransactionType.INCOME);
    } else if (filter === 'expense') {
      filtered = filtered.filter(t => t.type === TransactionType.EXPENSE);
    }

    // Filtro por categoria
    if (appliedFilters.categoryId) {
      filtered = filtered.filter(
        t => t.categoryId === appliedFilters.categoryId,
      );
    }

    // Filtro por conta (inclui transferências)
    if (appliedFilters.accountId) {
      filtered = filtered.filter(t => 
        t.accountId === appliedFilters.accountId ||
        t.transferToAccountId === appliedFilters.accountId
      );
    }

    // Filtro por texto
    if (appliedFilters.searchText) {
      const searchLower = appliedFilters.searchText.toLowerCase();
      filtered = filtered.filter(t =>
        t.description.toLowerCase().includes(searchLower),
      );
    }

    // Filtro por valor mínimo
    if (appliedFilters.minAmount !== undefined) {
      filtered = filtered.filter(t => t.amount >= appliedFilters.minAmount!);
    }

    // Filtro por valor máximo
    if (appliedFilters.maxAmount !== undefined) {
      filtered = filtered.filter(t => t.amount <= appliedFilters.maxAmount!);
    }

    // Ordenação por data (considera dateFilterType)
    if (appliedFilters.dateFilterType === 'bank') {
      filtered = [...filtered].sort((a, b) => b.effectiveBankDate - a.effectiveBankDate);
    }

    return filtered;
  };

  const getFilteredCategories = () => {
    return categories.filter(
      c =>
        c.type ===
        (transactionType === TransactionType.INCOME
          ? CategoryType.INCOME
          : CategoryType.EXPENSE),
    );
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (appliedFilters.categoryId) count++;
    if (appliedFilters.accountId) count++;
    if (appliedFilters.searchText) count++;
    if (appliedFilters.minAmount !== undefined) count++;
    if (appliedFilters.maxAmount !== undefined) count++;
    return count;
  };

  // 📊 Agrupar transações por data (estilo extrato bancário)
  const getTransactionSections = useCallback(() => {
    const filtered = getFilteredTransactions();
    const useBankDate = appliedFilters.dateFilterType === 'bank';
    const filteredAccountId = appliedFilters.accountId;
    
    // Agrupar por data
    const groups: { [key: string]: { date: Date; data: Transaction[]; dayMovement: number; endBalance: number } } = {};
    
    filtered.forEach(txn => {
      const effectiveDate = useBankDate ? txn.effectiveBankDate : txn.transactionDate;
      const dateKey = new Date(effectiveDate).toDateString();
      
      if (!groups[dateKey]) {
        groups[dateKey] = {
          date: new Date(effectiveDate),
          data: [],
          dayMovement: 0,
          endBalance: 0,
        };
      }
      
      groups[dateKey].data.push(txn);
      
      // Calcular movimentação do dia
      if (filteredAccountId) {
        if (txn.type === TransactionType.INCOME && txn.accountId === filteredAccountId) {
          groups[dateKey].dayMovement += txn.amount;
        } else if (txn.type === TransactionType.EXPENSE && txn.accountId === filteredAccountId) {
          groups[dateKey].dayMovement -= txn.amount;
        } else if (txn.type === TransactionType.TRANSFER) {
          if (txn.accountId === filteredAccountId) {
            groups[dateKey].dayMovement -= txn.amount;
          }
          if (txn.transferToAccountId === filteredAccountId) {
            groups[dateKey].dayMovement += txn.amount;
          }
        }
      } else {
        if (txn.type === TransactionType.INCOME) {
          groups[dateKey].dayMovement += txn.amount;
        } else if (txn.type === TransactionType.EXPENSE) {
          groups[dateKey].dayMovement -= txn.amount;
        }
      }
    });
    
    // Converter para array e ordenar por data (mais recente primeiro)
    const sortedGroups = Object.values(groups).sort(
      (a, b) => b.date.getTime() - a.date.getTime()
    );
    
    // Calcular saldo atual (da conta filtrada ou total)
    let currentBalance = 0;
    if (filteredAccountId) {
      const account = accounts.find(a => a.id === filteredAccountId);
      currentBalance = account?.currentBalance || 0;
    } else {
      currentBalance = accounts
        .filter(a => a.isActive && a.includeInTotal)
        .reduce((sum, a) => sum + a.currentBalance, 0);
    }
    
    // Calcular saldo final de cada dia (retroativamente)
    let runningBalance = currentBalance;
    sortedGroups.forEach(group => {
      group.endBalance = runningBalance;
      runningBalance -= group.dayMovement; // Subtrai para voltar no tempo
    });
    
    // Ordenar transações dentro de cada grupo
    sortedGroups.forEach(group => {
      group.data.sort((a, b) => {
        const dateA = useBankDate ? a.effectiveBankDate : a.transactionDate;
        const dateB = useBankDate ? b.effectiveBankDate : b.transactionDate;
        return dateB - dateA;
      });
    });
    
    return sortedGroups;
  }, [transactions, appliedFilters, filter, accounts]);

  // Formatar data para exibição no header do grupo
  const formatGroupDate = (date: Date) => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (date.toDateString() === today.toDateString()) {
      return 'Hoje';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Ontem';
    }
    
    return date.toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: '2-digit',
      month: '2-digit',
    });
  };

  // Formatar valor com ocultação
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const formatValue = (value: number) => {
    return showValues ? formatCurrency(value) : 'R$ ••••';
  };

  // Renderizar header da seção (data + movimentação + saldo final)
  const renderSectionHeader = ({ section }: { section: { date: Date; dayMovement: number; endBalance: number } }) => {
    const isMovementPositive = section.dayMovement >= 0;
    return (
      <View style={[styles.sectionHeader, { backgroundColor: theme.colors.background }]}>
        <Text style={[styles.sectionDate, { color: theme.colors.text }]}>
          {formatGroupDate(section.date)}
        </Text>
        <View style={styles.sectionValues}>
          <Text style={[
            styles.sectionMovement,
            { color: isMovementPositive ? '#4CAF50' : '#F44336' }
          ]}>
            {isMovementPositive ? '+' : ''}{formatValue(section.dayMovement)}
          </Text>
          <Text style={[styles.sectionEndBalance, { color: theme.colors.textSecondary }]}>
            Saldo: {formatValue(section.endBalance)}
          </Text>
        </View>
      </View>
    );
  };

  // ✅ NOVO: Calcular impacto no saldo (para modal de criação)
  const calculateBalanceImpact = useCallback(() => {
    const account = accounts.find(a => a.id === selectedAccount);
    if (!account || !amount || amount <= 0) {
      return null;
    }

    const currentBalance = account.currentBalance;

    // Calcular novo saldo
    let projectedBalance = currentBalance;
    if (transactionType === TransactionType.INCOME) {
      projectedBalance += amount;
    } else if (transactionType === TransactionType.EXPENSE) {
      projectedBalance -= amount;
    }

    return {
      current: currentBalance,
      projected: projectedBalance,
      willBeNegative: projectedBalance < 0,
    };
  }, [accounts, selectedAccount, amount, transactionType]);

  const balanceImpact = calculateBalanceImpact();

  const renderTransaction = ({ item }: { item: Transaction }) => {
    const account = accounts.find(a => a.id === item.accountId);
    const category = categories.find(c => c.id === item.categoryId);
    const isIncome = item.type === TransactionType.INCOME;
    const isTransfer = item.type === TransactionType.TRANSFER;

    const toAccount = isTransfer
      ? accounts.find(a => a.id === item.transferToAccountId)
      : null;

    const displayAmount = showValues ? item.formattedAmount : 'R$ ••••';

    return (
      <TouchableOpacity
        style={styles.transactionCard}
        onPress={() => handleOpenEditModal(item)}
        activeOpacity={0.7}
      >
        <View style={styles.transactionHeader}>
          <View
            style={[
              styles.typeIndicator,
              {
                backgroundColor: isTransfer
                  ? '#2196F3'
                  : isIncome
                  ? '#4CAF50'
                  : '#F44336',
              },
            ]}
          />
          <View style={styles.transactionInfo}>
            <Text style={styles.transactionDescription}>
              {item.description}
            </Text>
            <View style={styles.transactionMeta}>
              {isTransfer && toAccount && (
                <View
                  style={[styles.categoryBadge, { backgroundColor: '#2196F3' }]}
                >
                  <Text style={styles.categoryBadgeText}>
                    🔄 {account?.name || '?'} → {toAccount.name}
                  </Text>
                </View>
              )}
              {!isTransfer && category && (
                <View
                  style={[
                    styles.categoryBadge,
                    { backgroundColor: category.color },
                  ]}
                >
                  <Text style={styles.categoryBadgeText}>
                    {category.icon} {category.name}
                  </Text>
                </View>
              )}
              {!isTransfer && (
                <Text style={styles.transactionAccount}>
                  {account?.name || 'Conta desconhecida'} • {item.formattedDate}
                  {item.hasDifferentBankDate && ` → 🏦 ${item.formattedBankDate}`}
                </Text>
              )}
              {isTransfer && (
                <Text style={styles.transactionAccount}>
                  {item.formattedDate}
                </Text>
              )}
            </View>
          </View>
          <View style={styles.transactionRight}>
            <Text
              style={[
                styles.transactionAmount,
                {
                  color: isTransfer
                    ? '#2196F3'
                    : isIncome
                    ? '#4CAF50'
                    : '#F44336',
                },
              ]}
            >
              {isTransfer ? '' : isIncome ? '+' : '-'} {item.formattedAmount}
            </Text>
            <Text style={styles.editHint}>✏️</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading && transactions.length === 0) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>Carregando...</Text>
      </View>
    );
  }

  const filteredCategories = getFilteredCategories();
  const filteredTransactions = getFilteredTransactions();
  const activeFiltersCount = getActiveFiltersCount();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* 📅 Seletor de Período */}
      <TouchableOpacity
        style={styles.periodSelector}
        onPress={() => {
          setTempStartDate(startDate);
          setTempEndDate(endDate);
          setPeriodModalVisible(true);
        }}
        activeOpacity={0.7}
      >
        <View style={styles.periodInfo}>
          <Text style={styles.periodLabel}>📅 Período</Text>
          <Text style={styles.periodDates}>
            {formatDateFull(startDate)} - {formatDateFull(endDate)}
          </Text>
          <Text style={styles.periodDays}>
            {getDaysDifference(startDate, endDate)}{' '}
            {getDaysDifference(startDate, endDate) === 1 ? 'dia' : 'dias'}
          </Text>
        </View>
        <Text style={styles.periodArrow}>›</Text>
      </TouchableOpacity>
      {/* Barra de filtros */}
      <View style={styles.filterContainer}>
        <View style={styles.typeFilters}>
          <TouchableOpacity
            style={[
              styles.filterButton,
              filter === 'all' && styles.filterButtonActive,
            ]}
            onPress={() => setFilter('all')}
          >
            <Text
              style={[
                styles.filterText,
                filter === 'all' && styles.filterTextActive,
              ]}
            >
              Todas
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterButton,
              filter === 'income' && styles.filterButtonActive,
            ]}
            onPress={() => setFilter('income')}
          >
            <Text
              style={[
                styles.filterText,
                filter === 'income' && styles.filterTextActive,
              ]}
            >
              ↑ Receitas
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterButton,
              filter === 'expense' && styles.filterButtonActive,
            ]}
            onPress={() => setFilter('expense')}
          >
            <Text
              style={[
                styles.filterText,
                filter === 'expense' && styles.filterTextActive,
              ]}
            >
              ↓ Despesas
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.advancedFilterButton}
          onPress={() => setFiltersModalVisible(true)}
        >
          <Text style={styles.advancedFilterText}>🔍</Text>
          {activeFiltersCount > 0 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{activeFiltersCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Lista de transações agrupadas por data */}
      {filteredTransactions.length > 0 ? (
        <SectionList
          sections={getTransactionSections()}
          keyExtractor={item => item.id}
          renderItem={renderTransaction}
          renderSectionHeader={renderSectionHeader}
          stickySectionHeadersEnabled={true}
          contentContainerStyle={styles.listContent}
          initialNumToRender={20}
          maxToRenderPerBatch={10}
          windowSize={5}
          ListHeaderComponent={
            <>
              <AccountsBalanceSummary
                accounts={accounts}
                initialExpanded={false}
                showValues={showValues}
                onToggleShowValues={setShowValues}
              />

              <View style={styles.resultInfo}>
                <Text style={styles.resultText}>
                  {filteredTransactions.length}{' '}
                  {filteredTransactions.length === 1
                    ? 'transação encontrada'
                    : 'transações encontradas'}
                </Text>
                {activeFiltersCount > 0 && (
                  <TouchableOpacity
                    onPress={() => setAppliedFilters({ period: 'all' })}
                  >
                    <Text style={styles.clearFiltersText}>Limpar filtros</Text>
                  </TouchableOpacity>
                )}
              </View>
            </>
          }
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>💰</Text>
          <Text style={styles.emptyText}>
            {activeFiltersCount > 0
              ? 'Nenhuma transação encontrada'
              : 'Nenhuma transação'}
          </Text>
          <Text style={styles.emptySubtext}>
            {activeFiltersCount > 0
              ? 'Tente ajustar os filtros'
              : accounts.length === 0
              ? 'Crie uma conta primeiro'
              : 'Adicione sua primeira transação'}
          </Text>
          {activeFiltersCount > 0 && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => setAppliedFilters({ period: 'all' })}
            >
              <Text style={styles.clearButtonText}>Limpar Filtros</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Botões de ação */}
      {accounts.length > 0 && (
        <>
          <TouchableOpacity style={styles.fabExport} onPress={handleExport}>
            <Text style={styles.fabExportText}>📄</Text>
          </TouchableOpacity>

          {accounts.length > 1 && (
            <TouchableOpacity
              style={styles.fabTransfer}
              onPress={() => setTransferModalVisible(true)}
            >
              <Text style={styles.fabTransferText}>🔄</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.fab}
            onPress={() => setModalVisible(true)}
          >
            <Text style={styles.fabText}>+</Text>
          </TouchableOpacity>
        </>
      )}

      {/* 📅 Modal de seleção de período */}
      <Modal
        visible={periodModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setPeriodModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.periodModalContent, { backgroundColor: theme.colors.card }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Selecionar Período</Text>

            <ScrollView 
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 10 }}
            >
              <Text style={styles.periodWarning}>⚠️ Período máximo: 31 dias</Text>

            {/* Botões rápidos */}
            <Text style={[styles.label, { color: theme.colors.text }]}>Períodos Rápidos</Text>
            <View style={styles.quickPeriodButtons}>
              <TouchableOpacity
                style={styles.quickButton}
                onPress={() => handleQuickPeriod(7)}
              >
                <Text style={styles.quickButtonText}>Últimos 7 dias</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickButton}
                onPress={() => handleQuickPeriod(15)}
              >
                <Text style={styles.quickButtonText}>Últimos 15 dias</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickButton}
                onPress={() => handleQuickPeriod(30)}
              >
                <Text style={styles.quickButtonText}>Últimos 30 dias</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.quickButton, styles.quickButtonFull]}
                onPress={handleCurrentMonth}
              >
                <Text style={styles.quickButtonText}>Mês Atual</Text>
              </TouchableOpacity>
            </View>

            {/* Mês Fechado */}
            <Text style={[styles.label, { color: theme.colors.text }]}>Mês Fechado</Text>
            <View style={styles.monthSelector}>
              <View style={styles.monthSelectorRow}>
                <View style={styles.selectGroup}>
                  <Text style={[styles.selectLabel, { color: theme.colors.textSecondary }]}>Mês</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.monthScroll}>
                    {[
                      'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
                      'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'
                    ].map((month, index) => (
                      <TouchableOpacity
                        key={index}
                        style={[
                          styles.monthChip,
                          { backgroundColor: theme.colors.background, borderColor: theme.colors.border },
                          selectedMonth === index && { borderColor: theme.colors.primary, backgroundColor: theme.colors.primary + '20' }
                        ]}
                        onPress={() => setSelectedMonth(index)}
                      >
                        <Text style={[
                          styles.monthChipText,
                          { color: theme.colors.text },
                          selectedMonth === index && { color: theme.colors.primary, fontWeight: 'bold' }
                        ]}>
                          {month}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
                
                <View style={styles.selectGroup}>
                  <Text style={[styles.selectLabel, { color: theme.colors.textSecondary }]}>Ano</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.yearScroll}>
                    {[2022, 2023, 2024, 2025].map((year) => (
                      <TouchableOpacity
                        key={year}
                        style={[
                          styles.yearChip,
                          { backgroundColor: theme.colors.background, borderColor: theme.colors.border },
                          selectedYear === year && { borderColor: theme.colors.primary, backgroundColor: theme.colors.primary + '20' }
                        ]}
                        onPress={() => setSelectedYear(year)}
                      >
                        <Text style={[
                          styles.yearChipText,
                          { color: theme.colors.text },
                          selectedYear === year && { color: theme.colors.primary, fontWeight: 'bold' }
                        ]}>
                          {year}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              </View>
              
              <TouchableOpacity
                style={[styles.applyMonthButton, { backgroundColor: theme.colors.primary }]}
                onPress={handleClosedMonth}
              >
                <Text style={styles.applyMonthButtonText}>Aplicar Mês</Text>
              </TouchableOpacity>
            </View>

            {/* Seleção personalizada - SIMPLIFICADA */}
            <Text style={[styles.label, { color: theme.colors.text }]}>Período Personalizado</Text>
            <View style={[
              styles.customPeriodInfo,
              getDaysDifference(tempStartDate, tempEndDate) > 31 && styles.customPeriodInfoError
            ]}>
              <Text style={[styles.customPeriodText, { color: theme.colors.textSecondary }]}>
                {formatDateFull(tempStartDate)} até {formatDateFull(tempEndDate)}
              </Text>
              <Text style={[
                styles.customPeriodDays,
                { color: getDaysDifference(tempStartDate, tempEndDate) > 31 ? '#F44336' : theme.colors.primary }
              ]}>
                {getDaysDifference(tempStartDate, tempEndDate)} dias
                {getDaysDifference(tempStartDate, tempEndDate) > 31 && ' ❌'}
              </Text>
            </View>
            </ScrollView>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setPeriodModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleApplyPeriod}
              >
                <Text style={styles.saveButtonText}>Aplicar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal de nova transação */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.card }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Nova Transação</Text>

              <Text style={[styles.label, { color: theme.colors.text }]}>Tipo</Text>
              <View style={styles.typeContainer}>
                <TouchableOpacity
                  style={[
                    styles.typeButton,
                    transactionType === TransactionType.INCOME &&
                      styles.typeButtonIncome,
                  ]}
                  onPress={() => {
                    setTransactionType(TransactionType.INCOME);
                    setSelectedCategory('');
                  }}
                >
                  <Text
                    style={[
                      styles.typeButtonText,
                      transactionType === TransactionType.INCOME &&
                        styles.typeButtonTextActive,
                    ]}
                  >
                    ↑ Receita
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.typeButton,
                    transactionType === TransactionType.EXPENSE &&
                      styles.typeButtonExpense,
                  ]}
                  onPress={() => {
                    setTransactionType(TransactionType.EXPENSE);
                    setSelectedCategory('');
                  }}
                >
                  <Text
                    style={[
                      styles.typeButtonText,
                      transactionType === TransactionType.EXPENSE &&
                        styles.typeButtonTextActive,
                    ]}
                  >
                    ↓ Despesa
                  </Text>
                </TouchableOpacity>
              </View>

              <AccountDropdown
                label="Conta"
                accounts={accounts}
                selectedAccountId={selectedAccount}
                onSelect={setSelectedAccount}
              />

              {filteredCategories.length > 0 && (
                <CategoryDropdown
                  label="Categoria (opcional)"
                  categories={filteredCategories}
                  selectedCategoryId={selectedCategory}
                  onSelect={setSelectedCategory}
                  allowEmpty={true}
                  emptyLabel="Sem categoria"
                  onAddCategory={handleAddCategory}
                />
              )}

              {/* MUDANÇA: Substituído TextInput por MoneyInput */}
              <MoneyInput
                label="Valor"
                value={amount}
                onChangeText={setAmount}
              />

              {/* ✅ NOVO: Prévia do impacto no saldo */}
              {balanceImpact && (
                <View
                  style={[
                    styles.impactBox,
                    balanceImpact.willBeNegative
                      ? styles.impactBoxNegative
                      : styles.impactBoxPositive,
                  ]}
                >
                  <Text style={styles.impactTitle}>
                    {balanceImpact.willBeNegative ? '⚠️' : '💰'} Impacto no Saldo
                  </Text>
                  <View style={styles.impactRow}>
                    <Text style={styles.impactLabel}>Saldo atual:</Text>
                    <Text style={styles.impactValue}>
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(balanceImpact.current)}
                    </Text>
                  </View>
                  <View style={styles.impactRow}>
                    <Text style={styles.impactLabel}>Após lançamento:</Text>
                    <Text
                      style={[
                        styles.impactValue,
                        styles.impactValueBold,
                        {
                          color: balanceImpact.willBeNegative
                            ? '#F44336'
                            : '#4CAF50',
                        },
                      ]}
                    >
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(balanceImpact.projected)}{' '}
                      {balanceImpact.willBeNegative ? '❌' : '✅'}
                    </Text>
                  </View>
                  {balanceImpact.willBeNegative && (
                    <View style={styles.warningBox}>
                      <Text style={styles.warningText}>
                        ⚠️ A conta ficará negativa!
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {/* MUDANÇA: Substituído TextInput por FormInput */}
              <FormInput
                label="Descrição"
                value={description}
                onChangeText={setDescription}
                placeholder="Ex: Salário, Mercado, etc..."
                multiline
                numberOfLines={3}
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => {
                    setModalVisible(false);
                    resetForm();
                  }}
                >
                  <Text style={styles.cancelButtonText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.saveButton]}
                  onPress={handleCreateTransaction}
                >
                  <Text style={styles.saveButtonText}>Salvar</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modal de edição */}
      <TransactionModal
        visible={editModalVisible}
        transaction={selectedTransaction}
        accounts={accounts}
        categories={categories}
        onClose={handleCloseEditModal}
        onSave={handleSaveEdit}
      />

      {/* Modal de filtros avançados */}
      <FiltersModal
        visible={filtersModalVisible}
        onClose={() => setFiltersModalVisible(false)}
        onApply={handleApplyFilters}
        categories={categories}
        accounts={accounts}
        currentFilters={appliedFilters}
      />

      {/* Modal de transferência (criação) */}
      {user && (
        <TransferModal
          visible={transferModalVisible}
          accounts={accounts}
          userId={user.id}
          onClose={() => setTransferModalVisible(false)}
          onSuccess={loadData}
        />
      )}

      {/* Modal de transferência (edição) */}
      {user && (
        <TransferModal
          visible={editTransferModalVisible}
          accounts={accounts}
          userId={user.id}
          transfer={selectedTransaction} // ✅ Passa a transferência selecionada
          onClose={handleCloseEditModal}
          onSuccess={loadData}
        />
      )}

      {/* Modal de criação rápida de categoria */}
      {user && (
        <CategoryModal
          visible={showCategoryModal}
          category={null}
          categories={categories}
          onClose={handleCategoryModalClose}
          onSave={loadData}
          onCategoryCreated={handleCategoryCreated}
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
  filterContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 8,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    alignItems: 'center',
  },
  typeFilters: {
    flex: 1,
    flexDirection: 'row',
    gap: 8,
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
  advancedFilterButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F57C00',
    justifyContent: 'center',
    alignItems: 'center',
  },
  advancedFilterText: {
    fontSize: 20,
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#F44336',
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFF',
  },
  filterBadgeText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#FFF',
  },
  listContent: {
    padding: 16,
  },
  resultInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  resultText: {
    fontSize: 13,
    color: '#757575',
    fontStyle: 'italic',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  sectionDate: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  sectionValues: {
    alignItems: 'flex-end',
  },
  sectionMovement: {
    fontSize: 14,
    fontWeight: '700',
  },
  sectionEndBalance: {
    fontSize: 12,
    marginTop: 2,
  },
  clearFiltersText: {
    fontSize: 13,
    color: '#F57C00',
    fontWeight: '600',
  },
  transactionCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  transactionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  typeIndicator: {
    width: 4,
    height: 40,
    borderRadius: 2,
    marginRight: 12,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionDescription: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 6,
  },
  transactionMeta: {
    gap: 4,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 4,
  },
  categoryBadgeText: {
    fontSize: 12,
    color: '#FFF',
    fontWeight: '600',
  },
  transactionAccount: {
    fontSize: 13,
    color: '#757575',
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  editHint: {
    fontSize: 16,
    opacity: 0.4,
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
    marginBottom: 20,
  },
  clearButton: {
    backgroundColor: '#F57C00',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  clearButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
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
  fabTransfer: {
    position: 'absolute',
    right: 20,
    bottom: 90,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#2196F3',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6,
  },
  fabTransferText: {
    fontSize: 28,
  },
  fabExport: {
    position: 'absolute',
    right: 20,
    bottom: 160,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6,
  },
  fabExportText: {
    fontSize: 24,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    maxHeight: '85%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 12,
  },
  typeContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    alignItems: 'center',
  },
  typeButtonIncome: {
    borderColor: '#4CAF50',
    backgroundColor: '#4CAF50',
  },
  typeButtonExpense: {
    borderColor: '#F44336',
    backgroundColor: '#F44336',
  },
  typeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#757575',
  },
  typeButtonTextActive: {
    color: '#FFF',
  },
  categoryScroll: {
    marginBottom: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    marginRight: 8,
    backgroundColor: '#F5F5F5',
  },
  categoryChipActive: {
    backgroundColor: '#FFF',
    borderColor: '#9C27B0',
  },
  categoryChipText: {
    fontSize: 14,
    color: '#757575',
    fontWeight: '600',
  },
  categoryChipTextActive: {
    color: '#212121',
  },
  accountScroll: {
    marginBottom: 8,
  },
  accountChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    marginRight: 8,
    backgroundColor: '#F5F5F5',
  },
  accountChipActive: {
    backgroundColor: '#FFF',
  },
  accountChipText: {
    fontSize: 14,
    color: '#757575',
    fontWeight: '600',
  },
  accountChipTextActive: {
    color: '#212121',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#E0E0E0',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#424242',
  },
  saveButton: {
    backgroundColor: '#F57C00',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  // 📅 Estilos do seletor de período
  periodSelector: {
    backgroundColor: '#FFF',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  periodInfo: {
    flex: 1,
  },
  periodLabel: {
    fontSize: 12,
    color: '#757575',
    marginBottom: 4,
  },
  periodDates: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 2,
  },
  periodDays: {
    fontSize: 12,
    color: '#F57C00',
    fontWeight: '600',
  },
  periodArrow: {
    fontSize: 24,
    color: '#757575',
  },
  periodModalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '90%',
  },
  periodWarning: {
    fontSize: 12,
    color: '#FF9800',
    backgroundColor: '#FFF3E0',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
    textAlign: 'center',
  },
  quickPeriodButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  quickButton: {
    flex: 1,
    minWidth: '30%',
    paddingVertical: 12,
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    alignItems: 'center',
  },
  quickButtonFull: {
    flex: 1,
    minWidth: '100%',
  },
  quickButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#424242',
  },
  monthSelector: {
    backgroundColor: '#F5F5F5',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  monthSelectorRow: {
    gap: 12,
    marginBottom: 10,
  },
  selectGroup: {
    gap: 8,
  },
  selectLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  monthScroll: {
    marginBottom: 4,
  },
  monthChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 2,
    marginRight: 8,
  },
  monthChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  yearScroll: {
    marginBottom: 4,
  },
  yearChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 2,
    marginRight: 8,
  },
  yearChipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  applyMonthButton: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  applyMonthButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFF',
  },
  customPeriodInfo: {
    backgroundColor: '#F3E5F5',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
    alignItems: 'center',
  },
  customPeriodInfoError: {
    backgroundColor: '#FFEBEE',
  },
  customPeriodText: {
    fontSize: 13,
    marginBottom: 4,
  },
  customPeriodDays: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  impactBox: {
    marginTop: 16,
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
  },
  impactBoxPositive: {
    backgroundColor: '#E8F5E9',
    borderColor: '#4CAF50',
  },
  impactBoxNegative: {
    backgroundColor: '#FFEBEE',
    borderColor: '#F44336',
  },
  impactTitle: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    color: '#424242',
  },
  impactRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  impactLabel: {
    fontSize: 13,
    color: '#757575',
  },
  impactValue: {
    fontSize: 14,
    color: '#212121',
  },
  impactValueBold: {
    fontWeight: '700',
    fontSize: 15,
  },
  warningBox: {
    marginTop: 8,
    padding: 8,
    backgroundColor: '#FFF',
    borderRadius: 6,
    alignItems: 'center',
  },
  warningText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#F44336',
  },
});
