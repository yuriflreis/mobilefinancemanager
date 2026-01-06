// src/components/InstallmentDetailsModal.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  FlatList,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { DatabaseService } from '../database';
import type { Transaction } from '../database/models/Transaction';
import { ToastService } from '../services/ToastService';
import {
  Colors,
  Spacing,
  BorderRadius,
  FontSizes,
  FontWeights,
} from '../constants/themes';

interface InstallmentDetailsModalProps {
  visible: boolean;
  onClose: () => void;
  transaction: Transaction | null;
  onUpdate: () => void; // Callback para atualizar a lista
}

export default function InstallmentDetailsModal({
  visible,
  onClose,
  transaction,
  onUpdate,
}: InstallmentDetailsModalProps) {
  const [loading, setLoading] = useState(false);
  const [installments, setInstallments] = useState<Transaction[]>([]);
  const [progress, setProgress] = useState({
    total: 0,
    paid: 0,
    percentage: 0,
    remaining: 0,
  });

  useEffect(() => {
    if (visible && transaction) {
      loadInstallments();
    }
  }, [visible, transaction]);

  const loadInstallments = async () => {
    if (!transaction || !transaction.creditCardId) return;

    try {
      setLoading(true);

      // Extrair descrição base (sem o número da parcela)
      const baseDescription = transaction.description
        .replace(/\s*\(\d+\/\d+\)\s*$/, '')
        .trim();

      // Buscar todas as parcelas
      const group = await DatabaseService.getInstallmentGroup(
        baseDescription,
        transaction.creditCardId,
      );

      // Calcular progresso
      const progressData = await DatabaseService.getInstallmentProgress(
        baseDescription,
        transaction.creditCardId,
      );

      setInstallments(group);
      setProgress(progressData);
    } catch (error) {
      console.error('❌ Erro ao carregar parcelas:', error);
      ToastService.error('Não foi possível carregar as parcelas');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelFutureInstallments = () => {
    if (!transaction || !transaction.creditCardId) return;

    Alert.alert(
      'Cancelar Parcelas Futuras',
      `Deseja cancelar todas as parcelas futuras desta compra?\n\nSerão canceladas ${progress.remaining} parcelas.`,
      [
        { text: 'Não', style: 'cancel' },
        {
          text: 'Sim, cancelar',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);

              const baseDescription = transaction.description
                .replace(/\s*\(\d+\/\d+\)\s*$/, '')
                .trim();

              // NOVO: Passar true para permitir cancelar primeira parcela se fatura estiver aberta
              const canceled = await DatabaseService.cancelFutureInstallments(
                baseDescription,
                transaction.creditCardId!,
                undefined,
                true, // allowFirstIfOpen
              );

              if (canceled > 0) {
                ToastService.success(`${canceled} parcelas canceladas!`);
                onUpdate();
                onClose();
              } else {
                ToastService.info('Nenhuma parcela futura para cancelar');
              }
            } catch (error) {
              console.error('❌ Erro ao cancelar parcelas:', error);
              ToastService.error('Não foi possível cancelar as parcelas');
            } finally {
              setLoading(false);
            }
          },
        },
      ],
    );
  };

  const renderInstallment = ({ item }: { item: Transaction }) => {
    const now = Date.now();
    const isPaid = item.transactionDate <= now;
    const isFuture = item.transactionDate > now;

    return (
      <View
        style={[
          styles.installmentItem,
          isPaid && styles.installmentPaid,
          isFuture && styles.installmentFuture,
        ]}
      >
        <View style={styles.installmentLeft}>
          <View
            style={[
              styles.installmentBadge,
              isPaid && styles.badgePaid,
              isFuture && styles.badgeFuture,
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                isPaid && styles.badgeTextPaid,
                isFuture && styles.badgeTextFuture,
              ]}
            >
              {item.installmentNumber}/{item.totalInstallments}
            </Text>
          </View>
          <View style={styles.installmentInfo}>
            <Text style={styles.installmentDate}>{item.formattedDate}</Text>
            <Text style={styles.installmentStatus}>
              {isPaid ? '✅ Paga' : isFuture ? '⏳ Futura' : '📅 Pendente'}
            </Text>
          </View>
        </View>
        <Text style={[styles.installmentAmount, isPaid && styles.amountPaid]}>
          {item.formattedAmount}
        </Text>
      </View>
    );
  };

  if (!transaction) return null;

  const baseDescription = transaction.description
    .replace(/\s*\(\d+\/\d+\)\s*$/, '')
    .trim();
  const totalAmount = installments.reduce((sum, inst) => sum + inst.amount, 0);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTop}>
              <Text style={styles.title}>Detalhes da Compra Parcelada</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={onClose}
                activeOpacity={0.7}
              >
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.description}>{baseDescription}</Text>
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#9C27B0" />
              <Text style={styles.loadingText}>Carregando...</Text>
            </View>
          ) : (
            <>
              {/* Progress Card */}
              <View style={styles.progressCard}>
                <View style={styles.progressHeader}>
                  <Text style={styles.progressTitle}>
                    Progresso das Parcelas
                  </Text>
                  <Text style={styles.progressBadge}>
                    {progress.paid}/{progress.total}
                  </Text>
                </View>

                {/* Progress Bar */}
                <View style={styles.progressBarContainer}>
                  <View
                    style={[
                      styles.progressBarFill,
                      { width: `${progress.percentage}%` },
                    ]}
                  />
                </View>

                <View style={styles.progressStats}>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Total</Text>
                    <Text style={styles.statValue}>
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(totalAmount)}
                    </Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Pagas</Text>
                    <Text style={[styles.statValue, styles.statPaid]}>
                      {progress.paid}
                    </Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Restantes</Text>
                    <Text style={[styles.statValue, styles.statPending]}>
                      {progress.remaining}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Installments List */}
              <Text style={styles.sectionTitle}>
                Parcelas ({installments.length})
              </Text>
              <FlatList
                data={installments}
                keyExtractor={item => item.id}
                renderItem={renderInstallment}
                style={styles.list}
                contentContainerStyle={styles.listContent}
              />

              {/* Actions */}
              {progress.remaining > 0 && (
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={handleCancelFutureInstallments}
                  disabled={loading}
                  activeOpacity={0.7}
                >
                  <Text style={styles.cancelButtonText}>
                    🗑️ Cancelar Parcelas Futuras ({progress.remaining})
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.closeFooterButton}
                onPress={onClose}
                activeOpacity={0.7}
              >
                <Text style={styles.closeFooterButtonText}>Fechar</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
    paddingTop: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  header: {
    marginBottom: Spacing.lg,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  title: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
    color: Colors.darkGray,
    flex: 1,
  },
  description: {
    fontSize: FontSizes.md,
    color: Colors.gray,
    marginTop: Spacing.xs,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.veryLightGray,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 20,
    color: Colors.gray,
    fontWeight: FontWeights.bold,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
  },
  loadingText: {
    marginTop: Spacing.md,
    fontSize: FontSizes.md,
    color: Colors.gray,
  },
  progressCard: {
    backgroundColor: '#F3E5F5',
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  progressTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
    color: '#7B1FA2',
  },
  progressBadge: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
    color: '#9C27B0',
  },
  progressBarContainer: {
    height: 12,
    backgroundColor: '#E1BEE7',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: Spacing.md,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#9C27B0',
    borderRadius: 6,
  },
  progressStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: '#CE93D8',
    marginHorizontal: Spacing.sm,
  },
  statLabel: {
    fontSize: FontSizes.xs,
    color: '#6A1B9A',
    marginBottom: 4,
  },
  statValue: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
    color: '#4A148C',
  },
  statPaid: {
    color: '#4CAF50',
  },
  statPending: {
    color: '#FF9800',
  },
  sectionTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
    color: Colors.darkGray,
    marginBottom: Spacing.md,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: Spacing.md,
  },
  installmentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.background,
    marginBottom: Spacing.sm,
    borderWidth: 2,
    borderColor: Colors.veryLightGray,
  },
  installmentPaid: {
    backgroundColor: '#E8F5E9',
    borderColor: '#4CAF50',
  },
  installmentFuture: {
    backgroundColor: '#FFF3E0',
    borderColor: '#FF9800',
  },
  installmentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  installmentBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.lightGray,
    marginRight: Spacing.md,
    minWidth: 60,
    alignItems: 'center',
  },
  badgePaid: {
    backgroundColor: '#4CAF50',
  },
  badgeFuture: {
    backgroundColor: '#FF9800',
  },
  badgeText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold,
    color: Colors.darkGray,
  },
  badgeTextPaid: {
    color: '#FFF',
  },
  badgeTextFuture: {
    color: '#FFF',
  },
  installmentInfo: {
    flex: 1,
  },
  installmentDate: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    color: Colors.darkGray,
    marginBottom: 2,
  },
  installmentStatus: {
    fontSize: FontSizes.xs,
    color: Colors.gray,
  },
  installmentAmount: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
    color: Colors.darkGray,
  },
  amountPaid: {
    color: '#4CAF50',
  },
  cancelButton: {
    backgroundColor: '#F44336',
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  cancelButtonText: {
    color: '#FFF',
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
  },
  closeFooterButton: {
    backgroundColor: '#9C27B0',
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  closeFooterButtonText: {
    color: '#FFF',
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
  },
});
