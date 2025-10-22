# Implementação do Seletor de Período - TransactionsScreen

## Mudanças necessárias:

### 1. Adicionar states no início do componente (após linha 21):

```typescript
// Período de exibição (padrão: últimos 7 dias)
const [startDate, setStartDate] = useState<Date>(() => {
  const date = new Date();
  date.setDate(date.getDate() - 6); // 7 dias atrás (incluindo hoje)
  date.setHours(0, 0, 0, 0);
  return date;
});
const [endDate, setEndDate] = useState<Date>(() => {
  const date = new Date();
  date.setHours(23, 59, 59, 999);
  return date;
});
const [periodModalVisible, setPeriodModalVisible] = useState(false);
const [tempStartDate, setTempStartDate] = useState<Date>(startDate);
const [tempEndDate, setTempEndDate] = useState<Date>(endDate);
```

### 2. Substituir a chamada em loadData (linha 88):

DE:
```typescript
const userTransactions = await DatabaseService.getUserTransactions(currentUser.id);
```

PARA:
```typescript
// Buscar transações apenas do período selecionado
const userTransactions = await DatabaseService.getTransactionsByPeriod(
  currentUser.id,
  startDate,
  endDate
);
```

### 3. Adicionar funções helpers antes de `getFilteredTransactions`:

```typescript
const formatDateShort = (date: Date) => {
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
};

const formatDateFull = (date: Date) => {
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const getDaysDifference = (start: Date, end: Date) => {
  const diff = end.getTime() - start.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1;
};

const handleQuickPeriod = (days: number) => {
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  
  const start = new Date();
  start.setDate(start.getDate() - (days - 1));
  start.setHours(0, 0, 0, 0);
  
  setTempStartDate(start);
  setTempEndDate(end);
};

const handleApplyPeriod = () => {
  const daysDiff = getDaysDifference(tempStartDate, tempEndDate);
  
  if (daysDiff > 31) {
    Alert.alert('Período inválido', 'O período máximo é de 31 dias');
    return;
  }
  
  if (tempStartDate > tempEndDate) {
    Alert.alert('Período inválido', 'A data inicial deve ser anterior à data final');
    return;
  }
  
  setStartDate(tempStartDate);
  setEndDate(tempEndDate);
  setPeriodModalVisible(false);
};
```

### 4. Adicionar useEffect para recarregar ao mudar período (após o primeiro useEffect):

```typescript
// Recarregar ao mudar período
useEffect(() => {
  if (user) {
    loadData();
  }
}, [startDate, endDate]);
```

### 5. Adicionar seletor de período no return, ANTES da barra de filtros:

```typescript
{/* Seletor de Período */}
<TouchableOpacity 
  style={styles.periodSelector}
  onPress={() => {
    setTempStartDate(startDate);
    setTempEndDate(endDate);
    setPeriodModalVisible(true);
  }}
  activeOpacity={0.7}
>
  <View style={styles.periodInfo}>
    <Text style={styles.periodLabel}>📅 Período</Text>
    <Text style={styles.periodDates}>
      {formatDateFull(startDate)} - {formatDateFull(endDate)}
    </Text>
    <Text style={styles.periodDays}>
      {getDaysDifference(startDate, endDate)} {getDaysDifference(startDate, endDate) === 1 ? 'dia' : 'dias'}
    </Text>
  </View>
  <Text style={styles.periodArrow}>›</Text>
</TouchableOpacity>
```

### 6. Adicionar modal, ANTES do "Modal de nova transação":

