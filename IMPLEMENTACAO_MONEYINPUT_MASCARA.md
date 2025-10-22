# Implementação: MoneyInput com Máscara em Tempo Real

## 🎯 Objetivo
Modificar o componente `MoneyInput` para aplicar máscara monetária **em cada dígito digitado**, tratando cada número como centavos.

## 📋 Comportamento Esperado

```
Usuário digita: 1       → Mostra: R$ 0,01
Usuário digita: 10      → Mostra: R$ 0,10
Usuário digita: 105     → Mostra: R$ 1,05
Usuário digita: 1050    → Mostra: R$ 10,50
Usuário digita: 10500   → Mostra: R$ 105,00
Usuário digita: 105000  → Mostra: R$ 1.050,00
```

## 🔧 Implementação

### **Arquivo:** `src/components/common/MoneyInput.tsx`

### **Solução:**

Substituir TODO o conteúdo do arquivo pelo código abaixo:

```typescript
// src/components/common/MoneyInput.tsx
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TextInputProps,
} from 'react-native';
import { Colors, Spacing, BorderRadius, FontSizes, FontWeights } from '../../constants/theme';

interface MoneyInputProps extends Omit<TextInputProps, 'value' | 'onChangeText'> {
  label?: string;
  value: number; // Valor em reais (decimal)
  onChangeText: (value: number) => void; // Retorna valor decimal
  showCurrency?: boolean;
}

export default function MoneyInput({
  label,
  value,
  onChangeText,
  showCurrency = true,
  ...textInputProps
}: MoneyInputProps) {
  // Estado interno: armazena valor em centavos como string
  const [centavos, setCentavos] = React.useState<string>(() => {
    // Converte valor inicial (decimal) para centavos
    return Math.round(value * 100).toString();
  });

  /**
   * Formata centavos para exibição com máscara
   * Ex: "1050" -> "10,50"
   */
  const formatarParaExibicao = (valorEmCentavos: string): string => {
    if (!valorEmCentavos || valorEmCentavos === '0') {
      return '0,00';
    }

    // Garante que temos pelo menos 3 caracteres (ex: "1" vira "001")
    const centavosFormatados = valorEmCentavos.padStart(3, '0');
    
    // Separa parte inteira e decimal
    const tamanho = centavosFormatados.length;
    const parteDecimal = centavosFormatados.slice(-2); // Últimos 2 dígitos
    const parteInteira = centavosFormatados.slice(0, tamanho - 2); // Restante

    // Adiciona pontos de milhar
    const parteInteiraFormatada = parteInteira.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

    return `${parteInteiraFormatada},${parteDecimal}`;
  };

  /**
   * Manipula mudança de texto durante digitação
   * Trata cada número digitado como centavos
   */
  const handleChangeText = (text: string) => {
    // Remove tudo que não é número
    const apenasNumeros = text.replace(/\D/g, '');
    
    // Se ficou vazio, reseta para zero
    if (!apenasNumeros) {
      setCentavos('0');
      onChangeText(0);
      return;
    }

    // Remove zeros à esquerda, mas mantém pelo menos um zero
    const semZerosEsquerda = apenasNumeros.replace(/^0+/, '') || '0';

    // Limita a 15 dígitos (R$ 999.999.999.999,99)
    const limitado = semZerosEsquerda.slice(0, 15);

    // Atualiza estado interno (centavos)
    setCentavos(limitado);

    // Converte para decimal e notifica o pai
    const valorDecimal = parseInt(limitado) / 100;
    onChangeText(valorDecimal);
  };

  // Sincroniza quando o valor externo mudar
  React.useEffect(() => {
    const centavosExterno = Math.round(value * 100).toString();
    if (centavosExterno !== centavos) {
      setCentavos(centavosExterno);
    }
  }, [value]);

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={styles.inputContainer}>
        {showCurrency && <Text style={styles.currencySymbol}>R$</Text>}
        <TextInput
          style={[styles.input, showCurrency && styles.inputWithCurrency]}
          placeholder="0,00"
          placeholderTextColor={Colors.gray}
          keyboardType="number-pad"
          value={formatarParaExibicao(centavos)}
          onChangeText={handleChangeText}
          {...textInputProps}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.sm,
  },
  label: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    color: Colors.darkGray,
    marginBottom: Spacing.sm,
    marginTop: Spacing.lg,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.veryLightGray,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.backgroundLight,
  },
  currencySymbol: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
    color: Colors.darkGray,
    marginLeft: Spacing.md,
    marginRight: Spacing.sm,
  },
  input: {
    flex: 1,
    padding: Spacing.md,
    fontSize: FontSizes.md,
    color: Colors.black,
    fontWeight: FontWeights.medium,
  },
  inputWithCurrency: {
    paddingLeft: 0,
  },
});
```

## ✅ Resultado

Após a implementação:

1. ✅ **Máscara em tempo real:** Formata a cada dígito digitado
2. ✅ **Lógica de centavos:** Cada número é tratado como centavo
3. ✅ **Formatação automática:** Adiciona pontos de milhar e vírgula
4. ✅ **Sem bugs:** Remove zeros à esquerda corretamente
5. ✅ **Limite de valor:** Máximo R$ 999.999.999.999,99
6. ✅ **Interface simples:** `value` e `onChangeText` trabalham com decimais

## 🔄 Próximos Passos

Após implementar esta melhoria:

1. **Testar em todas as telas** que usam MoneyInput:
   - AccountModal (Contas)
   - GoalModal (Metas)  
   - RecurringRuleModal (Recorrências)
   - CreditCardExpenseModal (Gastos de cartão)
   - CreditCardModal (Cartão de crédito)

2. **Implementar melhoria #3:** Substituir TextInput por MoneyInput em TransactionsScreen

## 📝 Notas

- O componente continua compatível com todas as telas existentes
- A interface externa não mudou: recebe e retorna valores decimais
- Apenas o comportamento interno mudou: trabalha com centavos
- Não quebra código existente

## ⏱️ Tempo Estimado
**1 hora** (conforme estimativa original)
