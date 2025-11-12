import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Spacing, BorderRadius, FontSizes, FontWeights } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import type { Account } from '../../database/models/Account';

interface AccountsBalanceSummaryProps {
  accounts: Account[];
  initialExpanded?: boolean;
  showInactive?: boolean;
  onAccountPress?: (accountId: string) => void;
}

export default function AccountsBalanceSummary({
  accounts,
  initialExpanded = false,
  showInactive = false,
  onAccountPress,
}: AccountsBalanceSummaryProps) {
  const { theme } = useTheme();
  const [isExpanded, setIsExpanded] = useState(initialExpanded);

  const activeAccounts = showInactive 
    ? accounts 
    : accounts.filter(acc => acc.isActive);

  const totalBalance = activeAccounts
    .filter(acc => acc.includeInTotal)
    .reduce((sum, acc) => sum + acc.currentBalance, 0);

  const negativeCount = activeAccounts.filter(acc => acc.currentBalance < 0).length;

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const toggleExpand = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.card }]}>
      <TouchableOpacity
        style={styles.header}
        onPress={toggleExpand}
        activeOpacity={0.7}
      >
        <View style={styles.headerLeft}>
          <Text style={styles.icon}>💰</Text>
          <View style={styles.headerInfo}>
            <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
              Saldo Total
            </Text>
            <Text style={[styles.totalValue, { color: theme.colors.text }]}>
              {formatCurrency(totalBalance)}
            </Text>
            <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
              {activeAccounts.length} {activeAccounts.length === 1 ? 'conta' : 'contas'}
              {negativeCount > 0 && (
                <Text style={styles.warning}>
                  {' '}• {negativeCount} negativa{negativeCount > 1 ? 's' : ''} ⚠️
                </Text>
              )}
            </Text>
          </View>
        </View>
        <Text style={[styles.arrow, { color: theme.colors.textSecondary }]}>
          {isExpanded ? '▲' : '▼'}
        </Text>
      </TouchableOpacity>

      {isExpanded && (
        <View style={[styles.body, { borderTopColor: theme.colors.border }]}>
          {activeAccounts.map((account) => (
            <TouchableOpacity
              key={account.id}
              style={styles.accountRow}
              onPress={() => onAccountPress?.(account.id)}
              activeOpacity={onAccountPress ? 0.7 : 1}
            >
              <View style={styles.accountLeft}>
                <View
                  style={[styles.accountDot, { backgroundColor: account.color }]}
                />
                <Text style={[styles.accountName, { color: theme.colors.text }]}>
                  {account.name}
                </Text>
              </View>
              <View style={styles.accountRight}>
                <Text
                  style={[
                    styles.accountBalance,
                    {
                      color: account.currentBalance < 0
                        ? '#F44336'
                        : theme.colors.text,
                    },
                  ]}
                >
                  {formatCurrency(account.currentBalance)}
                </Text>
                {account.currentBalance < 0 && (
                  <Text style={styles.warningIcon}>⚠️</Text>
                )}
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: BorderRadius.md,
    marginHorizontal: Spacing.md,
    marginVertical: Spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  icon: {
    fontSize: 32,
    marginRight: Spacing.md,
  },
  headerInfo: {
    flex: 1,
  },
  label: {
    fontSize: FontSizes.sm,
    marginBottom: 4,
  },
  totalValue: {
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.bold,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: FontSizes.xs,
  },
  warning: {
    color: '#F44336',
    fontWeight: FontWeights.semibold,
  },
  arrow: {
    fontSize: 20,
    marginLeft: Spacing.sm,
  },
  body: {
    borderTopWidth: 1,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  accountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  accountLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  accountDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: Spacing.md,
  },
  accountName: {
    fontSize: FontSizes.md,
    flex: 1,
  },
  accountRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  accountBalance: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
  },
  warningIcon: {
    fontSize: 16,
    marginLeft: Spacing.xs,
  },
});
