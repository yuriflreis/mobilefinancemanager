import React, { useState, useEffect } from 'react';
import { SafeAreaView, StatusBar, StyleSheet, PermissionsAndroid, Platform, NativeModules } from 'react-native';
import Toast from 'react-native-toast-message';
import AppNavigator from './src/navigation/AppNavigator';
import SplashScreen from './src/screens/SplashScreen';
import NotificationService from './src/services/NotificationService';
import { ThemeProvider } from './src/contexts/ThemeContext';

// Forçar locale pt-BR
if (Platform.OS === 'android') {
  try {
    const I18nManager = NativeModules.I18nManager;
    // Não precisa fazer nada, o Android usa o locale do sistema
  } catch (e) {
    console.log('Locale já configurado');
  }
}

export default function App() {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const setupNotifications = async () => {
      console.log('>>> INICIANDO CONFIGURAÇÃO DE NOTIFICAÇÕES');
      console.log('>>> Platform.OS:', Platform.OS);
      console.log('>>> Platform.Version:', Platform.Version);
      
      NotificationService.configure();
      NotificationService.requestPermissions();
      console.log('>>> NotificationService CONFIGURADO!');
      
      if (Platform.OS === 'android') {
        console.log('>>> É Android, verificando versão...');
        
        if (Platform.Version >= 33) {
          console.log('>>> Android 13+, solicitando permissão POST_NOTIFICATIONS');
          try {
            const granted = await PermissionsAndroid.request(
              PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
              {
                title: '🔔 Permissão de Notificações',
                message: 'O Finance Manager precisa enviar notificações para lembrá-lo de faturas e metas.',
                buttonNeutral: 'Perguntar Depois',
                buttonNegative: 'Cancelar',
                buttonPositive: 'OK',
              }
            );
            console.log('>>> Resultado da permissão POST_NOTIFICATIONS:', granted);
            
            if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
              console.warn('⚠️ Permissão de notificações negada');
            }
          } catch (err) {
            console.error('>>> Erro ao solicitar permissão:', err);
          }
        }
        
        if (Platform.Version >= 31) {
          console.log('>>> Android 12+, verificando permissão de alarmes exatos...');
          try {
            const granted = await PermissionsAndroid.request(
              'android.permission.SCHEDULE_EXACT_ALARM' as any,
              {
                title: '⏰ Permissão de Alarmes',
                message: 'O app precisa agendar lembretes de faturas e metas.',
                buttonPositive: 'OK',
              }
            );
            console.log('>>> Resultado SCHEDULE_EXACT_ALARM:', granted);
          } catch (err) {
            console.error('>>> Erro ao solicitar SCHEDULE_EXACT_ALARM:', err);
          }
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
