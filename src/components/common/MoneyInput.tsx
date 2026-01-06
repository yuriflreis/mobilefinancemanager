import React, { useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TextInputProps,
} from 'react-native';
import { Spacing, BorderRadius, FontSizes, FontWeights } from '../../constants/themes';
import { useTheme } from '../../hooks/useTheme';

interface MoneyInputProps extends Omit<TextInputProps, 'value' | 'onChangeText'> {
  label?: string;
  value: number;
  onChangeText: (value: number) => void;
  showCurrency?: boolean;
}

const formatarParaExibicao = (valorEmCentavos: string): string => {
  if (!valorEmCentavos || valorEmCentavos === '0') {
    return '0,00';
  }

  const centavosFormatados = valorEmCentavos.padStart(3, '0');
  const tamanho = centavosFormatados.length;
  const parteDecimal = centavosFormatados.slice(-2);
  const parteInteira = centavosFormatados.slice(0, tamanho - 2);
  const parteInteiraFormatada = parteInteira.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  return `${parteInteiraFormatada},${parteDecimal}`;
};

export default function MoneyInput({
  label,
  value,
  onChangeText,
  showCurrency = true,
  ...textInputProps
}: MoneyInputProps) {
  const { theme } = useTheme();
  const isInternalChange = useRef(false);
  const [centavos, setCentavos] = React.useState<string>(() => {
    return Math.round(value * 100).toString();
  });

  const handleChangeText = useCallback((text: string) => {
    const apenasNumeros = text.replace(/\D/g, '');
    
    if (!apenasNumeros) {
      isInternalChange.current = true;
      setCentavos('0');
      onChangeText(0);
      return;
    }

    const semZerosEsquerda = apenasNumeros.replace(/^0+/, '') || '0';
    const limitado = semZerosEsquerda.slice(0, 15);

    isInternalChange.current = true;
    setCentavos(limitado);
    onChangeText(parseInt(limitado) / 100);
  }, [onChangeText]);

  React.useEffect(() => {
    if (isInternalChange.current) {
      isInternalChange.current = false;
      return;
    }
    const centavosExterno = Math.round(value * 100).toString();
    setCentavos(centavosExterno);
  }, [value]);

  const displayValue = formatarParaExibicao(centavos);

  return (
    <View style={styles.container}>
      {label && <Text style={[styles.label, { color: theme.colors.text }]}>{label}</Text>}
      <View style={[
        styles.inputContainer,
        {
          borderColor: theme.colors.border,
          backgroundColor: theme.colors.card,
        }
      ]}>
        {showCurrency && <Text style={[styles.currencySymbol, { color: theme.colors.text }]}>R$</Text>}
        <TextInput
          style={[
            styles.input,
            { color: theme.colors.text },
            showCurrency && styles.inputWithCurrency
          ]}
          placeholder="0,00"
          placeholderTextColor={theme.colors.textSecondary}
          keyboardType="number-pad"
          value={displayValue}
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
    marginBottom: Spacing.sm,
    marginTop: Spacing.lg,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
  },
  currencySymbol: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
    marginLeft: Spacing.md,
    marginRight: Spacing.sm,
  },
  input: {
    flex: 1,
    padding: Spacing.md,
    fontSize: FontSizes.md,
    fontWeight: FontWeights.medium,
  },
  inputWithCurrency: {
    paddingLeft: 0,
  },
});