```typescript
{/* Modal de seleção de período */}
<Modal
  visible={periodModalVisible}
  animationType="slide"
  transparent={true}
  onRequestClose={() => setPeriodModalVisible(false)}
>
  <View style={styles.modalOverlay}>
    <View style={styles.periodModalContent}>
      <Text style={styles.modalTitle}>Selecionar Período</Text>
      
      <Text style={styles.periodWarning}>
        ⚠️ Período máximo: 31 dias
      </Text>

      {/* Botões rápidos */}
      <Text style={styles.label}>Períodos Rápidos</Text>
      <View style={styles.quickPeriodButtons}>
        <TouchableOpacity
          style={styles.quickButton}
          onPress={() => handleQuickPeriod(7)}
        >
          <Text style={styles.quickButtonText}>Últimos 7 dias</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.quickButton}
          onPress={() => handleQuickPeriod(15)}
        >
          <Text style={styles.quickButtonText}>Últimos 15 dias</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.quickButton}
          onPress={() => handleQuickPeriod(30)}
        >
          <Text style={styles.quickButtonText}>Últimos 30 dias</Text>
        </TouchableOpacity>
      </View>

      {/* Seleção personalizada */}
      <Text style={styles.label}>Período Personalizado</Text>
      
      <View style={styles.dateInputs}>
        <View style={styles.dateInputGroup}>
          <Text style={styles.dateLabel}>Data Inicial</Text>
          <View style={styles.dateInput}>
            <Text style={styles.dateInputText}>
              {formatDateFull(tempStartDate)}
            </Text>
          </View>
        </View>
        
        <View style={styles.dateInputGroup}>
          <Text style={styles.dateLabel}>Data Final</Text>
          <View style={styles.dateInput}>
            <Text style={styles.dateInputText}>
              {formatDateFull(tempEndDate)}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.periodSummary}>
        <Text style={styles.periodSummaryText}>
          Total: {getDaysDifference(tempStartDate, tempEndDate)} dias
        </Text>
        {getDaysDifference(tempStartDate, tempEndDate) > 31 && (
          <Text style={styles.periodError}>
            ❌ Excede o limite de 31 dias
          </Text>
        )}
      </View>

      <View style={styles.modalButtons}>
        <TouchableOpacity
          style={[styles.modalButton, styles.cancelButton]}
          onPress={() => setPeriodModalVisible(false)}
        >
          <Text style={styles.cancelButtonText}>Cancelar</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.modalButton, styles.saveButton]}
          onPress={handleApplyPeriod}
        >
          <Text style={styles.saveButtonText}>Aplicar</Text>
        </TouchableOpacity>
      </View>
    </View>
  </View>
</Modal>
```

### 7. Adicionar otimizações na FlatList:

```typescript
<FlatList
  data={filteredTransactions}
  keyExtractor={item => item.id}
  renderItem={renderTransaction}
  contentContainerStyle={styles.listContent}
  // Otimizações de performance
  initialNumToRender={20}
  maxToRenderPerBatch={10}
  windowSize={5}
  removeClippedSubviews={true}
  ListHeaderComponent={...}
/>
```

### 8. Adicionar estilos no final do StyleSheet:

```typescript
periodSelector: {
  backgroundColor: '#FFF',
  padding: 16,
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  borderBottomWidth: 1,
  borderBottomColor: '#E0E0E0',
},
periodInfo: {
  flex: 1,
},
periodLabel: {
  fontSize: 12,
  color: '#757575',
  marginBottom: 4,
},
periodDates: {
  fontSize: 16,
  fontWeight: '600',
  color: '#212121',
  marginBottom: 2,
},
periodDays: {
  fontSize: 12,
  color: '#F57C00',
  fontWeight: '600',
},
periodArrow: {
  fontSize: 24,
  color: '#757575',
},
periodModalContent: {
  backgroundColor: '#FFF',
  borderTopLeftRadius: 20,
  borderTopRightRadius: 20,
  padding: 24,
  maxHeight: '80%',
},
periodWarning: {
  fontSize: 13,
  color: '#FF9800',
  backgroundColor: '#FFF3E0',
  padding: 12,
  borderRadius: 8,
  marginBottom: 20,
  textAlign: 'center',
},
quickPeriodButtons: {
  flexDirection: 'row',
  gap: 8,
  marginBottom: 24,
},
quickButton: {
  flex: 1,
  paddingVertical: 12,
  backgroundColor: '#F5F5F5',
  borderRadius: 8,
  alignItems: 'center',
},
quickButtonText: {
  fontSize: 13,
  fontWeight: '600',
  color: '#424242',
},
dateInputs: {
  gap: 16,
  marginBottom: 16,
},
dateInputGroup: {
  gap: 8,
},
dateLabel: {
  fontSize: 14,
  fontWeight: '600',
  color: '#424242',
},
dateInput: {
  borderWidth: 1,
  borderColor: '#E0E0E0',
  borderRadius: 8,
  padding: 14,
  backgroundColor: '#FAFAFA',
},
dateInputText: {
  fontSize: 16,
  color: '#212121',
},
periodSummary: {
  backgroundColor: '#F3E5F5',
  padding: 12,
  borderRadius: 8,
  marginBottom: 20,
},
periodSummaryText: {
  fontSize: 14,
  fontWeight: '600',
  color: '#9C27B0',
  textAlign: 'center',
},
periodError: {
  fontSize: 12,
  color: '#F44336',
  marginTop: 4,
  textAlign: 'center',
},
```

## Resultado:
- ✅ Por padrão mostra últimos 7 dias
- ✅ Botões rápidos: 7, 15, 30 dias
- ✅ Limite máximo: 31 dias
- ✅ Query otimizada (busca apenas o período)
- ✅ Performance melhorada
