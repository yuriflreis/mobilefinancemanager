// src/components/common/ChipSelector.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Colors, Spacing, BorderRadius, FontSizes, FontWeights } from '../../constants/themes';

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
  collapsible?: boolean; // Nova prop para ativar expansão/recolhimento
  initialVisibleItems?: number; // Quantidade de itens visíveis inicialmente
}

export default function ChipSelector({
  items,
  selectedId,
  onSelect,
  label,
  showAll = false,
  allLabel = 'Todas',
  collapsible = false,
  initialVisibleItems = 3,
}: ChipSelectorProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  // Recolher quando um item for selecionado
  useEffect(() => {
    if (selectedId && collapsible) {
      setIsExpanded(false);
    }
  }, [selectedId, collapsible]);

  // Determinar quais itens mostrar
  const visibleItems = collapsible && !isExpanded 
    ? items.slice(0, initialVisibleItems)
    : items;

  const hasMoreItems = collapsible && items.length > initialVisibleItems;

  const handleSelect = (id: string) => {
    onSelect(id);
  };

  const renderChip = (item: ChipItem) => (
    <TouchableOpacity
      key={item.id}
      style={[
        styles.chip,
        selectedId === item.id && styles.chipActive,
        item.color && { borderColor: item.color },
      ]}
      onPress={() => handleSelect(item.id)}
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
  );

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      
      {/* Quando expandido, mostrar em grid vertical */}
      {collapsible && isExpanded ? (
        <View style={styles.expandedContainer}>
          <View style={styles.chipsGrid}>
            {showAll && (
              <TouchableOpacity
                style={[
                  styles.chip,
                  !selectedId && styles.chipActive,
                ]}
                onPress={() => handleSelect('')}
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
            {items.map(renderChip)}
          </View>
          
          <TouchableOpacity
            style={styles.collapseButton}
            onPress={() => setIsExpanded(false)}
          >
            <Text style={styles.collapseButtonText}>Recolher ↑</Text>
          </TouchableOpacity>
        </View>
      ) : (
        /* Quando recolhido, mostrar horizontal com scroll */
        <View style={styles.row}>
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
                onPress={() => handleSelect('')}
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
            {visibleItems.map(renderChip)}
          </ScrollView>
          
          {hasMoreItems && (
            <TouchableOpacity
              style={styles.expandButton}
              onPress={() => setIsExpanded(true)}
            >
              <Text style={styles.expandButtonText}>+</Text>
            </TouchableOpacity>
          )}
        </View>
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scroll: {
    flex: 1,
    marginBottom: Spacing.sm,
  },
  expandedContainer: {
    marginBottom: Spacing.sm,
  },
  chipsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  chip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md - 2,
    borderRadius: BorderRadius.xl,
    borderWidth: 2,
    borderColor: Colors.veryLightGray,
    marginRight: Spacing.sm,
    backgroundColor: Colors.background,
    marginBottom: Spacing.xs,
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
  expandButton: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.round,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  expandButtonText: {
    color: Colors.white,
    fontSize: 20,
    fontWeight: FontWeights.bold,
  },
  collapseButton: {
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  collapseButtonText: {
    color: Colors.white,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
});
