import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TextInputProps,
} from 'react-native';
import { Spacing, BorderRadius, FontSizes, FontWeights } from '../../constants/themes';
import { useTheme } from '../../hooks/useTheme';

interface FormInputProps extends TextInputProps {
  label?: string;
  hint?: string;
}

export default function FormInput({
  label,
  hint,
  ...textInputProps
}: FormInputProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.container}>
      {label && (
        <Text style={[styles.label, { color: theme.colors.text }]}>
          {label}
          {hint && <Text style={[styles.hint, { color: theme.colors.textSecondary }]}> - {hint}</Text>}
        </Text>
      )}
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: theme.colors.card,
            borderColor: theme.colors.border,
            color: theme.colors.text,
          },
          textInputProps.multiline && styles.inputMultiline,
        ]}
        placeholderTextColor={theme.colors.textSecondary}
        {...textInputProps}
      />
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
  hint: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.normal,
  },
  input: {
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    padding: Spacing.md,
    fontSize: FontSizes.md,
  },
  inputMultiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
});
