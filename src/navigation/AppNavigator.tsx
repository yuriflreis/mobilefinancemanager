import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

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
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Home"
        screenOptions={{
          headerStyle: {
            backgroundColor: '#2E7D32',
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
          options={{ 
            title: '📂 Categorias',
            headerStyle: {
              backgroundColor: '#9C27B0',
            },
          }}
        />
        <Stack.Screen 
          name="CreditCards" 
          component={CreditCardsScreen}
          options={{ 
            title: '💳 Cartões de Crédito',
            headerStyle: {
              backgroundColor: '#9C27B0',
            },
          }}
        />
        <Stack.Screen 
          name="CreditCardBills" 
          component={CreditCardBillsScreen}
          options={{ 
            title: '📊 Faturas',
            headerStyle: {
              backgroundColor: '#9C27B0',
            },
          }}
        />
        <Stack.Screen 
          name="CreditCardDashboard" 
          component={CreditCardDashboardScreen}
          options={{ 
            title: '📈 Análise Detalhada',
            headerStyle: {
              backgroundColor: '#9C27B0',
            },
          }}
        />
        <Stack.Screen 
          name="Reports" 
          component={ReportsScreen}
          options={{ 
            title: '📊 Relatórios',
            headerStyle: {
              backgroundColor: '#00897B',
            },
          }}
        />
        <Stack.Screen 
          name="Goals" 
          component={GoalsScreen}
          options={{ 
            title: '🎯 Metas',
            headerStyle: {
              backgroundColor: '#F57C00',
            },
          }}
        />
        <Stack.Screen 
          name="Recurrences" 
          component={RecurrencesScreen}
          options={{ 
            title: '🔄 Recorrências',
            headerStyle: {
              backgroundColor: '#9C27B0',
            },
          }}
        />
        <Stack.Screen 
          name="Settings" 
          component={SettingsScreen}
          options={{ 
            title: '⚙️ Configurações',
            headerStyle: {
              backgroundColor: '#607D8B',
            },
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
