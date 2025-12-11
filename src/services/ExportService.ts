import RNFS from 'react-native-fs';
import { Alert, Linking, Platform } from 'react-native';
import type { Transaction } from '../database/models/Transaction';
import type { Account } from '../database/models/Account';
import type { Category } from '../database/models/Category';

export const ExportService = {
  /**
   * Exporta transações para CSV
   */
  async exportTransactionsToCSV(
    transactions: Transaction[],
    accounts: Account[],
    categories: Category[],
  ): Promise<void> {
    try {
      // Criar mapas para lookup rápido
      const accountMap = new Map(accounts.map(a => [a.id, a]));
      const categoryMap = new Map(categories.map(c => [c.id, c]));

      // Cabeçalho do CSV
      const headers = [
        'Data',
        'Tipo',
        'Descrição',
        'Valor',
        'Conta',
        'Categoria',
        'Transferência Para',
      ].join(',');

      // Linhas de dados
      const rows = transactions.map(txn => {
        const date = new Date(txn.transactionDate).toLocaleDateString('pt-BR');

        let type = '';
        if (txn.type === 1) type = 'Receita';
        else if (txn.type === 2) type = 'Despesa';
        else if (txn.type === 3) type = 'Transferência';

        const description = this.escapeCsvValue(txn.description);
        const amount = txn.amount.toFixed(2).replace('.', ',');

        const account = accountMap.get(txn.accountId);
        const accountName = account ? this.escapeCsvValue(account.name) : '';

        const category = txn.categoryId
          ? categoryMap.get(txn.categoryId)
          : null;
        const categoryName = category ? this.escapeCsvValue(category.name) : '';

        let transferTo = '';
        if (txn.transferToAccountId) {
          const toAccount = accountMap.get(txn.transferToAccountId);
          transferTo = toAccount ? this.escapeCsvValue(toAccount.name) : '';
        }

        return [
          date,
          type,
          description,
          amount,
          accountName,
          categoryName,
          transferTo,
        ].join(',');
      });

      // Combinar cabeçalho e linhas
      const csvContent = [headers, ...rows].join('\n');

      // Usar pasta Downloads no Android
      const downloadsPath =
        Platform.OS === 'android'
          ? RNFS.DownloadDirectoryPath
          : RNFS.DocumentDirectoryPath;

      const fileName = `transacoes_${new Date()
        .toLocaleDateString('pt-BR')
        .replace(/\//g, '-')}.csv`;
      const filePath = `${downloadsPath}/${fileName}`;

      // Escrever arquivo
      await RNFS.writeFile(filePath, csvContent, 'utf8');

      console.log('✅ CSV criado:', filePath);

      // Mostrar sucesso com opções
      Alert.alert(
        '✅ Exportado com Sucesso!',
        `Arquivo salvo em Downloads:\n${fileName}\n\nTotal: ${transactions.length} transações`,
        [
          {
            text: 'Abrir Pasta',
            onPress: () => this.openDownloadsFolder(),
          },
          {
            text: 'OK',
            style: 'cancel',
          },
        ],
      );
    } catch (error) {
      console.error('❌ Erro ao exportar CSV:', error);
      Alert.alert('Erro', 'Não foi possível exportar os dados');
    }
  },

  /**
   * Escapa valores para CSV (adiciona aspas se necessário)
   */
  escapeCsvValue(value: string): string {
    if (!value) return '';

    // Se contém vírgula, quebra de linha ou aspas, envolver em aspas
    if (value.includes(',') || value.includes('\n') || value.includes('"')) {
      // Duplicar aspas internas
      const escaped = value.replace(/"/g, '""');
      return `"${escaped}"`;
    }

    return value;
  },

  /**
   * Abre a pasta Downloads
   */
  async openDownloadsFolder(): Promise<void> {
    try {
      if (Platform.OS === 'android') {
        // Tentar abrir o gerenciador de arquivos na pasta Downloads
        const url =
          'content://com.android.externalstorage.documents/document/primary:Download';
        const canOpen = await Linking.canOpenURL(url);

        if (canOpen) {
          await Linking.openURL(url);
        } else {
          // Fallback: abrir o gerenciador de arquivos genérico
          await Linking.openURL('content://com.android.documentsui.downloads');
        }
      }
    } catch (error) {
      console.log(
        'ℹ️ Não foi possível abrir a pasta Downloads automaticamente',
      );
      Alert.alert(
        'Arquivo Salvo',
        'O arquivo foi salvo na pasta Downloads do seu dispositivo.',
      );
    }
  },

  /**
   * Formata resumo de exportação
   */
  getExportSummary(transactions: Transaction[]): string {
    const total = transactions.length;
    const income = transactions.filter(t => t.type === 1).length;
    const expense = transactions.filter(t => t.type === 2).length;
    const transfer = transactions.filter(t => t.type === 3).length;

    return `Total: ${total}\nReceitas: ${income}\nDespesas: ${expense}\nTransferências: ${transfer}`;
  },

  /**
   * Exporta relatório mensal em formato texto
   */
  async exportMonthlyReportText(
    monthName: string,
    year: number,
    totalIncome: number,
    totalExpense: number,
    balance: number,
    expensesByCategory: any[],
    topExpenses: Transaction[],
    categories: Category[],
  ): Promise<void> {
    try {
      const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('pt-BR', {
          style: 'currency',
          currency: 'BRL',
        }).format(value);
      };

      // Montar o relatório em texto
      let report = '';
      report += '═══════════════════════════════\n';
      report += '📊 RELATÓRIO FINANCEIRO\n';
      report += '═══════════════════════════════\n\n';
      report += `📅 Período: ${monthName} ${year}\n\n`;

      report += '💰 RESUMO\n';
      report += '───────────────────────────────\n';
      report += `Receitas:  ${formatCurrency(totalIncome)}\n`;
      report += `Despesas:  ${formatCurrency(totalExpense)}\n`;
      report += `Saldo:     ${formatCurrency(balance)}\n\n`;

      // Despesas por categoria
      if (expensesByCategory.length > 0) {
        report += '🍕 DESPESAS POR CATEGORIA\n';
        report += '───────────────────────────────\n';
        expensesByCategory.forEach((item, index) => {
          report += `${item.categoryIcon} ${item.categoryName}\n`;
          report += `   ${formatCurrency(
            item.amount,
          )} (${item.percentage.toFixed(1)}%)\n`;
          if (index < expensesByCategory.length - 1) report += '\n';
        });
        report += '\n';
      }

      // Top 5 despesas
      if (topExpenses.length > 0) {
        report += '💸 MAIORES DESPESAS\n';
        report += '───────────────────────────────\n';
        topExpenses.forEach((txn, index) => {
          const category = categories.find(c => c.id === txn.categoryId);
          const categoryInfo = category
            ? `${category.icon} ${category.name}`
            : 'Sem categoria';
          report += `${index + 1}. ${txn.description}\n`;
          report += `   ${categoryInfo}\n`;
          report += `   ${formatCurrency(txn.amount)}\n`;
          if (index < topExpenses.length - 1) report += '\n';
        });
        report += '\n';
      }

      report += '═══════════════════════════════\n';
      report += 'Mobile Finance Manager\n';
      report += `Gerado em ${new Date().toLocaleString('pt-BR')}\n`;
      report += '═══════════════════════════════';

      // Salvar arquivo TXT
      const downloadsPath =
        Platform.OS === 'android'
          ? RNFS.DownloadDirectoryPath
          : RNFS.DocumentDirectoryPath;

      const fileName = `relatorio_${monthName}_${year}.txt`;
      const filePath = `${downloadsPath}/${fileName}`;

      await RNFS.writeFile(filePath, report, 'utf8');

      console.log('✅ Relatório criado:', filePath);

      // Mostrar sucesso
      Alert.alert(
        '✅ Relatório Exportado!',
        `Arquivo salvo em Downloads:\n${fileName}`,
        [
          {
            text: 'Abrir Pasta',
            onPress: () => this.openDownloadsFolder(),
          },
          {
            text: 'OK',
            style: 'cancel',
          },
        ],
      );
    } catch (error) {
      console.error('❌ Erro ao exportar relatório:', error);
      Alert.alert('Erro', 'Não foi possível exportar o relatório');
    }
  },

  /**
   * Cria backup completo do database em JSON
   * 🔧 ATUALIZADO v3.0: Agora inclui investimentos
   */
  async createBackup(
    user: any,
    accounts: Account[],
    categories: Category[],
    transactions: Transaction[],
    goals: any[],
    recurrenceRules: any[] = [],
    creditCards: any[] = [],
    creditCardBills: any[] = [],
    budgets: any[] = [],
    investments: any[] = [],
    investmentTransactions: any[] = [],
  ): Promise<void> {
    try {
      const backup = {
        version: '3.0', // Incrementado para incluir investimentos
        timestamp: new Date().toISOString(),
        data: {
          user: {
            email: user.email,
            name: user.name,
            currency: user.currency,
          },
          accounts: accounts.map(a => ({
            id: a.id,
            name: a.name,
            type: a.type,
            bankName: a.bankName,
            initialBalance: a.initialBalance,
            currentBalance: a.currentBalance,
            color: a.color,
            icon: a.icon,
            isActive: a.isActive,
          })),
          categories: categories.map(c => ({
            id: c.id,
            name: c.name,
            type: c.type,
            color: c.color,
            icon: c.icon,
            parentCategoryId: c.parentCategoryId,
            isDefault: c.isDefault,
          })),
          transactions: transactions.map(t => ({
            id: t.id,
            accountId: t.accountId,
            categoryId: t.categoryId,
            transferToAccountId: t.transferToAccountId,
            creditCardId: t.creditCardId,
            type: t.type,
            amount: t.amount,
            description: t.description,
            transactionDate: t.transactionDate,
            bankDate: t.bankDate,
            recurrenceId: t.recurrenceId,
            installmentNumber: t.installmentNumber,
            totalInstallments: t.totalInstallments,
          })),
          goals: goals.map(g => ({
            id: g.id,
            name: g.name,
            description: g.description,
            type: g.type,
            targetAmount: g.targetAmount,
            currentAmount: g.currentAmount,
            alertThreshold: g.alertThreshold,
            categoryId: g.categoryId,
            startDate: g.startDate,
            endDate: g.endDate,
            color: g.color,
            icon: g.icon,
            isActive: g.isActive,
            isCompleted: g.isCompleted,
          })),
          // NOVO: Recorrências
          recurrenceRules: recurrenceRules.map(r => ({
            id: r.id,
            name: r.name,
            frequency: r.frequency,
            intervalValue: r.intervalValue,
            startDate: r.startDate,
            endDate: r.endDate,
            maxOccurrences: r.maxOccurrences,
            isActive: r.isActive,
            nextOccurrenceDate: r.nextOccurrenceDate,
            // Dados da transação modelo
            type: r.type,
            amount: r.amount,
            description: r.description,
            accountId: r.accountId,
            categoryId: r.categoryId,
            creditCardId: r.creditCardId,
            isCardRecurrence: r.isCardRecurrence,
            requireConfirmation: r.requireConfirmation,
          })),
          // NOVO: Cartões de Crédito
          creditCards: creditCards.map(cc => ({
            id: cc.id,
            name: cc.name,
            limitAmount: cc.limitAmount,
            monthlyLimit: cc.monthlyLimit,
            closingDay: cc.closingDay,
            dueDay: cc.dueDay,
            closingType: cc.closingType,
            daysBeforeEnd: cc.daysBeforeEnd,
            brand: cc.brand,
            lastFourDigits: cc.lastFourDigits,
            color: cc.color,
            isActive: cc.isActive,
          })),
          // Faturas de Cartão
          creditCardBills: creditCardBills.map(bill => ({
            id: bill.id,
            creditCardId: bill.creditCardId,
            referenceMonth: bill.referenceMonth,
            closingDate: bill.closingDate,
            dueDate: bill.dueDate,
            totalAmount: bill.totalAmount,
            paidAmount: bill.paidAmount,
            status: bill.status,
            paidDate: bill.paidDate,
          })),
          // Orçamentos Mensais
          budgets: budgets.map(b => ({
            id: b.id,
            categoryId: b.categoryId,
            budgetedAmount: b.budgetedAmount,
            alertAmount: b.alertAmount,
            isActive: b.isActive,
          })),
          // NOVO v3.0: Investimentos
          investments: investments.map(inv => ({
            id: inv.id,
            name: inv.name,
            description: inv.description,
            targetAmount: inv.targetAmount,
            monthlyTarget: inv.monthlyTarget,
            currentBalance: inv.currentBalance,
            interestRate: inv.interestRate,
            startDate: inv.startDate,
            targetDate: inv.targetDate,
            isIndefinite: inv.isIndefinite,
            color: inv.color,
            icon: inv.icon,
            isActive: inv.isActive,
            isCompleted: inv.isCompleted,
          })),
          // NOVO v3.0: Transações de Investimento
          investmentTransactions: investmentTransactions.map(txn => ({
            id: txn.id,
            investmentId: txn.investmentId,
            type: txn.type,
            amount: txn.amount,
            description: txn.description,
            transactionDate: txn.transactionDate,
            balanceAfter: txn.balanceAfter,
          })),
        },
      };

      const backupJson = JSON.stringify(backup, null, 2);

      // Salvar arquivo JSON
      const downloadsPath =
        Platform.OS === 'android'
          ? RNFS.DownloadDirectoryPath
          : RNFS.DocumentDirectoryPath;

      const timestamp = new Date()
        .toISOString()
        .replace(/[:.]/g, '-')
        .slice(0, -5);
      const fileName = `backup_finance_${timestamp}.json`;
      const filePath = `${downloadsPath}/${fileName}`;

      await RNFS.writeFile(filePath, backupJson, 'utf8');

      console.log('✅ Backup criado:', filePath);

      // Calcular estatísticas
      const stats = `
📊 Estatísticas do Backup:
• ${accounts.length} contas
• ${categories.length} categorias
• ${transactions.length} transações
• ${goals.length} metas
• ${recurrenceRules.length} recorrências
• ${creditCards.length} cartões de crédito
• ${creditCardBills.length} faturas
• ${budgets.length} orçamentos
• ${investments.length} investimentos
• ${investmentTransactions.length} movimentações de investimento
      `.trim();

      // Mostrar sucesso
      Alert.alert(
        '✅ Backup Criado!',
        `Arquivo salvo em Downloads:\n${fileName}\n\n${stats}`,
        [
          {
            text: 'Abrir Pasta',
            onPress: () => this.openDownloadsFolder(),
          },
          {
            text: 'OK',
            style: 'cancel',
          },
        ],
      );
    } catch (error) {
      console.error('❌ Erro ao criar backup:', error);
      Alert.alert('Erro', 'Não foi possível criar o backup');
    }
  },

  /**
   * Lê arquivo de backup
   */
  async readBackupFile(filePath: string): Promise<any> {
    try {
      const content = await RNFS.readFile(filePath, 'utf8');
      const backup = JSON.parse(content);

      // Validar estrutura básica
      if (!backup.version || !backup.data) {
        throw new Error('Arquivo de backup inválido');
      }

      return backup;
    } catch (error) {
      console.error('❌ Erro ao ler backup:', error);
      throw new Error('Arquivo de backup corrompido ou inválido');
    }
  },
};
