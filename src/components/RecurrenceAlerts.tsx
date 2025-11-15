import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../hooks/useTheme';
import DatabaseService from '../database';

interface RecurrenceItem {
  id: string;
  description: string;
  amount: number;
}

interface RecurrenceAlert {
  period: 'today' | 'tomorrow';
  count: number;
  totalAmount: number;
  items: RecurrenceItem[];
}

export default function RecurrenceAlerts() {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const [alerts, setAlerts] = useState<RecurrenceAlert[]>([]);

  const calculateNextOccurrence = (rule: any): Date | null => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const startDate = new Date(rule.startDate);
    startDate.setHours(0, 0, 0, 0);

    if (startDate > today) {
      return startDate;
    }

    if (rule.endDate) {
      const endDate = new Date(rule.endDate);
      endDate.setHours(0, 0, 0, 0);
      if (today > endDate) {
        return null;
      }
    }

    const dayOfMonth = startDate.getDate();
    let nextDate = new Date(today);
    nextDate.setDate(dayOfMonth);

    if (nextDate < today) {
      nextDate.setMonth(nextDate.getMonth() + 1);
      nextDate.setDate(dayOfMonth);
    }

    if (rule.endDate) {
      const endDate = new Date(rule.endDate);
      endDate.setHours(0, 0, 0, 0);
      if (nextDate > endDate) {
        return null;
      }
    }

    return nextDate;
  };

  const loadAlerts = async () => {
    try {
      const rules = await DatabaseService.getRecurringRules();
      const activeRules = rules.filter(rule => rule.isActive);

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const todayItems: RecurrenceItem[] = [];
      const tomorrowItems: RecurrenceItem[] = [];

      for (const rule of activeRules) {
        const nextOccurrence = calculateNextOccurrence(rule);
        
        if (!nextOccurrence) continue;

        const occurrenceTime = nextOccurrence.getTime();
        const todayTime = today.getTime();
        const tomorrowTime = tomorrow.getTime();

        const item: RecurrenceItem = {
          id: rule.id,
          description: rule.description,
          amount: rule.amount,
        };

        if (occurrenceTime === todayTime) {
          todayItems.push(item);
        } else if (occurrenceTime === tomorrowTime) {
          tomorrowItems.push(item);
        }
      }

      const alertsList: RecurrenceAlert[] = [];

      if (todayItems.length > 0) {
        alertsList.push({
          period: 'today',
          count: todayItems.length,
          totalAmount: todayItems.reduce((sum, item) => sum + item.amount, 0),
          items: todayItems,
        });
      }

      if (tomorrowItems.length > 0) {
        alertsList.push({
          period: 'tomorrow',
          count: tomorrowItems.length,
          totalAmount: tomorrowItems.reduce((sum, item) => sum + item.amount, 0),
          items: tomorrowItems,
        });
      }

      setAlerts(alertsList);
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

  const getPeriodColor = (period: string) => {
    switch (period) {
      case 'today':
        return '#42A5F5';
      case 'tomorrow':
        return '#AB47BC';
      default:
        return theme.primary;
    }
  };

  const getPeriodText = (period: string) => {
    switch (period) {
      case 'today':
        return 'HOJE';
      case 'tomorrow':
        return 'AMANHÃ';
      default:
        return '';
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const handleViewRecurrences = () => {
    navigation.navigate('Recurrences' as never);
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: theme.text }]}>
        🔄 Recorrências Pendentes
      </Text>
      {alerts.map((alert) => (
        <View
          key={alert.period}
          style={[
            styles.alertCard,
            {
              backgroundColor: theme.card,
              borderLeftColor: getPeriodColor(alert.period),
            },
          ]}
        >
          <View style={styles.alertHeader}>
            <Text
              style={[
                styles.periodBadge,
                { backgroundColor: getPeriodColor(alert.period) },
              ]}
            >
              {getPeriodText(alert.period)}
            </Text>
          </View>
          <View style={styles.alertContent}>
            <Text style={[styles.countText, { color: theme.text }]}>
              {alert.count} {alert.count === 1 ? 'recorrência' : 'recorrências'}
            </Text>
            <Text style={[styles.amount, { color: theme.text }]}>
              {formatCurrency(alert.totalAmount)}
            </Text>
          </View>
          <View style={styles.itemsList}>
            {alert.items.map((item) => (
              <View key={item.id} style={styles.itemRow}>
                <Text
                  style={[styles.itemDescription, { color: theme.textSecondary }]}
                  numberOfLines={1}
                >
                  • {item.description}
                </Text>
                <Text style={[styles.itemAmount, { color: theme.textSecondary }]}>
                  {formatCurrency(item.amount)}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ))}
      <TouchableOpacity
        style={[styles.button, { backgroundColor: theme.primary }]}
        onPress={handleViewRecurrences}
        activeOpacity={0.7}
      >
        <Text style={styles.buttonText}>Ver Recorrências</Text>
      </TouchableOpacity>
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
    marginBottom: 12,
  },
  periodBadge: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
    overflow: 'hidden',
  },
  alertContent: {
    marginBottom: 12,
  },
  countText: {
    fontSize: 14,
    marginBottom: 4,
  },
  amount: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  itemsList: {
    gap: 6,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemDescription: {
    fontSize: 13,
    flex: 1,
    marginRight: 8,
  },
  itemAmount: {
    fontSize: 13,
    fontWeight: '500',
  },
  button: {
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
