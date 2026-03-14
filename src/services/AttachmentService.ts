// src/services/AttachmentService.ts
import { Platform, Alert } from 'react-native';
import RNFS from 'react-native-fs';
import {
  launchCamera,
  launchImageLibrary,
  ImagePickerResponse,
  CameraOptions,
  ImageLibraryOptions,
} from 'react-native-image-picker';

// Pasta onde os comprovantes serão salvos
const ATTACHMENTS_FOLDER = `${RNFS.DocumentDirectoryPath}/attachments`;

// Opções padrão para captura de imagem
const defaultOptions: CameraOptions & ImageLibraryOptions = {
  mediaType: 'photo',
  quality: 0.8,
  maxWidth: 1920,
  maxHeight: 1920,
  includeBase64: false,
  saveToPhotos: false,
};

const AttachmentService = {
  /**
   * Garante que a pasta de attachments existe
   */
  async ensureAttachmentsFolder(): Promise<void> {
    try {
      const exists = await RNFS.exists(ATTACHMENTS_FOLDER);
      if (!exists) {
        await RNFS.mkdir(ATTACHMENTS_FOLDER);
      }
    } catch (error) {
      console.error('❌ Erro ao criar pasta de attachments:', error);
    }
  },

  /**
   * Abre a câmera para tirar foto
   * @returns Caminho do arquivo salvo ou null se cancelado
   */
  async takePhoto(): Promise<string | null> {
    return new Promise((resolve) => {
      launchCamera(defaultOptions, async (response: ImagePickerResponse) => {
        if (response.didCancel) {
          resolve(null);
          return;
        }

        if (response.errorCode) {
          console.error('❌ Erro na câmera:', response.errorMessage);
          Alert.alert('Erro', 'Não foi possível acessar a câmera');
          resolve(null);
          return;
        }

        if (response.assets && response.assets.length > 0) {
          const asset = response.assets[0];
          if (asset.uri) {
            const savedPath = await this.saveAttachment(asset.uri);
            resolve(savedPath);
            return;
          }
        }

        resolve(null);
      });
    });
  },

  /**
   * Abre a galeria para selecionar imagem
   * @returns Caminho do arquivo salvo ou null se cancelado
   */
  async pickFromGallery(): Promise<string | null> {
    return new Promise((resolve) => {
      launchImageLibrary(defaultOptions, async (response: ImagePickerResponse) => {
        if (response.didCancel) {
          resolve(null);
          return;
        }

        if (response.errorCode) {
          console.error('❌ Erro na galeria:', response.errorMessage);
          Alert.alert('Erro', 'Não foi possível acessar a galeria');
          resolve(null);
          return;
        }

        if (response.assets && response.assets.length > 0) {
          const asset = response.assets[0];
          if (asset.uri) {
            const savedPath = await this.saveAttachment(asset.uri);
            resolve(savedPath);
            return;
          }
        }

        resolve(null);
      });
    });
  },

  /**
   * Salva o arquivo de imagem na pasta do app
   * @param sourceUri - URI da imagem original
   * @returns Caminho relativo do arquivo salvo ou null se erro
   */
  async saveAttachment(sourceUri: string): Promise<string | null> {
    try {
      await this.ensureAttachmentsFolder();

      // Gerar nome único para o arquivo
      const timestamp = Date.now();
      const randomId = Math.random().toString(36).substring(2, 8);
      const fileName = `attachment_${timestamp}_${randomId}.jpg`;
      const destPath = `${ATTACHMENTS_FOLDER}/${fileName}`;

      // Copiar arquivo para pasta do app
      // Remover prefixo 'file://' se existir
      const cleanSourceUri = sourceUri.replace('file://', '');
      
      await RNFS.copyFile(cleanSourceUri, destPath);

      // Retornar apenas o nome do arquivo (caminho relativo)
      return fileName;
    } catch (error) {
      console.error('❌ Erro ao salvar attachment:', error);
      Alert.alert('Erro', 'Não foi possível salvar o comprovante');
      return null;
    }
  },

  /**
   * Exclui um arquivo de attachment
   * @param fileName - Nome do arquivo (caminho relativo)
   * @returns true se excluído com sucesso
   */
  async deleteAttachment(fileName: string): Promise<boolean> {
    try {
      if (!fileName) return false;

      const fullPath = `${ATTACHMENTS_FOLDER}/${fileName}`;
      const exists = await RNFS.exists(fullPath);

      if (exists) {
        await RNFS.unlink(fullPath);
        return true;
      }

      return false;
    } catch (error) {
      console.error('❌ Erro ao excluir attachment:', error);
      return false;
    }
  },

  /**
   * Retorna o caminho completo do arquivo
   * @param fileName - Nome do arquivo (caminho relativo)
   * @returns Caminho completo com prefixo file://
   */
  getFullPath(fileName: string): string {
    if (!fileName) return '';
    return `file://${ATTACHMENTS_FOLDER}/${fileName}`;
  },

  /**
   * Verifica se o arquivo existe
   * @param fileName - Nome do arquivo (caminho relativo)
   * @returns true se o arquivo existe
   */
  async exists(fileName: string): Promise<boolean> {
    try {
      if (!fileName) return false;
      const fullPath = `${ATTACHMENTS_FOLDER}/${fileName}`;
      return await RNFS.exists(fullPath);
    } catch (error) {
      return false;
    }
  },

  /**
   * Retorna informações do arquivo
   * @param fileName - Nome do arquivo (caminho relativo)
   * @returns Objeto com informações ou null
   */
  async getFileInfo(fileName: string): Promise<{
    size: number;
    sizeFormatted: string;
    modifiedDate: Date;
  } | null> {
    try {
      if (!fileName) return null;

      const fullPath = `${ATTACHMENTS_FOLDER}/${fileName}`;
      const exists = await RNFS.exists(fullPath);

      if (!exists) return null;

      const stat = await RNFS.stat(fullPath);

      // Formatar tamanho
      let sizeFormatted = '';
      const sizeInKB = stat.size / 1024;
      if (sizeInKB < 1024) {
        sizeFormatted = `${sizeInKB.toFixed(1)} KB`;
      } else {
        sizeFormatted = `${(sizeInKB / 1024).toFixed(1)} MB`;
      }

      return {
        size: stat.size,
        sizeFormatted,
        modifiedDate: new Date(stat.mtime),
      };
    } catch (error) {
      console.error('❌ Erro ao obter info do arquivo:', error);
      return null;
    }
  },

  /**
   * Lista todos os attachments salvos
   * @returns Array com nomes dos arquivos
   */
  async listAttachments(): Promise<string[]> {
    try {
      await this.ensureAttachmentsFolder();
      const files = await RNFS.readDir(ATTACHMENTS_FOLDER);
      return files
        .filter(f => f.isFile() && f.name.startsWith('attachment_'))
        .map(f => f.name);
    } catch (error) {
      console.error('❌ Erro ao listar attachments:', error);
      return [];
    }
  },

  /**
   * Limpa attachments órfãos (não vinculados a nenhuma transação)
   * @param validAttachments - Lista de attachments válidos (em uso)
   * @returns Número de arquivos removidos
   */
  async cleanupOrphanedAttachments(validAttachments: string[]): Promise<number> {
    try {
      const allFiles = await this.listAttachments();
      let removedCount = 0;

      for (const file of allFiles) {
        if (!validAttachments.includes(file)) {
          const deleted = await this.deleteAttachment(file);
          if (deleted) removedCount++;
        }
      }

      if (removedCount > 0) {
        console.log(`🧹 ${removedCount} attachments órfãos removidos`);
      }

      return removedCount;
    } catch (error) {
      console.error('❌ Erro ao limpar attachments órfãos:', error);
      return 0;
    }
  },
};

export default AttachmentService;
