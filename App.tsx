import React, { useState, useEffect } from 'react';
import { SafeAreaView, StatusBar, StyleSheet, PermissionsAndroid, Platform, NativeModules } from 'react-native';
import Toast from 'react-native-toast-message';
import AppNavigator from './src/navigation/AppNavigator';
import SplashScreen from './src/screens/SplashScreen';
import LockScreen from './src/screens/LockScreen';
import NotificationService from './src/services/NotificationService';
import AuthService from './src/services/AuthService';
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
  const [isLocked, setIsLocked] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const setupNotifications = async () => {
      NotificationService.configure();
      NotificationService.requestPermissions();
      
      if (Platform.OS === 'android') {
        if (Platform.Version >= 33) {
          try {
            await PermissionsAndroid.request(
              PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
              {
                title: '🔔 Permissão de Notificações',
                message: 'O Finance Manager precisa enviar notificações para lembrá-lo de faturas e metas.',
                buttonNeutral: 'Perguntar Depois',
                buttonNegative: 'Cancelar',
                buttonPositive: 'OK',
              }
            );
          } catch (err) {
            console.error('Erro ao solicitar permissão:', err);
          }
        }
        
        if (Platform.Version >= 31) {
          try {
            await PermissionsAndroid.request(
              'android.permission.SCHEDULE_EXACT_ALARM' as any,
              {
                title: '⏰ Permissão de Alarmes',
                message: 'O app precisa agendar lembretes de faturas e metas.',
                buttonPositive: 'OK',
              }
            );
          } catch (err) {
            console.error('Erro ao solicitar SCHEDULE_EXACT_ALARM:', err);
          }
        }
      }
    };
    
    setupNotifications();
  }, []);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const config = await AuthService.getAuthConfig();
      setIsLocked(config.isEnabled && config.hasPin);
    } catch (error) {
      setIsLocked(false);
    } finally {
      setCheckingAuth(false);
    }
  };

  const handleFinishLoading = () => {
    setIsLoading(false);
  };

  const handleUnlock = () => {
    setIsLocked(false);
  };

  if (isLoading || checkingAuth) {
    return <SplashScreen onFinish={handleFinishLoading} />;
  }

  if (isLocked) {
    return (
      <ThemeProvider>
        <StatusBar barStyle="light-content" backgroundColor="#2E7D32" />
        <LockScreen onUnlock={handleUnlock} />
        <Toast />
      </ThemeProvider>
    );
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
