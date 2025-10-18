// src/components/common/ChipSelector.tsx
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Colors, Spacing, BorderRadius, FontSizes, FontWeights } from '../../constants/theme';

interface ChipItem {
  id: string;
  label: string;
  icon?: string;
  color?: string;
}

interface ChipSelectorProps {
  items: ChipItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  label?: string;
  showAll?: boolean;
  allLabel?: string;
}

export default function ChipSelector({
  items,
  selectedId,
  onSelect,
  label,
  showAll = false,
  allLabel = 'Todas',
}: ChipSelectorProps) {
  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scroll}
      >
        {showAll && (
          <TouchableOpacity
            style={[
              styles.chip,
              !selectedId && styles.chipActive,
            ]}
            onPress={() => onSelect('')}
          >
            <Text
              style={[
                styles.chipText,
                !selectedId && styles.chipTextActive,
              ]}
            >
              {allLabel}
            </Text>
          </TouchableOpacity>
        )}
        {items.map(item => (
          <TouchableOpacity
            key={item.id}
            style={[
              styles.chip,
              selectedId === item.id && styles.chipActive,
              item.color && { borderColor: item.color },
            ]}
            onPress={() => onSelect(item.id)}
          >
            <Text
              style={[
                styles.chipText,
                selectedId === item.id && styles.chipTextActive,
              ]}
            >
              {item.icon && `${item.icon} `}
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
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
  scroll: {
    marginBottom: Spacing.sm,
  },
  chip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md - 2,
    borderRadius: BorderRadius.xl,
    borderWidth: 2,
    borderColor: Colors.veryLightGray,
    marginRight: Spacing.sm,
    backgroundColor: Colors.background,
  },
  chipActive: {
    backgroundColor: Colors.white,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: FontSizes.sm,
    color: Colors.gray,
    fontWeight: FontWeights.semibold,
  },
  chipTextActive: {
    color: Colors.black,
  },
});
