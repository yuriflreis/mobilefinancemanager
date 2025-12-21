import PushNotification, { Importance } from 'react-native-push-notification';
import { Platform, Alert, Linking, PermissionsAndroid } from 'react-native';

/**
 * Tipos de notificações do app
 */
export enum NotificationType {
  BILL_DUE_SOON = 'BILL_DUE_SOON',
  BILL_DUE_TODAY = 'BILL_DUE_TODAY',
  RECURRING_DUE = 'RECURRING_DUE',
  GOAL_DEADLINE = 'GOAL_DEADLINE',
}

/**
 * Interface para dados de notificação
 */
interface NotificationData {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  date: Date;
  data?: any;
}

class NotificationService {
  private isConfigured = false;
  private channelCreated = false;

  configure(): void {
    console.log('🔔 [NotificationService] Iniciando configuração...');
    
    if (this.isConfigured) {
      console.log('🔔 [NotificationService] Já está configurado!');
      return;
    }

    try {
      // Configurar comportamento das notificações PRIMEIRO
      console.log('🔔 [NotificationService] Configurando PushNotification...');
      PushNotification.configure({
        onRegister: (token) => {
          console.log('🔔 [NotificationService] Token registrado:', token);
        },
        onNotification: (notification) => {
          console.log('🔔 [NotificationService] Notificação recebida:', notification);
        },
        onRegistrationError: (err) => {
          console.error('❌ [NotificationService] Erro ao registrar:', err);
        },
        permissions: {
          alert: true,
          badge: true,
          sound: true,
        },
        popInitialNotification: true,
        requestPermissions: Platform.OS === 'ios',
      });

      // Criar canal de notificação para Android DEPOIS da configuração
      if (Platform.OS === 'android') {
        console.log('🔔 [NotificationService] Criando canal Android...');
        
        PushNotification.createChannel(
          {
            channelId: 'finance-manager-default',
            channelName: 'Finance Manager',
            channelDescription: 'Notificações do Finance Manager',
            playSound: true,
            soundName: 'default',
            importance: Importance.HIGH,
            vibrate: true,
          },
          (created) => {
            if (created) {
              console.log('✅ [NotificationService] Canal criado com sucesso!');
              this.channelCreated = true;
            } else {
              console.log('ℹ️ [NotificationService] Canal já existe ou foi criado anteriormente');
              this.channelCreated = true;
            }
          }
        );
      }

      this.isConfigured = true;
      console.log('✅ [NotificationService] Configurado com sucesso!');
      
    } catch (error) {
      console.error('❌ [NotificationService] Erro na configuração:', error);
    }
  }

  async requestPermissions(): Promise<boolean> {
    console.log('🔔 [NotificationService] Solicitando permissões...');
    
    if (Platform.OS === 'ios') {
      try {
        const permissions = await PushNotification.checkPermissions();
        console.log('🔔 [NotificationService] Permissões iOS:', permissions);
        if (!permissions.alert) {
          PushNotification.requestPermissions();
        }
        return permissions.alert || false;
      } catch (error) {
        console.error('❌ [NotificationService] Erro ao verificar permissões:', error);
        return false;
      }
    }
    
    if (Platform.OS === 'android' && Platform.Version >= 33) {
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
        console.log('🔔 [NotificationService] POST_NOTIFICATIONS:', granted);
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.error('❌ [NotificationService] Erro ao solicitar permissão:', err);
        return false;
      }
    }
    
