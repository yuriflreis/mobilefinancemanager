import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { DrawerContentScrollView } from '@react-navigation/drawer';
import { useTheme } from '../hooks/useTheme';
import DatabaseService from '../database';

export default function CustomDrawerContent(props: any) {
  const { theme } = useTheme();
  const [accountsCount, setAccountsCount] = useState(0);
  const [categoriesCount, setCategoriesCount] = useState(0);
  const [creditCardsCount, setCreditCardsCount] = useState(0);
  const [recurrencesCount, setRecurrencesCount] = useState(0);
  const [goalsCount, setGoalsCount] = useState(0);

  useEffect(() => {
    loadCounts();

    const unsubscribe = props.navigation.addListener('state', () => {
      loadCounts();
    });

    return unsubscribe;
  }, [props.navigation]);

  const loadCounts = async () => {
    try {
      const user = await DatabaseService.getCurrentUser();
      if (user) {
        const accounts = await DatabaseService.getUserAccounts(user.id);
        const categories = await DatabaseService.getUserCategories(user.id);
        const cards = await DatabaseService.getUserCreditCards(user.id);
        const recurrences = await DatabaseService.getUserRecurringRules(
          user.id,
          true,
        );
        const goals = await DatabaseService.getUserGoals(user.id, true);

        setAccountsCount(accounts.length);
        setCategoriesCount(categories.length);
        setCreditCardsCount(cards.length);
        setRecurrencesCount(recurrences.length);
        setGoalsCount(goals.length);
      }
    } catch (error) {
      console.error('Erro ao carregar contadores:', error);
    }
  };

  const menuItems = [
    {
      icon: '💼',
      title: 'Minhas Contas',
      subtitle: `${accountsCount} ${
        accountsCount === 1 ? 'conta cadastrada' : 'contas cadastradas'
      }`,
      route: 'Accounts',
      borderColor: '#1976D2',
    },
    {
      icon: '💰',
      title: 'Transações',
      subtitle: 'Histórico de movimentações',
      route: 'Transactions',
      borderColor: '#F57C00',
    },
    {
      icon: '📂',
      title: 'Categorias',
      subtitle: `${categoriesCount} ${
        categoriesCount === 1 ? 'categoria criada' : 'categorias criadas'
      }`,
      route: 'Categories',
      borderColor: '#9C27B0',
    },
    {
      icon: '💳',
      title: 'Cartões de Crédito',
      subtitle: `${creditCardsCount} ${
        creditCardsCount === 1 ? 'cartão cadastrado' : 'cartões cadastrados'
      }`,
      route: 'CreditCards',
      borderColor: '#E91E63',
    },
    {
      icon: '🔄',
      title: 'Recorrências',
      subtitle: `${recurrencesCount} ${
        recurrencesCount === 1 ? 'recorrência ativa' : 'recorrências ativas'
      }`,
      route: 'Recurrences',
      borderColor: '#9C27B0',
    },
    {
      icon: '🎯',
      title: 'Metas',
      subtitle: `${goalsCount} ${
        goalsCount === 1 ? 'meta ativa' : 'metas ativas'
      }`,
      route: 'Goals',
      borderColor: '#FF9800',
    },
    {
      icon: '📊',
      title: 'Relatórios',
      subtitle: 'Análises e gráficos',
      route: 'Reports',
      borderColor: '#00897B',
    },
    {
      icon: '⚙️',
      title: 'Configurações',
      subtitle: 'Backup e preferências',
      route: 'Settings',
      borderColor: '#607D8B',
    },
  ];

  return (
    <DrawerContentScrollView
      {...props}
      style={{ backgroundColor: theme.colors.background }}
    >
      <View style={[styles.header, { backgroundColor: theme.colors.primary }]}>
        <Text style={styles.headerEmoji}>💰</Text>
        <Text style={styles.headerTitle}>Finance Manager</Text>
        <Text style={styles.headerSubtitle}>Gestão Financeira</Text>
      </View>

      <View style={styles.menuContainer}>
        {menuItems.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={[
              styles.menuCard,
              {
                backgroundColor: theme.colors.card,
                borderLeftColor: item.borderColor,
              },
            ]}
            onPress={() => {
              props.navigation.navigate(item.route);
              props.navigation.closeDrawer();
            }}
            activeOpacity={0.7}
          >
            <Text style={styles.menuIcon}>{item.icon}</Text>
            <View style={styles.menuTextContainer}>
              <Text style={[styles.menuTitle, { color: theme.colors.text }]}>
                {item.title}
              </Text>
              <Text
                style={[
                  styles.menuSubtitle,
                  { color: theme.colors.textSecondary },
                ]}
              >
                {item.subtitle}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: theme.colors.textTertiary }]}>
          v2.0.0
        </Text>
      </View>
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingVertical: 32,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  headerEmoji: {
    fontSize: 48,
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#E8F5E9',
  },
  menuContainer: {
    paddingHorizontal: 12,
    gap: 12,
  },
  menuCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  menuIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  menuTextContainer: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  menuSubtitle: {
    fontSize: 12,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 20,
    marginTop: 8,
  },
  footerText: {
    fontSize: 11,
  },
});
