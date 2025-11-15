import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Modal,
} from 'react-native';
import { DatabaseService } from '../database';
import { ToastService } from '../services/ToastService';
import type { Account } from '../database/models/Account';
import { useTheme } from '../hooks/useTheme';
import { AccountsBalanceSummary } from '../components/common';
import FloatingActionButton from '../components/FloatingActionButton';
import CreditCardExpenseModal from '../components/CreditCardExpenseModal';
import AccountDropdown from '../components/common/AccountDropdown';
import { CategoryDropdown } from '../components/common';
import MoneyInput from '../components/common/MoneyInput';
import FormInput from '../components/common/FormInput';
import { TransactionType, CategoryType } from '../constants/enums';

export default function HomeScreen({ navigation }: any) {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [totalBalance, setTotalBalance] = useState(0);
  const [accountsCount, setAccountsCount] = useState(0);
  const [categoriesCount, setCategoriesCount] = useState(0);
  const [creditCardsCount, setCreditCardsCount] = useState(0);
  const [goalsCount, setGoalsCount] = useState(0);
  const [recurrencesCount, setRecurrencesCount] = useState(0);
  const [transactionModalVisible, setTransactionModalVisible] = useState(false);
  const [cardExpenseModalVisible, setCardExpenseModalVisible] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [selectedAccount, setSelectedAccount] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [transactionType, setTransactionType] = useState<number>(TransactionType.EXPENSE);
  const [amount, setAmount] = useState<number>(0);
  const [description, setDescription] = useState('');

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

      const currentUser = await DatabaseService.getCurrentUser();
      setUser(currentUser);
      const user = currentUser;

      if (user) {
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
        }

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
        }

        const userAccounts = await DatabaseService.getUserAccounts(user.id);
        const userCategories = await DatabaseService.getUserCategories(user.id);
        setCategories(userCategories);
        const categories = userCategories;
        
        if (userAccounts.length > 0 && !selectedAccount) {
          setSelectedAccount(userAccounts[0].id);
        }
        const creditCards = await DatabaseService.getUserCreditCards(user.id);
        const goals = await DatabaseService.getUserGoals(user.id, true);
        const recurrences = await DatabaseService.getUserRecurringRules(user.id, true);
        
        const total = userAccounts
          .filter(acc => acc.includeInTotal)
          .reduce((sum, acc) => sum + acc.currentBalance, 0);

        setAccounts(userAccounts);
        setTotalBalance(total);
        setAccountsCount(userAccounts.length);
        setCategoriesCount(categories.length);
        setCreditCardsCount(creditCards.length);
        setGoalsCount(goals.length);
        setRecurrencesCount(recurrences.length);
      } else {
        setAccounts([]);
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
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.emoji}>🏠</Text>
          <Text style={styles.title}>Finance Manager</Text>
          <Text style={styles.subtitle}>Bem-vindo!</Text>
        </View>

        {loading ? (
          <View style={[styles.summaryCard, { backgroundColor: theme.colors.card }]}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        ) : (
          <AccountsBalanceSummary
            accounts={accounts}
            initialExpanded={false}
            onAccountPress={() => navigation.navigate('Accounts')}
          />
        )}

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

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: theme.colors.textTertiary }]}>
            Mobile Finance Manager v1.6
          </Text>
        </View>
      </ScrollView>

      <FloatingActionButton
        onSelectAccount={() => setTransactionModalVisible(true)}
        onSelectCard={() => setCardExpenseModalVisible(true)}
      />

      <Modal
        visible={transactionModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setTransactionModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.card }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Nova Despesa</Text>

              <AccountDropdown
                label="Conta"
                accounts={accounts}
                selectedAccountId={selectedAccount}
                onSelect={setSelectedAccount}
              />

              {categories.filter((c: any) => c.type === CategoryType.EXPENSE).length > 0 && (
                <CategoryDropdown
                  label="Categoria (opcional)"
                  categories={categories.filter((c: any) => c.type === CategoryType.EXPENSE)}
                  selectedCategoryId={selectedCategory}
                  onSelect={setSelectedCategory}
                  allowEmpty={true}
                  emptyLabel="Sem categoria"
                />
              )}

              <MoneyInput
                label="Valor"
                value={amount}
                onChangeText={setAmount}
              />

              <FormInput
                label="Descrição"
                value={description}
                onChangeText={setDescription}
                placeholder="Ex: Mercado, Combustível, etc..."
                multiline
                numberOfLines={3}
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => {
                    setTransactionModalVisible(false);
                    setAmount(0);
                    setDescription('');
                    setSelectedCategory('');
                  }}
                >
                  <Text style={styles.cancelButtonText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.saveButton]}
                  onPress={async () => {
                    if (!user || !selectedAccount) {
                      ToastService.error('Selecione uma conta');
                      return;
                    }
                    if (!amount || amount <= 0) {
                      ToastService.error('Informe um valor válido');
                      return;
                    }
                    if (!description.trim()) {
                      ToastService.error('Informe uma descrição');
                      return;
                    }
                    try {
                      await DatabaseService.createTransaction({
                        userId: user.id,
                        accountId: selectedAccount,
                        categoryId: selectedCategory || undefined,
                        type: TransactionType.EXPENSE,
                        amount: amount,
                        description: description.trim(),
                      });
                      setTransactionModalVisible(false);
                      setAmount(0);
                      setDescription('');
                      setSelectedCategory('');
                      loadSummary();
                      ToastService.success('Despesa criada!');
                    } catch (error) {
                      ToastService.error('Erro ao criar despesa');
                    }
                  }}
                >
                  <Text style={styles.saveButtonText}>Salvar</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    maxHeight: '85%',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#E0E0E0',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#424242',
  },
  saveButton: {
    backgroundColor: '#F57C00',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
});
