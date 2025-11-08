import React, { useState, useEffect } from 'react';
import { SafeAreaView, StatusBar, StyleSheet, PermissionsAndroid, Platform } from 'react-native';
import Toast from 'react-native-toast-message';
import AppNavigator from './src/navigation/AppNavigator';
import SplashScreen from './src/screens/SplashScreen';
import NotificationService from './src/services/NotificationService';
import { ThemeProvider } from './src/contexts/ThemeContext';

export default function App() {
  const [isLoading, setIsLoading] = useState(true);

  // Configurar NotificationService na inicialização
  useEffect(() => {
    const setupNotifications = async () => {
      console.log('>>> INICIANDO CONFIGURAÇÃO DE NOTIFICAÇÕES');
      console.log('>>> Platform.OS:', Platform.OS);
      console.log('>>> Platform.Version:', Platform.Version);
      
      NotificationService.configure();
      NotificationService.requestPermissions();
      console.log('>>> NotificationService CONFIGURADO!');
      
      // Solicitar permissão no Android 13+
      if (Platform.OS === 'android') {
        console.log('>>> É Android, verificando versão...');
        
        // Android 13+ precisa de permissão SCHEDULE_EXACT_ALARM
        if (Platform.Version >= 31) {
          console.log('>>> Android 12+, verificando permissão de alarmes exatos...');
          try {
            const granted = await PermissionsAndroid.request(
              'android.permission.SCHEDULE_EXACT_ALARM' as any,
              {
                title: 'Permissão de Alarmes',
                message: 'O app precisa agendar lembretes de faturas e metas.',
                buttonPositive: 'OK',
              }
            );
            console.log('>>> Resultado SCHEDULE_EXACT_ALARM:', granted);
          } catch (err) {
            console.error('>>> Erro ao solicitar SCHEDULE_EXACT_ALARM:', err);
          }
        }
        
        if (Platform.Version >= 33) {
          console.log('>>> Android 13+, solicitando permissão POST_NOTIFICATIONS');
          try {
            const granted = await PermissionsAndroid.request(
              PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
              {
                title: 'Permissão de Notificações',
                message: 'O Finance Manager precisa enviar notificações para lembrá-lo de faturas e metas.',
                buttonNeutral: 'Perguntar Depois',
                buttonNegative: 'Cancelar',
                buttonPositive: 'OK',
              }
            );
            console.log('>>> Resultado da permissão:', granted);
            console.log('>>> GRANTED?', granted === PermissionsAndroid.RESULTS.GRANTED);
          } catch (err) {
            console.error('>>> Erro ao solicitar permissão:', err);
          }
        } else {
          console.log('>>> Android < 13, não precisa solicitar permissão');
        }
      }
    };
    
    setupNotifications();
  }, []);

  const handleFinishLoading = () => {
    setIsLoading(false);
  };

  if (isLoading) {
    return <SplashScreen onFinish={handleFinishLoading} />;
  }

  return (
    <ThemeProvider>
      <StatusBar barStyle="light-content" backgroundColor="#2E7D32" />
      <SafeAreaView style={styles.container}>
        <AppNavigator />
      </SafeAreaView>
      
      {/* Toast Messages */}
      <Toast />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
});
