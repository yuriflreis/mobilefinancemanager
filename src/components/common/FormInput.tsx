// src/components/common/FormInput.tsx
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TextInputProps,
} from 'react-native';
import { Colors, Spacing, BorderRadius, FontSizes, FontWeights } from '../../constants/theme';

interface FormInputProps extends TextInputProps {
  label?: string;
  hint?: string;
}

export default function FormInput({
  label,
  hint,
  ...textInputProps
}: FormInputProps) {
  return (
    <View style={styles.container}>
      {label && (
        <Text style={styles.label}>
          {label}
          {hint && <Text style={styles.hint}> - {hint}</Text>}
        </Text>
      )}
      <TextInput
        style={[
          styles.input,
          textInputProps.multiline && styles.inputMultiline,
        ]}
        placeholderTextColor={Colors.gray}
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
    color: Colors.darkGray,
    marginBottom: Spacing.sm,
    marginTop: Spacing.lg,
  },
  hint: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.normal,
    color: Colors.gray,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.veryLightGray,
    borderRadius: BorderRadius.sm,
    padding: Spacing.md,
    fontSize: FontSizes.md,
    backgroundColor: Colors.backgroundLight,
  },
  inputMultiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
});
