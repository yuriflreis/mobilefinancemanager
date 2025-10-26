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
} from 'react-native';
import { DatabaseService } from '../database';
import { ToastService } from '../services/ToastService';
import CreditCardExpenseModal from '../components/CreditCardExpenseModal';
import InstallmentDetailsModal from '../components/InstallmentDetailsModal';
import type { CreditCardBill } from '../database/models/CreditCardBill';
import type { CreditCard } from '../database/models/CreditCard';
import type { Transaction } from '../database/models/Transaction';
import type { Category } from '../database/models/Category';
import type { Account } from '../database/models/Account';

export default function CreditCardBillsScreen({ route, navigation }: any) {
  const { creditCardId } = route.params;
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
  // NOVO: Estado para modal de detalhes de parcelas
  const [installmentModalVisible, setInstallmentModalVisible] = useState(false);
  const [selectedInstallmentTransaction, setSelectedInstallmentTransaction] = useState<Transaction | null>(null);

  useEffect(() => {
    loadData();

    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });

    return unsubscribe;
  }, [navigation, creditCardId]);

  const loadData = async () => {
    try {
      setLoading(true);

      // Carregar cartão
      const card = await DatabaseService.database
        .get<CreditCard>('credit_cards')
        .find(creditCardId);
      setCreditCard(card);

      // Carregar faturas
      const cardBills = await DatabaseService.getCreditCardBills(creditCardId);
      setBills(cardBills);

      // Carregar categorias
      const user = await DatabaseService.getCurrentUser();
      if (user) {
        const userCategories = await DatabaseService.getUserCategories(user.id);
        setCategories(userCategories);
        
        // Carregar contas para pagamento
        const userAccounts = await DatabaseService.getUserAccounts(user.id);
        setAccounts(userAccounts);
      }

      console.log(`📊 ${cardBills.length} faturas carregadas`);
    } catch (error) {
      console.error('❌ Erro ao carregar faturas:', error);
      Alert.alert('Erro', 'Não foi possível carregar as faturas');
    } finally {
      setLoading(false);
    }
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
      console.log(`💳 Transações carregadas para o modal: ${transactions.length}`);
      setBillTransactions(transactions);
      setDetailsModalVisible(true);
    } catch (error) {
      console.error('❌ Erro ao carregar transações:', error);
      ToastService.error('Não foi possível carregar os detalhes');
    }
  };

  const handleCloseDetails = () => {
    setDetailsModalVisible(false);
    setSelectedBill(null);
    setBillTransactions([]);
  };

  // NOVO: Abrir modal de detalhes de parcelas
  const handleOpenInstallmentDetails = (transaction: Transaction) => {
    setSelectedInstallmentTransaction(transaction);
    setInstallmentModalVisible(true);
  };

  // NOVO: Fechar modal de detalhes de parcelas
  const handleCloseInstallmentDetails = () => {
    setInstallmentModalVisible(false);
    setSelectedInstallmentTransaction(null);
  };

  // NOVO: Callback quando parcelas são atualizadas
  const handleInstallmentsUpdated = () => {
    // Recarregar transações da fatura se o modal de detalhes estiver aberto
    if (selectedBill) {
      DatabaseService.getBillTransactions(selectedBill.id).then(transactions => {
        setBillTransactions(transactions);
      });
    }
    // Recarregar dados gerais
    loadData();
  };

  const handleDeleteTransaction = (transaction: Transaction) => {
    // Verificar se a fatura já foi paga
    if (selectedBill && selectedBill.status === 3) {
      ToastService.error('Não é possível excluir transações de faturas pagas');
      return;
    }

    // Se for parcela, avisar que deve usar o modal de detalhes
    if (transaction.isInstallment) {
      Alert.alert(
        'Transação Parcelada',
        'Para cancelar parcelas futuras, clique na transação para ver os detalhes.',
        [{ text: 'OK' }]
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
              
              // Atualizar total da fatura
              if (selectedBill) {
                await DatabaseService.updateBillTotal(selectedBill.id);
              }
              
              ToastService.success('Transação excluída!');
              
              // Recarregar dados
              if (selectedBill) {
                const transactions = await DatabaseService.getBillTransactions(selectedBill.id);
                setBillTransactions(transactions);
                loadData(); // Atualizar lista de faturas e limite do cartão
              }
            } catch (error) {
              console.error('❌ Erro ao excluir transação:', error);
              ToastService.error('Não foi possível excluir');
            }
          },
        },
      ]
    );
  };

  const handlePayBill = (bill: CreditCardBill) => {
    // Bloquear pagamento de fatura aberta
    if (bill.status === 1) {
      Alert.alert(
        'Fatura em Aberto',
        'Não é possível pagar uma fatura que ainda está em aberto.\n\nAguarde o fechamento da fatura para efetuar o pagamento.',
        [{ text: 'OK' }]
      );
      return;
    }

    setBillToPay(bill);
    setPaymentModalVisible(true);
  };

  const handleConfirmPayment = async (accountId: string) => {
    if (!billToPay) return;

    try {
      // Criar transação de despesa na conta escolhida
      const user = await DatabaseService.getCurrentUser();
      if (!user) return;

      await DatabaseService.createTransaction({
        userId: user.id,
        accountId: accountId,
        categoryId: undefined, // Sem categoria para pagamento de fatura
        type: 2, // EXPENSE
        amount: billToPay.totalAmount,
        description: `Pagamento Fatura ${billToPay.monthYearLabel}`,
        transactionDate: new Date(),
      });

      // Marcar fatura como paga
      await DatabaseService.payBill(billToPay.id, billToPay.totalAmount);
      
      ToastService.success('Fatura paga!');
      setPaymentModalVisible(false);
      setBillToPay(null);
      loadData();
    } catch (error) {
      console.error('❌ Erro ao pagar fatura:', error);
      ToastService.error('Não foi possível pagar a fatura');
    }
  };

  const renderBill = ({ item }: { item: CreditCardBill }) => (
    <TouchableOpacity
      style={styles.billCard}
      activeOpacity={0.7}
      onPress={() => handleOpenDetails(item)}
    >
      <View style={styles.billHeader}>
        <View>
          <Text style={styles.billMonth}>{item.monthYearLabel}</Text>
          <Text style={styles.billDates}>
            Fecha: {item.formattedClosingDate} • Vence: {item.formattedDueDate}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: item.statusColor }]}>
          <Text style={styles.statusText}>{item.statusLabel}</Text>
        </View>
      </View>

      <View style={styles.billBody}>
        <View style={styles.billAmount}>
          <Text style={styles.billAmountLabel}>Total</Text>
          <Text style={styles.billAmountValue}>{item.formattedTotal}</Text>
        </View>

        {item.paidAmount > 0 && (
          <View style={styles.billAmount}>
            <Text style={styles.billAmountLabel}>Pago</Text>
            <Text style={[styles.billAmountValue, styles.paidAmount]}>
              {item.formattedPaid}
            </Text>
          </View>
        )}

        {item.remainingAmount > 0 && item.status !== 1 && (
          <View style={styles.billAmount}>
            <Text style={styles.billAmountLabel}>Restante</Text>
            <Text style={[styles.billAmountValue, styles.remainingAmount]}>
              {item.formattedRemaining}
            </Text>
          </View>
        )}
      </View>

      {item.status === 2 && (
        <TouchableOpacity
          style={styles.payButton}
          onPress={(e) => {
            e.stopPropagation();
            handlePayBill(item);
          }}
        >
          <Text style={styles.payButtonText}>💳 Pagar Fatura</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );

  const renderTransaction = ({ item }: { item: Transaction }) => {
    const category = categories.find(c => c.id === item.categoryId);
    
    return (
      <TouchableOpacity
        style={styles.transactionItem}
        // NOVO: Se for parcela, permite clicar para ver detalhes
        onPress={() => {
          if (item.isInstallment) {
            handleOpenInstallmentDetails(item);
          }
        }}
        activeOpacity={item.isInstallment ? 0.7 : 1}
      >
        <View style={styles.transactionInfo}>
          <View style={styles.transactionDescRow}>
            <Text style={styles.transactionDesc}>{item.description}</Text>
            {/* NOVO: Badge visual para parcelas */}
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
              <View style={[styles.categoryBadge, { backgroundColor: category.color }]}>
                <Text style={styles.categoryBadgeText}>
                  {category.icon} {category.name}
                </Text>
              </View>
            )}
            <Text style={styles.transactionDate}>{item.formattedDate}</Text>
          </View>
        </View>
        
        <View style={styles.transactionActions}>
          <Text style={styles.transactionAmount}>{item.formattedAmount}</Text>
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
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#9C27B0" />
        <Text style={styles.loadingText}>Carregando...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header do Cartão */}
      {creditCard && (
        <View style={[styles.cardHeader, { backgroundColor: creditCard.color }]}>
          <Text style={styles.cardName}>{creditCard.displayName}</Text>
          <Text style={styles.cardLimit}>Limite: {creditCard.formattedLimit}</Text>
        </View>
      )}

      {/* Lista de Faturas */}
      {bills.length > 0 ? (
        <FlatList
          data={bills}
          keyExtractor={item => item.id}
          renderItem={renderBill}
          contentContainerStyle={styles.listContent}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>📊</Text>
          <Text style={styles.emptyText}>Nenhuma fatura gerada</Text>
          <Text style={styles.emptySubtext}>
            As faturas serão criadas automaticamente quando você lançar gastos no cartão
          </Text>
        </View>
      )}

      {/* Botão Lançar Gasto */}
      {creditCard && (
        <TouchableOpacity
          style={styles.fab}
          onPress={handleOpenExpenseModal}
        >
          <Text style={styles.fabText}>💳</Text>
        </TouchableOpacity>
      )}

      {/* Modal de Detalhes da Fatura */}
      <Modal
        visible={detailsModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={handleCloseDetails}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Detalhes da Fatura {selectedBill?.monthYearLabel}
              </Text>
              <TouchableOpacity 
                style={styles.closeButtonContainer}
                onPress={handleCloseDetails}
                activeOpacity={0.7}
              >
                <Text style={styles.closeButton}>✕</Text>
              </TouchableOpacity>
            </View>

            {selectedBill && (
              <View style={styles.billSummary}>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Total</Text>
                  <Text style={styles.summaryValue}>{selectedBill.formattedTotal}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Gastos</Text>
                  <Text style={styles.summaryLabel}>{billTransactions.length}</Text>
                </View>
              </View>
            )}

            <Text style={styles.sectionTitle}>Transações ({billTransactions.length})</Text>
            
            {billTransactions.length > 0 ? (
              <FlatList
                data={billTransactions}
                keyExtractor={item => item.id}
                renderItem={renderTransaction}
                style={styles.transactionsList}
              />
            ) : (
              <View style={styles.emptyTransactions}>
                <Text style={styles.emptyTransactionsText}>Nenhum gasto nesta fatura</Text>
              </View>
            )}

            {/* Botão Pagar Fatura - apenas para faturas fechadas */}
            {selectedBill && selectedBill.status === 2 && (
              <TouchableOpacity
                style={styles.payModalButton}
                onPress={() => {
                  handleCloseDetails();
                  handlePayBill(selectedBill);
                }}
              >
                <Text style={styles.payModalButtonText}>
                  💳 Pagar Fatura - {selectedBill.formattedTotal}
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

      {/* Modal de Lançar Gasto */}
      <CreditCardExpenseModal
        visible={expenseModalVisible}
        onClose={handleCloseExpenseModal}
        onSave={handleSaveExpense}
        preSelectedCardId={creditCardId}
      />

      {/* NOVO: Modal de Detalhes de Parcelas */}
      <InstallmentDetailsModal
        visible={installmentModalVisible}
        onClose={handleCloseInstallmentDetails}
        transaction={selectedInstallmentTransaction}
        onUpdate={handleInstallmentsUpdated}
      />

      {/* Modal de Pagamento */}
      <Modal
        visible={paymentModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setPaymentModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.paymentModalContent}>
            <Text style={styles.paymentModalTitle}>
              Pagar Fatura {billToPay?.monthYearLabel}
            </Text>
            <Text style={styles.paymentModalAmount}>
              {billToPay?.formattedTotal}
            </Text>
            
            <Text style={styles.paymentModalLabel}>Escolha a conta:</Text>
            
            <ScrollView style={styles.accountsList}>
              {accounts.map(account => (
                <TouchableOpacity
                  key={account.id}
                  style={styles.accountItem}
                  onPress={() => handleConfirmPayment(account.id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.accountInfo}>
                    <Text style={styles.accountName}>{account.name}</Text>
                    <Text style={styles.accountBalance}>{account.formattedCurrentBalance}</Text>
                  </View>
                  <Text style={styles.accountArrow}>›</Text>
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
    backgroundColor: '#F3E5F5',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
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
    color: '#9C27B0',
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
  // NOVO: Linha da descrição com badge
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
  // NOVO: Badge de parcela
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
});
