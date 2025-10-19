// src/services/ToastService.ts
import Toast from 'react-native-toast-message';

export class ToastService {
  /**
   * Exibe toast de sucesso
   */
  static success(message: string, title: string = '✅ Sucesso') {
    Toast.show({
      type: 'success',
      text1: title,
      text2: message,
      position: 'bottom',
      visibilityTime: 2500,
      autoHide: true,
      bottomOffset: 100,
    });
  }

  /**
   * Exibe toast de erro
   */
  static error(message: string, title: string = '❌ Erro') {
    Toast.show({
      type: 'error',
      text1: title,
      text2: message,
      position: 'bottom',
      visibilityTime: 3000,
      autoHide: true,
      bottomOffset: 100,
    });
  }

  /**
   * Exibe toast de informação
   */
  static info(message: string, title: string = 'ℹ️ Informação') {
    Toast.show({
      type: 'info',
      text1: title,
      text2: message,
      position: 'bottom',
      visibilityTime: 2500,
      autoHide: true,
      bottomOffset: 100,
    });
  }

  /**
   * Exibe toast de aviso
   */
  static warning(message: string, title: string = '⚠️ Atenção') {
    Toast.show({
      type: 'info',
      text1: title,
      text2: message,
      position: 'bottom',
      visibilityTime: 2500,
      autoHide: true,
      bottomOffset: 100,
    });
  }

  /**
   * Esconde toast atual
   */
  static hide() {
    Toast.hide();
  }
}
