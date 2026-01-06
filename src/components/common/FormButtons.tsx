// src/components/common/FormButtons.tsx
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Colors, Spacing, BorderRadius, FontSizes, FontWeights } from '../../constants/themes';

interface FormButtonsProps {
  onCancel: () => void;
  onSave: () => void;
  onDelete?: () => void;
  saveLabel?: string;
  cancelLabel?: string;
  deleteLabel?: string;
  loading?: boolean;
  saveDisabled?: boolean;
}

export default function FormButtons({
  onCancel,
  onSave,
  onDelete,
  saveLabel = 'Salvar',
  cancelLabel = 'Cancelar',
  deleteLabel = 'Excluir',
  loading = false,
  saveDisabled = false,
}: FormButtonsProps) {
  return (
    <View style={styles.container}>
      {onDelete && (
        <TouchableOpacity
          style={[styles.button, styles.deleteButton]}
          onPress={onDelete}
          disabled={loading}
        >
          <Text style={styles.deleteButtonText}>{deleteLabel}</Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity
        style={[
          styles.button,
          styles.cancelButton,
          onDelete && styles.buttonFlex,
        ]}
        onPress={onCancel}
        disabled={loading}
      >
        <Text style={styles.cancelButtonText}>{cancelLabel}</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          styles.button,
          styles.saveButton,
          onDelete && styles.buttonFlex,
          (loading || saveDisabled) && styles.disabledButton,
        ]}
        onPress={() => {
          console.log('🔵 Botão Salvar pressionado!');
          console.log('loading:', loading);
          console.log('saveDisabled:', saveDisabled);
          onSave();
        }}
        disabled={loading || saveDisabled}
      >
        <Text style={styles.saveButtonText}>
          {loading ? 'Salvando...' : saveLabel}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.xl,
  },
  button: {
    flex: 1,
    paddingVertical: Spacing.sm + 6,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
  },
  buttonFlex: {
    flex: 1,
  },
  deleteButton: {
    backgroundColor: Colors.error,
    flex: 0,
    paddingHorizontal: Spacing.xl - 4,
  },
  deleteButtonText: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
    color: Colors.white,
  },
  cancelButton: {
    backgroundColor: Colors.veryLightGray,
  },
  cancelButtonText: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
    color: Colors.darkGray,
  },
  saveButton: {
    backgroundColor: Colors.primary,
  },
  saveButtonText: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
    color: Colors.white,
  },
  disabledButton: {
    opacity: 0.5,
  },
});
