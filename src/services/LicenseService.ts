import AsyncStorage from '@react-native-async-storage/async-storage';
import CryptoJS from 'crypto-js';

const LICENSE_KEY = '@finance_manager:license_status';

// ─── Códigos válidos ────────────────────────────────────────────────────────
// Para adicionar novos códigos, basta incluir aqui e compartilhar com a pessoa.
// Para remover o acesso de um código, apague-o desta lista e rebuilde o app.
const VALID_CODES = [
  'TANOBOLSO-DEV',       // developer
  'TANOBOLSO-FAMILIA',   // família
  'TANOBOLSO-AMIGO-1',   // amigo 1
  'TANOBOLSO-AMIGO-2',   // amigo 2
  'TANOBOLSO-AMIGO-3',   // amigo 3
];

const VALID_HASHES = new Set(
  VALID_CODES.map(c => CryptoJS.SHA256(c).toString()),
);

export type LicenseStatus = 'free' | 'lifetime';

class LicenseService {
  private _status: LicenseStatus | null = null;

  async getStatus(): Promise<LicenseStatus> {
    if (this._status !== null) return this._status;
    try {
      const stored = await AsyncStorage.getItem(LICENSE_KEY);
      this._status = stored === 'lifetime' ? 'lifetime' : 'free';
    } catch {
      this._status = 'free';
    }
    return this._status;
  }

  async isPremium(): Promise<boolean> {
    return (await this.getStatus()) === 'lifetime';
  }

  async activate(code: string): Promise<{ success: boolean; message: string }> {
    const hash = CryptoJS.SHA256(code.trim().toUpperCase()).toString();

    if (!VALID_HASHES.has(hash)) {
      return { success: false, message: 'Código inválido. Verifique e tente novamente.' };
    }

    try {
      const current = await AsyncStorage.getItem(LICENSE_KEY);
      if (current === 'lifetime') {
        return { success: false, message: 'Este dispositivo já possui acesso vitalício.' };
      }
      await AsyncStorage.setItem(LICENSE_KEY, 'lifetime');
      this._status = 'lifetime';
      return { success: true, message: '' };
    } catch {
      return { success: false, message: 'Erro ao ativar licença. Tente novamente.' };
    }
  }

  async revoke(): Promise<void> {
    await AsyncStorage.removeItem(LICENSE_KEY);
    this._status = null;
  }
}

export default new LicenseService();
