import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { DatabaseService } from '../database';
import type { Account } from '../database/models/Account';

export default function HomeScreen({ navigation }: any) {
  const [loading, setLoading] = useState(true);
  const [totalBalance, setTotalBalance] = useState(0);
  const [accountsCount, setAccountsCount] = useState(0);

  useEffect(() => {
    loadSummary();

    // Recarregar quando a tela ganhar foco
    const unsubscribe = navigation.addListener('focus', () => {
      loadSummary();
    });

    return unsubscribe;
  }, [navigation]);

  const loadSummary = async () => {
    try {
      setLoading(true);

      const user = await DatabaseService.getCurrentUser();

      if (user) {
        const accounts = await DatabaseService.getUserAccounts(user.id);
        
        // Calcular saldo total apenas das contas ativas que devem ser incluídas
        const total = accounts
          .filter(acc => acc.includeInTotal)
          .reduce((sum, acc) => sum + acc.currentBalance, 0);

        setTotalBalance(total);
        setAccountsCount(accounts.length);
      } else {
        setTotalBalance(0);
        setAccountsCount(0);
      }
    } catch (error) {
      console.error('❌ Erro ao carregar resumo:', error);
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

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.emoji}>🏠</Text>
        <Text style={styles.title}>Finance Manager</Text>
        <Text style={styles.subtitle}>Bem-vindo!</Text>
      </View>

      {/* Resumo Financeiro */}
      <View style={styles.summaryCard}>
        {loading ? (
          <ActivityIndicator size="large" color="#2E7D32" />
        ) : (
          <>
            <Text style={styles.summaryLabel}>Saldo Total</Text>
            <Text style={styles.summaryValue}>{formatCurrency(totalBalance)}</Text>
            <View style={styles.summaryDetails}>
              <Text style={styles.summaryDetailText}>
                💼 {accountsCount} {accountsCount === 1 ? 'conta' : 'contas'}
              </Text>
            </View>
          </>
        )}
      </View>

      {/* Menu de Navegação */}
      <View style={styles.menuContainer}>
        <TouchableOpacity
          style={[styles.menuCard, styles.accountsCard]}
          onPress={() => navigation.navigate('Accounts')}
        >
          <Text style={styles.menuIcon}>💼</Text>
          <Text style={styles.menuTitle}>Minhas Contas</Text>
          <Text style={styles.menuSubtitle}>
            Gerenciar contas bancárias
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.menuCard, styles.transactionsCard]}
          onPress={() => navigation.navigate('Transactions')}
        >
          <Text style={styles.menuIcon}>💰</Text>
          <Text style={styles.menuTitle}>Transações</Text>
          <Text style={styles.menuSubtitle}>
            Histórico de movimentações
          </Text>
        </TouchableOpacity>
      </View>

      {/* Rodapé */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Mobile Finance Manager v1.0
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    backgroundColor: '#2E7D32',
    paddingVertical: 40,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  emoji: {
    fontSize: 60,
    marginBottom: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: '#C8E6C9',
  },
  summaryCard: {
    backgroundColor: '#FFF',
    margin: 20,
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#757575',
    marginBottom: 8,
  },
  summaryValue: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 12,
  },
  summaryDetails: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryDetailText: {
    fontSize: 14,
    color: '#424242',
  },
  menuContainer: {
    paddingHorizontal: 20,
    gap: 16,
  },
  menuCard: {
    backgroundColor: '#FFF',
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  accountsCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#1976D2',
  },
  transactionsCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#F57C00',
  },
  menuIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  menuTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 4,
  },
  menuSubtitle: {
    fontSize: 14,
    color: '#757575',
  },
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#9E9E9E',
  },
});
