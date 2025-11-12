import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { DatabaseService } from '../database';
import { ToastService } from '../services/ToastService';
import type { Category } from '../database/models/Category';
import type { User } from '../database/models/User';
import { CategoryType } from '../constants/enums';
import CategoryModal from '../components/CategoryModal';
import { useTheme } from '../hooks/useTheme';

export default function CategoriesScreen({ navigation }: any) {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);

  useEffect(() => {
    loadData();

    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });

    return unsubscribe;
  }, [navigation]);

  const loadData = async () => {
    try {
      setLoading(true);

      // Verificar se existe usuário, se não criar um padrão
      let currentUser = await DatabaseService.getCurrentUser();
      
      if (!currentUser) {
        currentUser = await DatabaseService.createUser({
          email: 'usuario@exemplo.com',
          name: 'Usuário Padrão',
          currency: 'BRL',
        });
        console.log('✅ Usuário criado:', currentUser.name);
      }

      setUser(currentUser);

      const userCategories = await DatabaseService.getUserCategories(currentUser.id);
      setCategories(userCategories);

      console.log(`📂 ${userCategories.length} categorias carregadas`);
    } catch (error) {
      console.error('❌ Erro ao carregar categorias:', error);
      Alert.alert('Erro', 'Não foi possível carregar as categorias');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDefaultCategories = async () => {
    if (!user) return;

    try {
      setLoading(true);
      await DatabaseService.createDefaultCategories(user.id);
      await loadData();
      ToastService.success('Categorias padrão criadas!');
    } catch (error) {
      console.error('❌ Erro ao criar categorias:', error);
      Alert.alert('Erro', 'Não foi possível criar as categorias');
    } finally {
      setLoading(false);
    }
  };

  const getFilteredCategories = () => {
    if (filter === 'all') return categories;
    if (filter === 'income') {
      return categories.filter(c => c.type === CategoryType.INCOME);
    }
    return categories.filter(c => c.type === CategoryType.EXPENSE);
  };

  const getCategoryCounts = () => {
    const income = categories.filter(c => c.type === CategoryType.INCOME).length;
    const expense = categories.filter(c => c.type === CategoryType.EXPENSE).length;
    return { income, expense };
  };

  const handleOpenModal = (category: Category | null = null) => {
    setSelectedCategory(category);
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    setSelectedCategory(null);
  };

  const handleSaveCategory = () => {
    loadData();
  };

  const renderCategory = ({ item }: { item: Category }) => (
    <TouchableOpacity
      style={[styles.categoryCard, { backgroundColor: theme.colors.card }]}
      onPress={() => handleOpenModal(item)}
      activeOpacity={0.7}
    >
      <View style={[styles.iconCircle, { backgroundColor: item.color }]}>
        <Text style={styles.iconEmoji}>{item.icon || '📌'}</Text>
      </View>
      <View style={styles.categoryInfo}>
        <Text style={[styles.categoryName, { color: theme.colors.text }]}>{item.name}</Text>
        <View style={styles.categoryMeta}>
          <Text style={[styles.categoryType, { color: item.isIncome ? '#4CAF50' : '#F44336' }]}>
            {item.isIncome ? '↑ Receita' : '↓ Despesa'}
          </Text>
          {item.isDefault && (
            <Text style={styles.defaultBadge}>Padrão</Text>
          )}
        </View>
      </View>
      <Text style={styles.editIcon}>✏️</Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>Carregando...</Text>
      </View>
    );
  }

  const counts = getCategoryCounts();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header com estatísticas */}
      {categories.length > 0 && (
        <View style={[styles.statsHeader, { backgroundColor: theme.colors.card, borderBottomColor: theme.colors.border }]}>
          <View style={[styles.statCard, { backgroundColor: theme.colors.inputBackground }]}>
            <Text style={[styles.statNumber, { color: theme.colors.text }]}>{categories.length}</Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Total</Text>
          </View>
          <View style={[styles.statCard, styles.statCardIncome]}>
            <Text style={styles.statNumber}>{counts.income}</Text>
            <Text style={styles.statLabel}>Receitas</Text>
          </View>
          <View style={[styles.statCard, styles.statCardExpense]}>
            <Text style={styles.statNumber}>{counts.expense}</Text>
            <Text style={styles.statLabel}>Despesas</Text>
          </View>
        </View>
      )}

      {/* Filtros */}
      {categories.length > 0 && (
        <View style={[styles.filterContainer, { backgroundColor: theme.colors.card, borderBottomColor: theme.colors.border }]}>
          <TouchableOpacity
            style={[styles.filterButton, filter === 'all' && styles.filterButtonActive]}
            onPress={() => setFilter('all')}
          >
            <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>
              Todas
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, filter === 'income' && styles.filterButtonActive]}
            onPress={() => setFilter('income')}
          >
            <Text style={[styles.filterText, filter === 'income' && styles.filterTextActive]}>
              ↑ Receitas
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, filter === 'expense' && styles.filterButtonActive]}
            onPress={() => setFilter('expense')}
          >
            <Text style={[styles.filterText, filter === 'expense' && styles.filterTextActive]}>
              ↓ Despesas
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Lista de categorias */}
      {getFilteredCategories().length > 0 ? (
        <FlatList
          data={getFilteredCategories()}
          keyExtractor={item => item.id}
          renderItem={renderCategory}
          contentContainerStyle={styles.listContent}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>📂</Text>
          <Text style={[styles.emptyText, { color: theme.colors.text }]}>Nenhuma categoria</Text>
          <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
            Crie categorias para organizar suas transações
          </Text>
        </View>
      )}

      {/* Botões de ação */}
      <View style={[styles.buttonContainer, { backgroundColor: theme.colors.card, borderTopColor: theme.colors.border }]}>
        {categories.length === 0 && (
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleCreateDefaultCategories}
          >
            <Text style={styles.buttonText}>✨ Criar Categorias Padrão</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => handleOpenModal(null)}
        >
          <Text style={styles.buttonText}>➕ Nova Categoria</Text>
        </TouchableOpacity>
      </View>

      {/* Modal de Categoria */}
      <CategoryModal
        visible={modalVisible}
        category={selectedCategory}
        categories={categories}
        onClose={handleCloseModal}
        onSave={handleSaveCategory}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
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
  statsHeader: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#FFF',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
  },
  statCardIncome: {
    backgroundColor: '#E8F5E9',
  },
  statCardExpense: {
    backgroundColor: '#FFEBEE',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#757575',
  },
  filterContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 8,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  filterButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
  },
  filterButtonActive: {
    backgroundColor: '#9C27B0',
  },
  filterText: {
    fontSize: 14,
    color: '#757575',
    fontWeight: '600',
  },
  filterTextActive: {
    color: '#FFF',
  },
  listContent: {
    padding: 16,
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  iconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  iconEmoji: {
    fontSize: 24,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 4,
  },
  categoryMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryType: {
    fontSize: 14,
    fontWeight: '600',
  },
  defaultBadge: {
    fontSize: 11,
    color: '#757575',
    backgroundColor: '#E0E0E0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  editIcon: {
    fontSize: 20,
    marginLeft: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyEmoji: {
    fontSize: 80,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#424242',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#757575',
    textAlign: 'center',
  },
  buttonContainer: {
    padding: 16,
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    gap: 10,
  },
  primaryButton: {
    backgroundColor: '#9C27B0',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  secondaryButton: {
    backgroundColor: '#757575',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
