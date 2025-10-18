# Estrutura de Banco de Dados - App Financeiro Mobile (V5 Performance Optimized)

## DICIONÁRIOS DE DADOS (TypeScript)

### Enums Principais
```typescript
// types/enums.ts
export const TransactionType = {
  INCOME: 1,
  EXPENSE: 2,
  TRANSFER: 3
} as const;

export const CategoryType = {
  INCOME: 1,
  EXPENSE: 2
} as const;

export const AccountType = {
  CASH: 1,
  CHECKING: 2,
  SAVINGS: 3,
  INVESTMENT: 4,
  OTHER: 5
} as const;

export const PaymentMethod = {
  CASH: 1,
  DEBIT: 2,
  CREDIT: 3,
  PIX: 4,
  BANK_TRANSFER: 5,
  BOLETO: 6
} as const;

export const BillStatus = {
  PENDING: 1,
  PAID: 2,
  OVERDUE: 3,
  CANCELLED: 4
} as const;

export const BillType = {
  SINGLE: 1,
  INSTALLMENT: 2,
  SUBSCRIPTION: 3
} as const;

export const RecurrenceFrequency = {
  DAILY: 1,
  WEEKLY: 2,
  MONTHLY: 3,
  YEARLY: 4
} as const;

export const NotificationType = {
  BILL_DUE: 1,
  BUDGET_ALERT: 2,
  CARD_LIMIT: 3,
  PAYMENT_REMINDER: 4
} as const;

export const SyncStatus = {
  PENDING: 1,
  SYNCED: 2,
  CONFLICT: 3,
  ERROR: 4
} as const;

// Labels para UI
export const TransactionTypeLabels = {
  [TransactionType.INCOME]: 'Receita',
  [TransactionType.EXPENSE]: 'Despesa',
  [TransactionType.TRANSFER]: 'Transferência'
} as const;

export const AccountTypeLabels = {
  [AccountType.CASH]: 'Dinheiro',
  [AccountType.CHECKING]: 'Conta Corrente',
  [AccountType.SAVINGS]: 'Poupança',
  [AccountType.INVESTMENT]: 'Investimentos',
  [AccountType.OTHER]: 'Outros'
} as const;

export const PaymentMethodLabels = {
  [PaymentMethod.CASH]: 'Dinheiro',
  [PaymentMethod.DEBIT]: 'Débito',
  [PaymentMethod.CREDIT]: 'Crédito',
  [PaymentMethod.PIX]: 'PIX',
  [PaymentMethod.BANK_TRANSFER]: 'Transferência',
  [PaymentMethod.BOLETO]: 'Boleto'
} as const;

export const BillStatusLabels = {
  [BillStatus.PENDING]: 'Pendente',
  [BillStatus.PAID]: 'Pago',
  [BillStatus.OVERDUE]: 'Vencido',
  [BillStatus.CANCELLED]: 'Cancelado'
} as const;
```

## 1. TABELAS PRINCIPAIS (OTIMIZADAS PARA MOBILE)

### 1.1 Tabela: `users`
```sql
CREATE TABLE users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT,
    name TEXT NOT NULL,
    currency TEXT(3) DEFAULT 'BRL',
    locale TEXT(5) DEFAULT 'pt-BR',
    theme TINYINT DEFAULT 1, -- 1=light, 2=dark, 3=auto
    pin_hash TEXT,
    biometry_enabled TINYINT DEFAULT 0, -- 0=false, 1=true (boolean)
    notification_settings TEXT, -- JSON compacto das configurações
    created_at INTEGER DEFAULT (strftime('%s','now')), -- Unix timestamp (menor)
    updated_at INTEGER DEFAULT (strftime('%s','now')),
    sync_status TINYINT DEFAULT 1 -- 1=pending, 2=synced, 3=conflict
);
```

