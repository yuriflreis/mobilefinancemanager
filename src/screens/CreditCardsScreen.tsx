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
import { ToastService } from '../services/ToastService';
import CreditCardModal from '../components/CreditCardModal';
import CreditCardExpenseModal from '../components/CreditCardExpenseModal';
import type CreditCard from '../database/models/CreditCard';
import type User from '../database/models/User';
import { useTheme } from '../hooks/useTheme';
import { useSubscription } from '../contexts/SubscriptionContext';

// Componente separado para o card
interface CreditCardItemProps {
  card: CreditCard;
  refreshKey: number;
  onPress: () => void;
  onOpenBills: () => void;
  onOpenDashboard: () => void;
  onOpenExpense: () => void;
}

const CreditCardItem: React.FC<CreditCardItemProps> = ({
  card,
  refreshKey,
  onPress,
  onOpenBills,
  onOpenDashboard,
  onOpenExpense,
}) => {
  const [limitInfo, setLimitInfo] = useState<{
    available: string;
    used: string;
    percentage: number;
  } | null>(null);

  const [monthlyLimitInfo, setMonthlyLimitInfo] = useState<{
    used: number;
    percentage: number;
    formattedUsed: string;
  } | null>(null);

  // Função para formatar o fechamento baseado no tipo
  const getClosingDayLabel = () => {
    if (card.closingType === 'relative_end_month') {
      if (card.daysBeforeEnd === 0) {
        return 'Último dia';
      }
      return `${card.daysBeforeEnd}d antes`;
    }
    return `Dia ${card.closingDay}`;
  };

  const loadCardLimit = React.useCallback(async () => {
    try {
      const limit = await DatabaseService.getCreditCardAvailableLimit(card.id);
      setLimitInfo({
        available: limit.formattedAvailable,
        used: limit.formattedUsed,
        percentage: limit.usagePercentage,
      });
    } catch (error) {
      console.error('❌ Erro ao carregar limite:', error);
    }
  }, [card.id]);

  const loadMonthlyLimitUsage = React.useCallback(async () => {
    try {
      // Calcular uso do limite mensal da fatura atual
      const currentBillTotal = await DatabaseService.getCurrentBillTotal(
        card.id,
      );
      const monthlyLimit = card.monthlyLimit || 0;
      const percentage =
        monthlyLimit > 0 ? (currentBillTotal / monthlyLimit) * 100 : 0;

      setMonthlyLimitInfo({
        used: currentBillTotal,
        percentage: Math.min(percentage, 100), // Limitar a 100%
        formattedUsed: new Intl.NumberFormat('pt-BR', {
          style: 'currency',
          currency: 'BRL',
        }).format(currentBillTotal),
      });
    } catch (error) {
      console.error('❌ Erro ao carregar limite mensal:', error);
    }
  }, [card.id, card.monthlyLimit]);

  useEffect(() => {
    loadCardLimit();
    if (card.monthlyLimit) {
      loadMonthlyLimitUsage();
    }
  }, [card.id, refreshKey, card.monthlyLimit, loadCardLimit, loadMonthlyLimitUsage]);

  const getUsageColor = (percentage: number) => {
    if (percentage >= 95) return '#F44336'; // Vermelho - crítico
    if (percentage >= 80) return '#FF9800'; // Laranja - alerta
    return '#4CAF50'; // Verde - ok
  };

  const getMonthlyUsageColor = (percentage: number) => {
    if (percentage >= 95) return '#F44336'; // Vermelho - crítico
    if (percentage >= 80) return '#FF9800'; // Laranja - alerta
    return '#2196F3'; // Azul - ok
  };

  const getAlertBadge = (percentage: number) => {
    if (percentage >= 95) {
      return {
        show: true,
        text: 'LIMITE!',
        icon: '🔴',
        color: '#F44336',
      };
    }
    if (percentage >= 80) {
      return {
        show: true,
        text: `${percentage.toFixed(0)}%`,
        icon: '⚠️',
        color: '#FF9800',
      };
    }
    return { show: false, text: '', icon: '', color: '' };
  };

  return (
    <TouchableOpacity
      style={styles.cardContainer}
      activeOpacity={0.7}
      onPress={onPress}
    >
      <View style={[styles.card, { backgroundColor: card.color }]}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardBrand}>{card.brandEmoji}</Text>
          <View style={styles.cardHeaderRight}>
            {limitInfo && getAlertBadge(limitInfo.percentage).show && (
              <View
                style={[
                  styles.alertBadge,
                  {
                    backgroundColor: getAlertBadge(limitInfo.percentage).color,
                  },
                ]}
              >
                <Text style={styles.alertBadgeIcon}>
                  {getAlertBadge(limitInfo.percentage).icon}
                </Text>
                <Text style={styles.alertBadgeText}>
                  {getAlertBadge(limitInfo.percentage).text}
                </Text>
              </View>
            )}
            <Text style={styles.cardNumber}>
              •••• {card.lastFourDigits || '****'}
            </Text>
          </View>
        </View>

        <View style={styles.cardBody}>
          <Text style={styles.cardName}>{card.name}</Text>
          <Text style={styles.cardLimit}>
            Limite Total: {card.formattedLimit}
          </Text>
          {card.monthlyLimit && (
            <Text style={styles.cardLimit}>
              Limite Mensal:{' '}
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(card.monthlyLimit)}
            </Text>
          )}

          {limitInfo && (
            <View style={styles.limitContainer}>
              <View style={styles.limitInfo}>
                <Text style={styles.limitLabel}>Disponível</Text>
                <Text style={styles.limitValue}>{limitInfo.available}</Text>
              </View>

              {/* BARRA 1: LIMITE TOTAL (Verde) */}
              <View style={styles.progressBarContainer}>
                <Text style={styles.progressBarLabel}>Limite Total</Text>
                <View style={styles.limitProgressBar}>
                  <View
                    style={[
                      styles.limitProgressFill,
                      {
                        width: `${limitInfo.percentage}%`,
                        backgroundColor: getUsageColor(limitInfo.percentage),
                      },
                    ]}
                  />
                </View>
                <Text style={styles.limitUsageText}>
                  {limitInfo.percentage.toFixed(0)}% usado ({limitInfo.used})
                </Text>
              </View>

              {/* BARRA 2: LIMITE MENSAL (Azul) - Apenas se configurado */}
              {card.monthlyLimit && monthlyLimitInfo && (
                <View style={styles.progressBarContainer}>
                  <Text style={styles.progressBarLabel}>
                    Limite Mensal (Fatura Atual)
                  </Text>
                  <View style={styles.limitProgressBar}>
                    <View
                      style={[
                        styles.limitProgressFill,
                        {
                          width: `${monthlyLimitInfo.percentage}%`,
                          backgroundColor: getMonthlyUsageColor(
                            monthlyLimitInfo.percentage,
                          ),
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.limitUsageText}>
                    {monthlyLimitInfo.percentage.toFixed(0)}% usado (
                    {monthlyLimitInfo.formattedUsed})
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>

        <View style={styles.cardFooter}>
          <View style={styles.cardInfo}>
            <Text style={styles.cardInfoLabel}>Fechamento</Text>
            <Text style={styles.cardInfoValue}>{getClosingDayLabel()}</Text>
          </View>
          <View style={styles.cardInfo}>
            <Text style={styles.cardInfoLabel}>Vencimento</Text>
            <Text style={styles.cardInfoValue}>Dia {card.dueDay}</Text>
          </View>
        </View>
      </View>

      <View style={styles.cardActions}>
        <TouchableOpacity style={styles.actionButton} onPress={onOpenBills}>
          <Text style={styles.actionButtonText}>📊 Fatura</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={onOpenDashboard}>
          <Text style={styles.actionButtonText}>📈 Análise</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={onOpenExpense}>
          <Text style={styles.actionButtonText}>💳 Gasto</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

const FREE_CARDS_LIMIT = 1;

export default function CreditCardsScreen({ navigation }: any) {
  const { theme } = useTheme();
  const { isPremium } = useSubscription();
  const [loading, setLoading] = useState(true);
  const [creditCards, setCreditCards] = useState<CreditCard[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [expenseModalVisible, setExpenseModalVisible] = useState(false);
  const [selectedCard, setSelectedCard] = useState<CreditCard | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  
  // ✅ NOVO: Estados para estatísticas gerais
  const [totalUsed, setTotalUsed] = useState(0);
  const [totalAvailable, setTotalAvailable] = useState(0);
  const [nextPayment, setNextPayment] = useState(0);

  useEffect(() => {
    loadData();

    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });

    return unsubscribe;
  }, [navigation]);

  const loadData = async () => {
    try {
      setLoading(true);

      const currentUser = await DatabaseService.getCurrentUser();

      if (!currentUser) {
        Alert.alert('Erro', 'Usuário não encontrado');
        return;
      }

      setUser(currentUser);

      const userCreditCards = await DatabaseService.getUserCreditCards(
        currentUser.id,
      );
      setCreditCards(userCreditCards);


      // Processar faturas automaticamente
      try {
        const processedBills = await DatabaseService.processCreditCardBills(
          currentUser.id,
        );
        if (processedBills > 0) {
          ToastService.info(
            `${processedBills} fatura(s) fechada(s)/vencida(s)`,
            '💳 Faturas Processadas',
          );
        }
      } catch (error) {
        console.error('⚠️ Erro ao processar faturas:', error);
      }
      
      // ✅ NOVO: Calcular estatísticas gerais
      await calculateGeneralStats(userCreditCards);
    } catch (error) {
      console.error('❌ Erro ao carregar cartões:', error);
      Alert.alert('Erro', 'Não foi possível carregar os cartões');
    } finally {
      setLoading(false);
    }
  };

  // ✅ NOVO: Função para calcular estatísticas gerais
  const calculateGeneralStats = async (cards: CreditCard[]) => {
    try {
      let used = 0;
      let available = 0;
      let payment = 0;

      for (const card of cards) {
        // Calcular limite usado e disponível
        const limitInfo = await DatabaseService.getCreditCardAvailableLimit(card.id);
        used += limitInfo.used;
        available += limitInfo.available;

        // Buscar faturas para próximo pagamento
        const bills = await DatabaseService.getCreditCardBills(card.id);
        
        // Incluir faturas fechadas e vencidas
        const billsToPay = bills.filter(
          bill => bill.status === 2 || bill.status === 4 // Fechada ou Vencida
        );
        
        billsToPay.forEach(bill => {
          payment += bill.totalAmount;
        });
        
        // ✅ NOVO: Incluir também a fatura em aberto mais antiga (próxima a vencer)
        const openBills = bills
          .filter(bill => bill.status === 1) // Abertas
          .sort((a, b) => a.referenceMonth - b.referenceMonth); // Ordenar da mais antiga para mais recente
        
        if (openBills.length > 0) {
          // Adicionar apenas a primeira (mais antiga)
          payment += openBills[0].totalAmount;
        }
      }

      setTotalUsed(Math.round(used * 100) / 100);
      setTotalAvailable(Math.round(available * 100) / 100);
      setNextPayment(Math.round(payment * 100) / 100);
    } catch (error) {
      console.error('❌ Erro ao calcular estatísticas:', error);
    }
  };

  const handleOpenModal = (card: CreditCard | null = null) => {
    if (card === null && !isPremium && creditCards.length >= FREE_CARDS_LIMIT) {
      Alert.alert(
        'Limite do plano gratuito',
        `O plano gratuito permite ate ${FREE_CARDS_LIMIT} cartao de credito.\n\nAtive o Premium para cartoes ilimitados.`,
        [
          { text: 'Agora nao', style: 'cancel' },
          { text: 'Ativar Premium', onPress: () => navigation.navigate('Settings') },
        ],
      );
      return;
    }
    setSelectedCard(card);
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    setSelectedCard(null);
  };

  const handleSaveCard = () => {
    loadData();
    setRefreshKey(prev => prev + 1);
  };

  const handleOpenExpenseModal = (card: CreditCard | null = null) => {
    setSelectedCard(card);
    setExpenseModalVisible(true);
  };

  const handleCloseExpenseModal = () => {
    setExpenseModalVisible(false);
    setSelectedCard(null);
  };

  const handleSaveExpense = () => {
    loadData(); // ✅ Recalcula estatísticas
    setRefreshKey(prev => prev + 1);
  };

  const renderCreditCard = ({ item }: { item: CreditCard }) => (
    <CreditCardItem
      card={item}
      refreshKey={refreshKey}
      onPress={() => handleOpenModal(item)}
      onOpenBills={() =>
        navigation.navigate('CreditCardBills', { creditCardId: item.id })
      }
      onOpenDashboard={() =>
        navigation.navigate('CreditCardDashboard', { creditCardId: item.id })
      }
      onOpenExpense={() => handleOpenExpenseModal(item)}
    />
  );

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
      {/* Header com estatísticas */}
      {creditCards.length > 0 && (
        <View style={[styles.statsHeader, { backgroundColor: theme.colors.card }]}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{creditCards.length}</Text>
            <Text style={styles.statLabel}>
              {creditCards.length === 1 ? 'Cartão' : 'Cartões'}
            </Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(
                creditCards.reduce((sum, card) => sum + card.limitAmount, 0),
              )}
            </Text>
            <Text style={styles.statLabel}>Limite Total</Text>
          </View>
        </View>
      )}
      
      {/* ✅ NOVO: Estatísticas adicionais */}
      {creditCards.length > 0 && (
        <View style={[styles.statsRow, { backgroundColor: theme.colors.card, borderBottomColor: theme.colors.border }]}>
          <View style={[styles.statCardSmall, styles.statCardUsed]}>
            <Text style={styles.statIcon}>💵</Text>
            <Text style={[styles.statValueSmall, { color: theme.colors.text }]}>
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(totalUsed)}
            </Text>
            <Text style={[styles.statLabelSmall, { color: theme.colors.textSecondary }]}>Pendente</Text>
          </View>
          
          <View style={[styles.statCardSmall, styles.statCardAvailable]}>
            <Text style={styles.statIcon}>✅</Text>
            <Text style={[styles.statValueSmall, { color: theme.colors.text }]}>
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(totalAvailable)}
            </Text>
            <Text style={[styles.statLabelSmall, { color: theme.colors.textSecondary }]}>Disponível</Text>
          </View>
          
          <View style={[styles.statCardSmall, styles.statCardPayment]}>
            <Text style={styles.statIcon}>📆</Text>
            <Text style={[styles.statValueSmall, { color: theme.colors.text }]}>
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(nextPayment)}
            </Text>
            <Text style={[styles.statLabelSmall, { color: theme.colors.textSecondary }]}>Próx. Pagto</Text>
          </View>
        </View>
      )}

      {/* Lista de cartões */}
      {creditCards.length > 0 ? (
        <FlatList
          data={creditCards}
          keyExtractor={item => item.id}
          renderItem={renderCreditCard}
          contentContainerStyle={styles.listContent}
          extraData={creditCards}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>💳</Text>
          <Text style={[styles.emptyText, { color: theme.colors.text }]}>Nenhum cartão cadastrado</Text>
          <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
            Adicione seus cartões de crédito para gerenciar gastos e faturas
          </Text>
        </View>
      )}

      {/* Botão Lançar Gasto */}
      {creditCards.length > 0 && (
        <TouchableOpacity
          style={styles.fabExpense}
          onPress={() => handleOpenExpenseModal(null)}
        >
          <Text style={styles.fabExpenseText}>💳</Text>
        </TouchableOpacity>
      )}

      {/* Botão Adicionar */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => handleOpenModal(null)}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* Modal de Cartão */}
      <CreditCardModal
        visible={modalVisible}
        creditCard={selectedCard}
        onClose={handleCloseModal}
        onSave={handleSaveCard}
      />

      {/* Modal de Lançar Gasto */}
      <CreditCardExpenseModal
        visible={expenseModalVisible}
        onClose={handleCloseExpenseModal}
        onSave={handleSaveExpense}
        preSelectedCardId={selectedCard?.id}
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
  statsHeader: {
    flexDirection: 'row',
    padding: 16,
    paddingBottom: 8,
    gap: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#F3E5F5',
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#9C27B0',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#757575',
  },
  // ✅ NOVO: Estilos para estatísticas adicionais
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 8,
    borderBottomWidth: 1,
  },
  statCardSmall: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  statCardUsed: {
    backgroundColor: '#FFEBEE',
  },
  statCardAvailable: {
    backgroundColor: '#E8F5E9',
  },
  statCardPayment: {
    backgroundColor: '#E3F2FD',
  },
  statIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  statValueSmall: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  statLabelSmall: {
    fontSize: 10,
    textAlign: 'center',
  },
  listContent: {
    padding: 16,
  },
  cardContainer: {
    marginBottom: 20,
  },
  card: {
    borderRadius: 16,
    padding: 20,
    minHeight: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  cardHeaderRight: {
    alignItems: 'flex-end',
  },
  alertBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 8,
    gap: 4,
  },
  alertBadgeIcon: {
    fontSize: 14,
  },
  alertBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#FFF',
  },
  cardBrand: {
    fontSize: 32,
  },
  cardNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF',
    letterSpacing: 2,
  },
  cardBody: {
    flex: 1,
    justifyContent: 'center',
  },
  cardName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 8,
  },
  cardLimit: {
    fontSize: 14,
    color: '#FFF',
    opacity: 0.9,
  },
  limitContainer: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.3)',
  },
  limitInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  limitLabel: {
    fontSize: 12,
    color: '#FFF',
    opacity: 0.9,
  },
  limitValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFF',
  },
  progressBarContainer: {
    marginBottom: 12,
  },
  progressBarLabel: {
    fontSize: 11,
    color: '#FFF',
    opacity: 0.9,
    marginBottom: 4,
  },
  limitProgressBar: {
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 4,
  },
  limitProgressFill: {
    height: '100%',
    borderRadius: 4,
  },
  limitUsageText: {
    fontSize: 11,
    color: '#FFF',
    opacity: 0.8,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  cardInfo: {
    flex: 1,
  },
  cardInfoLabel: {
    fontSize: 11,
    color: '#FFF',
    opacity: 0.8,
    marginBottom: 4,
  },
  cardInfoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFF',
  },
  cardActions: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 8,
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#FFF',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#424242',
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
  fabExpense: {
    position: 'absolute',
    right: 20,
    bottom: 90,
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
  fabExpenseText: {
    fontSize: 24,
  },
});
