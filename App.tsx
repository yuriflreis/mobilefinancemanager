import React, { useState, useEffect } from 'react';
import { SafeAreaView, StatusBar, StyleSheet, Platform, NativeModules } from 'react-native';
import Toast from 'react-native-toast-message';
import AppNavigator from './src/navigation/AppNavigator';
import SplashScreen from './src/screens/SplashScreen';
import LockScreen from './src/screens/LockScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import NotificationService from './src/services/NotificationService';
import AuthService from './src/services/AuthService';
import { DatabaseService } from './src/database';
import { ThemeProvider } from './src/contexts/ThemeContext';
import { SubscriptionProvider } from './src/contexts/SubscriptionContext';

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
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    NotificationService.configure();
  }, []);

  useEffect(() => {
    checkInitialState();
  }, []);

  const checkInitialState = async () => {
    try {
      const [config, user] = await Promise.all([
        AuthService.getAuthConfig(),
        DatabaseService.getCurrentUser(),
      ]);
      setNeedsOnboarding(!user);
      setIsLocked(!!user && config.isEnabled && config.hasPin);
    } catch (error) {
      setNeedsOnboarding(false);
      setIsLocked(false);
    } finally {
      setCheckingAuth(false);
    }
  };

  const handleFinishLoading = () => {
    setIsLoading(false);
  };

  const handleOnboardingComplete = () => {
    setNeedsOnboarding(false);
  };

  const handleUnlock = () => {
    setIsLocked(false);
  };

  if (isLoading || checkingAuth) {
    return <SplashScreen onFinish={handleFinishLoading} />;
  }

  if (needsOnboarding) {
    return (
      <SubscriptionProvider>
        <ThemeProvider>
          <StatusBar barStyle="light-content" backgroundColor="#0fc473" />
          <OnboardingScreen onComplete={handleOnboardingComplete} />
          <Toast />
        </ThemeProvider>
      </SubscriptionProvider>
    );
  }

  if (isLocked) {
    return (
      <SubscriptionProvider>
        <ThemeProvider>
          <StatusBar barStyle="light-content" backgroundColor="#2E7D32" />
          <LockScreen onUnlock={handleUnlock} />
          <Toast />
        </ThemeProvider>
      </SubscriptionProvider>
    );
  }

  return (
    <SubscriptionProvider>
      <ThemeProvider>
        <StatusBar barStyle="light-content" backgroundColor="#2E7D32" />
        <SafeAreaView style={styles.container}>
          <AppNavigator />
        </SafeAreaView>
        <Toast />
      </ThemeProvider>
    </SubscriptionProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
});