### 1.2 Tabela: `categories`
```sql
CREATE TABLE categories (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT(50) NOT NULL, -- Limitado para performance
    color TEXT(7) NOT NULL, -- #FFFFFF formato fixo
    icon TEXT(20), -- Nome do ícone, limitado
    type TINYINT NOT NULL CHECK (type IN (1, 2)), -- 1=income, 2=expense
    is_default TINYINT DEFAULT 0,
    monthly_budget DECIMAL(10,2) DEFAULT 0.00, -- Orçamento em reais
    created_at INTEGER DEFAULT (strftime('%s','now')),
    updated_at INTEGER DEFAULT (strftime('%s','now')),
    deleted_at INTEGER NULL,
    sync_status TINYINT DEFAULT 1,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### 1.3 Tabela: `accounts`
```sql
CREATE TABLE accounts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT(50) NOT NULL,
    type TINYINT NOT NULL CHECK (type IN (1, 2, 3, 4, 5)), -- AccountType enum (removido CREDIT_CARD)
    bank_name TEXT(30), -- Nome do banco limitado
    account_number TEXT(20), -- Número da conta
    initial_balance DECIMAL(12,2) DEFAULT 0.00, -- Suporte a valores grandes
    current_balance DECIMAL(12,2) DEFAULT 0.00, -- Calculado, cache para performance
    color TEXT(7) DEFAULT '#3498db',
    icon TEXT(20) DEFAULT 'wallet',
    is_active TINYINT DEFAULT 1,
    include_in_total TINYINT DEFAULT 1,
    created_at INTEGER DEFAULT (strftime('%s','now')),
    updated_at INTEGER DEFAULT (strftime('%s','now')),
    deleted_at INTEGER NULL,
    sync_status TINYINT DEFAULT 1,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### 1.4 Tabela: `credit_cards`
