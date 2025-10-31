# 🔧 CORREÇÕES CRÍTICAS - CARTÃO DE CRÉDITO

## 📋 Problemas Identificados

### ❌ Problema 1: Status "Vencido" baseado em closing_date
**Local:** `processCreditCardBills()` - linha ~2330  
**Erro:** Fatura muda para "vencida" quando passa do dia de fechamento  
**Correto:** Deve mudar para "vencida" apenas quando passa do dia de vencimento (due_date)

### ❌ Problema 2: Transações de cartão afetando saldo da conta
**Local:** `deleteTransaction()` e `updateTransaction()`  
**Erro:** Ao deletar/editar transação de cartão, o saldo da conta é alterado  
**Correto:** Transações com `creditCardId` NÃO devem afetar saldo - apenas o PAGAMENTO da fatura deve

---

## ✅ CORREÇÕES A FAZER

### 🔧 Correção 1: processCreditCardBills()

**TROCAR:**
```typescript
// Buscar faturas abertas que já passaram da data de fechamento
const openBills = await database
  .get<CreditCardBill>('credit_card_bills')
  .query(
    Q.where('user_id', userId),
    Q.where('status', 1), // Abertas
    Q.where('closing_date', Q.lt(now)), // ❌ ERRADO!
  )
  .fetch();
```

**POR:**
```typescript
// Buscar todas as faturas abertas ou fechadas (não pagas)
const billsToProcess = await database
  .get<CreditCardBill>('credit_card_bills')
  .query(
    Q.where('user_id', userId),
    Q.or(
      Q.where('status', 1), // Abertas
      Q.where('status', 2), // Fechadas (mas não pagas)
    ),
  )
  .fetch();

// Depois, verificar cada fatura
for (const bill of billsToProcess) {
  await database.write(async () => {
    await bill.update(() => {
      // Se passou do VENCIMENTO -> VENCIDA
      if (now > bill.dueDate && bill.status !== 4) {
        bill.status = 4; // Vencida ✅
        console.log(`🔴 Fatura ${bill.monthYearLabel} marcada como VENCIDA`);
      }
      // Se passou do FECHAMENTO mas não do vencimento -> FECHADA
      else if (now > bill.closingDate && bill.status === 1) {
        bill.status = 2; // Fechada ✅
        console.log(`🟡 Fatura ${bill.monthYearLabel} marcada como FECHADA`);
      }
    });
  });
}
```

### 🔧 Correção 2: deleteTransaction()

**ADICIONAR verificação de creditCardId:**

```typescript
async deleteTransaction(transactionId: string): Promise<void> {
  await database.write(async () => {
    const transaction = await database
      .get<Transaction>('transactions')
      .find(transactionId);

    // ✅ NOVO: Não reverter saldo se for transação de cartão
    if (!transaction.creditCardId) {
      // Reverter saldo antes de deletar
      if (transaction.type !== TransactionType.TRANSFER) {
        const account = await database
          .get<Account>('accounts')
          .find(transaction.accountId);
        await account.update(() => {
          if (transaction.type === TransactionType.INCOME) {
            account.currentBalance -= transaction.amount;
          } else if (transaction.type === TransactionType.EXPENSE) {
            account.currentBalance += transaction.amount;
          }
          account.syncStatus = 1;
        });
      } else {
        // Para transferências, reverter ambas as contas
        const fromAccount = await database
          .get<Account>('accounts')
          .find(transaction.accountId);
        const toAccount = await database
          .get<Account>('accounts')
          .find(transaction.transferToAccountId!);

        await fromAccount.update(() => {
          fromAccount.currentBalance += transaction.amount;
          fromAccount.syncStatus = 1;
        });

        await toAccount.update(() => {
          toAccount.currentBalance -= transaction.amount;
          toAccount.syncStatus = 1;
        });
      }
    } else {
      console.log('💳 Transação de cartão - saldo da conta não afetado');
    }

    // Soft delete
    await transaction.markAsDeleted();
  });
},
```

### 🔧 Correção 3: updateTransaction()

**ADICIONAR verificação de creditCardId:**

```typescript
async updateTransaction(
  transactionId: string,
  updates: {
    accountId?: string;
    categoryId?: string;
    amount?: number;
    description?: string;
    transactionDate?: Date;
  },
): Promise<Transaction> {
  if (
    updates.amount !== undefined &&
    !Validations.isPositiveAmount(updates.amount)
  ) {
    throw new Error('Valor deve ser positivo');
  }

  return await database.write(async () => {
    const transaction = await database
      .get<Transaction>('transactions')
      .find(transactionId);
    const oldAccountId = transaction.accountId;
    const oldAmount = transaction.amount;

    // ✅ NOVO: Só reverter/aplicar saldo se NÃO for transação de cartão
    if (!transaction.creditCardId) {
      const oldAccount = await database
        .get<Account>('accounts')
        .find(oldAccountId);

      // Reverter saldo antigo
      await oldAccount.update(() => {
        if (transaction.type === TransactionType.INCOME) {
          oldAccount.currentBalance -= oldAmount;
        } else if (transaction.type === TransactionType.EXPENSE) {
          oldAccount.currentBalance += oldAmount;
        }
      });
    }

    // Atualizar transação
    await transaction.update(() => {
      if (updates.accountId !== undefined)
        transaction.accountId = updates.accountId;
      if (updates.categoryId !== undefined)
        transaction.categoryId = updates.categoryId;
      if (updates.amount !== undefined) transaction.amount = updates.amount;
      if (updates.description !== undefined)
        transaction.description = updates.description;
      if (updates.transactionDate !== undefined) {
        transaction.transactionDate = updates.transactionDate.getTime();
      }
      transaction.syncStatus = 1;
    });

    // ✅ NOVO: Só aplicar novo saldo se NÃO for transação de cartão
    if (!transaction.creditCardId) {
      // Aplicar novo saldo
      const newAccountId = updates.accountId || oldAccountId;
      const newAmount = updates.amount || oldAmount;
      const newAccount = await database
        .get<Account>('accounts')
        .find(newAccountId);

      await newAccount.update(() => {
        if (transaction.type === TransactionType.INCOME) {
          newAccount.currentBalance += newAmount;
        } else if (transaction.type === TransactionType.EXPENSE) {
          newAccount.currentBalance -= newAmount;
        }
        newAccount.syncStatus = 1;
      });
    } else {
      console.log('💳 Transação de cartão - saldo da conta não afetado');
    }

    return transaction;
  });
},
```

---

## 📝 RESUMO DAS MUDANÇAS

1. ✅ **processCreditCardBills:** Vencimento baseado em `due_date` (não `closing_date`)
2. ✅ **deleteTransaction:** Verifica `creditCardId` antes de reverter saldo
3. ✅ **updateTransaction:** Verifica `creditCardId` antes de reverter/aplicar saldo

---

## 🎯 RESULTADO ESPERADO

Após as correções:
- ✅ Faturas só marcam como "vencidas" após o dia de vencimento
- ✅ Transações de cartão NÃO afetam saldo da conta
- ✅ Apenas pagamento da fatura debita da conta
- ✅ Saldo das contas permanece correto

---

## 🚀 PRÓXIMOS PASSOS

1. Aplicar as 3 correções no arquivo `index.ts`
2. Testar o comportamento das faturas
3. Recalcular saldos das contas: `recalculateAllAccountBalances(userId)`
4. Verificar se saldo está correto
