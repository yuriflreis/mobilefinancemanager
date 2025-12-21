import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../hooks/useTheme';
import ImportService, { ImportedTransaction, ImportResult } from '../services/ImportService';
import { ToastService } from '../services/ToastService';
import { DatabaseService } from '../database';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatCurrency } from '../utils/currency';

interface Props {
  navigation: any;
}

export default function ImportScreen({ navigation }: Props) {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [transactions, setTransactions] = useState<ImportedTransaction[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<any[]>([]);

  React.useEffect(() => {
    loadAccounts();
  }, []);

  const loadAccounts = async () => {
    try {
      const user = await DatabaseService.getCurrentUser();
      if (!user) return;
      const accs = await DatabaseService.getUserAccounts(user.id);
      setAccounts(accs);
      if (accs.length > 0) {
        setSelectedAccount(accs[0].id);
      }
    } catch (error) {
      console.error('Erro ao carregar contas:', error);
    }
  };

  const handleSelectFile = async () => {
    setLoading(true);
    try {
      const importResult = await ImportService.importFile();
      setResult(importResult);
      
      if (importResult.success) {
        setTransactions(importResult.transactions);
        ToastService.success(
          `${importResult.transactions.length} transações encontradas`
        );
      } else {
        ToastService.error(importResult.error || 'Erro ao importar');
      }
    } catch (error: any) {
      ToastService.error(error.message || 'Erro ao selecionar arquivo');
    } finally {
      setLoading(false);
    }
  };

  const toggleTransaction = (id: string) => {
    setTransactions(prev =>
      prev.map(t => (t.id === id ? { ...t, selected: !t.selected } : t))
    );
  };

  const toggleAll = () => {
    const allSelected = transactions.every(t => t.selected);
    setTransactions(prev => prev.map(t => ({ ...t, selected: !allSelected })));
  };

  const handleImport = async () => {
    if (!selectedAccount) {
      ToastService.error('Selecione uma conta');
      return;
    }

    const selected = transactions.filter(t => t.selected);
    if (selected.length === 0) {
      ToastService.error('Selecione ao menos uma transação');
      return;
    }

    setImporting(true);
    try {
      const user = await DatabaseService.getCurrentUser();
      if (!user) {
        ToastService.error('Usuário não encontrado');
        return;
      }
      let imported = 0;

      for (const trn of selected) {
        await DatabaseService.createTransaction({
          userId: user.id,
          accountId: selectedAccount,
          categoryId: null,
          type: trn.type,
          amount: trn.amount,
          description: trn.description,
          date: trn.date,
          notes: `Importado de ${result?.fileName || 'arquivo'}`,
        });
        imported++;
      }

      ToastService.success(`${imported} transações importadas!`);
      navigation.goBack();
    } catch (error: any) {
      ToastService.error(error.message || 'Erro ao importar');
    } finally {
      setImporting(false);
    }
  };

  const selectedCount = transactions.filter(t => t.selected).length;
  const totalIncome = transactions
    .filter(t => t.selected && t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = transactions
    .filter(t => t.selected && t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const renderTransaction = ({ item }: { item: ImportedTransaction }) => (
    <TouchableOpacity
      style={[
        styles.transactionItem,
        { backgroundColor: theme.colors.card, borderColor: theme.colors.border },
        item.selected && { borderColor: theme.colors.primary, borderWidth: 2 },
      ]}
      onPress={() => toggleTransaction(item.id)}
    >
      <View style={styles.transactionCheck}>
        <Icon
          name={item.selected ? 'check-circle' : 'radio-button-unchecked'}
          size={24}
          color={item.selected ? theme.colors.primary : theme.colors.textSecondary}
        />
      </View>
      <View style={styles.transactionInfo}>
        <Text style={[styles.transactionDesc, { color: theme.colors.text }]} numberOfLines={1}>
          {item.description}
        </Text>
        <Text style={[styles.transactionDate, { color: theme.colors.textSecondary }]}>
          {format(item.date, "dd 'de' MMM, yyyy", { locale: ptBR })}
        </Text>
      </View>
      <Text
        style={[
          styles.transactionAmount,
          { color: item.type === 'income' ? theme.colors.success : theme.colors.danger },
        ]}
      >
        {item.type === 'income' ? '+' : '-'} {formatCurrency(item.amount)}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {!result?.success ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>📄</Text>
          <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
            Importar Extrato
          </Text>
          <Text style={[styles.emptySubtitle, { color: theme.colors.textSecondary }]}>
            Selecione um arquivo OFX ou CSV do seu banco
          </Text>
          <TouchableOpacity
            style={[styles.selectButton, { backgroundColor: theme.colors.primary }]}
            onPress={handleSelectFile}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.selectButtonText}>📁 Selecionar Arquivo</Text>
            )}
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={[styles.header, { backgroundColor: theme.colors.card }]}>
            <View style={styles.headerInfo}>
              <Text style={[styles.fileName, { color: theme.colors.text }]}>
                📄 {result.fileName}
              </Text>
              <Text style={[styles.fileType, { color: theme.colors.textSecondary }]}>
                {result.fileType?.toUpperCase()} • {transactions.length} transações
              </Text>
            </View>
            <TouchableOpacity onPress={handleSelectFile}>
              <Icon name="refresh" size={24} color={theme.colors.primary} />
            </TouchableOpacity>
          </View>

          <View style={[styles.accountSelector, { backgroundColor: theme.colors.card }]}>
            <Text style={[styles.accountLabel, { color: theme.colors.textSecondary }]}>
              Importar para:
            </Text>
            <View style={styles.accountList}>
              {accounts.map(acc => (
                <TouchableOpacity
                  key={acc.id}
                  style={[
                    styles.accountChip,
                    { backgroundColor: theme.colors.background, borderColor: theme.colors.border },
                    selectedAccount === acc.id && {
                      backgroundColor: theme.colors.primary,
                      borderColor: theme.colors.primary,
                    },
                  ]}
                  onPress={() => setSelectedAccount(acc.id)}
                >
                  <Text
                    style={[
                      styles.accountChipText,
                      { color: selectedAccount === acc.id ? '#FFF' : theme.colors.text },
                    ]}
                  >
                    {acc.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={[styles.summary, { backgroundColor: theme.colors.card }]}>
            <TouchableOpacity style={styles.selectAllBtn} onPress={toggleAll}>
              <Icon
                name={selectedCount === transactions.length ? 'check-box' : 'check-box-outline-blank'}
                size={20}
                color={theme.colors.primary}
              />
              <Text style={[styles.selectAllText, { color: theme.colors.primary }]}>
                {selectedCount}/{transactions.length} selecionadas
              </Text>
            </TouchableOpacity>
            <View style={styles.summaryValues}>
              <Text style={[styles.summaryIncome, { color: theme.colors.success }]}>
                +{formatCurrency(totalIncome)}
              </Text>
              <Text style={[styles.summaryExpense, { color: theme.colors.danger }]}>
                -{formatCurrency(totalExpense)}
              </Text>
            </View>
          </View>

          <FlatList
            data={transactions}
            renderItem={renderTransaction}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          />

          <View style={[styles.footer, { backgroundColor: theme.colors.card, borderTopColor: theme.colors.border }]}>
            <TouchableOpacity
              style={[styles.cancelButton, { borderColor: theme.colors.border }]}
              onPress={() => navigation.goBack()}
            >
              <Text style={[styles.cancelButtonText, { color: theme.colors.text }]}>
                Cancelar
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.importButton,
                { backgroundColor: selectedCount > 0 ? theme.colors.primary : theme.colors.border },
              ]}
              onPress={handleImport}
              disabled={selectedCount === 0 || importing}
            >
              {importing ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.importButtonText}>
                  Importar ({selectedCount})
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyIcon: {
    fontSize: 80,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 24,
  },
  emptySubtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 32,
  },
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 10,
  },
  selectButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    marginBottom: 1,
  },
  headerInfo: {
    flex: 1,
  },
  fileName: {
    fontSize: 16,
    fontWeight: '600',
  },
  fileType: {
    fontSize: 13,
    marginTop: 2,
  },
  accountSelector: {
    padding: 16,
    marginBottom: 1,
  },
  accountLabel: {
    fontSize: 13,
    marginBottom: 10,
  },
  accountList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  accountChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  accountChipText: {
    fontSize: 14,
    fontWeight: '500',
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    marginBottom: 8,
  },
  selectAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  selectAllText: {
    fontSize: 14,
    fontWeight: '500',
  },
  summaryValues: {
    flexDirection: 'row',
    gap: 16,
  },
  summaryIncome: {
    fontSize: 14,
    fontWeight: '600',
  },
  summaryExpense: {
    fontSize: 14,
    fontWeight: '600',
  },
  list: {
    padding: 16,
    paddingBottom: 100,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  transactionCheck: {
    marginRight: 12,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionDesc: {
    fontSize: 15,
    fontWeight: '500',
  },
  transactionDate: {
    fontSize: 13,
    marginTop: 2,
  },
  transactionAmount: {
    fontSize: 15,
    fontWeight: '600',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    borderTopWidth: 1,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  importButton: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  importButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
