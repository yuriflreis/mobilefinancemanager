import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  Image,
} from 'react-native';
import { DatabaseService } from '../database';
import { ToastService } from '../services/ToastService';
import type { Account } from '../database/models/Account';
import { useTheme } from '../hooks/useTheme';
import { AccountsBalanceSummary } from '../components/common';
import FloatingActionButton from '../components/FloatingActionButton';
import CreditCardExpenseModal from '../components/CreditCardExpenseModal';
import CreateTransactionModal from '../components/CreateTransactionModal';
import CardBillAlerts from '../components/CardBillAlerts';
import RecurrenceAlerts from '../components/RecurrenceAlerts';
import ExpensesPieChart from '../components/ExpensesPieChart';
import { TransactionType } from '../constants/enums';

export default function HomeScreen({ navigation }: any) {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactionModalVisible, setTransactionModalVisible] = useState(false);
  const [cardExpenseModalVisible, setCardExpenseModalVisible] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadSummary();
    });

    return unsubscribe;
  }, [navigation]);

  const loadSummary = async () => {
    try {
      setLoading(true);

      const currentUser = await DatabaseService.getCurrentUser();
      setUser(currentUser);
      const user = currentUser;

      if (user) {
        try {
          const processedTransactions =
            await DatabaseService.processAllRecurringRules(user.id);
          if (processedTransactions.length > 0) {
            ToastService.success(
              `${processedTransactions.length} transação(ões) recorrente(s) criada(s)`,
              '🔄 Recorrências',
            );
          }
        } catch (error) {
          console.error('⚠️ Erro ao processar recorrências:', error);
        }

        try {
          const processedBills = await DatabaseService.processCreditCardBills(
            user.id,
          );
          if (processedBills > 0) {
            ToastService.info(
              `${processedBills} fatura(s) fechada(s)/vencida(s)`,
              '💳 Faturas',
            );
          }
        } catch (error) {
          console.error('⚠️ Erro ao processar faturas de cartão:', error);
        }

        const userAccounts = await DatabaseService.getUserAccounts(user.id);
        const userCategories = await DatabaseService.getUserCategories(user.id);
        setCategories(userCategories);
        setAccounts(userAccounts);
      } else {
        setAccounts([]);
      }
    } catch (error) {
      console.error('❌ Erro ao carregar resumo:', error);
    } finally {
      setLoading(false);
    }
  };

  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

  return (
    <View
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.header}>
          <Image
            source={require('../assets/images/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>Ta no Bolso</Text>
          <Text style={styles.subtitle}>
            {user?.name ? `Bem-vindo, ${user.name.split(' ')[0]}!` : 'Bem-vindo!'}
          </Text>
        </View>

        {loading ? (
          <View
            style={[styles.summaryCard, { backgroundColor: theme.colors.card }]}
          >
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        ) : (
          <>
            <View style={styles.section}>
              <AccountsBalanceSummary
                accounts={accounts}
                initialExpanded={false}
                onAccountPress={() => navigation.navigate('Accounts')}
              />
            </View>

            <View style={styles.section}>
              <CardBillAlerts />
            </View>

            <View style={styles.section}>
              <RecurrenceAlerts />
            </View>

            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                📊 Despesas do Mês
              </Text>
              <ExpensesPieChart month={currentMonth} year={currentYear} />
            </View>
          </>
        )}

        <View style={styles.footer}>
          <Text
            style={[styles.footerText, { color: theme.colors.textTertiary }]}
          >
            Ta no Bolso v3.0
          </Text>
        </View>
      </ScrollView>

      <FloatingActionButton
        onSelectAccount={() => setTransactionModalVisible(true)}
        onSelectCard={() => setCardExpenseModalVisible(true)}
      />

      {user && (
        <CreateTransactionModal
          visible={transactionModalVisible}
          onClose={() => setTransactionModalVisible(false)}
          onSave={loadSummary}
          accounts={accounts}
          categories={categories}
          userId={user.id}
          initialType={TransactionType.EXPENSE}
        />
      )}

      {cardExpenseModalVisible && (
        <CreditCardExpenseModal
          visible={cardExpenseModalVisible}
          onClose={() => setCardExpenseModalVisible(false)}
          onSave={() => {
            setCardExpenseModalVisible(false);
            loadSummary();
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 80,
  },
  header: {
    backgroundColor: '#0fc473',
    paddingVertical: 10,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  logo: {
    width: 80,
    height: 80,
    marginBottom: 12,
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
  section: {
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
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
