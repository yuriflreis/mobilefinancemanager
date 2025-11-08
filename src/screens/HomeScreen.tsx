import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { DatabaseService } from '../database';
import { ToastService } from '../services/ToastService';
import type { Account } from '../database/models/Account';
import { useTheme } from '../hooks/useTheme';

export default function HomeScreen({ navigation }: any) {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [totalBalance, setTotalBalance] = useState(0);
  const [accountsCount, setAccountsCount] = useState(0);
  const [categoriesCount, setCategoriesCount] = useState(0);
  const [creditCardsCount, setCreditCardsCount] = useState(0);
  const [goalsCount, setGoalsCount] = useState(0);
  const [recurrencesCount, setRecurrencesCount] = useState(0);

  useEffect(() => {
    loadSummary();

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
        // Processar recorrências pendentes automaticamente (silencioso)
        try {
          const processedTransactions = await DatabaseService.processAllRecurringRules(user.id);
          if (processedTransactions.length > 0) {
            console.log(`✅ ${processedTransactions.length} transação(ões) recorrente(s) criada(s) automaticamente`);
            ToastService.success(
              `${processedTransactions.length} transação(ões) recorrente(s) criada(s)`,
              '🔄 Recorrências'
            );
          }
        } catch (error) {
          console.error('⚠️ Erro ao processar recorrências:', error);
          // Não mostrar alerta ao usuário, apenas log
        }

        // Processar faturas de cartão automaticamente (fechar/vencer)
        try {
          const processedBills = await DatabaseService.processCreditCardBills(user.id);
          if (processedBills > 0) {
            console.log(`✅ ${processedBills} fatura(s) de cartão processada(s) automaticamente`);
            ToastService.info(
              `${processedBills} fatura(s) fechada(s)/vencida(s)`,
              '💳 Faturas'
            );
          }
        } catch (error) {
          console.error('⚠️ Erro ao processar faturas de cartão:', error);
          // Não mostrar alerta ao usuário, apenas log
        }

        const accounts = await DatabaseService.getUserAccounts(user.id);
        const categories = await DatabaseService.getUserCategories(user.id);
        const creditCards = await DatabaseService.getUserCreditCards(user.id);
        const goals = await DatabaseService.getUserGoals(user.id, true);
        const recurrences = await DatabaseService.getUserRecurringRules(user.id, true);
        
        const total = accounts
          .filter(acc => acc.includeInTotal)
          .reduce((sum, acc) => sum + acc.currentBalance, 0);

        setTotalBalance(total);
        setAccountsCount(accounts.length);
        setCategoriesCount(categories.length);
        setCreditCardsCount(creditCards.length);
        setGoalsCount(goals.length);
        setRecurrencesCount(recurrences.length);
      } else {
        setTotalBalance(0);
        setAccountsCount(0);
        setCategoriesCount(0);
        setCreditCardsCount(0);
        setGoalsCount(0);
        setRecurrencesCount(0);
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
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]} contentContainerStyle={styles.scrollContent}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.emoji}>🏠</Text>
        <Text style={styles.title}>Finance Manager</Text>
        <Text style={styles.subtitle}>Bem-vindo!</Text>
      </View>

      {/* Resumo Financeiro */}
      <View style={[styles.summaryCard, { backgroundColor: theme.colors.card }]}>
        {loading ? (
          <ActivityIndicator size="large" color={theme.colors.primary} />
        ) : (
          <>
            <Text style={[styles.summaryLabel, { color: theme.colors.textSecondary }]}>Saldo Total</Text>
            <Text style={[styles.summaryValue, { color: theme.colors.primary }]}>{formatCurrency(totalBalance)}</Text>
            <View style={styles.summaryDetails}>
              <Text style={[styles.summaryDetailText, { color: theme.colors.text }]}>
                💼 {accountsCount} {accountsCount === 1 ? 'conta' : 'contas'}
              </Text>
            </View>
          </>
        )}
      </View>

      {/* Menu de Navegação */}
      <View style={styles.menuContainer}>
        <TouchableOpacity
          style={[styles.menuCard, styles.accountsCard, { backgroundColor: theme.colors.card }]}
          onPress={() => navigation.navigate('Accounts')}
        >
          <Text style={styles.menuIcon}>💼</Text>
          <Text style={[styles.menuTitle, { color: theme.colors.text }]}>Minhas Contas</Text>
          <Text style={[styles.menuSubtitle, { color: theme.colors.textSecondary }]}>
            {accountsCount} {accountsCount === 1 ? 'conta cadastrada' : 'contas cadastradas'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.menuCard, styles.transactionsCard, { backgroundColor: theme.colors.card }]}
          onPress={() => navigation.navigate('Transactions')}
        >
          <Text style={styles.menuIcon}>💰</Text>
          <Text style={[styles.menuTitle, { color: theme.colors.text }]}>Transações</Text>
          <Text style={[styles.menuSubtitle, { color: theme.colors.textSecondary }]}>
            Histórico de movimentações
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.menuCard, styles.categoriesCard, { backgroundColor: theme.colors.card }]}
          onPress={() => navigation.navigate('Categories')}
        >
          <Text style={styles.menuIcon}>📂</Text>
          <Text style={[styles.menuTitle, { color: theme.colors.text }]}>Categorias</Text>
          <Text style={[styles.menuSubtitle, { color: theme.colors.textSecondary }]}>
            {categoriesCount} {categoriesCount === 1 ? 'categoria criada' : 'categorias criadas'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.menuCard, styles.creditCardsCard, { backgroundColor: theme.colors.card }]}
          onPress={() => navigation.navigate('CreditCards')}
        >
          <Text style={styles.menuIcon}>💳</Text>
          <Text style={[styles.menuTitle, { color: theme.colors.text }]}>Cartões de Crédito</Text>
          <Text style={[styles.menuSubtitle, { color: theme.colors.textSecondary }]}>
            {creditCardsCount} {creditCardsCount === 1 ? 'cartão cadastrado' : 'cartões cadastrados'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.menuCard, styles.reportsCard, { backgroundColor: theme.colors.card }]}
          onPress={() => navigation.navigate('Reports')}
        >
          <Text style={styles.menuIcon}>📊</Text>
          <Text style={[styles.menuTitle, { color: theme.colors.text }]}>Relatórios</Text>
          <Text style={[styles.menuSubtitle, { color: theme.colors.textSecondary }]}>
            Análises e gráficos
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.menuCard, styles.goalsCard, { backgroundColor: theme.colors.card }]}
          onPress={() => navigation.navigate('Goals')}
        >
          <Text style={styles.menuIcon}>🎯</Text>
          <Text style={[styles.menuTitle, { color: theme.colors.text }]}>Metas</Text>
          <Text style={[styles.menuSubtitle, { color: theme.colors.textSecondary }]}>
            {goalsCount} {goalsCount === 1 ? 'meta ativa' : 'metas ativas'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.menuCard, styles.recurrencesCard, { backgroundColor: theme.colors.card }]}
          onPress={() => navigation.navigate('Recurrences')}
        >
          <Text style={styles.menuIcon}>🔄</Text>
          <Text style={[styles.menuTitle, { color: theme.colors.text }]}>Recorrências</Text>
          <Text style={[styles.menuSubtitle, { color: theme.colors.textSecondary }]}>
            {recurrencesCount} {recurrencesCount === 1 ? 'recorrência ativa' : 'recorrências ativas'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.menuCard, styles.settingsCard, { backgroundColor: theme.colors.card }]}
          onPress={() => navigation.navigate('Settings')}
        >
          <Text style={styles.menuIcon}>⚙️</Text>
          <Text style={[styles.menuTitle, { color: theme.colors.text }]}>Configurações</Text>
          <Text style={[styles.menuSubtitle, { color: theme.colors.textSecondary }]}>
            Backup e preferências
          </Text>
        </TouchableOpacity>
      </View>

      {/* Rodapé */}
      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: theme.colors.textTertiary }]}>
          Mobile Finance Manager v1.6
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollContent: {
    flexGrow: 1,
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
    paddingBottom: 60,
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
  categoriesCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#9C27B0',
  },
  creditCardsCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#9C27B0',
  },
  reportsCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#00897B',
  },
  goalsCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#F57C00',
  },
  recurrencesCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#9C27B0',
  },
  settingsCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#607D8B',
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
    alignItems: 'center',
    paddingVertical: 20,
  },
  footerText: {
    fontSize: 12,
    color: '#9E9E9E',
  },
});
