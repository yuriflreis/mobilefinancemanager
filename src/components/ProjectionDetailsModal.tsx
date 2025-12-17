import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { DatabaseService } from '../database';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface ProjectionDetailsModalProps {
  visible: boolean;
  year: number;
  month: number;
  monthName: string;
  userId: string;
  onClose: () => void;
}

interface RevenueItem {
  name: string;
  amount: number;
  type: 'recurrence';
  icon?: string;
}

interface ExpenseItem {
  name: string;
  amount: number;
  type: 'recurrence' | 'bill' | 'budget';
  icon?: string;
  cardName?: string;
}

export default function ProjectionDetailsModal({
  visible,
  year,
  month,
  monthName,
  userId,
  onClose,
}: ProjectionDetailsModalProps) {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [revenues, setRevenues] = useState<RevenueItem[]>([]);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [totalRevenues, setTotalRevenues] = useState(0);
  const [totalExpenses, setTotalExpenses] = useState(0);

  useEffect(() => {
    if (visible) {
      loadDetails();
    }
  }, [visible, year, month]);

  const loadDetails = async () => {
    try {
      setLoading(true);
      const details = await DatabaseService.getProjectionMonthDetails(userId, year, month);
      setRevenues(details.revenues);
      setExpenses(details.expenses);
      setTotalRevenues(details.totalRevenues);
      setTotalExpenses(details.totalExpenses);
    } catch (error) {
      console.error('Erro ao carregar detalhes:', error);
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

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'recurrence':
        return 'Recorrência';
      case 'bill':
        return 'Fatura';
      case 'budget':
        return 'Orçamento';
      default:
        return '';
    }
  };

  const getTypeBadgeColor = (type: string) => {
    switch (type) {
      case 'recurrence':
        return '#2196F3';
      case 'bill':
        return '#9C27B0';
      case 'budget':
        return '#FF9800';
      default:
        return '#9E9E9E';
    }
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: theme.colors.card }]}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
            <View style={styles.headerLeft}>
              <Text style={[styles.title, { color: theme.colors.text }]}>
                📊 Detalhamento
              </Text>
              <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
                {monthName.toUpperCase()}/{year}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.closeButton, { backgroundColor: theme.colors.background }]}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <Text style={[styles.closeButtonText, { color: theme.colors.text }]}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Content */}
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
                Carregando...
              </Text>
            </View>
          ) : (
            <ScrollView
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              {/* Receitas */}
              <View style={[styles.section, { backgroundColor: theme.colors.background }]}>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: '#4CAF50' }]}>
                    📈 Receitas Previstas
                  </Text>
                  <Text style={[styles.sectionTotal, { color: '#4CAF50' }]}>
                    {formatCurrency(totalRevenues)}
                  </Text>
                </View>
                {revenues.length > 0 ? (
                  revenues.map((item, index) => (
                    <View
                      key={`revenue-${index}`}
                      style={[styles.itemRow, { borderBottomColor: theme.colors.border }]}
                    >
                      <View style={styles.itemLeft}>
                        <Text style={styles.itemIcon}>{item.icon || '💰'}</Text>
                        <View style={styles.itemInfo}>
                          <Text style={[styles.itemName, { color: theme.colors.text }]} numberOfLines={1}>
                            {item.name}
                          </Text>
                          <View style={[styles.typeBadge, { backgroundColor: getTypeBadgeColor(item.type) + '20' }]}>
                            <Text style={[styles.typeBadgeText, { color: getTypeBadgeColor(item.type) }]}>
                              {getTypeLabel(item.type)}
                            </Text>
                          </View>
                        </View>
                      </View>
                      <Text style={[styles.itemAmount, { color: '#4CAF50' }]}>
                        {formatCurrency(item.amount)}
                      </Text>
                    </View>
                  ))
                ) : (
                  <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
                    Nenhuma receita prevista
                  </Text>
                )}
              </View>

              {/* Despesas */}
              <View style={[styles.section, { backgroundColor: theme.colors.background }]}>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: '#F44336' }]}>
                    📉 Despesas Previstas
                  </Text>
                  <Text style={[styles.sectionTotal, { color: '#F44336' }]}>
                    {formatCurrency(totalExpenses)}
                  </Text>
                </View>
                {expenses.length > 0 ? (
                  expenses.map((item, index) => (
                    <View
                      key={`expense-${index}`}
                      style={[styles.itemRow, { borderBottomColor: theme.colors.border }]}
                    >
                      <View style={styles.itemLeft}>
                        <Text style={styles.itemIcon}>{item.icon || '📋'}</Text>
                        <View style={styles.itemInfo}>
                          <Text style={[styles.itemName, { color: theme.colors.text }]} numberOfLines={1}>
                            {item.cardName ? `${item.cardName}` : item.name}
                          </Text>
                          <View style={styles.badgeRow}>
                            <View style={[styles.typeBadge, { backgroundColor: getTypeBadgeColor(item.type) + '20' }]}>
                              <Text style={[styles.typeBadgeText, { color: getTypeBadgeColor(item.type) }]}>
                                {getTypeLabel(item.type)}
                              </Text>
                            </View>
                            {item.cardName && (
                              <Text style={[styles.subLabel, { color: theme.colors.textSecondary }]}>
                                {item.name}
                              </Text>
                            )}
                          </View>
                        </View>
                      </View>
                      <Text style={[styles.itemAmount, { color: '#F44336' }]}>
                        {formatCurrency(item.amount)}
                      </Text>
                    </View>
                  ))
                ) : (
                  <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
                    Nenhuma despesa prevista
                  </Text>
                )}
              </View>

              {/* Resumo */}
              <View style={[styles.summaryBox, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}>
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: theme.colors.textSecondary }]}>
                    Total Receitas:
                  </Text>
                  <Text style={[styles.summaryValue, { color: '#4CAF50' }]}>
                    {formatCurrency(totalRevenues)}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: theme.colors.textSecondary }]}>
                    Total Despesas:
                  </Text>
                  <Text style={[styles.summaryValue, { color: '#F44336' }]}>
                    {formatCurrency(totalExpenses)}
                  </Text>
                </View>
                <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabelBold, { color: theme.colors.text }]}>
                    Saldo do Mês:
                  </Text>
                  <Text
                    style={[
                      styles.summaryValueBold,
                      { color: totalRevenues - totalExpenses >= 0 ? '#4CAF50' : '#F44336' },
                    ]}
                  >
                    {formatCurrency(totalRevenues - totalExpenses)}
                  </Text>
                </View>
              </View>

              {/* Legenda */}
              <View style={styles.legend}>
                <Text style={[styles.legendTitle, { color: theme.colors.textSecondary }]}>
                  Legenda:
                </Text>
                <View style={styles.legendRow}>
                  <View style={[styles.legendBadge, { backgroundColor: '#2196F320' }]}>
                    <Text style={{ color: '#2196F3', fontSize: 11 }}>Recorrência</Text>
                  </View>
                  <View style={[styles.legendBadge, { backgroundColor: '#9C27B020' }]}>
                    <Text style={{ color: '#9C27B0', fontSize: 11 }}>Fatura</Text>
                  </View>
                  <View style={[styles.legendBadge, { backgroundColor: '#FF980020' }]}>
                    <Text style={{ color: '#FF9800', fontSize: 11 }}>Orçamento</Text>
                  </View>
                </View>
              </View>

              {/* Botão Fechar */}
              <TouchableOpacity
                style={[styles.closeFooterButton, { backgroundColor: theme.colors.primary }]}
                onPress={onClose}
                activeOpacity={0.7}
              >
                <Text style={styles.closeFooterButtonText}>Fechar</Text>
              </TouchableOpacity>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: SCREEN_HEIGHT * 0.85,
    paddingTop: 20,
    paddingHorizontal: 16,
    paddingBottom: 20,
    minHeight: 400,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 16,
    borderBottomWidth: 1,
    marginBottom: 16,
  },
  headerLeft: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  loadingContainer: {
    padding: 60,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  scrollView: {
    flexGrow: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  section: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  sectionTotal: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  itemIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  subLabel: {
    fontSize: 11,
  },
  itemAmount: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  emptyText: {
    textAlign: 'center',
    paddingVertical: 20,
    fontStyle: 'italic',
  },
  summaryBox: {
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  summaryLabel: {
    fontSize: 14,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  summaryLabelBold: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  summaryValueBold: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  divider: {
    height: 1,
    marginVertical: 8,
  },
  legend: {
    paddingHorizontal: 4,
    marginBottom: 16,
  },
  legendTitle: {
    fontSize: 12,
    marginBottom: 8,
  },
  legendRow: {
    flexDirection: 'row',
    gap: 8,
  },
  legendBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
  },
  closeFooterButton: {
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  closeFooterButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
