import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { DatabaseService } from '../database';
import type { Category } from '../database/models/Category';
import { CategoryType } from '../constants/enums';
import { Colors, Spacing, BorderRadius, FontSizes, FontWeights } from '../constants/themes';
import BaseModal from './common/BaseModal';
import FormInput from './common/FormInput';
import FormButtons from './common/FormButtons';
import { CategoryDropdown } from './common';
import { ToastService } from '../services/ToastService';
import { useTheme } from '../hooks/useTheme';

interface CategoryModalProps {
  visible: boolean;
  category: Category | null;
  categories: Category[];
  onClose: () => void;
  onSave: () => void;
  onCategoryCreated?: (categoryId: string) => void;
}

const COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
  '#FFEAA7', '#DDA0DD', '#F8B500', '#52c41a',
  '#1890ff', '#722ed1', '#eb2f96', '#fa541c',
];

const ICONS = [
  '🍔', '🚗', '🏥', '📚', '🎮', '🏠',
  '👔', '💰', '💼', '📈', '✈️', '🎬',
  '☕', '🎯', '💳', '🔧', '📱', '🛒',
  '🎵', '🏋️', '🐶', '🌟', '💡', '📦',
];

export default function CategoryModal({ visible, category, categories, onClose, onSave, onCategoryCreated }: CategoryModalProps) {
  const { theme } = useTheme();
  const [name, setName] = useState('');
  const [type, setType] = useState(CategoryType.EXPENSE);
  const [color, setColor] = useState('#FF6B6B');
  const [icon, setIcon] = useState('📌');
  const [parentCategoryId, setParentCategoryId] = useState<string>('');
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (category) {
      setName(category.name);
      setType(category.type);
      setColor(category.color);
      setIcon(category.icon || '📌');
      setParentCategoryId(category.parentCategoryId || '');
    } else {
      resetForm();
    }
  }, [category, visible]);

  const resetForm = useCallback(() => {
    setName('');
    setType(CategoryType.EXPENSE);
    setColor('#FF6B6B');
    setIcon('📌');
    setParentCategoryId('');
  }, []);

  const validateForm = useCallback(() => {
    if (!name.trim()) {
      Alert.alert('Erro', 'Informe o nome da categoria');
      return false;
    }

    if (name.trim().length < 3) {
      Alert.alert('Erro', 'O nome deve ter pelo menos 3 caracteres');
      return false;
    }

    return true;
  }, [name]);

  const handleSave = useCallback(async () => {
    if (!validateForm()) return;

    try {
      setLoading(true);

      if (category) {
        // Editar categoria existente
        await DatabaseService.updateCategory(category.id, {
          name: name.trim(),
          color,
          icon,
          parentCategoryId: parentCategoryId || undefined,
        });

        ToastService.success('Categoria atualizada!');
      } else {
        // Criar nova categoria
        const user = await DatabaseService.getCurrentUser();
        if (!user) {
          ToastService.error('Usuário não encontrado');
          return;
        }

        const newCategory = await DatabaseService.createCategory({
          userId: user.id,
          name: name.trim(),
          type,
          color,
          icon,
          parentCategoryId: parentCategoryId || undefined,
        });

        ToastService.success('Categoria criada!');
        
        // Notificar o pai sobre a nova categoria criada
        if (onCategoryCreated && newCategory) {
          onCategoryCreated(newCategory.id);
        }
      }

      onSave();
      onClose();
      resetForm();
    } catch (error) {
      console.error('❌ Erro ao salvar categoria:', error);
      const errorMessage = error instanceof Error ? error.message : 'Não foi possível salvar a categoria';
      ToastService.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [category, name, type, color, icon, parentCategoryId, validateForm, onSave, onClose, resetForm]);

  const handleDelete = useCallback(async () => {
    if (!category) return;

    // Impedir exclusão de categorias padrão
    if (category.isDefault) {
      Alert.alert('Atenção', 'Não é possível excluir categorias padrão');
      return;
    }

    Alert.alert(
      'Confirmar exclusão',
      `Deseja realmente excluir a categoria "${category.name}"?\n\nAs transações existentes não serão afetadas.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              await DatabaseService.deleteCategory(category.id);
              ToastService.success('Categoria excluída!');
              onSave();
              onClose();
            } catch (error) {
              console.error('❌ Erro ao excluir categoria:', error);
              ToastService.error('Não foi possível excluir a categoria');
            }
          },
        },
      ]
    );
  }, [category, onSave, onClose]);

  const handleCancel = useCallback(() => {
    onClose();
    resetForm();
  }, [onClose, resetForm]);

  const getAvailableParentCategories = useCallback(() => {
    return categories.filter(cat => {
      // Não pode ser subcategoria (apenas categorias principais)
      if (cat.parentCategoryId) return false;
      
      // Não pode selecionar a própria categoria como pai
      if (category && cat.id === category.id) return false;
      
      // Deve ser do mesmo tipo
      if (cat.type !== type) return false;
      
      return true;
    });
  }, [categories, category, type]);

  return (
    <BaseModal
      visible={visible}
      title={category ? 'Editar Categoria' : 'Nova Categoria'}
      onClose={onClose}
    >
      <FormInput
        label="Nome da Categoria *"
        placeholder="Ex: Alimentação, Transporte, Salário..."
        value={name}
        onChangeText={setName}
        maxLength={50}
      />

      {getAvailableParentCategories().length > 0 && (
        <CategoryDropdown
          label="Categoria Pai (opcional)"
          categories={getAvailableParentCategories()}
          selectedCategoryId={parentCategoryId}
          onSelect={setParentCategoryId}
          allowEmpty={true}
          emptyLabel="Categoria principal"
        />
      )}

      {!category && (
        <>
          <Text style={styles.label}>Tipo *</Text>
          <View style={styles.typeGrid}>
            <TouchableOpacity
              style={[
                styles.typeChip,
                type === CategoryType.INCOME && styles.typeChipIncome,
              ]}
              onPress={() => setType(CategoryType.INCOME)}
            >
              <Text
                style={[
                  styles.typeChipText,
                  type === CategoryType.INCOME && styles.typeChipTextActive,
                ]}
              >
                ↑ Receita
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.typeChip,
                type === CategoryType.EXPENSE && styles.typeChipExpense,
              ]}
              onPress={() => setType(CategoryType.EXPENSE)}
            >
              <Text
                style={[
                  styles.typeChipText,
                  type === CategoryType.EXPENSE && styles.typeChipTextActive,
                ]}
              >
                ↓ Despesa
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      <Text style={styles.label}>Ícone</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scrollView}
      >
        <View style={styles.iconContainer}>
          {ICONS.map(iconOption => (
            <TouchableOpacity
              key={iconOption}
              style={[
                styles.iconCircle,
                icon === iconOption && styles.iconCircleActive,
              ]}
              onPress={() => setIcon(iconOption)}
            >
              <Text style={styles.iconEmoji}>{iconOption}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <Text style={styles.label}>Cor</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scrollView}
      >
        <View style={styles.colorContainer}>
          {COLORS.map(colorOption => (
            <TouchableOpacity
              key={colorOption}
              style={[
                styles.colorCircle,
                { backgroundColor: colorOption },
                color === colorOption && styles.colorCircleActive,
              ]}
              onPress={() => setColor(colorOption)}
            />
          ))}
        </View>
      </ScrollView>

      <View style={styles.preview}>
        <Text style={styles.previewLabel}>Preview:</Text>
        <View style={styles.previewCard}>
          <View style={[styles.previewIcon, { backgroundColor: color }]}>
            <Text style={styles.previewEmoji}>{icon}</Text>
          </View>
          <View style={styles.previewInfo}>
            <Text style={styles.previewName}>{name || 'Nome da categoria'}</Text>
            <Text style={[
              styles.previewType,
              { color: type === CategoryType.INCOME ? '#4CAF50' : '#F44336' }
            ]}>
              {type === CategoryType.INCOME ? '↑ Receita' : '↓ Despesa'}
            </Text>
          </View>
        </View>
      </View>

      <FormButtons
        onCancel={handleCancel}
        onSave={handleSave}
        onDelete={category && !category.isDefault ? handleDelete : undefined}
        saveLabel="Salvar"
        deleteLabel="Excluir"
        loading={loading}
      />
    </BaseModal>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    color: Colors.darkGray,
    marginBottom: Spacing.sm,
    marginTop: Spacing.lg,
  },
  typeGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  typeChip: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.xl,
    borderWidth: 2,
    borderColor: Colors.veryLightGray,
    backgroundColor: Colors.background,
    alignItems: 'center',
  },
  typeChipIncome: {
    borderColor: '#4CAF50',
    backgroundColor: '#E8F5E9',
  },
  typeChipExpense: {
    borderColor: '#F44336',
    backgroundColor: '#FFEBEE',
  },
  typeChipText: {
    fontSize: FontSizes.sm,
    color: Colors.gray,
    fontWeight: FontWeights.semibold,
  },
  typeChipTextActive: {
    color: Colors.black,
  },
  scrollView: {
    maxHeight: 80,
  },
  iconContainer: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  iconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: Colors.veryLightGray,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconCircleActive: {
    borderColor: Colors.accent,
    backgroundColor: '#E3F2FD',
  },
  iconEmoji: {
    fontSize: 24,
  },
  colorContainer: {
    flexDirection: 'row',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  colorCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  colorCircleActive: {
    borderColor: Colors.black,
  },
  preview: {
    marginTop: Spacing.xl,
    padding: Spacing.lg,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
  },
  previewLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
    color: Colors.gray,
    marginBottom: Spacing.md,
  },
  previewCard: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  previewEmoji: {
    fontSize: 24,
  },
  previewInfo: {
    flex: 1,
  },
  previewName: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
    color: Colors.black,
    marginBottom: 2,
  },
  previewType: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
});
