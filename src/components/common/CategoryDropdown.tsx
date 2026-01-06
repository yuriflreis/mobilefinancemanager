import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  FlatList,
} from 'react-native';
import { Spacing, BorderRadius, FontSizes, FontWeights } from '../../constants/themes';
import { useTheme } from '../../hooks/useTheme';
import type { Category } from '../../database/models/Category';

interface CategoryDropdownProps {
  label: string;
  categories: Category[];
  selectedCategoryId?: string;
  onSelect: (categoryId: string) => void;
  allowEmpty?: boolean;
  emptyLabel?: string;
  onAddCategory?: () => void;
}

function CategoryDropdownComponent({
  label,
  categories,
  selectedCategoryId,
  onSelect,
  allowEmpty = true,
  emptyLabel = 'Sem categoria',
  onAddCategory,
}: CategoryDropdownProps) {
  const { theme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  const selectedCategory = categories.find(cat => cat.id === selectedCategoryId);

  const hierarchicalCategories = useMemo(() => {
    const mainCategories = categories.filter(c => !c.parentCategoryId);
    const result: Array<{ category: Category; isSubcategory: boolean }> = [];

    mainCategories.forEach(main => {
      result.push({ category: main, isSubcategory: false });
      
      const subcategories = categories.filter(
        c => c.parentCategoryId === main.id
      );
      
      subcategories.forEach(sub => {
        result.push({ category: sub, isSubcategory: true });
      });
    });

    return result;
  }, [categories]);

  const handleSelect = (categoryId?: string) => {
    onSelect(categoryId || '');
    setIsOpen(false);
  };

  const renderCategory = ({ item }: { item: { category: Category; isSubcategory: boolean } }) => {
    const { category, isSubcategory } = item;
    const isSelected = category.id === selectedCategoryId;

    return (
      <TouchableOpacity
        style={[
          styles.categoryItem,
          { 
            backgroundColor: theme.colors.background,
            borderBottomColor: theme.colors.border,
            paddingLeft: isSubcategory ? Spacing.xl + Spacing.lg : Spacing.lg,
          },
          isSelected && { backgroundColor: theme.colors.card },
        ]}
        onPress={() => handleSelect(category.id)}
        activeOpacity={0.7}
      >
        <View
          style={[styles.colorIndicator, { backgroundColor: category.color }]}
        />
        <View style={styles.categoryInfo}>
          <Text style={[styles.categoryName, { color: theme.colors.text }]}>
            {isSubcategory && '  '}{category.icon} {category.name}
          </Text>
        </View>
        {isSelected && (
          <Text style={styles.checkmark}>✓</Text>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: theme.colors.text }]}>{label}</Text>
      
      <TouchableOpacity
        style={[
          styles.selector,
          { 
            backgroundColor: theme.colors.card,
            borderColor: theme.colors.border,
          }
        ]}
        onPress={() => setIsOpen(true)}
        activeOpacity={0.7}
      >
        {selectedCategory ? (
          <>
            <View
              style={[
                styles.selectedColorIndicator,
                { backgroundColor: selectedCategory.color },
              ]}
            />
            <View style={styles.selectedInfo}>
              <Text style={[styles.selectedName, { color: theme.colors.text }]}>
                {selectedCategory.icon} {selectedCategory.name}
              </Text>
            </View>
            <Text style={[styles.arrow, { color: theme.colors.textSecondary }]}>▼</Text>
          </>
        ) : (
          <>
            <Text style={[styles.placeholder, { color: theme.colors.textSecondary }]}>
              {emptyLabel}
            </Text>
            <Text style={[styles.arrow, { color: theme.colors.textSecondary }]}>▼</Text>
          </>
        )}
      </TouchableOpacity>

      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsOpen(false)}
        >
          <View style={[styles.modalContent, { backgroundColor: theme.colors.card }]}>
            <View style={[styles.modalHeader, { borderBottomColor: theme.colors.border }]}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                Selecionar Categoria
              </Text>
              <View style={styles.headerButtons}>
                {onAddCategory && (
                  <TouchableOpacity 
                    onPress={() => {
                      setIsOpen(false);
                      onAddCategory();
                    }}
                    style={styles.addButton}
                  >
                    <Text style={styles.addButtonText}>+</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => setIsOpen(false)}>
                  <Text style={[styles.closeButton, { color: theme.colors.textSecondary }]}>✕</Text>
                </TouchableOpacity>
              </View>
            </View>
            
            <FlatList
              data={hierarchicalCategories}
              keyExtractor={item => item.category.id}
              renderItem={renderCategory}
              style={styles.categoryList}
              ListHeaderComponent={
                allowEmpty ? (
                  <TouchableOpacity
                    style={[
                      styles.categoryItem,
                      { 
                        backgroundColor: theme.colors.background,
                        borderBottomColor: theme.colors.border,
                      },
                      !selectedCategoryId && { backgroundColor: theme.colors.card },
                    ]}
                    onPress={() => handleSelect(undefined)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.categoryInfo}>
                      <Text style={[styles.categoryName, { color: theme.colors.textSecondary }]}>
                        {emptyLabel}
                      </Text>
                    </View>
                    {!selectedCategoryId && (
                      <Text style={styles.checkmark}>✓</Text>
                    )}
                  </TouchableOpacity>
                ) : null
              }
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

export default React.memo(CategoryDropdownComponent, (prevProps, nextProps) => {
  return (
    prevProps.selectedCategoryId === nextProps.selectedCategoryId &&
    prevProps.categories.length === nextProps.categories.length &&
    prevProps.label === nextProps.label &&
    prevProps.allowEmpty === nextProps.allowEmpty
  );
});

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
  },
  label: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    marginBottom: Spacing.sm,
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    minHeight: 56,
  },
  selectedColorIndicator: {
    width: 4,
    height: 36,
    borderRadius: 2,
    marginRight: Spacing.md,
  },
  selectedInfo: {
    flex: 1,
  },
  selectedName: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
  },
  arrow: {
    fontSize: FontSizes.md,
    marginLeft: Spacing.sm,
  },
  placeholder: {
    fontSize: FontSizes.md,
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  modalContent: {
    width: '100%',
    maxHeight: '70%',
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
    borderBottomWidth: 1,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  addButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: {
    fontSize: 24,
    color: '#FFFFFF',
    fontWeight: FontWeights.bold,
    lineHeight: 28,
  },
  modalTitle: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
  },
  closeButton: {
    fontSize: 24,
    fontWeight: FontWeights.medium,
  },
  categoryList: {
    maxHeight: 400,
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
  },
  colorIndicator: {
    width: 4,
    height: 36,
    borderRadius: 2,
    marginRight: Spacing.md,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
  },
  checkmark: {
    fontSize: 20,
    color: '#4CAF50',
    fontWeight: FontWeights.bold,
  },
});