    console.log('✅ [NotificationService] Android - permissões OK');
    return true;
  }

  async checkAndRequestAlarmPermission(): Promise<boolean> {
    if (Platform.OS !== 'android' || Platform.Version < 31) {
      return true;
    }

    return new Promise((resolve) => {
      PushNotification.checkPermissions((permissions) => {
        console.log('🔔 [NotificationService] Permissões de alarme:', permissions);
        resolve(true);
      });
    });
  }

  openAlarmSettings(): void {
    if (Platform.OS === 'android' && Platform.Version >= 31) {
      Linking.openSettings();
    }
  }

  scheduleNotification(data: NotificationData): void {
    console.log('🔔 [NotificationService] Agendando notificação:', {
      id: data.id,
      title: data.title,
      date: data.date,
    });
    
    try {
      PushNotification.localNotificationSchedule({
        id: data.id,
        channelId: 'finance-manager-default',
        title: data.title,
        message: data.message,
        date: data.date,
        allowWhileIdle: true,
        userInfo: {
          type: data.type,
          ...data.data,
        },
      });
      console.log('✅ [NotificationService] Notificação agendada com sucesso!');
    } catch (error) {
      console.error('❌ [NotificationService] Erro ao agendar:', error);
    }
  }

  cancelNotification(id: string): void {
    console.log('🔔 [NotificationService] Cancelando notificação:', id);
    PushNotification.cancelLocalNotification(id);
  }

  cancelAllNotifications(): void {
    console.log('🔔 [NotificationService] Cancelando todas as notificações');
    PushNotification.cancelAllLocalNotifications();
  }

  sendImmediateNotification(title: string, message: string): void {
    console.log('🔔 [NotificationService] Enviando notificação imediata:', { title, message });
    
    try {
      PushNotification.localNotification({
        channelId: 'finance-manager-default',
        title,
        message,
        playSound: true,
        soundName: 'default',
        vibrate: true,
        visibility: 'public',
        importance: 'high',
        priority: 'high',
      });
      console.log('✅ [NotificationService] Notificação enviada!');
    } catch (error) {
      console.error('❌ [NotificationService] Erro ao enviar:', error);
    }
  }

  testNotification(): void {
    console.log('🔔 [NotificationService] TESTE DE NOTIFICAÇÃO');
    
    const testId = Math.floor(Math.random() * 100000);
    
    PushNotification.localNotification({
      channelId: 'finance-manager-default',
      ticker: 'Teste',
      autoCancel: true,
      largeIcon: 'ic_launcher',
      smallIcon: 'ic_notification',
      bigText: 'Esta é uma notificação de teste do Finance Manager!',
      subText: 'Teste',
      color: '#2E7D32',
      vibrate: true,
      vibration: 300,
      priority: 'high',
      visibility: 'public',
      importance: 'high',
      allowWhileIdle: true,
      ignoreInForeground: false,
      id: testId,
      title: '🔔 Teste de Notificação',
      message: 'Se você está vendo isso, funcionou!',
      playSound: true,
      soundName: 'default',
    });
    
    console.log('✅ [NotificationService] Teste enviado com ID:', testId);
  }

  scheduleBillDueSoon(billId: number, cardName: string, dueDate: Date, amount: number): void {
    const threeDaysBefore = new Date(dueDate);
    threeDaysBefore.setDate(threeDaysBefore.getDate() - 3);
    threeDaysBefore.setHours(9, 0, 0, 0);

    if (threeDaysBefore > new Date()) {
      this.scheduleNotification({
        id: `bill-soon-${billId}`,
        type: NotificationType.BILL_DUE_SOON,
        title: '💳 Fatura vencendo em 3 dias',
        message: `${cardName}: R$ ${amount.toFixed(2)} vence em ${dueDate.toLocaleDateString()}`,
        date: threeDaysBefore,
        data: { billId, cardName, dueDate: dueDate.toISOString(), amount },
      });
    }
  }

  scheduleBillDueToday(billId: number, cardName: string, dueDate: Date, amount: number): void {
    const today = new Date(dueDate);
    today.setHours(9, 0, 0, 0);

    if (today > new Date()) {
      this.scheduleNotification({
        id: `bill-today-${billId}`,
        type: NotificationType.BILL_DUE_TODAY,
        title: '🔴 Fatura vence HOJE!',
        message: `${cardName}: R$ ${amount.toFixed(2)} - Não esqueça de pagar!`,
        date: today,
        data: { billId, cardName, dueDate: dueDate.toISOString(), amount },
      });
    }
  }

  cancelBillNotifications(billId: number): void {
    this.cancelNotification(`bill-soon-${billId}`);
    this.cancelNotification(`bill-today-${billId}`);
  }

  scheduleRecurringReminder(recurringId: number, description: string, date: Date, amount: number): void {
    const now = new Date();

    const threeDaysBefore = new Date(date);
    threeDaysBefore.setDate(threeDaysBefore.getDate() - 3);
    threeDaysBefore.setHours(9, 0, 0, 0);
    
    if (threeDaysBefore > now) {
      this.scheduleNotification({
        id: `recurring-3days-${recurringId}`,
        type: NotificationType.RECURRING_DUE,
        title: '🔄 Recorrência em 3 dias',
        message: `${description}: R$ ${amount.toFixed(2)} vence em ${date.toLocaleDateString('pt-BR')}`,
        date: threeDaysBefore,
        data: { recurringId, description, amount },
      });
    }

    const twoDaysBefore = new Date(date);
    twoDaysBefore.setDate(twoDaysBefore.getDate() - 2);
    twoDaysBefore.setHours(9, 0, 0, 0);
    
    if (twoDaysBefore > now) {
      this.scheduleNotification({
        id: `recurring-2days-${recurringId}`,
        type: NotificationType.RECURRING_DUE,
        title: '🔄 Recorrência em 2 dias',
        message: `${description}: R$ ${amount.toFixed(2)} vence em ${date.toLocaleDateString('pt-BR')}`,
        date: twoDaysBefore,
        data: { recurringId, description, amount },
      });
    }

    const oneDayBefore = new Date(date);
    oneDayBefore.setDate(oneDayBefore.getDate() - 1);
    oneDayBefore.setHours(9, 0, 0, 0);
    
    if (oneDayBefore > now) {
      this.scheduleNotification({
        id: `recurring-1day-${recurringId}`,
        type: NotificationType.RECURRING_DUE,
        title: '🔄 Recorrência AMANHÃ!',
        message: `${description}: R$ ${amount.toFixed(2)} vence amanhã`,
        date: oneDayBefore,
        data: { recurringId, description, amount },
      });
    }

    const today = new Date(date);
    today.setHours(9, 0, 0, 0);
    
    if (today > now) {
      this.scheduleNotification({
        id: `recurring-today-${recurringId}`,
        type: NotificationType.RECURRING_DUE,
        title: '🔴 Recorrência HOJE!',
        message: `${description}: R$ ${amount.toFixed(2)} - Não esqueça!`,
        date: today,
        data: { recurringId, description, amount },
      });
    }
  }

  cancelRecurringNotification(recurringId: number): void {
    this.cancelNotification(`recurring-3days-${recurringId}`);
    this.cancelNotification(`recurring-2days-${recurringId}`);
    this.cancelNotification(`recurring-1day-${recurringId}`);
    this.cancelNotification(`recurring-today-${recurringId}`);
  }

  scheduleGoalDeadline(goalId: number, name: string, deadline: Date): void {
    const sevenDaysBefore = new Date(deadline);
    sevenDaysBefore.setDate(sevenDaysBefore.getDate() - 7);
    sevenDaysBefore.setHours(9, 0, 0, 0);

    if (sevenDaysBefore > new Date()) {
      this.scheduleNotification({
        id: `goal-${goalId}`,
        type: NotificationType.GOAL_DEADLINE,
        title: '🎯 Meta próxima do prazo',
        message: `${name} expira em ${deadline.toLocaleDateString()}`,
        date: sevenDaysBefore,
        data: { goalId, name, deadline: deadline.toISOString() },
      });
    }
  }

  cancelGoalNotification(goalId: number): void {
    this.cancelNotification(`goal-${goalId}`);
  }
}

export default new NotificationService();
