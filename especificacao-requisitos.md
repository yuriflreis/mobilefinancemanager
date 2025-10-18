# Especificação de Requisitos - App Financeiro Offline First

## 1. REQUISITOS FUNCIONAIS

### RF01 - Autenticação e Segurança
- **RF01.1** - O sistema deve permitir cadastro de usuário com e-mail e senha
- **RF01.2** - O sistema deve permitir login com e-mail/senha, PIN (4-6 dígitos) ou biometria
- **RF01.3** - O sistema deve permitir configuração de autenticação por biometria (digital/face)
- **RF01.4** - O sistema deve permitir redefinição de senha via e-mail
- **RF01.5** - O sistema deve bloquear acesso após 3 tentativas incorretas por 15 minutos
- **RF01.6** - O sistema deve fazer logout automático após 5 minutos de inatividade

**Critérios de Aceitação:**
- Dados sensíveis devem ser criptografados localmente
- Autenticação biométrica deve funcionar em devices compatíveis
- Interface deve ser clara sobre tipo de autenticação configurada

### RF02 - Gestão de Despesas
- **RF02.1** - O sistema deve permitir cadastrar despesas com: valor, data, categoria, descrição e forma de pagamento
- **RF02.2** - O sistema deve permitir editar despesas já cadastradas
- **RF02.3** - O sistema deve permitir excluir despesas (com confirmação)
- **RF02.4** - O sistema deve permitir categorizar despesas (manual ou sugerida automaticamente)
- **RF02.5** - O sistema deve permitir anexar comprovantes/fotos às despesas
- **RF02.6** - O sistema deve permitir despesas recorrentes (mensal, semanal, etc.)
- **RF02.7** - O sistema deve permitir divisão de despesas em parcelas

**Critérios de Aceitação:**
- Formulário deve validar campos obrigatórios
- Data não pode ser futura para despesas já realizadas
- Valores devem aceitar apenas números positivos
- Categorias devem ter cores diferenciadas

### RF03 - Gestão de Receitas
- **RF03.1** - O sistema deve permitir cadastrar receitas com: valor, data, origem e descrição
- **RF03.2** - O sistema deve permitir editar receitas já cadastradas
- **RF03.3** - O sistema deve permitir excluir receitas (com confirmação)
- **RF03.4** - O sistema deve permitir receitas recorrentes (salário, freelances, etc.)
- **RF03.5** - O sistema deve categorizar tipos de receita (trabalho, investimentos, outros)

**Critérios de Aceitação:**
- Receitas futuras devem aparecer como "previstas"
- Deve distinguir visualmente receitas efetivadas das previstas

### RF04 - Gestão de Cartões de Crédito
- **RF04.1** - O sistema deve permitir cadastrar múltiplos cartões com: nome, limite, data de vencimento e fechamento
- **RF04.2** - O sistema deve calcular limite disponível automaticamente
- **RF04.3** - O sistema deve gerenciar faturas por período (aberta, fechada, paga)
- **RF04.4** - O sistema deve permitir lançar gastos diretamente no cartão
- **RF04.5** - O sistema deve calcular parcelas futuras automaticamente
- **RF04.6** - O sistema deve mostrar resumo mensal por cartão
- **RF04.7** - O sistema deve alertar quando próximo do limite (80% e 95%)

**Critérios de Aceitação:**
- Limite disponível deve ser atualizado em tempo real
- Faturas devem ser agrupadas por período de fechamento
- Parcelas futuras devem aparecer em meses subsequentes

### RF05 - Sistema de Alertas e Notificações
- **RF05.1** - O sistema deve enviar alertas de vencimento de contas (configurável: 1, 3, 7 dias antes)
- **RF05.2** - O sistema deve enviar alertas de vencimento de faturas de cartão
- **RF05.3** - O sistema deve alertar quando gastos mensais ultrapassarem orçamento definido
- **RF05.4** - O sistema deve permitir ativar/desativar tipos de notificação
- **RF05.5** - O sistema deve permitir configurar horário preferencial para notificações

**Critérios de Aceitação:**
- Notificações devem funcionar mesmo com app fechado
- Usuário deve poder personalizar quais alertas receber
- Alertas devem ser claros e informativos

### RF06 - Dashboards e Relatórios
- **RF06.1** - O sistema deve exibir dashboard principal com: saldo atual, gastos do mês, receitas do mês
- **RF06.2** - O sistema deve gerar gráficos de gastos por categoria (pizza/barras)
- **RF06.3** - O sistema deve mostrar evolução mensal de receitas vs despesas
- **RF06.4** - O sistema deve permitir filtros por período (semana, mês, ano, personalizado)
- **RF06.5** - O sistema deve gerar relatórios exportáveis em PDF
- **RF06.6** - O sistema deve permitir exportar dados em CSV
- **RF06.7** - O sistema deve mostrar ranking de categorias mais gastosas

**Critérios de Aceitação:**
- Gráficos devem ser interativos e responsivos
- Relatórios devem ser gerados rapidamente (<5 segundos)
- Exports devem manter formatação consistente

### RF07 - Funcionamento Offline
- **RF07.1** - O sistema deve permitir uso completo sem conexão à internet
- **RF07.2** - O sistema deve sincronizar automaticamente quando conexão for restabelecida
- **RF07.3** - O sistema deve indicar visualmente status de sincronização
- **RF07.4** - O sistema deve resolver conflitos de sincronização de forma inteligente
- **RF07.5** - O sistema deve manter backup local automático

