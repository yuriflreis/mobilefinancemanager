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
import type { Account } from '../database/models/Account';
import type { User } from '../database/models/User';

export default function AccountsScreen({ navigation }: any) {
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);

      // Verificar se existe usuário
      let currentUser = await DatabaseService.getCurrentUser();

      // Se não existir, criar um usuário padrão
      if (!currentUser) {
        currentUser = await DatabaseService.createUser({
          email: 'usuario@exemplo.com',
          name: 'Usuário Padrão',
          currency: 'BRL',
        });
        console.log('✅ Usuário criado:', currentUser.name);
      }

      setUser(currentUser);

      // Carregar contas do usuário
      const userAccounts = await DatabaseService.getUserAccounts(currentUser.id);
      setAccounts(userAccounts);

      console.log(`📊 ${userAccounts.length} contas carregadas`);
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
      await loadData(); // Recarregar lista
      Alert.alert('✅ Sucesso', 'Contas padrão criadas!');
    } catch (error) {
      console.error('❌ Erro ao criar contas:', error);
      Alert.alert('Erro', 'Não foi possível criar as contas');
    } finally {
      setLoading(false);
    }
  };

  const renderAccount = ({ item }: { item: Account }) => (
    <View style={styles.accountCard}>
      <View style={styles.accountHeader}>
        <View style={[styles.iconCircle, { backgroundColor: item.color }]}>
          <Text style={styles.iconEmoji}>
            {item.type === 1 ? '💵' : item.type === 2 ? '🏦' : '🐖'}
          </Text>
        </View>
        <View style={styles.accountInfo}>
          <Text style={styles.accountName}>{item.name}</Text>
          <Text style={styles.accountType}>{item.typeLabel}</Text>
          {item.bankName && (
            <Text style={styles.accountBank}>{item.bankName}</Text>
          )}
        </View>
      </View>
      <View style={styles.accountBalance}>
        <Text style={styles.balanceLabel}>Saldo Atual</Text>
        <Text style={styles.balanceValue}>{item.formattedBalance}</Text>
        {item.balanceVariation !== 0 && (
          <Text
            style={[
              styles.balanceVariation,
              { color: item.balanceVariation > 0 ? '#4CAF50' : '#F44336' },
            ]}
          >
            {item.balanceVariationFormatted}
          </Text>
        )}
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#1976D2" />
        <Text style={styles.loadingText}>Carregando...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header com info do usuário */}
      {user && (
        <View style={styles.userHeader}>
          <Text style={styles.userName}>👤 {user.name}</Text>
          <Text style={styles.userEmail}>{user.email}</Text>
        </View>
      )}

      {/* Lista de contas */}
      {accounts.length > 0 ? (
        <FlatList
          data={accounts}
          keyExtractor={item => item.id}
          renderItem={renderAccount}
          contentContainerStyle={styles.listContent}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>💼</Text>
          <Text style={styles.emptyText}>Nenhuma conta cadastrada</Text>
          <Text style={styles.emptySubtext}>
            Crie suas contas padrão para começar
          </Text>
        </View>
      )}

      {/* Botões de ação */}
      <View style={styles.buttonContainer}>
        {accounts.length === 0 && (
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleCreateDefaultAccounts}
          >
            <Text style={styles.buttonText}>✨ Criar Contas Padrão</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => navigation.navigate('Transactions')}
        >
          <Text style={styles.buttonText}>💰 Ver Transações →</Text>
        </TouchableOpacity>
      </View>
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
  userHeader: {
    backgroundColor: '#1976D2',
    padding: 16,
    paddingTop: 20,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#E3F2FD',
  },
  listContent: {
    padding: 16,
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
  },
  primaryButton: {
    backgroundColor: '#1976D2',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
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
