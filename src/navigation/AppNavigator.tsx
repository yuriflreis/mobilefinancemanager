import React from 'react';
import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { useTheme } from '../hooks/useTheme';

import HomeScreen from '../screens/HomeScreen';
import AccountsScreen from '../screens/AccountsScreen';
import TransactionsScreen from '../screens/TransactionsScreen';
import CategoriesScreen from '../screens/CategoriesScreen';
import CreditCardsScreen from '../screens/CreditCardsScreen';
import CreditCardBillsScreen from '../screens/CreditCardBillsScreen';
import CreditCardDashboardScreen from '../screens/CreditCardDashboardScreen';
import ReportsScreen from '../screens/ReportsScreen';
import GoalsScreen from '../screens/GoalsScreen';
import RecurrencesScreen from '../screens/RecurrencesScreen';
import SettingsScreen from '../screens/SettingsScreen';

const Stack = createStackNavigator();

export default function AppNavigator() {
  const { theme, isDark } = useTheme();

  // Tema customizado para navegação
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

  return (
    <NavigationContainer theme={navigationTheme}>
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
      </Stack.Navigator>
    </NavigationContainer>
  );
}
