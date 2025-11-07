import AsyncStorage from '@react-native-async-storage/async-storage';

export interface NotificationPreferences {
  billNotifications: boolean;
  recurringNotifications: boolean;
  goalNotifications: boolean;
}

const PREFERENCES_KEY = '@finance_manager:notification_preferences';

const DEFAULT_PREFERENCES: NotificationPreferences = {
  billNotifications: true,
  recurringNotifications: true,
  goalNotifications: true,
};

class PreferencesService {
  async getNotificationPreferences(): Promise<NotificationPreferences> {
    try {
      const stored = await AsyncStorage.getItem(PREFERENCES_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
      return DEFAULT_PREFERENCES;
    } catch (error) {
      console.error('Erro ao carregar preferências:', error);
      return DEFAULT_PREFERENCES;
    }
  }

  async setNotificationPreferences(
    preferences: NotificationPreferences,
  ): Promise<void> {
    try {
      await AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
    } catch (error) {
      console.error('Erro ao salvar preferências:', error);
      throw error;
    }
  }

  async setBillNotifications(enabled: boolean): Promise<void> {
    const preferences = await this.getNotificationPreferences();
    preferences.billNotifications = enabled;
    await this.setNotificationPreferences(preferences);
  }

  async setRecurringNotifications(enabled: boolean): Promise<void> {
    const preferences = await this.getNotificationPreferences();
    preferences.recurringNotifications = enabled;
    await this.setNotificationPreferences(preferences);
  }

  async setGoalNotifications(enabled: boolean): Promise<void> {
    const preferences = await this.getNotificationPreferences();
    preferences.goalNotifications = enabled;
    await this.setNotificationPreferences(preferences);
  }
}

export default new PreferencesService();
