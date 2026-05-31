import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useTheme } from '../../hooks/useTheme';

interface Props {
  feature: string;
  description?: string;
  benefits?: string[];
  navigation: any;
}

const ALL_BENEFITS = [
  'Modulo de Investimentos completo',
  'Projecao financeira futura',
  'Transacoes recorrentes automaticas',
  'Exportacao de relatorios PDF, Excel e CSV',
  'Backup e restauracao de dados',
  'Contas e cartoes ilimitados',
];

export default function PremiumBanner({ feature, description, benefits, navigation }: Props) {
  const { theme } = useTheme();
  const items = benefits ?? ALL_BENEFITS;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={[styles.iconWrap, { backgroundColor: theme.colors.card }]}>
        <Text style={styles.lockIcon}>🔒</Text>
      </View>

      <Text style={[styles.title, { color: theme.colors.text }]}>
        {feature}
      </Text>
      <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
        {description ?? 'Esta funcionalidade esta disponivel no plano Premium.'}
      </Text>

      <View style={[styles.benefitsCard, { backgroundColor: theme.colors.card }]}>
        <Text style={[styles.benefitsTitle, { color: theme.colors.text }]}>
          Incluido no Premium:
        </Text>
        {items.map((b, i) => (
          <View key={i} style={styles.benefitRow}>
            <Text style={styles.check}>✓</Text>
            <Text style={[styles.benefitText, { color: theme.colors.text }]}>{b}</Text>
          </View>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.btn, { backgroundColor: theme.colors.primary }]}
        onPress={() => navigation.navigate('Settings')}
        activeOpacity={0.85}
      >
        <Text style={styles.btnText}>Ativar com codigo</Text>
      </TouchableOpacity>

      <Text style={[styles.hint, { color: theme.colors.textSecondary }]}>
        Va em Configuracoes e toque 5x na versao do app para inserir seu codigo de acesso.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: 24,
    alignItems: 'center',
  },
  iconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  lockIcon: {
    fontSize: 36,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  benefitsCard: {
    width: '100%',
    borderRadius: 14,
    padding: 20,
    marginBottom: 24,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  benefitsTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 14,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  check: {
    fontSize: 15,
    color: '#4CAF50',
    fontWeight: 'bold',
    marginRight: 10,
    marginTop: 1,
  },
  benefitText: {
    fontSize: 14,
    flex: 1,
    lineHeight: 20,
  },
  btn: {
    width: '100%',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
    elevation: 2,
  },
  btnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  hint: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 8,
  },
});
