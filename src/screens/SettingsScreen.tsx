import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  FlatList,
  Switch,
  Linking,
  Platform,
  Modal,
  TextInput,
  KeyboardAvoidingView,
} from 'react-native';
import { DatabaseService } from '../database';
import { ExportService } from '../services/ExportService';
import { ToastService } from '../services/ToastService';
import PreferencesService from '../services/PreferencesService';
import AuthService, { AuthConfig } from '../services/AuthService';
import type { NotificationPreferences } from '../services/PreferencesService';
import RNFS from 'react-native-fs';
import type User from '../database/models/User';
import { useTheme } from '../hooks/useTheme';
import PinSetupModal from '../components/PinSetupModal';
import LicenseService, { type LicenseStatus } from '../services/LicenseService';
import { useSubscription } from '../contexts/SubscriptionContext';

export default function SettingsScreen({ navigation }: any) {
  const { theme, isDark, toggleTheme } = useTheme();
  const { isPremium, refreshPremium } = useSubscription();
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [backupFiles, setBackupFiles] = useState<string[]>([]);
  const [showBackupList, setShowBackupList] = useState(false);
  const [notificationPrefs, setNotificationPrefs] =
    useState<NotificationPreferences>({
      billNotifications: true,
      recurringNotifications: true,
      goalNotifications: true,
    });
  const [authConfig, setAuthConfig] = useState<AuthConfig | null>(null);
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [licenseStatus, setLicenseStatus] = useState<LicenseStatus>('free');
  const [showLicenseModal, setShowLicenseModal] = useState(false);
  const [licenseCode, setLicenseCode] = useState('');
  const [activatingLicense, setActivatingLicense] = useState(false);
  const [versionTapCount, setVersionTapCount] = useState(0);
  const versionTapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadData();

    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });

    return unsubscribe;
  }, [navigation]);

  const loadData = async () => {
    try {
      const currentUser = await DatabaseService.getCurrentUser();
      setUser(currentUser);

      const dbStats = await DatabaseService.getDatabaseStats();
      setStats(dbStats);

      const prefs = await PreferencesService.getNotificationPreferences();
      setNotificationPrefs(prefs);

      const auth = await AuthService.getAuthConfig();
      setAuthConfig(auth);

      const license = await LicenseService.getStatus();
      setLicenseStatus(license);
    } catch (error) {
      console.error('❌ Erro ao carregar dados:', error);
    }
  };

  const handleVersionTap = () => {
    const next = versionTapCount + 1;
    setVersionTapCount(next);

    if (versionTapTimer.current) clearTimeout(versionTapTimer.current);

    if (next >= 5) {
      setVersionTapCount(0);
      setShowLicenseModal(true);
    } else {
      versionTapTimer.current = setTimeout(() => setVersionTapCount(0), 3000);
    }
  };

  const handleActivateLicense = async () => {
    if (!licenseCode.trim()) return;
    setActivatingLicense(true);
    const result = await LicenseService.activate(licenseCode);
    setActivatingLicense(false);

    if (result.success) {
      setLicenseStatus('lifetime');
      setShowLicenseModal(false);
      setLicenseCode('');
      await refreshPremium();
      ToastService.success('Acesso vitalicio ativado!');
    } else {
      ToastService.error(result.message);
    }
  };

  const handleOpenEditProfile = () => {
    setEditName(user?.name || '');
    setEditEmail(user?.email || '');
    setShowEditProfile(true);
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    if (!editName.trim()) {
      Alert.alert('Campo obrigatório', 'O nome não pode ficar vazio.');
      return;
    }
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editEmail);
    if (!emailValid) {
      Alert.alert('E-mail inválido', 'Informe um e-mail válido.');
      return;
    }
    try {
      setLoading(true);
      await DatabaseService.updateUser(user.id, {
        name: editName.trim(),
        email: editEmail.trim().toLowerCase(),
      });
      setShowEditProfile(false);
      await loadData();
      ToastService.success('Perfil atualizado!');
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível atualizar o perfil.');
    } finally {
      setLoading(false);
    }
  };

  const loadBackupFiles = async () => {
    try {
      const downloadsPath = RNFS.DownloadDirectoryPath;
      const files = await RNFS.readDir(downloadsPath);

      const backups = files
        .filter(
          file =>
            file.name.startsWith('backup_finance_') &&
            file.name.endsWith('.json'),
        )
        .map(file => file.name)
        .sort()
        .reverse();

      setBackupFiles(backups);
      setShowBackupList(true);
    } catch (error) {
      console.error('❌ Erro ao listar backups:', error);
      Alert.alert('Erro', 'Não foi possível listar os arquivos de backup');
    }
  };

  const handleCreateBackup = async () => {
    if (!isPremium) {
      Alert.alert(
        'Funcionalidade Premium',
        'O backup de dados esta disponivel no plano Premium.',
        [
          { text: 'Agora nao', style: 'cancel' },
          { text: 'Ativar Premium', onPress: () => setShowLicenseModal(true) },
        ],
      );
      return;
    }
    if (!user) return;

    try {
      setLoading(true);

      const accounts = await DatabaseService.getUserAccounts(user.id);
      const categories = await DatabaseService.getUserCategories(user.id);
      const transactions = await DatabaseService.getUserTransactions(user.id);
      const recurrenceRules = await DatabaseService.getUserRecurringRules(
        user.id,
      );
      const creditCards = await DatabaseService.getUserCreditCards(user.id);
      const creditCardBills = await DatabaseService.getAllCreditCardBills(
        user.id,
      );
      const budgets = await DatabaseService.getUserBudgets(user.id);
      const investments = await DatabaseService.getUserInvestments(user.id);

      // Buscar transações de todos os investimentos
      let investmentTransactions: any[] = [];
      for (const inv of investments) {
        const txns = await DatabaseService.getInvestmentTransactions(inv.id);
        investmentTransactions = [...investmentTransactions, ...txns];
      }

      await ExportService.createBackup(
        user,
        accounts,
        categories,
        transactions,
        [],
        recurrenceRules,
        creditCards,
        creditCardBills,
        budgets,
        investments,
        investmentTransactions,
      );
    } catch (error) {
      console.error('❌ Erro ao criar backup:', error);
      Alert.alert('Erro', 'Não foi possível criar o backup');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectBackup = async (fileName: string) => {
    Alert.alert(
      '⚠️ Confirmar Restauração',
      `Deseja restaurar o backup:\n"${fileName}"?\n\nISTO IRÁ SUBSTITUIR TODOS OS DADOS ATUAIS!`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Restaurar',
          style: 'destructive',
          onPress: () => restoreBackup(fileName),
        },
      ],
    );
  };

  const restoreBackup = async (fileName: string) => {
    try {
      setLoading(true);
      setShowBackupList(false);

      const filePath = `${RNFS.DownloadDirectoryPath}/${fileName}`;
      const backup = await ExportService.readBackupFile(filePath);

      const recurrenceCount = backup.data.recurrenceRules?.length || 0;
      const creditCardCount = backup.data.creditCards?.length || 0;
      const billCount = backup.data.creditCardBills?.length || 0;

      let message =
        `Backup de ${new Date(backup.timestamp).toLocaleString('pt-BR')}\n\n` +
        `📊 Conteúdo:\n` +
        `• ${backup.data.accounts.length} contas\n` +
        `• ${backup.data.categories.length} categorias\n` +
        `• ${backup.data.transactions.length} transações\n` +
        `• ${backup.data.goals.length} metas\n`;

      if (recurrenceCount > 0) {
        message += `• ${recurrenceCount} recorrências\n`;
      }
      if (creditCardCount > 0) {
        message += `• ${creditCardCount} cartões de crédito\n`;
      }
      if (billCount > 0) {
        message += `• ${billCount} faturas\n`;
      }

      message += `\nConfirma a restauração?`;

      Alert.alert('Confirmar Dados', message, [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sim, Restaurar',
          style: 'destructive',
          onPress: async () => {
            try {
              await DatabaseService.restoreFromBackup(backup);

              Alert.alert(
                '✅ Sucesso!',
                'Backup restaurado com sucesso!\n\nO app será recarregado.',
                [
                  {
                    text: 'OK',
                    onPress: () => {
                      loadData();
                      navigation.navigate('Home');
                    },
                  },
                ],
              );
            } catch (error) {
              console.error('❌ Erro ao restaurar:', error);
              Alert.alert(
                'Erro',
                'Não foi possível restaurar o backup. ' + error,
              );
            } finally {
              setLoading(false);
            }
          },
        },
      ]);
    } catch (error: any) {
      console.error('❌ Erro ao processar backup:', error);
      Alert.alert(
        'Erro',
        error.message || 'Não foi possível ler o arquivo de backup',
      );
      setLoading(false);
    }
  };

  const handleRestoreBackup = async () => {
    if (!isPremium) {
      Alert.alert(
        'Funcionalidade Premium',
        'A restauracao de backup esta disponivel no plano Premium.',
        [
          { text: 'Agora nao', style: 'cancel' },
          { text: 'Ativar Premium', onPress: () => setShowLicenseModal(true) },
        ],
      );
      return;
    }
    Alert.alert(
      '📥 Restaurar Backup',
      'Para restaurar um backup:\n\n1. Certifique-se de que o arquivo de backup (.json) está na pasta Downloads\n2. Selecione o arquivo na lista\n\nDeseja continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Ver Backups',
          onPress: loadBackupFiles,
        },
      ],
    );
  };

  const handleRescheduleNotifications = async () => {
    Alert.alert(
      '🔔 Re-agendar Notificações',
      'Isso irá re-agendar todas as notificações de faturas, metas e recorrências.\n\nÚtil se você acabou de ativar as notificações ou quer garantir que todos os lembretes estão configurados.\n\nContinuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Re-agendar',
          onPress: async () => {
            try {
              setLoading(true);
              const user = await DatabaseService.getCurrentUser();
              if (user) {
                const result = await DatabaseService.rescheduleAllNotifications(
                  user.id,
                );

                const total = result.bills + result.goals + result.recurrences;

                if (total > 0) {
                  ToastService.success(
                    `${total} notificações agendadas!\n${result.bills} faturas, ${result.goals} metas, ${result.recurrences} recorrências`,
                  );
                } else {
                  ToastService.info(
                    'Nenhuma notificação para agendar no momento',
                  );
                }
              }
            } catch (error) {
              console.error('Erro:', error);
              Alert.alert(
                'Erro',
                'Não foi possível re-agendar as notificações',
              );
            } finally {
              setLoading(false);
            }
          },
        },
      ],
    );
  };

  const handleXiaomiHelp = () => {
    Alert.alert(
      '📱 Configurar Xiaomi/MIUI',
      'Para receber notificações corretamente:\n\n' +
        '1️⃣ Auto-iniciar:\n' +
        '   • Configurações > Apps > Gerenciar apps\n' +
        '   • Ta no Bolso > Auto-iniciar: ATIVAR\n\n' +
        '2️⃣ Economia de bateria:\n' +
        '   • Configurações > Bateria > Apps\n' +
        '   • Ta no Bolso > Sem restrições\n\n' +
        '3️⃣ Notificações:\n' +
        '   • Configurações > Notificações\n' +
        '   • Ta no Bolso > Ativar tudo\n\n' +
        '4️⃣ Executar em segundo plano:\n' +
        '   • Configurações > Apps\n' +
        '   • Ta no Bolso > Permitir\n\n' +
        'Deseja abrir as Configurações do sistema?',
      [
        { text: 'Agora Não', style: 'cancel' },
        {
          text: 'Abrir Configurações',
          onPress: () => {
            Linking.openSettings();
          },
        },
      ],
    );
  };

  const handleToggleAuth = async (value: boolean) => {
    if (value) {
      setShowPinSetup(true);
    } else {
      Alert.alert(
        '🔓 Desativar Bloqueio',
        'Tem certeza que deseja desativar o bloqueio por PIN/Biometria?',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Desativar',
            style: 'destructive',
            onPress: async () => {
              await AuthService.disableAuth();
              const auth = await AuthService.getAuthConfig();
              setAuthConfig(auth);
              ToastService.success('Bloqueio desativado');
            },
          },
        ],
      );
    }
  };

  const handlePinSetupSuccess = async () => {
    setShowPinSetup(false);
    const auth = await AuthService.getAuthConfig();
    setAuthConfig(auth);
  };

  const handleToggleBiometrics = async (value: boolean) => {
    await AuthService.setBiometricsEnabled(value);
    const auth = await AuthService.getAuthConfig();
    setAuthConfig(auth);
    ToastService.success(value ? 'Biometria ativada' : 'Biometria desativada');
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#00897B" />
        <Text style={styles.loadingText}>Processando...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Informações do Usuário */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          👤 Usuário
        </Text>
        <TouchableOpacity
          style={[styles.card, { backgroundColor: theme.colors.card }]}
          onPress={handleOpenEditProfile}
          activeOpacity={0.8}
        >
          <View style={styles.userCardRow}>
            <View style={styles.userCardInfo}>
              <Text style={[styles.userName, { color: theme.colors.text }]}>
                {user?.name || 'Usuário'}
              </Text>
              <Text style={[styles.userEmail, { color: theme.colors.textSecondary }]}>
                {user?.email || 'email@exemplo.com'}
              </Text>
            </View>
            <Text style={[styles.editProfileHint, { color: theme.colors.primary }]}>
              Editar
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Plano Atual */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          ⭐ Plano
        </Text>
        {isPremium ? (
          <View style={[styles.card, { backgroundColor: theme.colors.card }]}>
            <View style={styles.planRow}>
              <Text style={styles.planEmoji}>👑</Text>
              <View style={styles.planInfo}>
                <Text style={[styles.planTitle, { color: theme.colors.text }]}>
                  Acesso Vitalício Ativo
                </Text>
                <Text style={[styles.planSubtitle, { color: theme.colors.textSecondary }]}>
                  Todas as funcionalidades liberadas
                </Text>
              </View>
              <View style={styles.premiumPlanBadge}>
                <Text style={styles.premiumPlanBadgeText}>PREMIUM</Text>
              </View>
            </View>
          </View>
        ) : (
          <>
            <View style={[styles.card, { backgroundColor: theme.colors.card }]}>
              <View style={styles.planRow}>
                <Text style={styles.planEmoji}>🔓</Text>
                <View style={styles.planInfo}>
                  <Text style={[styles.planTitle, { color: theme.colors.text }]}>
                    Plano Gratuito
                  </Text>
                  <Text style={[styles.planSubtitle, { color: theme.colors.textSecondary }]}>
                    2 contas · 1 cartão · 1 meta · relatórios básicos
                  </Text>
                </View>
              </View>
            </View>
            <TouchableOpacity
              style={[styles.activateCodeBtn, { backgroundColor: theme.colors.primary }]}
              onPress={() => setShowLicenseModal(true)}
              activeOpacity={0.85}
            >
              <Text style={styles.activateCodeBtnIcon}>🔑</Text>
              <Text style={styles.activateCodeBtnText}>
                Já tenho um código de acesso
              </Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* Estatísticas */}
      {stats && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            📊 Estatísticas
          </Text>
          <View style={[styles.card, { backgroundColor: theme.colors.card }]}>
            <View
              style={[
                styles.statRow,
                { borderBottomColor: theme.colors.divider },
              ]}
            >
              <Text style={[styles.statLabel, { color: theme.colors.text }]}>
                Contas:
              </Text>
              <Text style={styles.statValue}>{stats.accounts}</Text>
            </View>
            <View
              style={[
                styles.statRow,
                { borderBottomColor: theme.colors.divider },
              ]}
            >
              <Text style={[styles.statLabel, { color: theme.colors.text }]}>
                Categorias:
              </Text>
              <Text style={styles.statValue}>{stats.categories}</Text>
            </View>
            <View
              style={[
                styles.statRow,
                { borderBottomColor: theme.colors.divider },
              ]}
            >
              <Text style={[styles.statLabel, { color: theme.colors.text }]}>
                Transações:
              </Text>
              <Text style={styles.statValue}>{stats.transactions}</Text>
            </View>
            <View
              style={[
                styles.statRow,
                { borderBottomColor: theme.colors.divider },
              ]}
            >
              <Text style={[styles.statLabel, { color: theme.colors.text }]}>
                Metas:
              </Text>
              <Text style={styles.statValue}>{stats.goals}</Text>
            </View>
          </View>
        </View>
      )}

      {/* Aparência */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          🌙 Aparência
        </Text>
        <View style={[styles.card, { backgroundColor: theme.colors.card }]}>
          <View style={styles.notificationItem}>
            <View style={styles.notificationContent}>
              <Text
                style={[styles.notificationTitle, { color: theme.colors.text }]}
              >
                🌙 Modo Escuro
              </Text>
              <Text
                style={[
                  styles.notificationSubtitle,
                  { color: theme.colors.textSecondary },
                ]}
              >
                Ativar tema escuro para melhor visualização noturna
              </Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={async () => {
                await toggleTheme();
                ToastService.success(
                  isDark ? 'Modo claro ativado' : 'Modo escuro ativado',
                );
              }}
              trackColor={{ false: '#D0D0D0', true: '#81C784' }}
              thumbColor={isDark ? '#2E7D32' : '#BDBDBD'}
            />
          </View>
        </View>

        {/* Botão Re-agendar Notificações */}
        <TouchableOpacity
          style={[
            styles.button,
            { backgroundColor: theme.colors.card, marginTop: 12 },
          ]}
          onPress={handleRescheduleNotifications}
        >
          <Text style={styles.buttonIcon}>🔔</Text>
          <View style={styles.buttonContent}>
            <Text style={[styles.buttonTitle, { color: theme.colors.text }]}>
              Re-agendar Notificações
            </Text>
            <Text
              style={[
                styles.buttonSubtitle,
                { color: theme.colors.textSecondary },
              ]}
            >
              Agendar lembretes para registros existentes
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Segurança */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          🔒 Segurança
        </Text>
        <View style={[styles.card, { backgroundColor: theme.colors.card }]}>
          <View style={styles.notificationItem}>
            <View style={styles.notificationContent}>
              <Text
                style={[styles.notificationTitle, { color: theme.colors.text }]}
              >
                🔐 Bloqueio do App
              </Text>
              <Text
                style={[
                  styles.notificationSubtitle,
                  { color: theme.colors.textSecondary },
                ]}
              >
                Exigir PIN ou biometria ao abrir o app
              </Text>
            </View>
            <Switch
              value={authConfig?.isEnabled || false}
              onValueChange={handleToggleAuth}
              trackColor={{ false: '#D0D0D0', true: '#81C784' }}
              thumbColor={authConfig?.isEnabled ? '#2E7D32' : '#BDBDBD'}
            />
          </View>

          {authConfig?.isEnabled && authConfig?.hasBiometrics && (
            <View
              style={[
                styles.notificationItem,
                styles.notificationItemBorder,
                { borderTopColor: theme.colors.divider },
              ]}
            >
              <View style={styles.notificationContent}>
                <Text
                  style={[
                    styles.notificationTitle,
                    { color: theme.colors.text },
                  ]}
                >
                  {authConfig.biometryType === 'FaceID'
                    ? '👤 Face ID'
                    : '👆 Biometria'}
                </Text>
                <Text
                  style={[
                    styles.notificationSubtitle,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  Usar {AuthService.getBiometryLabel(authConfig.biometryType)}{' '}
                  para desbloquear
                </Text>
              </View>
              <Switch
                value={authConfig?.useBiometrics || false}
                onValueChange={handleToggleBiometrics}
                trackColor={{ false: '#D0D0D0', true: '#81C784' }}
                thumbColor={authConfig?.useBiometrics ? '#2E7D32' : '#BDBDBD'}
              />
            </View>
          )}
        </View>
      </View>

      {/* Backup e Restauração */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          💾 Backup
        </Text>

        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.colors.card }]}
          onPress={handleCreateBackup}
        >
          <Text style={styles.buttonIcon}>📦</Text>
          <View style={styles.buttonContent}>
            <Text style={[styles.buttonTitle, { color: theme.colors.text }]}>
              Criar Backup
            </Text>
            <Text
              style={[
                styles.buttonSubtitle,
                { color: theme.colors.textSecondary },
              ]}
            >
              Exportar todos os dados
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.button,
            styles.buttonDanger,
            { backgroundColor: theme.colors.card },
          ]}
          onPress={handleRestoreBackup}
        >
          <Text style={styles.buttonIcon}>📥</Text>
          <View style={styles.buttonContent}>
            <Text style={[styles.buttonTitle, { color: theme.colors.text }]}>
              Restaurar Backup
            </Text>
            <Text
              style={[
                styles.buttonSubtitle,
                { color: theme.colors.textSecondary },
              ]}
            >
              Importar dados da pasta Downloads
            </Text>
          </View>
        </TouchableOpacity>


        {showBackupList && (
          <View
            style={[
              styles.backupListContainer,
              { backgroundColor: theme.colors.card },
            ]}
          >
            <View
              style={[
                styles.backupListHeader,
                { borderBottomColor: theme.colors.border },
              ]}
            >
              <Text
                style={[styles.backupListTitle, { color: theme.colors.text }]}
              >
                📋 Backups Disponíveis
              </Text>
              <TouchableOpacity onPress={() => setShowBackupList(false)}>
                <Text
                  style={[
                    styles.backupListClose,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  ✖
                </Text>
              </TouchableOpacity>
            </View>

            {backupFiles.length > 0 ? (
              <FlatList
                data={backupFiles}
                keyExtractor={item => item}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.backupItem,
                      { backgroundColor: theme.colors.inputBackground },
                    ]}
                    onPress={() => handleSelectBackup(item)}
                  >
                    <Text style={styles.backupItemIcon}>📄</Text>
                    <Text
                      style={[
                        styles.backupItemName,
                        { color: theme.colors.text },
                      ]}
                      numberOfLines={2}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                )}
                scrollEnabled={false}
              />
            ) : (
              <View style={styles.emptyBackups}>
                <Text
                  style={[
                    styles.emptyBackupsText,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  Nenhum backup encontrado na pasta Downloads
                </Text>
              </View>
            )}
          </View>
        )}
      </View>

      {/* Notificações */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          🔔 Notificações
        </Text>
        <View style={[styles.card, { backgroundColor: theme.colors.card }]}>
          <View style={styles.notificationItem}>
            <View style={styles.notificationContent}>
              <Text
                style={[styles.notificationTitle, { color: theme.colors.text }]}
              >
                💳 Faturas de Cartão
              </Text>
              <Text
                style={[
                  styles.notificationSubtitle,
                  { color: theme.colors.textSecondary },
                ]}
              >
                Lembrete 3 dias antes e no dia do vencimento
              </Text>
            </View>
            <Switch
              value={notificationPrefs.billNotifications}
              onValueChange={async value => {
                try {
                  await PreferencesService.setBillNotifications(value);
                  setNotificationPrefs(prev => ({
                    ...prev,
                    billNotifications: value,
                  }));
                  ToastService.success(
                    value
                      ? 'Notificações de faturas ativadas'
                      : 'Notificações de faturas desativadas',
                  );
                } catch (error) {
                  ToastService.error('Erro ao salvar preferência');
                }
              }}
              trackColor={{ false: '#D0D0D0', true: '#81C784' }}
              thumbColor={
                notificationPrefs.billNotifications ? '#2E7D32' : '#BDBDBD'
              }
            />
          </View>

          <View
            style={[
              styles.notificationItem,
              styles.notificationItemBorder,
              { borderTopColor: theme.colors.divider },
            ]}
          >
            <View style={styles.notificationContent}>
              <Text
                style={[styles.notificationTitle, { color: theme.colors.text }]}
              >
                🔄 Recorrências
              </Text>
              <Text
                style={[
                  styles.notificationSubtitle,
                  { color: theme.colors.textSecondary },
                ]}
              >
                Lembrete de transações recorrentes do dia
              </Text>
            </View>
            <Switch
              value={notificationPrefs.recurringNotifications}
              onValueChange={async value => {
                try {
                  await PreferencesService.setRecurringNotifications(value);
                  setNotificationPrefs(prev => ({
                    ...prev,
                    recurringNotifications: value,
                  }));
                  ToastService.success(
                    value
                      ? 'Notificações de recorrências ativadas'
                      : 'Notificações de recorrências desativadas',
                  );
                } catch (error) {
                  ToastService.error('Erro ao salvar preferência');
                }
              }}
              trackColor={{ false: '#D0D0D0', true: '#81C784' }}
              thumbColor={
                notificationPrefs.recurringNotifications ? '#2E7D32' : '#BDBDBD'
              }
            />
          </View>

          <View
            style={[
              styles.notificationItem,
              styles.notificationItemBorder,
              { borderTopColor: theme.colors.divider },
            ]}
          >
            <View style={styles.notificationContent}>
              <Text
                style={[styles.notificationTitle, { color: theme.colors.text }]}
              >
                🎯 Metas
              </Text>
              <Text
                style={[
                  styles.notificationSubtitle,
                  { color: theme.colors.textSecondary },
                ]}
              >
                Alerta 7 dias antes do prazo expirar
              </Text>
            </View>
            <Switch
              value={notificationPrefs.goalNotifications}
              onValueChange={async value => {
                try {
                  await PreferencesService.setGoalNotifications(value);
                  setNotificationPrefs(prev => ({
                    ...prev,
                    goalNotifications: value,
                  }));
                  ToastService.success(
                    value
                      ? 'Notificações de metas ativadas'
                      : 'Notificações de metas desativadas',
                  );
                } catch (error) {
                  ToastService.error('Erro ao salvar preferência');
                }
              }}
              trackColor={{ false: '#D0D0D0', true: '#81C784' }}
              thumbColor={
                notificationPrefs.goalNotifications ? '#2E7D32' : '#BDBDBD'
              }
            />
          </View>
        </View>
      </View>

      {/* Ajuda Xiaomi/MIUI */}
      {Platform.OS === 'android' && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            📱 Ajuda Xiaomi/MIUI
          </Text>
          <TouchableOpacity
            style={[styles.button, { backgroundColor: theme.colors.card }]}
            onPress={handleXiaomiHelp}
          >
            <Text style={styles.buttonIcon}>⚙️</Text>
            <View style={styles.buttonContent}>
              <Text style={[styles.buttonTitle, { color: theme.colors.text }]}>
                Configurar Notificações
              </Text>
              <Text
                style={[
                  styles.buttonSubtitle,
                  { color: theme.colors.textSecondary },
                ]}
              >
                Passo a passo para Xiaomi/MIUI
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      )}

      {/* Sobre */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          ℹ️ Sobre
        </Text>
        <View style={[styles.card, { backgroundColor: theme.colors.card }]}>
          <Text style={[styles.aboutTitle, { color: theme.colors.text }]}>
            Ta no bolso
          </Text>
          <TouchableOpacity onPress={handleVersionTap} activeOpacity={0.7}>
            <Text
              style={[styles.aboutVersion, { color: theme.colors.textSecondary }]}
            >
              Versão 3.0 - Projeção Mensal
            </Text>
          </TouchableOpacity>
          {licenseStatus === 'lifetime' && (
            <View style={styles.licenseBadge}>
              <Text style={styles.licenseBadgeText}>ACESSO VITALICIO</Text>
            </View>
          )}
          <Text style={[styles.aboutDescription, { color: theme.colors.text }]}>
            Aplicativo de controle financeiro pessoal
          </Text>
        </View>
      </View>

      <PinSetupModal
        visible={showPinSetup}
        onClose={() => setShowPinSetup(false)}
        onSuccess={handlePinSetupSuccess}
      />

      {/* Modal de ativação de licença */}
      <Modal
        visible={showLicenseModal}
        transparent
        animationType="fade"
        onRequestClose={() => { setShowLicenseModal(false); setLicenseCode(''); }}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={[styles.editProfileCard, { backgroundColor: theme.colors.card }]}>
            <Text style={[styles.editProfileTitle, { color: theme.colors.text }]}>
              Ativar Licenca
            </Text>
            <Text style={[styles.editProfileLabel, { color: theme.colors.textSecondary }]}>
              Digite o codigo de acesso
            </Text>
            <TextInput
              style={[styles.editProfileInput, {
                color: theme.colors.text,
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.background,
                letterSpacing: 1,
              }]}
              value={licenseCode}
              onChangeText={text => setLicenseCode(text.toUpperCase())}
              autoCapitalize="characters"
              autoCorrect={false}
              placeholder="EX: TANOBOLSO-XXXXX"
              placeholderTextColor={theme.colors.textTertiary}
            />
            <View style={styles.editProfileButtons}>
              <TouchableOpacity
                style={[styles.editProfileBtn, styles.editProfileBtnCancel, { borderColor: theme.colors.border }]}
                onPress={() => { setShowLicenseModal(false); setLicenseCode(''); }}
              >
                <Text style={[styles.editProfileBtnText, { color: theme.colors.textSecondary }]}>
                  Cancelar
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.editProfileBtn, styles.editProfileBtnSave, {
                  backgroundColor: licenseCode.trim() ? theme.colors.primary : theme.colors.border,
                }]}
                onPress={handleActivateLicense}
                disabled={activatingLicense || !licenseCode.trim()}
              >
                {activatingLicense ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={[styles.editProfileBtnText, { color: '#fff' }]}>
                    Ativar
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={showEditProfile}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEditProfile(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={[styles.editProfileCard, { backgroundColor: theme.colors.card }]}>
            <Text style={[styles.editProfileTitle, { color: theme.colors.text }]}>
              Editar Perfil
            </Text>

            <Text style={[styles.editProfileLabel, { color: theme.colors.textSecondary }]}>
              Nome
            </Text>
            <TextInput
              style={[styles.editProfileInput, { color: theme.colors.text, borderColor: theme.colors.border, backgroundColor: theme.colors.background }]}
              value={editName}
              onChangeText={setEditName}
              autoCapitalize="words"
              placeholder="Seu nome"
              placeholderTextColor={theme.colors.textTertiary}
            />

            <Text style={[styles.editProfileLabel, { color: theme.colors.textSecondary }]}>
              E-mail
            </Text>
            <TextInput
              style={[styles.editProfileInput, { color: theme.colors.text, borderColor: theme.colors.border, backgroundColor: theme.colors.background }]}
              value={editEmail}
              onChangeText={setEditEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="Seu e-mail"
              placeholderTextColor={theme.colors.textTertiary}
            />

            <View style={styles.editProfileButtons}>
              <TouchableOpacity
                style={[styles.editProfileBtn, styles.editProfileBtnCancel, { borderColor: theme.colors.border }]}
                onPress={() => setShowEditProfile(false)}
              >
                <Text style={[styles.editProfileBtnText, { color: theme.colors.textSecondary }]}>
                  Cancelar
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.editProfileBtn, styles.editProfileBtnSave, { backgroundColor: theme.colors.primary }]}
                onPress={handleSaveProfile}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={[styles.editProfileBtnText, { color: '#fff' }]}>
                    Salvar
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollContent: {
    padding: 16,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#757575',
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  statLabel: {
    fontSize: 16,
    color: '#424242',
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#00897B',
  },
  userCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  userCardInfo: {
    flex: 1,
  },
  editProfileHint: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  editProfileCard: {
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  editProfileTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  editProfileLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  editProfileInput: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    marginBottom: 16,
  },
  editProfileButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  editProfileBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  editProfileBtnCancel: {
    borderWidth: 1.5,
  },
  editProfileBtnSave: {},
  editProfileBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonDanger: {
    borderWidth: 2,
    borderColor: '#FF9800',
  },
  buttonIcon: {
    fontSize: 32,
    marginRight: 16,
  },
  buttonContent: {
    flex: 1,
  },
  buttonTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 4,
  },
  buttonSubtitle: {
    fontSize: 13,
    color: '#757575',
  },
  backupListContainer: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  backupListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  backupListTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212121',
  },
  backupListClose: {
    fontSize: 18,
    color: '#757575',
  },
  backupItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
    marginBottom: 8,
  },
  backupItemIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  backupItemName: {
    flex: 1,
    fontSize: 13,
    color: '#424242',
  },
  emptyBackups: {
    padding: 20,
    alignItems: 'center',
  },
  emptyBackupsText: {
    fontSize: 14,
    color: '#757575',
    textAlign: 'center',
  },
  aboutTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 4,
  },
  aboutVersion: {
    fontSize: 14,
    color: '#757575',
    marginBottom: 8,
  },
  aboutDescription: {
    fontSize: 14,
    color: '#424242',
  },
  licenseBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFD700',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 8,
  },
  licenseBadgeText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#5D4037',
    letterSpacing: 0.5,
  },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  planEmoji: {
    fontSize: 28,
    marginRight: 14,
  },
  planInfo: {
    flex: 1,
  },
  planTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 3,
  },
  planSubtitle: {
    fontSize: 12,
    lineHeight: 17,
  },
  premiumPlanBadge: {
    backgroundColor: '#FFD700',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginLeft: 8,
  },
  premiumPlanBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#5D4037',
    letterSpacing: 0.5,
  },
  activateCodeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 10,
    gap: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  activateCodeBtnIcon: {
    fontSize: 18,
  },
  activateCodeBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  menuIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  menuContent: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  menuSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  menuArrow: {
    fontSize: 24,
    color: '#999',
  },
  notificationItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  notificationItemBorder: {
    borderTopWidth: 1,
    borderTopColor: '#F5F5F5',
  },
  notificationContent: {
    flex: 1,
    marginRight: 12,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 4,
  },
  notificationSubtitle: {
    fontSize: 13,
    color: '#757575',
  },
});
