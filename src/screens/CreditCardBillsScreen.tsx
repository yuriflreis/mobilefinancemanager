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
  ScrollView,
  Platform,
  TextInput,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { DatabaseService } from '../database';
import { ToastService } from '../services/ToastService';
import NotificationService from '../services/NotificationService';
import PreferencesService from '../services/PreferencesService';
import CreditCardExpenseModal from '../components/CreditCardExpenseModal';
import InstallmentDetailsModal from '../components/InstallmentDetailsModal';
import CategoryDropdown from '../components/common/CategoryDropdown';
import MoneyInput from '../components/common/MoneyInput';
import FormButtons from '../components/common/FormButtons';
import type CreditCardBill from '../database/models/CreditCardBill';
import type CreditCard from '../database/models/CreditCard';
import type Transaction from '../database/models/Transaction';
import type Category from '../database/models/Category';
import type Account from '../database/models/Account';
import { useTheme } from '../hooks/useTheme';

export default function CreditCardBillsScreen({ route, navigation }: any) {
  const { creditCardId } = route.params;
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [bills, setBills] = useState<CreditCardBill[]>([]);
  const [creditCard, setCreditCard] = useState<CreditCard | null>(null);
  const [expenseModalVisible, setExpenseModalVisible] = useState(false);
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [selectedBill, setSelectedBill] = useState<CreditCardBill | null>(null);
  const [billTransactions, setBillTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [billToPay, setBillToPay] = useState<CreditCardBill | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [installmentModalVisible, setInstallmentModalVisible] = useState(false);
  const [selectedInstallmentTransaction, setSelectedInstallmentTransaction] =
    useState<Transaction | null>(null);
  const [billFilter, setBillFilter] = useState<'all' | 'open' | 'paid'>('open'); // Padrão: abertas

  const [limitImpact, setLimitImpact] = useState<{
    current: number;
    afterPayment: number;
    toBeReleased: number;
  } | null>(null);

  // 🆕 FASE 11B - Estado para alerta de limite
  const [limitInfo, setLimitInfo] = useState<{
    available: number;
    total: number;
    percentage: number;
  } | null>(null);

  // ✨ NOVO: Estado para controlar expansão do box de impacto (Correção UX)
  const [limitImpactExpanded, setLimitImpactExpanded] = useState(false);

  // 📅 NOVO: Estados para alterar data de fechamento
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedClosingDate, setSelectedClosingDate] = useState(new Date());

  // ✏️ NOVO: Estados para editar despesa
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [transactionToEdit, setTransactionToEdit] = useState<Transaction | null>(null);
  const [editAmount, setEditAmount] = useState<number>(0);
  const [editCategoryId, setEditCategoryId] = useState<string | undefined>();
  const [editLoading, setEditLoading] = useState(false);

  // 🔔 FASE 12: Agendar notificações para faturas
  const scheduleNotificationsForBills = async (
    billsList: CreditCardBill[],
    card: CreditCard,
  ) => {
    try {
      // ✅ NOVO: Verificar preferências antes de agendar
      const prefs = await PreferencesService.getNotificationPreferences();
      
      if (!prefs.billNotifications) {
        console.log('🔕 Notificações de faturas desativadas pelo usuário');
        return;
      }

      // Agendar apenas para faturas fechadas (2) ou vencidas (4) que não foram pagas
      const unpaidBills = billsList.filter(
        bill => bill.status === 2 || bill.status === 4,
      );

      unpaidBills.forEach(bill => {
        const dueDate = new Date(bill.dueDate);
        const now = new Date();

        // Só agendar se a data de vencimento for futura
        if (dueDate > now) {
          console.log(
            `🔔 Agendando notificações para fatura ${bill.monthYearLabel}`,
          );

          // Notificação 3 dias antes
          NotificationService.scheduleBillDueSoon(
            bill.id,
            card.displayName,
            dueDate,
            bill.totalAmount,
          );

          // Notificação no dia do vencimento
          NotificationService.scheduleBillDueToday(
            bill.id,
            card.displayName,
            dueDate,
            bill.totalAmount,
          );
        }
      });
    } catch (error) {
      console.error('❌ Erro ao agendar notificações:', error);
    }
  };

  const loadData = React.useCallback(async () => {
    try {
      setLoading(true);

      const card = await DatabaseService.database
        .get<CreditCard>('credit_cards')
        .find(creditCardId);
      setCreditCard(card);

      const cardBills = await DatabaseService.getCreditCardBills(creditCardId);
      setBills(cardBills);

      const user = await DatabaseService.getCurrentUser();
      if (user) {
        const userCategories = await DatabaseService.getUserCategories(user.id);
        setCategories(userCategories);

        const userAccounts = await DatabaseService.getUserAccounts(user.id);
        setAccounts(userAccounts);
      }

      // 🔔 Agendar notificações para faturas não pagas (verifica preferências)
      await scheduleNotificationsForBills(cardBills, card);

      console.log(`📊 ${cardBills.length} faturas carregadas`);
    } catch (error) {
      console.error('❌ Erro ao carregar faturas:', error);
      Alert.alert('Erro', 'Não foi possível carregar as faturas');
    } finally {
      setLoading(false);
    }
  }, [creditCardId]);

  const calculateLimitImpact = React.useCallback(async () => {
    if (!selectedBill || !creditCard) return;

    try {
      const currentLimit = await DatabaseService.getCreditCardAvailableLimit(
        creditCard.id,
      );
      const toBeReleased = selectedBill.totalAmount;
      const afterPayment = currentLimit.available + toBeReleased;

      setLimitImpact({
        current: currentLimit.available,
        afterPayment,
        toBeReleased,
      });

      console.log(
        `💡 Impacto calculado: Atual R$ ${currentLimit.available}, Liberará R$ ${toBeReleased}`,
      );
    } catch (error) {
      console.error('❌ Erro ao calcular impacto:', error);
      setLimitImpact(null);
    }
  }, [selectedBill, creditCard]);

  const loadLimitInfo = React.useCallback(async () => {
    if (!creditCard) return;

    try {
      const limit = await DatabaseService.getCreditCardAvailableLimit(
        creditCard.id,
      );
      setLimitInfo({
        available: limit.available,
        total: limit.total,
        percentage: limit.usagePercentage,
      });
    } catch (error) {
      console.error('❌ Erro ao carregar limite:', error);
      setLimitInfo(null);
    }
  }, [creditCard]);

  useEffect(() => {
    loadData();

    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });

    return unsubscribe;
  }, [navigation, creditCardId, loadData]);

  useEffect(() => {
    if (selectedBill && creditCard) {
      calculateLimitImpact();
    }
  }, [selectedBill, creditCard, calculateLimitImpact]);

  // 🆕 FASE 11B - Carregar informações de limite para o banner
  useEffect(() => {
    if (creditCard) {
      loadLimitInfo();
    }
  }, [creditCard, bills, loadLimitInfo]);

  // 🆕 FASE 11B - Função para obter info do banner de alerta
  const getLimitAlertInfo = () => {
    if (!limitInfo) return null;

    const percentage = limitInfo.percentage;

    if (percentage >= 95) {
      return {
        show: true,
        emoji: '🔴',
        title: 'LIMITE CRÍTICO!',
        message: `Você já utilizou ${percentage.toFixed(
          0,
        )}% do limite do cartão. Evite novos gastos ou pague suas faturas para liberar limite.`,
        backgroundColor: '#FFEBEE',
        borderColor: '#F44336',
        textColor: '#C62828',
      };
    }

    if (percentage >= 85) {
      return {
        show: true,
        emoji: '⚠️',
        title: 'Alerta de Limite',
        message: `Você já utilizou ${percentage.toFixed(
          0,
        )}% do limite do cartão. Fique atento aos seus gastos.`,
        backgroundColor: '#FFF3E0',
        borderColor: '#FF9800',
        textColor: '#E65100',
      };
    }

    if (percentage >= 70) {
      return {
        show: true,
        emoji: '🟡',
        title: 'Aviso',
        message: `Você já utilizou ${percentage.toFixed(
          0,
        )}% do limite do cartão.`,
        backgroundColor: '#FFFDE7',
        borderColor: '#FBC02D',
        textColor: '#F57F17',
      };
    }

    return null;
  };

  const handleOpenExpenseModal = () => {
    setExpenseModalVisible(true);
  };

  const handleCloseExpenseModal = () => {
    setExpenseModalVisible(false);
  };

  const handleSaveExpense = () => {
    loadData();
  };

  const handleOpenDetails = async (bill: CreditCardBill) => {
    try {
      setSelectedBill(bill);
      const transactions = await DatabaseService.getBillTransactions(bill.id);
      console.log(
        `💳 Transações carregadas para o modal: ${transactions.length}`,
      );
      setBillTransactions(transactions);
      setDetailsModalVisible(true);
      setLimitImpactExpanded(false); // Resetar para recolhido ao abrir
    } catch (error) {
      console.error('❌ Erro ao carregar transações:', error);
      ToastService.error('Não foi possível carregar os detalhes');
    }
  };

  const handleCloseDetails = () => {
    setDetailsModalVisible(false);
    setSelectedBill(null);
    setBillTransactions([]);
    setLimitImpact(null);
    setLimitImpactExpanded(false);
    setShowDatePicker(false);
  };

  // 📅 NOVO: Abrir DatePicker para alterar data de fechamento
  const handleOpenDatePicker = () => {
    if (!selectedBill) return;
    setSelectedClosingDate(new Date(selectedBill.closingDate));
    setShowDatePicker(true);
  };

  // 📅 NOVO: Salvar nova data de fechamento
  const handleSaveClosingDate = async (event: any, date?: Date) => {
    // Android: sempre fecha o picker
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }

    // Se cancelou, retorna
    if (event.type === 'dismissed' || !date) {
      return;
    }

    if (!selectedBill) return;

    try {
      await DatabaseService.updateBillClosingDate(selectedBill.id, date);
      ToastService.success('Data de fechamento atualizada!');
      
      // iOS: fecha o picker após salvar
      if (Platform.OS === 'ios') {
        setShowDatePicker(false);
      }
      
      // Recarregar dados
      loadData();
      handleCloseDetails();
    } catch (error: any) {
      console.error('❌ Erro ao atualizar data:', error);
      ToastService.error(error.message || 'Erro ao atualizar data');
    }
  };

  const handleOpenInstallmentDetails = (transaction: Transaction) => {
    setSelectedInstallmentTransaction(transaction);
    setInstallmentModalVisible(true);
  };

  const handleCloseInstallmentDetails = () => {
    setInstallmentModalVisible(false);
    setSelectedInstallmentTransaction(null);
  };

  const handleInstallmentsUpdated = () => {
    if (selectedBill) {
      DatabaseService.getBillTransactions(selectedBill.id).then(
        transactions => {
          setBillTransactions(transactions);
        },
      );
    }
    loadData();
  };

  // ✏️ NOVO: Abrir modal para editar despesa
  const handleEditTransaction = (transaction: Transaction) => {
    if (!selectedBill) return;

    // Validar status da fatura
    if (selectedBill.status !== 1 && selectedBill.status !== 2) {
      ToastService.error('Não é possível editar despesas de faturas pagas ou vencidas');
      return;
    }

    // Validar se é parcela
    if (transaction.isInstallment) {
      Alert.alert(
        'Transação Parcelada',
        'Para editar parcelas, cancele a compra parcelada e recrie.',
        [{ text: 'OK' }],
      );
      return;
    }

    setTransactionToEdit(transaction);
    setEditAmount(transaction.amount);
    setEditCategoryId(transaction.categoryId);
    setEditModalVisible(true);
  };

  // ✏️ NOVO: Salvar edição da despesa
  const handleSaveEditTransaction = async () => {
    if (!transactionToEdit) {
      ToastService.error('Transação não encontrada');
      return;
    }

    if (isNaN(editAmount) || editAmount <= 0) {
      ToastService.error('Valor inválido');
      return;
    }

    setEditLoading(true);

    try {
      // Atualizar transação
      await DatabaseService.updateCreditCardTransaction(transactionToEdit.id, {
        amount: editAmount,
        categoryId: editCategoryId,
      });
      
      // Fechar modal de edição
      setEditModalVisible(false);
      setTransactionToEdit(null);
      
      // Fechar modal de detalhes
      setDetailsModalVisible(false);
      setSelectedBill(null);
      setBillTransactions([]);
      setLimitImpact(null);
      
      // Mostrar sucesso
      ToastService.success('Despesa atualizada!');
      
      // Aguardar um pouco e recarregar
      setTimeout(() => {
        loadData();
      }, 300);
    } catch (error: any) {
      console.error('❌ Erro ao editar despesa:', error);
      ToastService.error(error.message || 'Erro ao editar despesa');
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteTransaction = (transaction: Transaction) => {
    if (selectedBill && selectedBill.status === 3) {
      ToastService.error('Não é possível excluir transações de faturas pagas');
      return;
    }

    if (transaction.isInstallment) {
      Alert.alert(
        'Transação Parcelada',
        'Para cancelar parcelas futuras, clique na transação para ver os detalhes.',
        [{ text: 'OK' }],
      );
      return;
    }

    Alert.alert(
      'Excluir Transação',
      `Deseja excluir "${transaction.description}"?\n\nValor: ${transaction.formattedAmount}`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              await DatabaseService.deleteTransaction(transaction.id);

              if (selectedBill) {
                await DatabaseService.updateBillTotal(selectedBill.id);
              }

              ToastService.success('Transação excluída!');

              if (selectedBill) {
                const transactions = await DatabaseService.getBillTransactions(
                  selectedBill.id,
                );
                setBillTransactions(transactions);
                loadData();
              }
            } catch (error) {
              console.error('❌ Erro ao excluir transação:', error);
              ToastService.error('Não foi possível excluir');
            }
          },
        },
      ],
    );
  };

  const handlePayBill = (bill: CreditCardBill) => {
    // ✅ CORRIGIDO: Remover bloqueio para faturas abertas
    // Agora só bloqueia se já estiver paga (status 3)
    if (bill.status === 3) {
      Alert.alert(
        'Fatura já Paga',
        'Esta fatura já foi paga anteriormente.',
        [{ text: 'OK' }],
      );
      return;
    }

    // ⚠️ NOVO: Alerta especial para faturas vencidas
    if (bill.status === 4) {
      Alert.alert(
        '⚠️ Fatura Vencida',
        `Esta fatura está vencida desde ${bill.formattedDueDate}.\n\nDeseja prosseguir com o pagamento?`,
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Pagar Mesmo Assim',
            style: 'default',
            onPress: () => {
              setBillToPay(bill);
              setPaymentModalVisible(true);
            },
          },
        ],
      );
      return;
    }

    setBillToPay(bill);
    setPaymentModalVisible(true);
  };

  const handleConfirmPayment = async (accountId: string) => {
    if (!billToPay) return;

    try {
      const user = await DatabaseService.getCurrentUser();
      if (!user) return;

      const amountReleased = billToPay.totalAmount;

      await DatabaseService.createTransaction({
        userId: user.id,
        accountId: accountId,
        categoryId: undefined,
        type: 2,
        amount: billToPay.totalAmount,
        description: `Pagamento Fatura ${billToPay.monthYearLabel}`,
        transactionDate: new Date(),
      });

      await DatabaseService.payBill(billToPay.id, billToPay.totalAmount);

      // 🔔 FASE 12: Cancelar notificações da fatura paga
      NotificationService.cancelBillNotifications(billToPay.id);
      console.log(`🔔 Notificações canceladas para fatura ${billToPay.id}`);

      const formattedAmount = new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      }).format(amountReleased);

      ToastService.success(
        `Limite liberado: ${formattedAmount}`,
        '✅ Fatura paga!',
      );

      console.log(`✅ Fatura paga! Limite liberado: ${formattedAmount}`);

      setPaymentModalVisible(false);
      setBillToPay(null);
      loadData();
    } catch (error) {
      console.error('❌ Erro ao pagar fatura:', error);
      ToastService.error('Não foi possível pagar a fatura');
    }
  };

  // Filtrar faturas baseado no filtro selecionado
  const sortedBillTransactions = React.useMemo(() => {
    const recent = billTransactions
      .filter(t => !t.isInstallment || t.installmentNumber === 1)
      .sort((a, b) => b.transactionDate - a.transactionDate);

    const fromPrevious = billTransactions
      .filter(t => t.isInstallment && (t.installmentNumber ?? 0) > 1)
      .sort((a, b) => b.transactionDate - a.transactionDate);

    return [...recent, ...fromPrevious];
  }, [billTransactions]);

  const filteredBills = React.useMemo(() => {
    if (billFilter === 'open') {
      // Abertas: status 1 (aberta), 2 (fechada), 4 (vencida) - tudo exceto 3 (paga)
      return bills.filter(bill => bill.status !== 3);
    } else if (billFilter === 'paid') {
      // Pagas: apenas status 3
      return bills.filter(bill => bill.status === 3);
    }
    return bills; // all
  }, [bills, billFilter]);

  const renderBill = ({ item }: { item: CreditCardBill }) => (
    <TouchableOpacity
      style={[styles.billCard, { backgroundColor: theme.colors.card }]}
      activeOpacity={0.7}
      onPress={() => handleOpenDetails(item)}
    >
      <View style={styles.billHeader}>
        <View>
          <Text style={[styles.billMonth, { color: theme.colors.text }]}>{item.monthYearLabel}</Text>
          <Text style={[styles.billDates, { color: theme.colors.textSecondary }]}>
            Fecha: {item.formattedClosingDate} • Vence: {item.formattedDueDate}
          </Text>
        </View>
        <View
          style={[styles.statusBadge, { backgroundColor: item.statusColor }]}
        >
          <Text style={styles.statusText}>{item.statusLabel}</Text>
        </View>
      </View>

      <View style={styles.billBody}>
        <View style={styles.billAmount}>
          <Text style={[styles.billAmountLabel, { color: theme.colors.textSecondary }]}>Total</Text>
          <Text style={[styles.billAmountValue, { color: theme.colors.text }]}>{item.formattedTotal}</Text>
        </View>

        {item.paidAmount > 0 && (
          <View style={styles.billAmount}>
            <Text style={[styles.billAmountLabel, { color: theme.colors.textSecondary }]}>Pago</Text>
            <Text style={[styles.billAmountValue, styles.paidAmount]}>
              {item.formattedPaid}
            </Text>
          </View>
        )}

        {item.remainingAmount > 0 && item.status !== 1 && (
          <View style={styles.billAmount}>
            <Text style={[styles.billAmountLabel, { color: theme.colors.textSecondary }]}>Restante</Text>
            <Text style={[styles.billAmountValue, styles.remainingAmount]}>
              {item.formattedRemaining}
            </Text>
          </View>
        )}
      </View>

      {/* ✅ CORRIGIDO: Permitir pagar faturas fechadas (2) ou vencidas (4) */}
      {(item.status === 2 || item.status === 4) && (
      <TouchableOpacity
      style={[
      styles.payButton,
      item.status === 4 && styles.payButtonOverdue, // ✨ Estilo diferente para vencidas
      ]}
        onPress={e => {
        e.stopPropagation();
          handlePayBill(item);
          }}
      >
        <Text style={styles.payButtonText}>
          {item.status === 4 ? '⚠️ Pagar Fatura Vencida' : '💳 Pagar Fatura'}
        </Text>
      </TouchableOpacity>
    )}
    </TouchableOpacity>
  );

  const renderTransaction = ({ item }: { item: Transaction }) => {
    const category = categories.find(c => c.id === item.categoryId);

    return (
      <TouchableOpacity
        style={[styles.transactionItem, { borderBottomColor: theme.colors.border }]}
        onPress={() => {
          if (item.isInstallment) {
            handleOpenInstallmentDetails(item);
          }
        }}
        activeOpacity={item.isInstallment ? 0.7 : 1}
      >
        <View style={styles.transactionInfo}>
          <View style={styles.transactionDescRow}>
            <Text style={[styles.transactionDesc, { color: theme.colors.text }]}>{item.description}</Text>
            {item.isInstallment && (
              <View style={styles.installmentBadge}>
                <Text style={styles.installmentBadgeText}>
                  📊 {item.installmentLabel}
                </Text>
              </View>
            )}
          </View>
          <View style={styles.transactionMeta}>
            {category && (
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
            <Text style={[styles.transactionDate, { color: theme.colors.textSecondary }]}>{item.formattedDate}</Text>
          </View>
        </View>

        <View style={styles.transactionActions}>
          <Text style={styles.transactionAmount}>{item.formattedAmount}</Text>
          {/* ✏️ NOVO: Botão de editar (só aparece se fatura ABERTA ou FECHADA) */}
          {selectedBill && (selectedBill.status === 1 || selectedBill.status === 2) && (
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => handleEditTransaction(item)}
              activeOpacity={0.7}
            >
              <Text style={styles.editButtonText}>✏️</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleDeleteTransaction(item)}
            activeOpacity={0.7}
          >
            <Text style={styles.deleteButtonText}>🗑️</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>Carregando...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {creditCard && (
        <View
          style={[styles.cardHeader, { backgroundColor: creditCard.color }]}
        >
          <View style={styles.cardHeaderTop}>
            <View>
              <Text style={styles.cardName}>{creditCard.displayName}</Text>
              <Text style={styles.cardLimit}>
                Limite: {creditCard.formattedLimit}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.dashboardButton}
              onPress={() => navigation.navigate('CreditCardDashboard', { creditCardId })}
              activeOpacity={0.7}
            >
              <Text style={styles.dashboardButtonText}>📊</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Chips de Filtro */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[
            styles.filterChip,
            billFilter === 'all' && styles.filterChipActive,
            { backgroundColor: billFilter === 'all' ? theme.colors.primary : theme.colors.background }
          ]}
          onPress={() => setBillFilter('all')}
          activeOpacity={0.7}
        >
          <Text style={[
            styles.filterChipText,
            { color: billFilter === 'all' ? '#FFF' : theme.colors.text }
          ]}>Todas ({bills.length})</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterChip,
            billFilter === 'open' && styles.filterChipActive,
            { backgroundColor: billFilter === 'open' ? theme.colors.primary : theme.colors.background }
          ]}
          onPress={() => setBillFilter('open')}
          activeOpacity={0.7}
        >
          <Text style={[
            styles.filterChipText,
            { color: billFilter === 'open' ? '#FFF' : theme.colors.text }
          ]}>Abertas ({bills.filter(b => b.status !== 3).length})</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterChip,
            billFilter === 'paid' && styles.filterChipActive,
            { backgroundColor: billFilter === 'paid' ? theme.colors.primary : theme.colors.background }
          ]}
          onPress={() => setBillFilter('paid')}
          activeOpacity={0.7}
        >
          <Text style={[
            styles.filterChipText,
            { color: billFilter === 'paid' ? '#FFF' : theme.colors.text }
          ]}>Pagas ({bills.filter(b => b.status === 3).length})</Text>
        </TouchableOpacity>
      </View>

      {/* 🆕 FASE 11B - Banner de Alerta de Limite */}
      {getLimitAlertInfo()?.show && (
        <View
          style={[
            styles.alertBanner,
            {
              backgroundColor: getLimitAlertInfo()!.backgroundColor,
              borderColor: getLimitAlertInfo()!.borderColor,
            },
          ]}
        >
          <Text style={styles.alertBannerEmoji}>
            {getLimitAlertInfo()!.emoji}
          </Text>
          <View style={styles.alertBannerContent}>
            <Text
              style={[
                styles.alertBannerTitle,
                { color: getLimitAlertInfo()!.textColor },
              ]}
            >
              {getLimitAlertInfo()!.title}
            </Text>
            <Text
              style={[
                styles.alertBannerMessage,
                { color: getLimitAlertInfo()!.textColor },
              ]}
            >
              {getLimitAlertInfo()!.message}
            </Text>
          </View>
        </View>
      )}

      {filteredBills.length > 0 ? (
        <FlatList
          data={filteredBills}
          keyExtractor={item => item.id}
          renderItem={renderBill}
          contentContainerStyle={styles.listContent}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>📊</Text>
          <Text style={[styles.emptyText, { color: theme.colors.text }]}>Nenhuma fatura gerada</Text>
          <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
            As faturas serão criadas automaticamente quando você lançar gastos
            no cartão
          </Text>
        </View>
      )}

      {creditCard && (
        <TouchableOpacity style={[styles.fab, { backgroundColor: theme.colors.success }]} onPress={handleOpenExpenseModal}>
          <Text style={styles.fabText}>💳</Text>
        </TouchableOpacity>
      )}

      <Modal
        visible={detailsModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={handleCloseDetails}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                Detalhes da Fatura {selectedBill?.monthYearLabel}
              </Text>
              <TouchableOpacity
                style={[styles.closeButtonContainer, { backgroundColor: theme.colors.background }]}
                onPress={handleCloseDetails}
                activeOpacity={0.7}
              >
                <Text style={[styles.closeButton, { color: theme.colors.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </View>

            {selectedBill && (
              <View style={[styles.billSummary, { backgroundColor: theme.colors.card, borderColor: theme.colors.primary }]}>
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: theme.colors.text }]}>Total</Text>
                  <Text style={[styles.summaryValue, { color: theme.colors.danger }]}>
                    {selectedBill.formattedTotal}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: theme.colors.text }]}>Gastos</Text>
                  <Text style={[styles.summaryLabel, { color: theme.colors.text }]}>
                    {billTransactions.length}
                  </Text>
                </View>
              </View>
            )}

            {/* ✨ MODIFICADO: Box de Impacto Recolhível (Correção UX) */}
            {limitImpact && selectedBill && selectedBill.status !== 3 && (
              <TouchableOpacity
                style={[styles.limitImpactBox, { backgroundColor: theme.colors.card, borderColor: theme.colors.info }]}
                onPress={() => setLimitImpactExpanded(!limitImpactExpanded)}
                activeOpacity={0.7}
              >
                <View style={styles.limitImpactHeader}>
                  <Text style={[styles.limitImpactTitle, { color: theme.colors.info }]}>
                    💡 Impacto no Limite {limitImpactExpanded ? '▼' : '▶'}
                  </Text>
                  <Text style={[styles.limitImpactQuickValue, { color: theme.colors.info }]}>
                    {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    }).format(limitImpact.toBeReleased)}
                  </Text>
                </View>

                {limitImpactExpanded && (
                  <>
                    <View style={styles.limitImpactRow}>
                      <Text style={[styles.limitImpactLabel, { color: theme.colors.text }]}>
                        Ao pagar esta fatura:
                      </Text>
                    </View>

                    <View style={styles.limitImpactRow}>
                      <Text style={styles.limitImpactEmoji}>✅</Text>
                      <Text style={[styles.limitImpactValue, { color: theme.colors.info }]}>
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        }).format(limitImpact.toBeReleased)}{' '}
                        será liberado
                      </Text>
                    </View>

                    <View style={[styles.limitProgressContainer, { borderTopColor: theme.colors.border }]}>
                      <View style={styles.limitProgressRow}>
                        <Text style={[styles.limitProgressLabel, { color: theme.colors.textSecondary }]}>
                          Disponível agora:
                        </Text>
                        <Text style={[styles.limitProgressValue, { color: theme.colors.text }]}>
                          {new Intl.NumberFormat('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          }).format(limitImpact.current)}
                        </Text>
                      </View>

                      <Text style={[styles.limitProgressArrow, { color: theme.colors.info }]}>↓</Text>

                      <View style={styles.limitProgressRow}>
                        <Text style={[styles.limitProgressLabel, { color: theme.colors.textSecondary }]}>
                          Após pagamento:
                        </Text>
                        <Text
                          style={[
                            styles.limitProgressValue,
                            styles.limitProgressHighlight,
                            { color: theme.colors.success },
                          ]}
                        >
                          {new Intl.NumberFormat('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          }).format(limitImpact.afterPayment)}
                        </Text>
                      </View>
                    </View>
                  </>
                )}
              </TouchableOpacity>
            )}

            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Transações ({billTransactions.length})
            </Text>

            {sortedBillTransactions.length > 0 ? (
              <FlatList
                data={sortedBillTransactions}
                keyExtractor={item => item.id}
                renderItem={renderTransaction}
                style={styles.transactionsList}
              />
            ) : (
              <View style={[styles.emptyTransactions, { backgroundColor: theme.colors.background }]}>
                <Text style={[styles.emptyTransactionsText, { color: theme.colors.textSecondary }]}>
                  Nenhum gasto nesta fatura
                </Text>
              </View>
            )}

            {/* 📅 NOVO: Botão para alterar data de fechamento (só aparece se ABERTA) */}
            {selectedBill && selectedBill.status === 1 && (
              <TouchableOpacity
                style={styles.changeClosingDateButton}
                onPress={handleOpenDatePicker}
              >
                <Text style={styles.changeClosingDateButtonText}>
                  ✏️ Alterar Data de Fechamento
                </Text>
              </TouchableOpacity>
            )}

            {selectedBill && (selectedBill.status === 2 || selectedBill.status === 4) && (
              <TouchableOpacity
                style={[
                  styles.payModalButton,
                  selectedBill.status === 4 && styles.payModalButtonOverdue,
                ]}
                onPress={() => {
                  handleCloseDetails();
                  handlePayBill(selectedBill);
                }}
              >
                <Text style={styles.payModalButtonText}>
                  {selectedBill.status === 4 
                    ? `⚠️ Pagar Fatura Vencida - ${selectedBill.formattedTotal}`
                    : `💳 Pagar Fatura - ${selectedBill.formattedTotal}`
                  }
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.closeModalButton}
              onPress={handleCloseDetails}
            >
              <Text style={styles.closeModalButtonText}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* 📅 NOVO: DatePicker para alterar data de fechamento */}
      {showDatePicker && (
        <DateTimePicker
          value={selectedClosingDate}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleSaveClosingDate}
          minimumDate={new Date(2020, 0, 1)}
          maximumDate={new Date(2030, 11, 31)}
          locale="pt-BR"
        />
      )}

      <CreditCardExpenseModal
        visible={expenseModalVisible}
        onClose={handleCloseExpenseModal}
        onSave={handleSaveExpense}
        preSelectedCardId={creditCardId}
      />

      <InstallmentDetailsModal
        visible={installmentModalVisible}
        onClose={handleCloseInstallmentDetails}
        transaction={selectedInstallmentTransaction}
        onUpdate={handleInstallmentsUpdated}
      />

      {/* ✏️ NOVO: Modal de Edição de Despesa - PADRÃO DO SISTEMA */}
      <Modal
        visible={editModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.editModalContent, { backgroundColor: theme.colors.card }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[styles.editModalTitle, { color: theme.colors.text }]}>
                Editar Despesa
              </Text>

              {/* Descrição (somente leitura) */}
              <View style={styles.editFieldContainer}>
                <Text style={[styles.editFieldLabel, { color: theme.colors.textSecondary }]}>
                  Descrição
                </Text>
                <Text style={[styles.editFieldReadOnly, { color: theme.colors.text }]}>
                  {transactionToEdit?.description}
                </Text>
              </View>

              {/* Valor (editável) - COMPONENTE PADRÃO */}
              <MoneyInput
                label="Valor (R$)"
                value={editAmount}
                onChangeText={setEditAmount}
              />

              {/* Categoria (editável) - COMPONENTE PADRÃO */}
              <CategoryDropdown
                label="Categoria"
                categories={categories.filter(c => c.type === 2)}
                selectedCategoryId={editCategoryId}
                onSelect={setEditCategoryId}
                allowEmpty={true}
                emptyLabel="Sem categoria"
              />
            </ScrollView>

            {/* Botões - COMPONENTE PADRÃO */}
            <FormButtons
              onCancel={() => setEditModalVisible(false)}
              onSave={handleSaveEditTransaction}
              saveLabel="Salvar Alterações"
              cancelLabel="Cancelar"
              loading={editLoading}
            />
          </View>
        </View>
      </Modal>

      <Modal
        visible={paymentModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setPaymentModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.paymentModalContent, { backgroundColor: theme.colors.card }]}>
            <Text style={[styles.paymentModalTitle, { color: theme.colors.text }]}>
              Pagar Fatura {billToPay?.monthYearLabel}
            </Text>
            <Text style={[styles.paymentModalAmount, { color: theme.colors.primary }]}>
              {billToPay?.formattedTotal}
            </Text>

            <Text style={[styles.paymentModalLabel, { color: theme.colors.textSecondary }]}>Escolha a conta:</Text>

            <ScrollView style={styles.accountsList}>
              {accounts.map(account => (
                <TouchableOpacity
                  key={account.id}
                  style={[styles.accountItem, { backgroundColor: theme.colors.background }]}
                  onPress={() => handleConfirmPayment(account.id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.accountInfo}>
                    <Text style={[styles.accountName, { color: theme.colors.text }]}>{account.name}</Text>
                    <Text style={[styles.accountBalance, { color: theme.colors.textSecondary }]}>
                      {account.formattedCurrentBalance}
                    </Text>
                  </View>
                  <Text style={[styles.accountArrow, { color: theme.colors.primary }]}>›</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity
              style={styles.cancelPaymentButton}
              onPress={() => setPaymentModalVisible(false)}
            >
              <Text style={styles.cancelPaymentButtonText}>Cancelar</Text>
            </TouchableOpacity>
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
  cardHeader: {
    padding: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  cardHeaderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 4,
  },
  cardLimit: {
    fontSize: 14,
    color: '#FFF',
    opacity: 0.9,
  },
  dashboardButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  dashboardButtonText: {
    fontSize: 24,
  },
  listContent: {
    padding: 16,
  },
  billCard: {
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
  billHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  billMonth: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 4,
  },
  billDates: {
    fontSize: 12,
    color: '#757575',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFF',
  },
  billBody: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  billAmount: {
    flex: 1,
  },
  billAmountLabel: {
    fontSize: 12,
    color: '#757575',
    marginBottom: 4,
  },
  billAmountValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#212121',
  },
  paidAmount: {
    color: '#4CAF50',
  },
  remainingAmount: {
    color: '#FF9800',
  },
  payButton: {
    marginTop: 12,
    backgroundColor: '#4CAF50',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  payButtonOverdue: {
    backgroundColor: '#FF9800', // Laranja para vencidas
  },
  payButtonText: {
    color: '#FFF',
    fontSize: 14,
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
    fontSize: 28,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#212121',
  },
  closeButtonContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButton: {
    fontSize: 20,
    color: '#757575',
    fontWeight: 'bold',
  },
  billSummary: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#757575',
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  // ✨ MODIFICADO: Estilos do Box Recolhível (Correção UX)
  limitImpactBox: {
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
  },
  limitImpactHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  limitImpactTitle: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  limitImpactQuickValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  limitImpactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
    marginTop: 12,
  },
  limitImpactLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  limitImpactEmoji: {
    fontSize: 16,
    marginRight: 8,
  },
  limitImpactValue: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  limitProgressContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  limitProgressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 4,
  },
  limitProgressLabel: {
    fontSize: 13,
  },
  limitProgressValue: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  limitProgressHighlight: {
    fontSize: 16,
  },
  limitProgressArrow: {
    fontSize: 20,
    textAlign: 'center',
    marginVertical: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 12,
  },
  transactionsList: {
    height: 350,
    marginBottom: 16,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  transactionInfo: {
    flex: 1,
    marginRight: 12,
  },
  transactionDescRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    flexWrap: 'wrap',
  },
  transactionDesc: {
    fontSize: 14,
    fontWeight: '600',
    color: '#212121',
    marginRight: 8,
  },
  installmentBadge: {
    backgroundColor: '#E1BEE7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: 4,
  },
  installmentBadgeText: {
    fontSize: 11,
    color: '#7B1FA2',
    fontWeight: '600',
  },
  transactionMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  categoryBadgeText: {
    fontSize: 11,
    color: '#FFF',
    fontWeight: '600',
  },
  transactionDate: {
    fontSize: 12,
    color: '#757575',
  },
  transactionActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#F44336',
  },
  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFEBEE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButtonText: {
    fontSize: 16,
  },
  emptyTransactions: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyTransactionsText: {
    fontSize: 14,
    color: '#757575',
  },
  payModalButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  payModalButtonOverdue: {
    backgroundColor: '#FF9800', // Laranja para vencidas
  },
  payModalButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  closeModalButton: {
    backgroundColor: '#9C27B0',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  closeModalButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  paymentModalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '70%',
  },
  paymentModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 8,
    textAlign: 'center',
  },
  paymentModalAmount: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#9C27B0',
    marginBottom: 24,
    textAlign: 'center',
  },
  paymentModalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#757575',
    marginBottom: 12,
  },
  accountsList: {
    maxHeight: 300,
    marginBottom: 16,
  },
  accountItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    marginBottom: 8,
  },
  accountInfo: {
    flex: 1,
  },
  accountName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 4,
  },
  accountBalance: {
    fontSize: 14,
    color: '#757575',
  },
  accountArrow: {
    fontSize: 24,
    color: '#9C27B0',
  },
  cancelPaymentButton: {
    backgroundColor: '#E0E0E0',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelPaymentButtonText: {
    color: '#424242',
    fontSize: 16,
    fontWeight: '600',
  },
  // 🆕 FASE 11B - Estilos do Banner de Alerta
  alertBanner: {
    flexDirection: 'row',
    padding: 16,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'flex-start',
  },
  alertBannerEmoji: {
    fontSize: 24,
    marginRight: 12,
    marginTop: 2,
  },
  alertBannerContent: {
    flex: 1,
  },
  alertBannerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  alertBannerMessage: {
    fontSize: 14,
    lineHeight: 20,
  },
  // Estilos dos chips de filtro
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  filterChipActive: {
    borderColor: 'transparent',
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  // 📅 NOVO: Estilos para botão de alterar data
  changeClosingDateButton: {
    backgroundColor: '#2196F3',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  changeClosingDateButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  // ✏️ Estilos do modal de edição - PADRÃO DO SISTEMA
  editModalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 20,
    maxHeight: '80%',
  },
  editModalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 24,
    textAlign: 'center',
  },
  editFieldContainer: {
    marginBottom: 20,
  },
  editFieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#757575',
    marginBottom: 8,
  },
  editFieldReadOnly: {
    fontSize: 16,
    color: '#212121',
    backgroundColor: '#F5F5F5',
    padding: 16,
    borderRadius: 12,
  },
  editButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editButtonText: {
    fontSize: 16,
  },
});
