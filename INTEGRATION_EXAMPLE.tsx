// 🔔 EXEMPLO DE INTEGRAÇÃO DO NOTIFICATIONSERVICE
// Copie o código abaixo e adicione no seu App.tsx

import React, { useState, useEffect } from 'react';
import { SafeAreaView, StatusBar, StyleSheet, Button, View, Text } from 'react-native';
import Toast from 'react-native-toast-message';
import AppNavigator from './src/navigation/AppNavigator';
import SplashScreen from './src/screens/SplashScreen';

// 1️⃣ IMPORTAR O NOTIFICATIONSERVICE
import NotificationService from './src/services/NotificationService';

export default function App() {
  const [isLoading, setIsLoading] = useState(true);

  // 2️⃣ CONFIGURAR O SERVIÇO NA INICIALIZAÇÃO
  useEffect(() => {
    // Configurar notificações quando o app inicia
    NotificationService.configure();
    
    // Solicitar permissões (iOS)
    NotificationService.requestPermissions();
    
    console.log('NotificationService inicializado!');
  }, []);

  const handleFinishLoading = () => {
    setIsLoading(false);
  };

  // 3️⃣ FUNÇÃO DE TESTE (REMOVER DEPOIS)
  const testNotification = () => {
    NotificationService.sendImmediateNotification(
      '🎉 Teste de Notificação',
      'Se você viu isso, as notificações estão funcionando perfeitamente!'
    );
  };

  // 4️⃣ FUNÇÃO DE TESTE AGENDADO (REMOVER DEPOIS)
  const testScheduledNotification = () => {
    const in10Seconds = new Date(Date.now() + 10 * 1000);
    
    NotificationService.scheduleNotification({
      id: 'test-scheduled',
      type: 'BILL_DUE_SOON' as any,
      title: '⏰ Notificação Agendada',
      message: 'Esta notificação foi agendada há 10 segundos!',
      date: in10Seconds,
    });
    
    Toast.show({
      type: 'success',
      text1: 'Notificação agendada!',
      text2: 'Você receberá em 10 segundos',
    });
  };

  if (isLoading) {
    return <SplashScreen onFinish={handleFinishLoading} />;
  }

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#2E7D32" />
      <SafeAreaView style={styles.container}>
        
        {/* 5️⃣ BOTÕES DE TESTE (REMOVER DEPOIS) */}
        <View style={styles.testContainer}>
          <Text style={styles.testTitle}>🔔 Testes de Notificação</Text>
          <Button 
            title="Enviar Notificação Imediata" 
            onPress={testNotification}
            color="#2E7D32"
          />
          <View style={{ height: 10 }} />
          <Button 
            title="Agendar Notificação (10s)" 
            onPress={testScheduledNotification}
            color="#1976D2"
          />
        </View>

        <AppNavigator />
      </SafeAreaView>
      
      <Toast />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  testContainer: {
    padding: 16,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  testTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
});

// ===================================================
// 📝 INSTRUÇÕES:
// ===================================================
// 
// 1. Copie o código acima para o seu App.tsx
// 2. Execute o app: npm run android (ou npm run ios)
// 3. Teste os botões para verificar se funciona
// 4. Após confirmar que funciona, REMOVA:
//    - testNotification()
//    - testScheduledNotification()
//    - O View de testContainer no render
//    - Os estilos testContainer e testTitle
// 5. Mantenha apenas:
//    - import NotificationService
//    - useEffect com configure() e requestPermissions()
//
// ===================================================
