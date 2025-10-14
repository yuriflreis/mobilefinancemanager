# 💰 Mobile Finance Manager

> Aplicativo mobile de controle financeiro pessoal desenvolvido em React Native

[![React Native](https://img.shields.io/badge/React%20Native-0.81.4-blue.svg)](https://reactnative.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8.3-blue.svg)](https://www.typescriptlang.org/)
[![WatermelonDB](https://img.shields.io/badge/WatermelonDB-0.28.0-green.svg)](https://nozbe.github.io/WatermelonDB/)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

Um aplicativo completo e intuitivo para gerenciar suas finanças pessoais, permitindo controlar contas bancárias, registrar transações e organizar gastos por categorias.

---

## ✨ Features

### ✅ Implementadas

#### 💼 Gerenciamento de Contas
- ✅ Criar, editar e desativar contas
- ✅ Múltiplos tipos: Dinheiro, Conta Corrente, Poupança, Investimentos
- ✅ Personalização com cores e ícones
- ✅ Definição de saldo inicial
- ✅ Cálculo automático de saldo atual
- ✅ Visualização de variação em relação ao saldo inicial

#### 💰 Transações
- ✅ Registrar receitas e despesas
- ✅ Associar transações a contas específicas
- ✅ Categorização de transações
- ✅ Editar e excluir transações
- ✅ Filtros por tipo (Todas/Receitas/Despesas)
- ✅ Atualização automática de saldos
- ✅ Data de transação automática

#### 📂 Categorias
- ✅ Sistema completo de categorias
- ✅ 11 categorias padrão pré-configuradas
  - **Receitas:** Salário, Freelance, Investimentos
  - **Despesas:** Alimentação, Transporte, Saúde, Educação, Lazer, Moradia, Vestuário, Outros
- ✅ Ícones e cores personalizadas
- ✅ Filtros por tipo de categoria
- ✅ Estatísticas de categorias

#### 🏠 Dashboard
- ✅ Saldo total consolidado
- ✅ Resumo de contas cadastradas
- ✅ Contagem de categorias
- ✅ Navegação rápida

#### 🎨 Interface
- ✅ Design moderno e intuitivo
- ✅ Tema de cores consistente
- ✅ Feedback visual em todas as ações
- ✅ Estados de loading
- ✅ Alertas e confirmações
- ✅ Ícones e emojis para melhor UX

---

## 🛠️ Tecnologias

### Core
- **[React Native](https://reactnative.dev/)** 0.81.4 - Framework mobile
- **[TypeScript](https://www.typescriptlang.org/)** 5.8.3 - Tipagem estática
- **[React Navigation](https://reactnavigation.org/)** 7.x - Navegação entre telas

### Database
- **[WatermelonDB](https://nozbe.github.io/WatermelonDB/)** 0.28.0 - Database local reativo
- **SQLite** - Armazenamento persistente

### UI/UX
- **React Native Gesture Handler** - Gestos e interações
- **React Native Safe Area Context** - Áreas seguras
- **React Native Screens** - Otimização de navegação

### DevTools
- **Babel** - Transpilação
- **ESLint** - Linting
- **Prettier** - Formatação de código

---

## 🚀 Como Rodar

### Pré-requisitos

- Node.js >= 20
- React Native CLI
- Android Studio (para emulador Android)
- Java JDK 11 ou superior

### Instalação

```bash
# Clone o repositório
git clone https://github.com/seu-usuario/mobile-finance-manager.git

# Entre na pasta do projeto
cd mobile-finance-manager/MobileFinanceManager

# Instale as dependências
npm install

# Configure o Android (apenas primeira vez)
cd android
./gradlew clean
cd ..

# Inicie o Metro Bundler
npm start

# Em outro terminal, rode no Android
npm run android
```

### Comandos Úteis

```bash
# Limpar cache
npm start -- --reset-cache

# Ver logs do Android
npx react-native log-android

# Limpar dados do app no emulador
adb shell pm clear com.mobilefinancemanager

# Recarregar app (no emulador)
adb shell input keyevent 82  # Abre menu dev
```

---

## 📁 Estrutura do Projeto

```
src/
├── components/          # Componentes reutilizáveis
│   ├── AccountModal.tsx
│   └── TransactionModal.tsx
├── constants/          
│   └── enums.ts        # Enums e constantes
├── database/
│   ├── models/         # Models do WatermelonDB
│   │   ├── Account.ts
│   │   ├── Category.ts
│   │   ├── Transaction.ts
│   │   └── User.ts
│   ├── schemas/        # Schema do database
│   │   └── index.ts
│   └── index.ts        # DatabaseService
├── navigation/
│   └── AppNavigator.tsx  # Configuração de rotas
└── screens/            # Telas do app
    ├── HomeScreen.tsx
    ├── AccountsScreen.tsx
    ├── TransactionsScreen.tsx
    └── CategoriesScreen.tsx
```

---

## 📱 Telas

### 🏠 Home
- Dashboard com saldo total
- Resumo de contas e categorias
- Acesso rápido às principais funcionalidades

### 💼 Contas
- Lista de todas as contas ativas
- Saldo total no header
- Criar contas padrão ou personalizadas
- Editar contas (nome, tipo, banco, saldo inicial, cor)
- Desativar contas

### 💰 Transações
- Lista cronológica de transações
- Filtros por tipo (Receitas/Despesas)
- Badges de categoria com cores
- Criar novas transações com categoria opcional
- Editar ou excluir transações existentes

### 📂 Categorias
- Estatísticas por tipo (Total/Receitas/Despesas)
- Filtros por tipo de categoria
- Criar categorias padrão
- Visualização com ícones e cores

---

## 🎯 Roadmap

### 📊 Fase 2 - Relatórios e Gráficos (Planejado)
- Gráfico de pizza: gastos por categoria
- Gráfico de barras: evolução mensal
- Resumo mensal (receitas x despesas)
- Comparativo entre meses
- Top 5 maiores despesas

### 🔍 Fase 3 - Filtros Avançados (Planejado)
- Filtro por período (hoje, semana, mês, ano, customizado)
- Filtro por conta específica
- Filtro por categoria
- Filtro por valor (mínimo/máximo)
- Busca por descrição

### 🔄 Fase 4 - Transferências (Planejado)
- Transferências entre contas
- Histórico de transferências
- Seleção de conta origem e destino

### 🎯 Fase 5 - Metas Financeiras (Planejado)
- Criar metas de economia
- Acompanhar progresso
- Notificações de progresso

### 📤 Fase 6 - Exportação (Planejado)
- Exportar para CSV
- Exportar para PDF
- Backup e restauração

### ⚙️ Fase 7 - Configurações (Planejado)
- Escolher moeda padrão
- Tema escuro/claro
- Tutorial inicial
- Sobre o app

### 🔁 Fase 8 - Recorrências (Planejado)
- Transações recorrentes (mensal, semanal)
- Geração automática
- Notificações de vencimento

---

## 🗄️ Banco de Dados

### Schema WatermelonDB

**Users**
- email, name, currency, theme, sync_status

**Accounts**
- user_id, name, type, bank_name, initial_balance, current_balance, color, icon, is_active, include_in_total

**Categories**
- user_id, name, type, color, icon, is_default

**Transactions**
- user_id, account_id, category_id, type, amount, description, transaction_date

### Relacionamentos
- User → Accounts (1:N)
- User → Categories (1:N)
- User → Transactions (1:N)
- Account → Transactions (1:N)
- Category → Transactions (1:N - opcional)

---

## 💡 Boas Práticas Implementadas

### Database
- ✅ Soft delete (não remove registros fisicamente)
- ✅ Timestamps automáticos
- ✅ Sync status para futura sincronização
- ✅ Indexes em chaves estrangeiras
- ✅ Relacionamentos bem definidos

### UI/UX
- ✅ Loading states em todas as operações
- ✅ Feedback visual (alertas de sucesso/erro)
- ✅ Confirmações para ações destrutivas
- ✅ Estados vazios com mensagens claras
- ✅ Indicadores visuais de ações disponíveis

### Código
- ✅ TypeScript para type safety
- ✅ Componentização adequada
- ✅ Separação de responsabilidades
- ✅ Tratamento de erros
- ✅ Logs para debugging

---

## 🤝 Como Contribuir

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

---

## 📝 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

---

## 👨‍💻 Autor

Desenvolvido com ❤️ usando React Native

---

## 📞 Suporte

Se encontrar algum problema ou tiver sugestões:
- Abra uma [Issue](https://github.com/seu-usuario/mobile-finance-manager/issues)
- Entre em contato via email

---

## 🙏 Agradecimentos

- [React Native](https://reactnative.dev/) - Framework incrível
- [WatermelonDB](https://nozbe.github.io/WatermelonDB/) - Database reativo e performático
- [React Navigation](https://reactnavigation.org/) - Navegação fluida

---

**⭐ Se este projeto te ajudou, considere dar uma estrela!**
