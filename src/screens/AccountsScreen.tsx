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
import AccountModal from '../components/AccountModal';
import type { Account } from '../database/models/Account';
import type { User } from '../database/models/User';
import { useTheme } from '../hooks/useTheme';
import { useSubscription } from '../contexts/SubscriptionContext';

const FREE_ACCOUNTS_LIMIT = 2;

export default function AccountsScreen({ navigation }: any) {
  const { theme } = useTheme();
  const { isPremium } = useSubscription();
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);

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
      if (!currentUser) return;

      setUser(currentUser);

      const userAccounts = await DatabaseService.getUserAccounts(currentUser.id);
      setAccounts(userAccounts);

    } catch (error) {
      console.error('❌ Erro ao carregar dados:', error);
      Alert.alert('Erro', 'Não foi possível carregar as contas');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDefaultAccounts = async () => {
    if (!user) return;

    try {
      setLoading(true);
      await DatabaseService.createDefaultAccounts(user.id);
      await loadData();
      Alert.alert('✅ Sucesso', 'Contas padrão criadas!');
    } catch (error) {
      console.error('❌ Erro ao criar contas:', error);
      Alert.alert('Erro', 'Não foi possível criar as contas');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (account?: Account) => {
    if (!account && !isPremium && accounts.length >= FREE_ACCOUNTS_LIMIT) {
      Alert.alert(
        'Limite do plano gratuito',
        `O plano gratuito permite ate ${FREE_ACCOUNTS_LIMIT} contas.\n\nAtive o Premium para contas ilimitadas.`,
        [
          { text: 'Agora nao', style: 'cancel' },
          { text: 'Ativar Premium', onPress: () => navigation.navigate('Settings') },
        ],
      );
      return;
    }
    setSelectedAccount(account || null);
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    setSelectedAccount(null);
  };

  const handleSaveAccount = () => {
    loadData();
  };

  const getTotalBalance = () => {
    return accounts
      .filter(acc => acc.includeInTotal)
      .reduce((sum, acc) => sum + acc.currentBalance, 0);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const renderAccount = ({ item }: { item: Account }) => (
    <TouchableOpacity
      style={[styles.accountCard, { backgroundColor: theme.colors.card }]}
      onPress={() => handleOpenModal(item)}
      activeOpacity={0.7}
    >
      <View style={styles.accountHeader}>
        <View style={[styles.iconCircle, { backgroundColor: item.color }]}>
          <Text style={styles.iconEmoji}>
            {item.type === 1 ? '💵' : item.type === 2 ? '🏦' : '🐖'}
          </Text>
        </View>
        <View style={styles.accountInfo}>
          <Text style={[styles.accountName, { color: theme.colors.text }]}>{item.name}</Text>
          <Text style={[styles.accountType, { color: theme.colors.textSecondary }]}>{item.typeLabel}</Text>
          {item.bankName && (
            <Text style={[styles.accountBank, { color: theme.colors.textTertiary }]}>{item.bankName}</Text>
          )}
        </View>
        <Text style={styles.editHint}>✏️</Text>
      </View>
      <View style={[styles.accountBalance, { borderTopColor: theme.colors.divider }]}>
        <Text style={[styles.balanceLabel, { color: theme.colors.textSecondary }]}>Saldo Atual</Text>
        <Text style={[styles.balanceValue, { color: theme.colors.text }]}>{item.formattedBalance}</Text>
        {item.balanceVariation !== 0 && (
          <Text
            style={[
              styles.balanceVariation,
              { color: item.balanceVariation > 0 ? '#4CAF50' : '#F44336' },
            ]}
          >
            {item.balanceVariationFormatted} do inicial
          </Text>
        )}
      </View>
    </TouchableOpacity>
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
      {/* Header com total */}
      {user && accounts.length > 0 && (
        <View style={styles.totalHeader}>
          <Text style={styles.totalLabel}>Saldo Total</Text>
          <Text style={styles.totalValue}>{formatCurrency(getTotalBalance())}</Text>
          <Text style={styles.totalSubtext}>
            {accounts.length} {accounts.length === 1 ? 'conta' : 'contas'}
          </Text>
        </View>
      )}

      {/* Lista de contas */}
      {accounts.length > 0 ? (
        <FlatList
          data={accounts}
          keyExtractor={item => item.id}
          renderItem={renderAccount}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <Text style={[styles.listHint, { color: theme.colors.textSecondary }]}>
            💡 Toque em uma conta para editar
            </Text>
          }
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>💼</Text>
          <Text style={[styles.emptyText, { color: theme.colors.text }]}>Nenhuma conta cadastrada</Text>
          <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
            Crie suas contas para começar a gerenciar suas finanças
          </Text>
        </View>
      )}

      {/* Botões de ação */}
      <View style={[styles.buttonContainer, { backgroundColor: theme.colors.card, borderTopColor: theme.colors.border }]}>
        {accounts.length === 0 && (
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleCreateDefaultAccounts}
          >
            <Text style={styles.buttonText}>✨ Criar Contas Padrão</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => handleOpenModal()}
        >
          <Text style={styles.buttonText}>➕ Nova Conta</Text>
        </TouchableOpacity>
      </View>

      {/* Modal de edição */}
      <AccountModal
        visible={modalVisible}
        account={selectedAccount}
        onClose={handleCloseModal}
        onSave={handleSaveAccount}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  totalHeader: {
    backgroundColor: '#1976D2',
    padding: 20,
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 14,
    color: '#E3F2FD',
    marginBottom: 8,
  },
  totalValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 4,
  },
  totalSubtext: {
    fontSize: 14,
    color: '#BBDEFB',
  },
  listContent: {
    padding: 16,
  },
  listHint: {
    fontSize: 13,
    color: '#757575',
    textAlign: 'center',
    marginBottom: 16,
    fontStyle: 'italic',
  },
  accountCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  accountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  iconEmoji: {
    fontSize: 24,
  },
  accountInfo: {
    flex: 1,
  },
  accountName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 2,
  },
  accountType: {
    fontSize: 14,
    color: '#757575',
  },
  accountBank: {
    fontSize: 12,
    color: '#9E9E9E',
    marginTop: 2,
  },
  editHint: {
    fontSize: 20,
    opacity: 0.4,
  },
  accountBalance: {
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    paddingTop: 12,
  },
  balanceLabel: {
    fontSize: 12,
    color: '#757575',
    marginBottom: 4,
  },
  balanceValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#212121',
  },
  balanceVariation: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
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
    color: '#424242',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#757575',
    textAlign: 'center',
  },
  buttonContainer: {
    padding: 16,
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    gap: 10,
  },
  primaryButton: {
    backgroundColor: '#1976D2',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  secondaryButton: {
    backgroundColor: '#757575',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