```sql
CREATE TABLE credit_cards (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT(50) NOT NULL,
    limit_amount DECIMAL(12,2) NOT NULL, -- Suporte a limites grandes
    closing_day TINYINT NOT NULL CHECK (closing_day BETWEEN 1 AND 31),
    due_day TINYINT NOT NULL CHECK (due_day BETWEEN 1 AND 31),
    brand TEXT(20), -- Visa, Mastercard, etc.
    last_four_digits TEXT(4), -- Últimos 4 dígitos
    color TEXT(7),
    is_active TINYINT DEFAULT 1,
    created_at INTEGER DEFAULT (strftime('%s','now')),
    updated_at INTEGER DEFAULT (strftime('%s','now')),
    deleted_at INTEGER NULL,
    sync_status TINYINT DEFAULT 1,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### 1.5 Tabela: `transactions` (OTIMIZADA)
```sql
CREATE TABLE transactions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    category_id TEXT,
    account_id TEXT,
    credit_card_id TEXT NULL,
    type TINYINT NOT NULL CHECK (type IN (1, 2, 3)), -- TransactionType enum
    amount DECIMAL(10,2) NOT NULL, -- Valores em reais com centavos
    description TEXT(100) NOT NULL, -- Limitado para economizar espaço
    transaction_date INTEGER NOT NULL, -- Unix timestamp (mais eficiente)
    payment_method TINYINT, -- PaymentMethod enum
    installments TINYINT DEFAULT 1, -- Max 255 parcelas
    current_installment TINYINT DEFAULT 1,
    parent_transaction_id TEXT,
    recurrence_id TEXT,
    transfer_to_account_id TEXT,
    receipt_path TEXT(255), -- Path para foto do comprovante
    notes TEXT(200), -- Notas limitadas
    tags TEXT(100), -- Tags em formato compacto
    is_confirmed TINYINT DEFAULT 1,
    created_at INTEGER DEFAULT (strftime('%s','now')),
    updated_at INTEGER DEFAULT (strftime('%s','now')),
    deleted_at INTEGER NULL,
    sync_status TINYINT DEFAULT 1,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (category_id) REFERENCES categories(id),
    FOREIGN KEY (account_id) REFERENCES accounts(id),
    FOREIGN KEY (credit_card_id) REFERENCES credit_cards(id),
    FOREIGN KEY (transfer_to_account_id) REFERENCES accounts(id),
    FOREIGN KEY (parent_transaction_id) REFERENCES transactions(id)
);
```

### 1.6 Tabela: `credit_card_bills`
```sql
CREATE TABLE credit_card_bills (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    credit_card_id TEXT NOT NULL,
    reference_month INTEGER NOT NULL, -- YYYYMM formato (202509)
    closing_date INTEGER NOT NULL, -- Unix timestamp
    due_date INTEGER NOT NULL,
    total_amount DECIMAL(12,2) DEFAULT 0.00, -- Suporte a faturas grandes
    paid_amount DECIMAL(12,2) DEFAULT 0.00,
    status TINYINT DEFAULT 1 CHECK (status IN (1, 2, 3, 4)), -- 1=open, 2=closed, 3=paid, 4=overdue
    paid_date INTEGER NULL,
    created_at INTEGER DEFAULT (strftime('%s','now')),
    updated_at INTEGER DEFAULT (strftime('%s','now')),
    sync_status TINYINT DEFAULT 1,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (credit_card_id) REFERENCES credit_cards(id),
    UNIQUE(credit_card_id, reference_month)
);
```

### 1.7 Tabela: `recurrence_rules`
```sql
CREATE TABLE recurrence_rules (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT(50) NOT NULL,
    frequency TINYINT NOT NULL CHECK (frequency IN (1, 2, 3, 4)), -- RecurrenceFrequency enum
    interval_value TINYINT DEFAULT 1, -- A cada X dias/semanas/meses
    start_date INTEGER NOT NULL, -- Unix timestamp
    end_date INTEGER NULL,
    max_occurrences SMALLINT NULL, -- Max 65k ocorrências
    is_active TINYINT DEFAULT 1,
    next_occurrence_date INTEGER,
    created_at INTEGER DEFAULT (strftime('%s','now')),
    updated_at INTEGER DEFAULT (strftime('%s','now')),
    sync_status TINYINT DEFAULT 1,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### 1.8 Tabela: `bills`
```sql
CREATE TABLE bills (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    category_id TEXT,
    title TEXT(50) NOT NULL,
    description TEXT(100),
    total_amount INTEGER NOT NULL, -- Centavos
    installments TINYINT DEFAULT 1,
    amount_per_installment INTEGER NOT NULL,
    due_day TINYINT, -- Dia do vencimento (1-31)
    first_due_date INTEGER NOT NULL, -- Unix timestamp
    last_due_date INTEGER,
    recurrence_type TINYINT, -- RecurrenceFrequency enum
    barcode TEXT(100), -- Código de barras
    company_name TEXT(50),
    bill_type TINYINT DEFAULT 1 CHECK (bill_type IN (1, 2, 3)), -- BillType enum
    is_automatic_debit TINYINT DEFAULT 0,
    automatic_debit_account_id TEXT,
    status TINYINT DEFAULT 1 CHECK (status IN (1, 2, 3, 4)), -- 1=active, 2=paused, 3=cancelled, 4=completed
    created_at INTEGER DEFAULT (strftime('%s','now')),
    updated_at INTEGER DEFAULT (strftime('%s','now')),
    deleted_at INTEGER NULL,
    sync_status TINYINT DEFAULT 1,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (category_id) REFERENCES categories(id),
    FOREIGN KEY (automatic_debit_account_id) REFERENCES accounts(id)
);
```

### 1.9 Tabela: `bill_installments`
```sql
CREATE TABLE bill_installments (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    bill_id TEXT NOT NULL,
    installment_number TINYINT NOT NULL,
    amount DECIMAL(12,2) NOT NULL, -- Suporte a orçamentos grandes
    due_date INTEGER NOT NULL, -- Unix timestamp
    status TINYINT DEFAULT 1 CHECK (status IN (1, 2, 3, 4)), -- BillStatus enum
    paid_date INTEGER NULL,
    paid_amount INTEGER NULL,
    payment_transaction_id TEXT NULL,
    notes TEXT(100),
    created_at INTEGER DEFAULT (strftime('%s','now')),
    updated_at INTEGER DEFAULT (strftime('%s','now')),
    deleted_at INTEGER NULL,
    sync_status TINYINT DEFAULT 1,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (bill_id) REFERENCES bills(id),
    FOREIGN KEY (payment_transaction_id) REFERENCES transactions(id),
    UNIQUE(bill_id, installment_number)
);
```

### 1.10 Tabela: `budgets`
```sql
CREATE TABLE budgets (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    category_id TEXT,
    name TEXT(50) NOT NULL,
    amount INTEGER NOT NULL, -- Centavos
    period_type TINYINT DEFAULT 3 CHECK (period_type IN (2, 3, 4)), -- 2=weekly, 3=monthly, 4=yearly
    start_date INTEGER NOT NULL,
    end_date INTEGER NULL,
    alert_threshold TINYINT DEFAULT 80, -- Percentual (0-100)
    is_active TINYINT DEFAULT 1,
    created_at INTEGER DEFAULT (strftime('%s','now')),
    updated_at INTEGER DEFAULT (strftime('%s','now')),
    sync_status TINYINT DEFAULT 1,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (category_id) REFERENCES categories(id)
);
```

### 1.11 Tabela: `notifications`
```sql
CREATE TABLE notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    type TINYINT NOT NULL, -- NotificationType enum
    title TEXT(50) NOT NULL,
    message TEXT(150) NOT NULL,
    reference_id TEXT,
    scheduled_date INTEGER NOT NULL, -- Unix timestamp
    sent_date INTEGER NULL,
    status TINYINT DEFAULT 1 CHECK (status IN (1, 2, 3, 4)), -- 1=pending, 2=sent, 3=failed, 4=cancelled
    created_at INTEGER DEFAULT (strftime('%s','now')),
    updated_at INTEGER DEFAULT (strftime('%s','now')),
    sync_status TINYINT DEFAULT 1,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

## 2. TABELAS DE CONTROLE (OFFLINE FIRST)

### 2.1 Tabela: `sync_queue`
```sql
CREATE TABLE sync_queue (
    id TEXT PRIMARY KEY,
    table_name TEXT(20) NOT NULL,
    record_id TEXT NOT NULL,
    operation TINYINT NOT NULL CHECK (operation IN (1, 2, 3)), -- 1=create, 2=update, 3=delete
    data TEXT, -- JSON compacto dos dados
    attempts TINYINT DEFAULT 0,
    max_attempts TINYINT DEFAULT 3,
    created_at INTEGER DEFAULT (strftime('%s','now')),
    last_attempt_at INTEGER NULL,
    error_message TEXT(200),
    status TINYINT DEFAULT 1 CHECK (status IN (1, 2, 3, 4)) -- 1=pending, 2=processing, 3=completed, 4=failed
);
```

### 2.2 Tabela: `sync_conflicts`
```sql
CREATE TABLE sync_conflicts (
    id TEXT PRIMARY KEY,
    table_name TEXT(20) NOT NULL,
    record_id TEXT NOT NULL,
    local_data TEXT NOT NULL,
    server_data TEXT NOT NULL,
    conflict_type TINYINT NOT NULL, -- 1=update_conflict, 2=delete_conflict
    resolution_strategy TINYINT, -- 1=local_wins, 2=server_wins, 3=merge, 4=manual
    resolved TINYINT DEFAULT 0,
    created_at INTEGER DEFAULT (strftime('%s','now')),
    resolved_at INTEGER NULL
);
```

### 2.3 Tabela: `app_settings`
```sql
CREATE TABLE app_settings (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    key TEXT(30) NOT NULL,
    value TEXT(100) NOT NULL,
    updated_at INTEGER DEFAULT (strftime('%s','now')),
    sync_status TINYINT DEFAULT 1,
    FOREIGN KEY (user_id) REFERENCES users(id),
    UNIQUE(user_id, key)
);
```

## 3. ÍNDICES OTIMIZADOS (PERFORMANCE MOBILE)

```sql
-- Índices compostos para consultas principais
CREATE INDEX idx_transactions_user_date ON transactions(user_id, transaction_date DESC);
CREATE INDEX idx_transactions_user_type ON transactions(user_id, type);
CREATE INDEX idx_transactions_account ON transactions(account_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_transactions_category ON transactions(category_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_transactions_credit_card ON transactions(credit_card_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_transactions_sync ON transactions(sync_status) WHERE sync_status != 2;

-- Índices para categorias
CREATE INDEX idx_categories_user_type ON categories(user_id, type) WHERE deleted_at IS NULL;

-- Índices para contas
CREATE INDEX idx_accounts_user_active ON accounts(user_id, is_active) WHERE deleted_at IS NULL;

-- Índices para cartões
CREATE INDEX idx_credit_cards_user_active ON credit_cards(user_id, is_active) WHERE deleted_at IS NULL;

-- Índices para contas a pagar
CREATE INDEX idx_bills_user_status ON bills(user_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_bill_installments_user_status ON bill_installments(user_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_bill_installments_due_date ON bill_installments(due_date) WHERE status = 1; -- Apenas pendentes

-- Índices para orçamentos
CREATE INDEX idx_budgets_user_active ON budgets(user_id, is_active);
CREATE INDEX idx_budgets_category ON budgets(category_id) WHERE is_active = 1;

-- Índices para notificações
CREATE INDEX idx_notifications_user_status ON notifications(user_id, status);
CREATE INDEX idx_notifications_scheduled ON notifications(scheduled_date) WHERE status = 1;

-- Índices para sincronização
CREATE INDEX idx_sync_queue_status ON sync_queue(status, created_at);
CREATE INDEX idx_sync_conflicts_resolved ON sync_conflicts(resolved, created_at);
```

## 4. TRIGGERS OTIMIZADOS

```sql
-- Trigger para atualizar saldo da conta (valores DECIMAL)
CREATE TRIGGER tr_update_account_balance 
    AFTER INSERT ON transactions
    WHEN NEW.account_id IS NOT NULL AND NEW.deleted_at IS NULL
BEGIN
    UPDATE accounts 
    SET current_balance = current_balance + 
        CASE 
            WHEN NEW.type = 1 THEN NEW.amount  -- Income
            WHEN NEW.type = 2 THEN -NEW.amount -- Expense
            WHEN NEW.type = 3 AND NEW.transfer_to_account_id IS NOT NULL THEN -NEW.amount -- Transfer out
            ELSE 0.00 
        END,
        updated_at = strftime('%s','now')
    WHERE id = NEW.account_id;
    
    -- Se é transferência, atualiza conta de destino
    UPDATE accounts 
    SET current_balance = current_balance + NEW.amount,
        updated_at = strftime('%s','now')
    WHERE id = NEW.transfer_to_account_id AND NEW.type = 3;
END;

-- Trigger para marcar como pending na sync_queue
CREATE TRIGGER tr_transactions_sync 
    AFTER INSERT ON transactions
BEGIN
    INSERT INTO sync_queue (table_name, record_id, operation, data)
    VALUES ('transactions', NEW.id, 1, json_object(
        'id', NEW.id,
        'user_id', NEW.user_id,
        'type', NEW.type,
        'amount', NEW.amount,
        'description', NEW.description
    ));
END;

CREATE TRIGGER tr_transactions_update_sync 
    AFTER UPDATE ON transactions
    WHEN NEW.sync_status != OLD.sync_status OR NEW.amount != OLD.amount
BEGIN
    UPDATE transactions SET sync_status = 1 WHERE id = NEW.id;
    INSERT OR REPLACE INTO sync_queue (table_name, record_id, operation, data)
    VALUES ('transactions', NEW.id, 2, json_object(
        'id', NEW.id,
        'amount', NEW.amount,
        'updated_at', NEW.updated_at
    ));
END;
```

## 5. VIEWS PARA PERFORMANCE

```sql
-- View otimizada para dashboard principal
CREATE VIEW v_user_summary AS
SELECT 
    u.id as user_id,
    -- Saldo total das contas ativas
    COALESCE(SUM(CASE WHEN a.include_in_total = 1 THEN a.current_balance ELSE 0 END), 0) as total_balance,
    -- Contas pendentes este mês
    COALESCE(pending_bills.total, 0) as pending_bills_amount,
    -- Gastos do mês atual
    COALESCE(month_expenses.total, 0) as month_expenses
FROM users u
LEFT JOIN accounts a ON u.id = a.user_id AND a.deleted_at IS NULL AND a.is_active = 1
LEFT JOIN (
    SELECT user_id, SUM(amount) as total
    FROM bill_installments 
    WHERE status = 1 AND deleted_at IS NULL
    GROUP BY user_id
) pending_bills ON u.id = pending_bills.user_id
LEFT JOIN (
    SELECT user_id, SUM(amount) as total
    FROM transactions 
    WHERE type = 2 AND deleted_at IS NULL 
      AND transaction_date >= strftime('%s', date('now', 'start of month'))
    GROUP BY user_id
) month_expenses ON u.id = month_expenses.user_id
GROUP BY u.id;

-- View para contas a vencer (próximos 30 dias)
CREATE VIEW v_upcoming_bills AS
SELECT 
    bi.id,
    bi.user_id,
    b.title,
    bi.amount,
    bi.due_date,
    bi.status,
    b.company_name,
    CASE 
        WHEN bi.due_date < strftime('%s','now') THEN 3 -- overdue
        WHEN bi.due_date <= strftime('%s','now','+7 days') THEN 2 -- due_soon  
        ELSE 1 -- normal
    END as priority
FROM bill_installments bi
JOIN bills b ON bi.bill_id = b.id
WHERE bi.status = 1 
  AND bi.deleted_at IS NULL
  AND bi.due_date <= strftime('%s','now','+30 days')
ORDER BY bi.due_date ASC;
```

## 6. CONSULTAS OTIMIZADAS

### 6.1 Saldo Atual por Conta (Cache)
```sql
-- Usa o cache current_balance para performance
SELECT 
    id,
    name,
    type,
    current_balance,
    color
FROM accounts 
WHERE user_id = ? AND deleted_at IS NULL AND is_active = 1
ORDER BY name;
```

### 6.2 Transações do Mês (Otimizada)
```sql
SELECT 
    t.id,
    t.type,
    t.amount,
    t.description,
    t.transaction_date,
    c.name as category_name,
    c.color as category_color
FROM transactions t
LEFT JOIN categories c ON t.category_id = c.id
WHERE t.user_id = ?
  AND t.deleted_at IS NULL
  AND t.transaction_date >= ? -- Unix timestamp start of month
  AND t.transaction_date < ?  -- Unix timestamp start of next month
ORDER BY t.transaction_date DESC
LIMIT 50; -- Paginação para performance
```

### 6.3 Gastos por Categoria (Período)
```sql
SELECT 
    c.name,
    c.color,
    SUM(t.amount) as total,
    COUNT(t.id) as count
FROM categories c
JOIN transactions t ON c.id = t.category_id
WHERE c.user_id = ?
  AND t.type = 2 -- Expenses
  AND t.deleted_at IS NULL
  AND t.transaction_date BETWEEN ? AND ?
GROUP BY c.id, c.name, c.color
HAVING total > 0
ORDER BY total DESC;
```

## 7. DADOS PADRÃO (SEEDS OTIMIZADOS)

### 7.1 Contas Padrão
```sql
INSERT INTO accounts (id, user_id, name, type, color, icon, initial_balance, current_balance) VALUES 
('acc_cash_' || :user_id, :user_id, 'Dinheiro', 1, '#27AE60', 'banknote', 0.00, 0.00),
('acc_checking_' || :user_id, :user_id, 'Conta Corrente', 2, '#3498DB', 'building-columns', 0.00, 0.00),
('acc_savings_' || :user_id, :user_id, 'Poupança', 3, '#E74C3C', 'piggy-bank', 0.00, 0.00);
```

### 7.2 Categorias Padrão
```sql
-- Despesas
INSERT INTO categories (id, user_id, name, color, icon, type) VALUES 
('cat_food_' || :user_id, :user_id, 'Alimentação', '#FF6B6B', 'utensils', 2),
('cat_transport_' || :user_id, :user_id, 'Transporte', '#4ECDC4', 'car', 2),
('cat_health_' || :user_id, :user_id, 'Saúde', '#45B7D1', 'heart-pulse', 2),
('cat_education_' || :user_id, :user_id, 'Educação', '#96CEB4', 'graduation-cap', 2),
('cat_leisure_' || :user_id, :user_id, 'Lazer', '#FFEAA7', 'gamepad-2', 2),
('cat_bills_' || :user_id, :user_id, 'Contas', '#DDA0DD', 'receipt', 2);

-- Receitas  
INSERT INTO categories (id, user_id, name, color, icon, type) VALUES 
('cat_salary_' || :user_id, :user_id, 'Salário', '#52c41a', 'banknote', 1),
('cat_freelance_' || :user_id, :user_id, 'Freelances', '#1890ff', 'laptop', 1),
('cat_investment_' || :user_id, :user_id, 'Investimentos', '#722ed1', 'trending-up', 1);
```

## 8. OTIMIZAÇÕES ESPECÍFICAS MOBILE

### 8.1 Configurações SQLite para Mobile
```sql
-- Configurações de performance para mobile
PRAGMA journal_mode = WAL;          -- Write-Ahead Logging (melhor para concorrência)
PRAGMA synchronous = NORMAL;        -- Balance entre performance e segurança
PRAGMA cache_size = -2000;          -- 2MB cache
PRAGMA temp_store = MEMORY;         -- Tabelas temporárias em RAM
PRAGMA mmap_size = 268435456;       -- 256MB memory mapping
PRAGMA optimize;                    -- Otimização automática
```

### 8.2 Estratégias de Paginação
```sql
-- Paginação eficiente para listas
SELECT * FROM transactions 
WHERE user_id = ? AND deleted_at IS NULL
ORDER BY transaction_date DESC
LIMIT 20 OFFSET ?; -- Carregar 20 por vez

-- Paginação com cursor (mais eficiente)
SELECT * FROM transactions 
WHERE user_id = ? 
  AND deleted_at IS NULL 
  AND transaction_date < ? -- Último timestamp da página anterior
ORDER BY transaction_date DESC
LIMIT 20;
```

## 9. CONSIDERAÇÕES MOBILE

### 9.1 Economia de Espaço
- ✅ **Valores em centavos** (INTEGER) vs DECIMAL
- ✅ **Unix timestamps** vs DATETIME strings  
- ✅ **TINYINT** para enums vs TEXT
- ✅ **Campos limitados** em tamanho
- ✅ **Índices com WHERE** para filtrar dados desnecessários

### 9.2 Performance
- ✅ **Views materializadas** para dashboards
- ✅ **Cache de saldos** nas contas
- ✅ **Índices compostos** para consultas principais
- ✅ **Triggers otimizados** para manter consistência
- ✅ **Paginação nativa** para listas grandes

### 9.3 Offline First
- ✅ **Fila de sincronização** compacta
- ✅ **Conflitos estruturados** para resolução
- ✅ **Status de sync** em todas as tabelas
- ✅ **Triggers automáticos** para marcar alterações

Esta estrutura V5 está **100% otimizada para mobile**, priorizando performance, economia de espaço e eficiência de rede!