import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { DatabaseService } from '../database';
import type { User } from '../database/models/User';
import { useTheme } from '../hooks/useTheme';
import ProjectionLineChart from '../components/ProjectionLineChart';
import { GoalType } from '../constants/enums';

export default function ProjectionScreen({ navigation }: any) {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [monthsToShow, setMonthsToShow] = useState<6 | 12>(6);
  const [projectionData, setProjectionData] = useState<any[]>([]);
  const [categoryLimitsCount, setCategoryLimitsCount] = useState(0);

  useEffect(() => {
    loadData();

    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });

    return unsubscribe;
  }, [navigation]);

  // Recarregar quando mudar o período
  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [monthsToShow]);

  const loadData = async () => {
    try {
      setLoading(true);

      let currentUser = await DatabaseService.getCurrentUser();

      if (!currentUser) {
        currentUser = await DatabaseService.createUser({
          email: 'usuario@exemplo.com',
          name: 'Usuário Padrão',
          currency: 'BRL',
        });
      }

      setUser(currentUser);

      // Buscar Goals tipo CATEGORY_LIMIT
      const goals = await DatabaseService.getUserGoals(currentUser.id, true);
      const limitsCount = goals.filter(g => g.type === GoalType.CATEGORY_LIMIT).length;
      setCategoryLimitsCount(limitsCount);

      // Calcular projeção financeira
      const projection = await DatabaseService.getProjectionData(
        currentUser.id,
        monthsToShow,
      );
      setProjectionData(projection);
    } catch (error) {
      console.error('Erro ao carregar dados de projeção:', error);
      Alert.alert('Erro', 'Falha ao carregar projeção financeira');
    } finally {
      setLoading(false);
    }
  };

  const handleConfigPress = () => {
    if (!user) {
      Alert.alert('Erro', 'Usuário não encontrado');
      return;
    }
    // Redirecionar para tela de Metas (tipo CATEGORY_LIMIT)
    navigation.navigate('Goals');
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
          Calculando projeção...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView style={styles.scrollView}>
        {/* Cabeçalho */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>
            📊 Projeção Financeira
          </Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Estimativa baseada em recorrências e limites
          </Text>
        </View>

        {/* Filtros de Período */}
        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={[
              styles.filterButton,
              { backgroundColor: theme.card, borderColor: theme.border },
              monthsToShow === 6 && { borderColor: theme.primary, backgroundColor: theme.primary + '20' },
            ]}
            onPress={() => setMonthsToShow(6)}
          >
            <Text
              style={[
                styles.filterText,
                { color: theme.text },
                monthsToShow === 6 && { color: theme.primary, fontWeight: 'bold' },
              ]}
            >
              6 meses
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterButton,
              { backgroundColor: theme.card, borderColor: theme.border },
              monthsToShow === 12 && { borderColor: theme.primary, backgroundColor: theme.primary + '20' },
            ]}
            onPress={() => setMonthsToShow(12)}
          >
            <Text
              style={[
                styles.filterText,
                { color: theme.text },
                monthsToShow === 12 && { color: theme.primary, fontWeight: 'bold' },
              ]}
            >
              12 meses
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.configButton, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={handleConfigPress}
          >
            <Text style={styles.configIcon}>🎯</Text>
          </TouchableOpacity>
        </View>

        {/* Banner Informativo sobre Limites */}
        {categoryLimitsCount === 0 && (
          <View style={[styles.infoBanner, { backgroundColor: '#FFF3E0', borderColor: '#FFE0B2' }]}>            <View style={styles.infoBannerHeader}>
              <Text style={styles.infoBannerIcon}>💡</Text>
              <Text style={styles.infoBannerTitle}>Dica: Configure Limites de Gastos</Text>
            </View>
            <Text style={styles.infoBannerText}>
              Defina metas de limites mensais por categoria para uma projeção mais precisa das suas despesas.
            </Text>
            <TouchableOpacity
              style={styles.infoBannerButton}
              onPress={handleConfigPress}
            >
              <Text style={styles.infoBannerButtonText}>Criar Limites ➜</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Contador de Limites Ativos */}
        {categoryLimitsCount > 0 && (
          <View style={[styles.limitsCounter, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={styles.limitsCounterIcon}>🎯</Text>
            <Text style={[styles.limitsCounterText, { color: theme.text }]}>
              {categoryLimitsCount} {categoryLimitsCount === 1 ? 'limite configurado' : 'limites configurados'}
            </Text>
            <TouchableOpacity onPress={handleConfigPress}>
              <Text style={[styles.limitsCounterLink, { color: theme.primary }]}>Editar</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Área do Gráfico */}
        {projectionData.length > 0 && (
          <View style={styles.chartWrapper}>
            <ProjectionLineChart data={projectionData} />
          </View>
        )}

        {/* Lista de Meses Projetados */}
        <View style={styles.monthsList}>
          {projectionData.map((monthData, index) => (
            <View
              key={index}
              style={[
                styles.monthCard,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              {/* Cabeçalho do Mês */}
              <View style={styles.monthHeader}>
                <Text style={[styles.monthTitle, { color: theme.text }]}>
                  {monthData.monthName.toUpperCase()}/{monthData.year}
                </Text>
                <Text style={styles.monthIndicator}>
                  {monthData.isPositive ? '🟢' : '🔴'}
                </Text>
              </View>

              {/* Detalhes */}
              <View style={styles.monthDetails}>
                <View style={styles.detailRow}>
                  <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>
                    Receitas previstas:
                  </Text>
                  <Text style={[styles.detailValue, { color: '#4CAF50' }]}>
                    {formatCurrency(monthData.revenues)}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>
                    Despesas previstas:
                  </Text>
                  <Text style={[styles.detailValue, { color: '#F44336' }]}>
                    {formatCurrency(monthData.expenses)}
                  </Text>
                </View>

                <View style={[styles.divider, { backgroundColor: theme.border }]} />

                <View style={styles.detailRow}>
                  <Text style={[styles.detailLabel, { color: theme.text, fontWeight: 'bold' }]}>
                    Saldo projetado:
                  </Text>
                  <Text
                    style={[
                      styles.detailValue,
                      styles.balanceValue,
                      { color: monthData.isPositive ? '#4CAF50' : '#F44336' },
                    ]}
                  >
                    {formatCurrency(monthData.projectedBalance)}
                  </Text>
                </View>

                {/* Indicador de Sobra */}
                {monthData.surplus > 0 && (
                  <View style={[styles.surplusBox, { backgroundColor: '#4CAF50' + '20', borderColor: '#4CAF50' }]}>
                    <Text style={styles.surplusIcon}>✨</Text>
                    <Text style={[styles.surplusText, { color: '#4CAF50' }]}>
                      {formatCurrency(monthData.surplus)} disponível para investir
                    </Text>
                  </View>
                )}
              </View>
            </View>
          ))}
        </View>

        {/* Placeholder se não houver dados */}
        {projectionData.length === 0 && (
          <View style={[styles.emptyContainer, { backgroundColor: theme.card }]}>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              📊 Configure suas recorrências para ver a projeção
            </Text>
            <TouchableOpacity
              style={[styles.emptyButton, { backgroundColor: theme.primary }]}
              onPress={() => navigation.navigate('Recorrências')}
            >
              <Text style={styles.emptyButtonText}>Configurar Recorrências</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  header: {
    padding: 20,
    paddingBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 12,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
  },
  filterText: {
    fontSize: 14,
  },
  configButton: {
    width: 48,
    height: 48,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  configIcon: {
    fontSize: 20,
  },
  infoBanner: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
  },
  infoBannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  infoBannerIcon: {
    fontSize: 20,
  },
  infoBannerTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#E65100',
  },
  infoBannerText: {
    fontSize: 13,
    color: '#E65100',
    lineHeight: 18,
    marginBottom: 12,
  },
  infoBannerButton: {
    backgroundColor: '#FF9800',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  infoBannerButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  limitsCounter: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  limitsCounterIcon: {
    fontSize: 18,
  },
  limitsCounterText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  limitsCounterLink: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  chartWrapper: {
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  monthsList: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 12,
  },
  monthCard: {
    borderRadius: 12,
    borderWidth: 2,
    padding: 16,
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  monthTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  monthIndicator: {
    fontSize: 20,
  },
  monthDetails: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 14,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  balanceValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  divider: {
    height: 1,
    marginVertical: 4,
  },
  surplusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
  },
  surplusIcon: {
    fontSize: 16,
  },
  surplusText: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  emptyContainer: {
    marginHorizontal: 20,
    marginTop: 40,
    padding: 30,
    borderRadius: 12,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },
  emptyButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
});
