import React, { useState } from 'react';
import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { TouchableOpacity, Text } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import SideMenu from '../components/SideMenu';

import HomeScreen from '../screens/HomeScreen';
import AccountsScreen from '../screens/AccountsScreen';
import TransactionsScreen from '../screens/TransactionsScreen';
import CategoriesScreen from '../screens/CategoriesScreen';
import CreditCardsScreen from '../screens/CreditCardsScreen';
import CreditCardBillsScreen from '../screens/CreditCardBillsScreen';
import CreditCardDashboardScreen from '../screens/CreditCardDashboardScreen';
import ReportsScreen from '../screens/ReportsScreen';
import ProjectionScreen from '../screens/ProjectionScreen';
import InvestmentsScreen from '../screens/InvestmentsScreen';
import GoalsScreen from '../screens/GoalsScreen';
import RecurrencesScreen from '../screens/RecurrencesScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ImportScreen from '../screens/ImportScreen';

const Stack = createStackNavigator();

function AppNavigatorContent() {
  const { theme, isDark } = useTheme();
  const [menuVisible, setMenuVisible] = useState(false);
  const [navigationRef, setNavigationRef] = useState<any>(null);

  const navigationTheme = isDark
    ? {
        ...DarkTheme,
        colors: {
          ...DarkTheme.colors,
          background: theme.colors.background,
          card: theme.colors.card,
          text: theme.colors.text,
          border: theme.colors.border,
        },
      }
    : {
        ...DefaultTheme,
        colors: {
          ...DefaultTheme.colors,
          background: theme.colors.background,
          card: theme.colors.card,
          text: theme.colors.text,
          border: theme.colors.border,
        },
      };

  const MenuButton = () => (
    <TouchableOpacity
      onPress={() => setMenuVisible(true)}
      style={{ marginLeft: 12, padding: 4 }}
    >
      <Text style={{ fontSize: 24, color: '#fff' }}>☰</Text>
    </TouchableOpacity>
  );

  return (
    <>
      <NavigationContainer theme={navigationTheme} ref={setNavigationRef}>
        <Stack.Navigator
          initialRouteName="Home"
          screenOptions={{
            headerStyle: {
              backgroundColor: theme.colors.primary,
            },
            headerTintColor: '#fff',
            headerTitleStyle: {
              fontWeight: 'bold',
            },
            headerLeft: () => <MenuButton />,
          }}
        >
          <Stack.Screen 
            name="Home" 
            component={HomeScreen}
            options={{ title: '🏠 Home' }}
          />
          <Stack.Screen 
            name="Accounts" 
            component={AccountsScreen}
            options={{ title: '💼 Minhas Contas' }}
          />
          <Stack.Screen 
            name="Transactions" 
            component={TransactionsScreen}
            options={{ title: '💰 Transações' }}
          />
          <Stack.Screen 
            name="Categories" 
            component={CategoriesScreen}
            options={{ title: '📂 Categorias' }}
          />
          <Stack.Screen 
            name="CreditCards" 
            component={CreditCardsScreen}
            options={{ title: '💳 Cartões de Crédito' }}
          />
          <Stack.Screen 
            name="CreditCardBills" 
            component={CreditCardBillsScreen}
            options={{ title: '📊 Faturas' }}
          />
          <Stack.Screen 
            name="CreditCardDashboard" 
            component={CreditCardDashboardScreen}
            options={{ title: '📈 Análise Detalhada' }}
          />
          <Stack.Screen 
            name="Reports" 
            component={ReportsScreen}
            options={{ title: '📊 Relatórios' }}
          />
          <Stack.Screen 
            name="Projection" 
            component={ProjectionScreen}
            options={{ title: '📈 Projeção Financeira' }}
          />
          <Stack.Screen 
            name="Investments" 
            component={InvestmentsScreen}
            options={{ title: '📊 Investimentos' }}
          />
          <Stack.Screen 
            name="Goals" 
            component={GoalsScreen}
            options={{ title: '🎯 Metas' }}
          />
          <Stack.Screen 
            name="Recurrences" 
            component={RecurrencesScreen}
            options={{ title: '🔄 Recorrências' }}
          />
          <Stack.Screen 
            name="Settings" 
            component={SettingsScreen}
            options={{ title: '⚙️ Configurações' }}
          />
          <Stack.Screen 
            name="Import" 
            component={ImportScreen}
            options={{ title: '📥 Importar Extrato' }}
          />
        </Stack.Navigator>
      </NavigationContainer>

      {navigationRef && (
        <SideMenu
          visible={menuVisible}
          onClose={() => setMenuVisible(false)}
          navigation={navigationRef}
        />
      )}
    </>
  );
}

export default function AppNavigator() {
  return <AppNavigatorContent />;
}
