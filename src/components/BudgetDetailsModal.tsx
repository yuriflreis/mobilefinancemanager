// src/components/BudgetDetailsModal.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  FlatList,
} from 'react-native';
import { DatabaseService } from '../database';
import type Budget from '../database/models/Budget';
import type Category from '../database/models/Category';
import type { Transaction } from '../database/models/Transaction';
import { useTheme } from '../hooks/useTheme';
import BaseModal from './common/BaseModal';
import FormButtons from './common/FormButtons';

interface BudgetDetailsModalProps {
  visible: boolean;
  budget: Budget | null;
  category: Category | null;
  year: number;
  month: number;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

interface BudgetConsumption {
  budgetedAmount: number;
  alertAmount?: number;
  consumed: number;
  remaining: number;
  percentage: number;
  status: 'ok' | 'alert' | 'exceeded';
  transactions: Transaction[];
}

export default function BudgetDetailsModal({
  visible,
  budget,
  category,
  year,
  month,
  onClose,
  onEdit,
  onDelete,
}: BudgetDetailsModalProps) {
  const { theme } = useTheme();
  const [consumption, setConsumption] = useState<BudgetConsumption | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible && budget) {
      loadConsumption();
    }
  }, [visible, budget, year, month]);

  const loadConsumption = async () => {
    if (!budget) return;

    try {
      setLoading(true);
      const data = await DatabaseService.getBudgetConsumption(budget.id, year, month);
      setConsumption(data);
    } catch (error) {
      console.error('Erro ao carregar consumo:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = useCallback(() => {
    if (!consumption) return '#4CAF50';
    if (consumption.status === 'exceeded') return '#F44336';
    if (consumption.status === 'alert') return '#FF9800';
    return '#4CAF50';
  }, [consumption]);

  const getStatusIcon = useCallback(() => {
    if (!consumption) return '✅';
    if (consumption.status === 'exceeded') return '🔴';
    if (consumption.status === 'alert') return '🟡';
    return '🟢';
  }, [consumption]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
    });
  };

  const handleDelete = () => {
    Alert.alert(
      'Excluir Orçamento',
      `Deseja realmente excluir o orçamento de "${category?.name}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: onDelete,
        },
      ],
    );
  };

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
  ];

  if (!budget || !category) return null;

  // Separar transações por tipo
  const accountTransactions = consumption?.transactions.filter(t => !t.creditCardId) || [];
  const cardTransactions = consumption?.transactions.filter(t => t.creditCardId) || [];

  const renderTransaction = ({ item }: { item: Transaction }) => (
    <View style={[styles.transactionItem, { backgroundColor: theme.colors.background }]}>
      <View style={styles.transactionLeft}>
        <Text style={[styles.transactionDate, { color: theme.colors.textSecondary }]}>
          {formatDate(item.transactionDate)}
        </Text>
        <Text style={[styles.transactionDesc, { color: theme.colors.text }]} numberOfLines={1}>
          {item.description}
        </Text>
      </View>
      <Text style={[styles.transactionAmount, { color: '#F44336' }]}>
        {formatCurrency(item.amount)}
      </Text>
    </View>
  );

  return (
    <BaseModal
      visible={visible}
      title={`${category.icon} ${category.name}`}
      subtitle={`Orçamento de ${monthNames[month - 1]} ${year}`}
      onClose={onClose}
    >
      {/* Resumo do Orçamento */}
      <View style={[styles.summaryBox, { backgroundColor: theme.colors.background, borderColor: getStatusColor() }]}>
        <View style={styles.summaryHeader}>
          <Text style={[styles.summaryTitle, { color: theme.colors.text }]}>
            {getStatusIcon()} Resumo do Orçamento
          </Text>
          <Text style={[styles.summaryPercentage, { color: getStatusColor() }]}>
            {consumption?.percentage.toFixed(0) || 0}%
          </Text>
        </View>

        {/* Barra de Progresso */}
        <View style={[styles.progressBar, { backgroundColor: theme.colors.border }]}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.min(100, consumption?.percentage || 0)}%`,
                backgroundColor: getStatusColor(),
              },
            ]}
          />
        </View>

        {/* Valores */}
        <View style={styles.valuesGrid}>
          <View style={styles.valueItem}>
            <Text style={[styles.valueLabel, { color: theme.colors.textSecondary }]}>
              Orçamento
            </Text>
            <Text style={[styles.valueAmount, { color: theme.colors.text }]}>
              {formatCurrency(consumption?.budgetedAmount || 0)}
            </Text>
          </View>

          <View style={styles.valueItem}>
            <Text style={[styles.valueLabel, { color: theme.colors.textSecondary }]}>
              Consumido
            </Text>
            <Text style={[styles.valueAmount, { color: getStatusColor() }]}>
              {formatCurrency(consumption?.consumed || 0)}
            </Text>
          </View>

          <View style={styles.valueItem}>
            <Text style={[styles.valueLabel, { color: theme.colors.textSecondary }]}>
              Restante
            </Text>
            <Text style={[styles.valueAmount, { color: '#4CAF50' }]}>
              {formatCurrency(consumption?.remaining || 0)}
            </Text>
          </View>

          {consumption?.alertAmount && (
            <View style={styles.valueItem}>
              <Text style={[styles.valueLabel, { color: theme.colors.textSecondary }]}>
                Alerta em
              </Text>
              <Text style={[styles.valueAmount, { color: '#FF9800' }]}>
                {formatCurrency(consumption.alertAmount)}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Despesas em Conta */}
      {accountTransactions.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            🏦 Despesas em Conta ({accountTransactions.length})
          </Text>
          <View style={[styles.transactionsList, { backgroundColor: theme.colors.card }]}>
            {accountTransactions.map(item => (
              <View key={item.id}>
                {renderTransaction({ item })}
              </View>
            ))}
          </View>
          <Text style={[styles.sectionTotal, { color: theme.colors.textSecondary }]}>
            Subtotal: {formatCurrency(accountTransactions.reduce((sum, t) => sum + t.amount, 0))}
          </Text>
        </View>
      )}

      {/* Despesas no Cartão */}
      {cardTransactions.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            💳 Despesas no Cartão ({cardTransactions.length})
          </Text>
          <View style={[styles.transactionsList, { backgroundColor: theme.colors.card }]}>
            {cardTransactions.map(item => (
              <View key={item.id}>
                {renderTransaction({ item })}
              </View>
            ))}
          </View>
          <Text style={[styles.sectionTotal, { color: theme.colors.textSecondary }]}>
            Subtotal: {formatCurrency(cardTransactions.reduce((sum, t) => sum + t.amount, 0))}
          </Text>
        </View>
      )}

      {/* Sem despesas */}
      {consumption?.transactions.length === 0 && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🎉</Text>
          <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            Nenhuma despesa nesta categoria ainda!
          </Text>
          <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
            O orçamento está 100% disponível.
          </Text>
        </View>
      )}

      {/* Botões */}
      <FormButtons
        onCancel={onClose}
        onSave={onEdit}
        onDelete={handleDelete}
        cancelLabel="Fechar"
        saveLabel="Editar"
        deleteLabel="Excluir"
        loading={loading}
      />
    </BaseModal>
  );
}

const styles = StyleSheet.create({
  summaryBox: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    marginBottom: 16,
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  summaryPercentage: {
    fontSize: 20,
    fontWeight: '700',
  },
  progressBar: {
    height: 10,
    borderRadius: 5,
    marginBottom: 16,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 5,
  },
  valuesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  valueItem: {
    flex: 1,
    minWidth: '45%',
  },
  valueLabel: {
    fontSize: 12,
    marginBottom: 2,
  },
  valueAmount: {
    fontSize: 16,
    fontWeight: '600',
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  transactionsList: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  transactionLeft: {
    flex: 1,
    marginRight: 12,
  },
  transactionDate: {
    fontSize: 11,
    marginBottom: 2,
  },
  transactionDesc: {
    fontSize: 14,
  },
  transactionAmount: {
    fontSize: 14,
    fontWeight: '600',
  },
  sectionTotal: {
    fontSize: 12,
    textAlign: 'right',
    marginTop: 8,
  },
  emptyState: {
    alignItems: 'center',
    padding: 24,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
});
