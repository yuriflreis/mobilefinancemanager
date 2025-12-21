import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Animated,
  Dimensions,
  ScrollView,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { DatabaseService } from '../database';

interface SideMenuProps {
  visible: boolean;
  onClose: () => void;
  navigation: any;
}

const SCREEN_WIDTH = Dimensions.get('window').width;
const MENU_WIDTH = Math.min(SCREEN_WIDTH * 0.8, 320);

export default function SideMenu({
  visible,
  onClose,
  navigation,
}: SideMenuProps) {
  const { theme } = useTheme();
  const [slideAnim] = useState(new Animated.Value(-MENU_WIDTH));
  const [loading, setLoading] = useState(true);
  const [accountsCount, setAccountsCount] = useState(0);
  const [categoriesCount, setCategoriesCount] = useState(0);
  const [creditCardsCount, setCreditCardsCount] = useState(0);
  const [recurrencesCount, setRecurrencesCount] = useState(0);

  const [investmentsCount, setInvestmentsCount] = useState(0);

  useEffect(() => {
    if (visible) {
      setLoading(true);
      loadCounts().finally(() => setLoading(false));

      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: -MENU_WIDTH,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  const loadCounts = async () => {
    try {
      const user = await DatabaseService.getCurrentUser();

      if (!user) {
        setAccountsCount(0);
        setCategoriesCount(0);
        setCreditCardsCount(0);
        setRecurrencesCount(0);

        setInvestmentsCount(0);
        return;
      }

      const [accounts, categories, cards, recurrences, investments] =
        await Promise.all([
          DatabaseService.getUserAccounts(user.id),
          DatabaseService.getUserCategories(user.id),
          DatabaseService.getUserCreditCards(user.id),
          DatabaseService.getUserRecurringRules(user.id, true),
          DatabaseService.getUserInvestments(user.id, true),
        ]);

      setAccountsCount(accounts.length);
      setCategoriesCount(categories.length);
      setCreditCardsCount(cards.length);
      setRecurrencesCount(recurrences.length);
      setInvestmentsCount(investments.length);
    } catch (error) {
      setAccountsCount(0);
      setCategoriesCount(0);
      setCreditCardsCount(0);
      setRecurrencesCount(0);
      setGoalsCount(0);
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
      icon: '💰',
      title: 'Investimentos',
      subtitle: `${investmentsCount} ${
        investmentsCount === 1 ? 'investimento ativo' : 'investimentos ativos'
      }`,
      route: 'Investments',
      borderColor: '#4CAF50',
    },
    {
      icon: '📊',
      title: 'Relatórios',
      subtitle: 'Análises e gráficos',
      route: 'Reports',
      borderColor: '#00897B',
    },
    {
      icon: '📈',
      title: 'Projeção Financeira',
      subtitle: 'Estimativa de saldos futuros',
      route: 'Projection',
      borderColor: '#3F51B5',
    },
    {
      icon: '⚙️',
      title: 'Configurações',
      subtitle: 'Backup e preferências',
      route: 'Settings',
      borderColor: '#607D8B',
    },
  ];

  const handleNavigate = (route: string) => {
    onClose();
    setTimeout(() => {
      navigation.navigate(route);
    }, 200);
  };

  if (!visible) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={onClose}
        />

        <Animated.View
          style={[
            styles.menuContainer,
            {
              backgroundColor: theme.colors.background,
              transform: [{ translateX: slideAnim }],
              width: MENU_WIDTH,
            },
          ]}
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            <View
              style={[styles.header, { backgroundColor: theme.colors.primary }]}
            >
              <Image
                source={require('../assets/images/logo.png')}
                style={styles.headerLogo}
                resizeMode="contain"
              />
              <Text style={styles.headerTitle}>Ta no Bolso</Text>
              <Text style={styles.headerSubtitle}>Gestão Financeira</Text>
            </View>

            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
                <Text
                  style={[
                    styles.loadingText,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  Carregando...
                </Text>
              </View>
            ) : (
              <View style={styles.menuList}>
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
                    onPress={() => handleNavigate(item.route)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.menuIcon}>{item.icon}</Text>
                    <View style={styles.menuTextContainer}>
                      <Text
                        style={[styles.menuTitle, { color: theme.colors.text }]}
                      >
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
            )}

            <View style={styles.footer}>
              <Text
                style={[
                  styles.footerText,
                  { color: theme.colors.textTertiary },
                ]}
              >
                v3.0
              </Text>
            </View>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  menuContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 16,
  },
  header: {
    paddingVertical: 32,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  headerLogo: {
    width: 80,
    height: 80,
    marginBottom: 12,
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
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  menuList: {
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