**Critérios de Aceitação:**
- Todas as funcionalidades principais devem funcionar offline
- Sincronização deve ser transparente para o usuário
- Conflitos devem ser resolvidos priorizando dados mais recentes

### RF08 - Configurações e Personalização
- **RF08.1** - O sistema deve permitir definir moeda padrão
- **RF08.2** - O sistema deve permitir criar categorias personalizadas
- **RF08.3** - O sistema deve permitir definir orçamento mensal por categoria
- **RF08.4** - O sistema deve permitir backup/restauração manual de dados
- **RF08.5** - O sistema deve permitir tema claro/escuro
- **RF08.6** - O sistema deve permitir idioma (português/inglês)

## 2. REQUISITOS NÃO FUNCIONAIS

### RNF01 - Performance
- **RNF01.1** - O sistema deve inicializar em menos de 3 segundos
- **RNF01.2** - As telas devem carregar em menos de 2 segundos
- **RNF01.3** - O sistema deve suportar até 10.000 transações sem degradação de performance
- **RNF01.4** - A sincronização deve processar até 1000 registros por minuto

### RNF02 - Usabilidade
- **RNF02.1** - Interface deve seguir guidelines de Material Design (Android) e Human Interface (iOS)
- **RNF02.2** - O sistema deve ser acessível para usuários com deficiência visual
- **RNF02.3** - Textos devem ter tamanho mínimo de 14px
- **RNF02.4** - Cores devem ter contraste mínimo de 4.5:1
- **RNF02.5** - Sistema deve funcionar bem em telas de 4" a 7"

### RNF03 - Compatibilidade
- **RNF03.1** - Suporte a Android 9.0+ (API level 28+)
- **RNF03.2** - Suporte a iOS 14.0+
- **RNF03.3** - Compatibilidade com diferentes densidades de tela
- **RNF03.4** - Funcionamento em orientação retrato e paisagem

### RNF04 - Segurança
- **RNF04.1** - Dados sensíveis devem ser criptografados (AES-256)
- **RNF04.2** - Comunicação com servidor deve usar HTTPS/TLS 1.3
- **RNF04.3** - Não deve armazenar senhas em texto plano
- **RNF04.4** - Deve implementar rate limiting para tentativas de login
- **RNF04.5** - Logs não devem conter informações sensíveis

### RNF05 - Confiabilidade
- **RNF05.1** - Sistema deve ter disponibilidade de 99.5%
- **RNF05.2** - Deve recuperar-se automaticamente de falhas menores
- **RNF05.3** - Backup automático deve ser executado diariamente
- **RNF05.4** - Sistema deve funcionar corretamente após quedas inesperadas

### RNF06 - Manutenibilidade
- **RNF06.1** - Código deve seguir padrões de Clean Code
- **RNF06.2** - Cobertura de testes deve ser mínima de 70%
- **RNF06.3** - Documentação técnica deve estar atualizada
- **RNF06.4** - Arquitetura deve permitir adição de novas funcionalidades facilmente

### RNF07 - Escalabilidade
- **RNF07.1** - Sistema deve suportar crescimento de 100% de usuários sem reestruturação
- **RNF07.2** - Banco de dados deve suportar particionamento horizontal
- **RNF07.3** - API deve suportar cache para reduzir latência

## 3. REQUISITOS DE DOMÍNIO

### RD01 - Regulamentações Financeiras
- **RD01.1** - Sistema deve permitir exportação de dados para Imposto de Renda
- **RD01.2** - Relatórios devem seguir formatação padrão brasileira (R$, dd/mm/aaaa)
- **RD01.3** - Sistema deve considerar feriados nacionais para alertas

### RD02 - Boas Práticas Financeiras
- **RD02.1** - Sistema deve sugerir criação de reserva de emergência
- **RD02.2** - Deve alertar quando gastos superam 70% da renda
- **RD02.3** - Deve categorizar automaticamente transações similares

## 4. RESTRIÇÕES

### RT01 - Tecnológicas
- Desenvolvimento obrigatório em React Native + TypeScript
- Banco de dados local SQLite ou WatermelonDB
- Backend em Node.js ou Firebase
- Versionamento obrigatório via Git

### RT02 - Projeto
- Prazo máximo de desenvolvimento: 6 meses
- Equipe: 1 desenvolvedor
- Orçamento limitado (serviços gratuitos/baixo custo)

### RT03 - Negócio
- App deve ser gratuito
- Não deve coletar dados desnecessários do usuário
- Deve funcionar completamente offline

## 5. CASOS DE USO PRIORITÁRIOS

1. **UC01** - Usuário registra uma despesa rapidamente
2. **UC02** - Usuário consulta saldo atual
3. **UC03** - Usuário visualiza gastos do mês por categoria
4. **UC04** - Usuário recebe alerta de vencimento de conta
5. **UC05** - Usuário usa app sem internet
6. **UC06** - Usuário configura cartão de crédito
7. **UC07** - Usuário exporta relatório mensal

Esta especificação servirá como guia durante todo o desenvolvimento e pode ser refinada conforme necessário durante as sprints.