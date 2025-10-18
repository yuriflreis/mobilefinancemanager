// src/components/common/MoneyInput.tsx (MELHORADO COM MÁSCARA)
import React, { useState, useCallback } from 'react';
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
  value: string;
  onChangeText: (text: string) => void;
  showCurrency?: boolean;
}

export default function MoneyInput({
  label,
  value,
  onChangeText,
  showCurrency = true,
  ...textInputProps
}: MoneyInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [displayValue, setDisplayValue] = useState(value);

  // Sincronizar displayValue com value do pai
  React.useEffect(() => {
    setDisplayValue(value);
  }, [value]);

  /**
   * Formata o valor para exibição com máscara
   * Ex: "100" -> "100,00"
   * Ex: "1234.56" -> "1.234,56"
   */
  const formatCurrency = useCallback((text: string): string => {
    if (!text) return '';

    // Remove tudo que não é número
    const numbers = text.replace(/\D/g, '');
    
    if (!numbers) return '';

    // Converte para número e formata
    const number = parseFloat(numbers) / 100;
    
    return number.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }, []);

  /**
   * Remove formatação para obter valor puro
   * Ex: "1.234,56" -> "1234.56"
   */
  const unformatCurrency = useCallback((text: string): string => {
    return text.replace(/\./g, '').replace(',', '.');
  }, []);

  /**
   * Manipula mudança de texto durante digitação
   */
  const handleChangeText = useCallback((text: string) => {
    // Remove tudo que não é número ou vírgula/ponto
    const cleaned = text.replace(/[^\d,\.]/g, '');
    
    // Permite apenas uma vírgula ou ponto
    const parts = cleaned.split(/[,\.]/);
    if (parts.length > 2) {
      return; // Não permite múltiplos separadores
    }

    // Se tem separador, limita casas decimais a 2
    if (parts.length === 2) {
      const decimals = parts[1].slice(0, 2);
      const formatted = `${parts[0]},${decimals}`;
      setDisplayValue(formatted);
      onChangeText(formatted);
    } else {
      const formatted = cleaned.replace('.', ',');
      setDisplayValue(formatted);
      onChangeText(formatted);
    }
  }, [onChangeText]);

  /**
   * Aplica formatação completa quando sai do campo
   */
  const handleBlur = useCallback(() => {
    setIsFocused(false);
    
    if (displayValue) {
      const formatted = formatCurrency(displayValue);
      if (formatted !== displayValue) {
        setDisplayValue(formatted);
        onChangeText(formatted);
      }
    }
  }, [displayValue, formatCurrency, onChangeText]);

  /**
   * Remove formatação quando entra no campo
   */
  const handleFocus = useCallback(() => {
    setIsFocused(true);
    
    // Opcional: Remover formatação ao focar para facilitar edição
    // Descomente as linhas abaixo se preferir
    // if (value && value.includes('.')) {
    //   const unformatted = value.replace(/\./g, '');
    //   onChangeText(unformatted);
    // }
  }, []);

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[
        styles.inputContainer,
        isFocused && styles.inputContainerFocused,
      ]}>
        {showCurrency && <Text style={styles.currencySymbol}>R$</Text>}
        <TextInput
          style={[styles.input, showCurrency && styles.inputWithCurrency]}
          placeholder="0,00"
          placeholderTextColor={Colors.gray}
          keyboardType="decimal-pad"
          value={displayValue}
          onChangeText={handleChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          {...textInputProps}
        />
      </View>
      {/* Hint de formatação */}
      {isFocused && displayValue && (
        <Text style={styles.hint}>
          Valor: R$ {formatCurrency(displayValue)}
        </Text>
      )}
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
  inputContainerFocused: {
    borderColor: Colors.primary,
    backgroundColor: Colors.white,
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
  },
  inputWithCurrency: {
    paddingLeft: 0,
  },
  hint: {
    fontSize: FontSizes.xs,
    color: Colors.gray,
    marginTop: Spacing.xs,
    marginLeft: Spacing.xs,
  },
});
