import ReactNativeBiometrics, { BiometryTypes } from 'react-native-biometrics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import SHA256 from 'crypto-js/sha256';

const rnBiometrics = new ReactNativeBiometrics();

const STORAGE_KEYS = {
  AUTH_ENABLED: '@auth_enabled',
  PIN_CODE: '@pin_code',
  USE_BIOMETRICS: '@use_biometrics',
};

export interface AuthConfig {
  isEnabled: boolean;
  hasBiometrics: boolean;
  biometryType: string | null;
  useBiometrics: boolean;
  hasPin: boolean;
}

const AuthService = {
  async getAuthConfig(): Promise<AuthConfig> {
    try {
      const [isEnabled, pinCode, useBiometrics, biometryInfo] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.AUTH_ENABLED),
        AsyncStorage.getItem(STORAGE_KEYS.PIN_CODE),
        AsyncStorage.getItem(STORAGE_KEYS.USE_BIOMETRICS),
        rnBiometrics.isSensorAvailable(),
      ]);

      return {
        isEnabled: isEnabled === 'true',
        hasBiometrics: biometryInfo.available,
        biometryType: biometryInfo.biometryType || null,
        useBiometrics: useBiometrics === 'true',
        hasPin: !!pinCode,
      };
    } catch (error) {
      console.error('Erro ao obter config de auth:', error);
      return {
        isEnabled: false,
        hasBiometrics: false,
        biometryType: null,
        useBiometrics: false,
        hasPin: false,
      };
    }
  },

  async enableAuth(usePin: boolean = true): Promise<boolean> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.AUTH_ENABLED, 'true');
      return true;
    } catch (error) {
      console.error('Erro ao ativar auth:', error);
      return false;
    }
  },

  async disableAuth(): Promise<boolean> {
    try {
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.AUTH_ENABLED,
        STORAGE_KEYS.PIN_CODE,
        STORAGE_KEYS.USE_BIOMETRICS,
      ]);
      return true;
    } catch (error) {
      console.error('Erro ao desativar auth:', error);
      return false;
    }
  },

  async setPin(pin: string): Promise<boolean> {
    try {
      const hash = SHA256(pin).toString();
      await AsyncStorage.setItem(STORAGE_KEYS.PIN_CODE, hash);
      return true;
    } catch (error) {
      console.error('Erro ao salvar PIN:', error);
      return false;
    }
  },

  async verifyPin(pin: string): Promise<boolean> {
    try {
      const storedPin = await AsyncStorage.getItem(STORAGE_KEYS.PIN_CODE);
      if (!storedPin) return false;
      // Suporte à migração: PINs antigos (texto puro) têm menos de 64 chars
      if (storedPin.length === 64) {
        return SHA256(pin).toString() === storedPin;
      }
      return storedPin === pin;
    } catch (error) {
      console.error('Erro ao verificar PIN:', error);
      return false;
    }
  },

  async setBiometricsEnabled(enabled: boolean): Promise<boolean> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.USE_BIOMETRICS, enabled ? 'true' : 'false');
      return true;
    } catch (error) {
      console.error('Erro ao configurar biometria:', error);
      return false;
    }
  },

  async authenticateWithBiometrics(): Promise<{ success: boolean; error?: string }> {
    try {
      const { available, biometryType } = await rnBiometrics.isSensorAvailable();
      
      if (!available) {
        return { success: false, error: 'Biometria não disponível' };
      }

      const promptMessage = biometryType === BiometryTypes.FaceID
        ? 'Confirme seu rosto'
        : 'Confirme sua digital';

      const { success } = await rnBiometrics.simplePrompt({
        promptMessage,
        cancelButtonText: 'Usar PIN',
      });

      return { success };
    } catch (error: any) {
      if (error?.message?.includes('cancel')) {
        return { success: false, error: 'cancelled' };
      }
      return { success: false, error: 'Erro na autenticação biométrica' };
    }
  },

  getBiometryLabel(type: string | null): string {
    switch (type) {
      case BiometryTypes.FaceID:
        return 'Face ID';
      case BiometryTypes.TouchID:
        return 'Touch ID';
      case BiometryTypes.Biometrics:
        return 'Biometria';
      default:
        return 'Biometria';
    }
  },
};

export default AuthService;
