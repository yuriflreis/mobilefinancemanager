import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { DatabaseService } from '../database';
import PreferencesService from '../services/PreferencesService';
import { ToastService } from '../services/ToastService';
import type { Category } from '../database/models/Category';
import MoneyInput from './common/MoneyInput';
import FormButtons from './common/FormButtons';

interface Props {
  visible: boolean;
  onClose: () => void;
  userId: string;
  onSave: () => void;
}

export default function ProjectionConfigModal({
  visible,
  onClose,
  userId,
  onSave,
}: Props) {
  const { theme, isDark } = useTheme();
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [limits, setLimits] = useState<{
    [key: string]: { amount: string; alert: string };
  }>({});

  // Cor de fundo sólida para o modal
  const modalBg = isDark ? '#121212' : '#FFFFFF';

  useEffect(() => {
    if (visible) {
      loadData();
    }
  }, [visible, userId]);

  const loadData = async () => {
    try {
      setLoading(true);

      // Buscar categorias de despesa
      const expenseCategories = await DatabaseService.getUserCategories(
        userId,
        2,
      ); // 2 = EXPENSE

      // Filtrar apenas categorias principais (sem pai)
      const mainCategories = expenseCategories.filter(
        cat => !cat.parentCategoryId,
      );

      setCategories(mainCategories);

      // Carregar limites salvos
      const savedLimits = await PreferencesService.getSpendingLimits();
      const formattedLimits: {
        [key: string]: { amount: string; alert: string };
      } = {};

      mainCategories.forEach(cat => {
        const saved = savedLimits[cat.id];
        formattedLimits[cat.id] = {
          amount: saved?.amount?.toString() || '',
          alert: saved?.alertThreshold?.toString() || '',
        };
      });

      setLimits(formattedLimits);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      Alert.alert('Erro', 'Falha ao carregar categorias');
    } finally {
      setLoading(false);
    }
  };

  const handleAmountChange = (categoryId: string, value: string) => {
    setLimits(prev => ({
      ...prev,
      [categoryId]: {
        ...prev[categoryId],
        amount: value,
      },
    }));
  };

  const handleAlertChange = (categoryId: string, value: string) => {
    setLimits(prev => ({
      ...prev,
      [categoryId]: {
        ...prev[categoryId],
        alert: value,
      },
    }));
  };

  const handleSave = async () => {
    try {
      setLoading(true);

      // Salvar cada limite configurado
      for (const categoryId in limits) {
        const limit = limits[categoryId];
        const amount = parseFloat(limit.amount || '0');
        const alert = parseFloat(limit.alert || '0');

        if (amount > 0) {
          await PreferencesService.setSpendingLimit(
            categoryId,
            amount,
            alert > 0 ? alert : undefined,
          );
        } else {
          // Remover limite se valor for 0
          await PreferencesService.removeSpendingLimit(categoryId);
        }
      }

      ToastService.success('Limites salvos com sucesso!');
      onSave(); // Recalcular projeção
      onClose();
    } catch (error) {
      console.error('Erro ao salvar limites:', error);
      Alert.alert('Erro', 'Falha ao salvar limites');
    } finally {
      setLoading(false);
    }
  };

  const handleClearAll = () => {
    Alert.alert(
      'Limpar Todos os Limites',
      'Deseja realmente remover todos os limites configurados?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpar',
          style: 'destructive',
          onPress: async () => {
            try {
              await PreferencesService.clearAllSpendingLimits();

              // Limpar estado local
              const clearedLimits: {
                [key: string]: { amount: string; alert: string };
              } = {};
              categories.forEach(cat => {
                clearedLimits[cat.id] = { amount: '', alert: '' };
              });
              setLimits(clearedLimits);

              ToastService.success('Limites removidos!');
              onSave(); // Recalcular projeção
            } catch (error) {
              console.error('Erro ao limpar limites:', error);
              Alert.alert('Erro', 'Falha ao limpar limites');
            }
          },
        },
      ],
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.modalContainer, { backgroundColor: modalBg }]}>
          {/* Cabeçalho */}
          <View
            style={[styles.header, { borderBottomColor: theme.colors.border }]}
          >
            <Text style={[styles.title, { color: theme.colors.text }]}>
              💸 Limites Estimados
            </Text>
            <Text
              style={[styles.subtitle, { color: theme.colors.textSecondary }]}
            >
              Configure quanto você estima gastar mensalmente
            </Text>
          </View>

          {/* Lista de Categorias */}
          <ScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
          >
            {loading ? (
              <View style={styles.loadingContainer}>
                <Text
                  style={[
                    styles.loadingText,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  Carregando...
                </Text>
              </View>
            ) : categories.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text
                  style={[
                    styles.emptyText,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  📂 Nenhuma categoria de despesa encontrada
                </Text>
              </View>
            ) : (
              <View style={styles.categoriesList}>
                {categories.map(category => (
                  <View
                    key={category.id}
                    style={[
                      styles.categoryCard,
                      {
                        backgroundColor: theme.colors.card,
                        borderColor: theme.colors.border,
                      },
                    ]}
                  >
                    {/* Nome da Categoria */}
                    <View style={styles.categoryHeader}>
                      <Text style={styles.categoryIcon}>{category.icon}</Text>
                      <Text
                        style={[
                          styles.categoryName,
                          { color: theme.colors.text },
                        ]}
                      >
                        {category.name}
                      </Text>
                    </View>

                    {/* Inputs */}
                    <View style={styles.inputsContainer}>
                      <View style={styles.inputWrapper}>
                        <Text
                          style={[
                            styles.inputLabel,
                            { color: theme.colors.textSecondary },
                          ]}
                        >
                          Limite Mensal
                        </Text>
                        <MoneyInput
                          value={limits[category.id]?.amount || ''}
                          onChangeValue={value =>
                            handleAmountChange(category.id, value)
                          }
                          placeholder="R$ 0,00"
                        />
                      </View>

                      <View style={styles.inputWrapper}>
                        <Text
                          style={[
                            styles.inputLabel,
                            { color: theme.colors.textSecondary },
                          ]}
                        >
                          Alerta (opcional)
                        </Text>
                        <MoneyInput
                          value={limits[category.id]?.alert || ''}
                          onChangeValue={value =>
                            handleAlertChange(category.id, value)
                          }
                          placeholder="R$ 0,00"
                        />
                        <Text
                          style={[
                            styles.inputHint,
                            { color: theme.colors.textTertiary },
                          ]}
                        >
                          Aviso se ultrapassar
                        </Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* Botão Limpar Todos */}
            {categories.length > 0 && (
              <TouchableOpacity
                style={[
                  styles.clearButton,
                  { borderColor: theme.colors.border },
                ]}
                onPress={handleClearAll}
              >
                <Text style={[styles.clearButtonText, { color: '#F44336' }]}>
                  🗑️ Limpar Todos os Limites
                </Text>
              </TouchableOpacity>
            )}
          </ScrollView>

          {/* Rodapé com Botões */}
          <View
            style={[styles.footer, { borderTopColor: theme.colors.border }]}
          >
            <FormButtons
              onCancel={onClose}
              onSave={handleSave}
              saveLabel="Salvar"
              cancelLabel="Cancelar"
              loading={loading}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    maxHeight: '90%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  header: {
    padding: 20,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
  },
  scrollView: {
    maxHeight: 500,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  categoriesList: {
    padding: 16,
    gap: 12,
  },
  categoryCard: {
    borderRadius: 12,
    borderWidth: 2,
    padding: 16,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryIcon: {
    fontSize: 24,
    marginRight: 8,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
  },
  inputsContainer: {
    gap: 12,
  },
  inputWrapper: {
    gap: 4,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  inputHint: {
    fontSize: 11,
    marginTop: 2,
  },
  clearButton: {
    marginHorizontal: 16,
    marginVertical: 12,
    padding: 16,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
  },
  clearButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
  },
});
