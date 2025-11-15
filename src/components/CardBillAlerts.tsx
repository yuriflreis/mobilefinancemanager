import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../hooks/useTheme';
import DatabaseService from '../database';

interface BillAlert {
  id: string;
  cardId: string;
  cardName: string;
  amount: number;
  dueDate: Date;
  urgency: 'overdue' | 'today' | 'tomorrow';
}

export default function CardBillAlerts() {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const [alerts, setAlerts] = useState<BillAlert[]>([]);

  const loadAlerts = async () => {
    try {
      const bills = await DatabaseService.getCreditCardBills();
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const billAlerts: BillAlert[] = [];

      for (const bill of bills) {
        if (bill.status !== 'CLOSED' && bill.status !== 'OVERDUE') continue;

        const dueDate = new Date(bill.dueDate);
        dueDate.setHours(0, 0, 0, 0);

        let urgency: 'overdue' | 'today' | 'tomorrow' | null = null;

        if (dueDate < today && bill.status === 'OVERDUE') {
          urgency = 'overdue';
        } else if (dueDate.getTime() === today.getTime()) {
          urgency = 'today';
        } else if (dueDate.getTime() === tomorrow.getTime()) {
          urgency = 'tomorrow';
        }

        if (urgency) {
          const card = await bill.creditCard.fetch();
          billAlerts.push({
            id: bill.id,
            cardId: card.id,
            cardName: card.name,
            amount: bill.totalAmount,
            dueDate: new Date(bill.dueDate),
            urgency,
          });
        }
      }

      billAlerts.sort((a, b) => {
        const urgencyOrder = { overdue: 0, today: 1, tomorrow: 2 };
        return urgencyOrder[a.urgency] - urgencyOrder[b.urgency];
      });

      setAlerts(billAlerts);
    } catch (error) {
      setAlerts([]);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      loadAlerts();
    }, [])
  );

  if (alerts.length === 0) {
    return null;
  }

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'overdue':
        return '#FF5252';
      case 'today':
        return '#FFB74D';
      case 'tomorrow':
        return '#FF9800';
      default:
        return theme.primary;
    }
  };

  const getUrgencyText = (urgency: string) => {
    switch (urgency) {
      case 'overdue':
        return 'VENCIDA';
      case 'today':
        return 'VENCE HOJE';
      case 'tomorrow':
        return 'VENCE AMANHÃ';
      default:
        return '';
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('pt-BR');
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const handlePress = (cardId: string) => {
    navigation.navigate('CreditCardBills' as never, { cardId } as never);
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: theme.text }]}>
        ⚠️ Alertas de Faturas
      </Text>
      {alerts.map((alert) => (
        <TouchableOpacity
          key={alert.id}
          style={[
            styles.alertCard,
            {
              backgroundColor: theme.card,
              borderLeftColor: getUrgencyColor(alert.urgency),
            },
          ]}
          onPress={() => handlePress(alert.cardId)}
          activeOpacity={0.7}
        >
          <View style={styles.alertHeader}>
            <Text
              style={[
                styles.urgencyBadge,
                { backgroundColor: getUrgencyColor(alert.urgency) },
              ]}
            >
              {getUrgencyText(alert.urgency)}
            </Text>
          </View>
          <Text style={[styles.cardName, { color: theme.text }]}>
            {alert.cardName}
          </Text>
          <View style={styles.alertDetails}>
            <Text style={[styles.amount, { color: theme.text }]}>
              {formatCurrency(alert.amount)}
            </Text>
            <Text style={[styles.dueDate, { color: theme.textSecondary }]}>
              Vencimento: {formatDate(alert.dueDate)}
            </Text>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  alertCard: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  alertHeader: {
    marginBottom: 8,
  },
  urgencyBadge: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
    overflow: 'hidden',
  },
  cardName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  alertDetails: {
    gap: 4,
  },
  amount: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  dueDate: {
    fontSize: 13,
  },
});
