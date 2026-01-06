import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  FlatList,
} from 'react-native';
import { Colors, Spacing, BorderRadius, FontSizes, FontWeights } from '../../constants/themes';
import { useTheme } from '../../hooks/useTheme';
import type CreditCard from '../../database/models/CreditCard';

interface CreditCardDropdownProps {
  label: string;
  creditCards: CreditCard[];
  selectedCardId: string;
  onSelect: (cardId: string) => void;
}

function CreditCardDropdownComponent({
  label,
  creditCards,
  selectedCardId,
  onSelect,
}: CreditCardDropdownProps) {
  const { theme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  const selectedCard = creditCards.find(card => card.id === selectedCardId);

  const handleSelect = (cardId: string) => {
    onSelect(cardId);
    setIsOpen(false);
  };

  const renderCard = ({ item }: { item: CreditCard }) => {
    const isSelected = item.id === selectedCardId;

    return (
      <TouchableOpacity
        style={[
          styles.cardItem,
          { 
            backgroundColor: theme.colors.background,
            borderBottomColor: theme.colors.border,
          },
          isSelected && { backgroundColor: theme.colors.card },
        ]}
        onPress={() => handleSelect(item.id)}
        activeOpacity={0.7}
      >
        <View
          style={[styles.colorIndicator, { backgroundColor: item.color }]}
        />
        <View style={styles.cardInfo}>
          <Text style={[styles.cardName, { color: theme.colors.text }]}>
            {item.displayName}
          </Text>
          <Text style={[styles.cardLimit, { color: theme.colors.textSecondary }]}>
            Limite: {item.formattedLimit}
          </Text>
        </View>
        {isSelected && (
          <Text style={styles.checkmark}>✓</Text>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: theme.colors.text }]}>{label}</Text>
      
      <TouchableOpacity
        style={[
          styles.selector,
          { 
            backgroundColor: theme.colors.card,
            borderColor: theme.colors.border,
          }
        ]}
        onPress={() => setIsOpen(true)}
        activeOpacity={0.7}
      >
        {selectedCard ? (
          <>
            <View
              style={[
                styles.selectedColorIndicator,
                { backgroundColor: selectedCard.color },
              ]}
            />
            <View style={styles.selectedInfo}>
              <Text style={[styles.selectedName, { color: theme.colors.text }]}>
                {selectedCard.displayName}
              </Text>
              <Text style={[styles.selectedLimit, { color: theme.colors.textSecondary }]}>
                Limite: {selectedCard.formattedLimit}
              </Text>
            </View>
            <Text style={[styles.arrow, { color: theme.colors.textSecondary }]}>▼</Text>
          </>
        ) : (
          <Text style={[styles.placeholder, { color: theme.colors.textSecondary }]}>
            Selecione um cartão
          </Text>
        )}
      </TouchableOpacity>

      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsOpen(false)}
        >
          <View style={[styles.modalContent, { backgroundColor: theme.colors.card }]}>
            <View style={[styles.modalHeader, { borderBottomColor: theme.colors.border }]}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                Selecionar Cartão
              </Text>
              <TouchableOpacity onPress={() => setIsOpen(false)}>
                <Text style={[styles.closeButton, { color: theme.colors.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </View>
            
            <FlatList
              data={creditCards}
              keyExtractor={item => item.id}
              renderItem={renderCard}
              style={styles.cardList}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

export default React.memo(CreditCardDropdownComponent, (prevProps, nextProps) => {
  return (
    prevProps.selectedCardId === nextProps.selectedCardId &&
    prevProps.creditCards.length === nextProps.creditCards.length &&
    prevProps.label === nextProps.label
  );
});

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
  },
  label: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    marginBottom: Spacing.sm,
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    minHeight: 60,
  },
  selectedColorIndicator: {
    width: 4,
    height: 40,
    borderRadius: 2,
    marginRight: Spacing.md,
  },
  selectedInfo: {
    flex: 1,
  },
  selectedName: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
    marginBottom: 4,
  },
  selectedLimit: {
    fontSize: FontSizes.sm,
  },
  arrow: {
    fontSize: FontSizes.md,
    marginLeft: Spacing.sm,
  },
  placeholder: {
    fontSize: FontSizes.md,
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  modalContent: {
    width: '100%',
    maxHeight: '70%',
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
  },
  closeButton: {
    fontSize: 24,
    fontWeight: FontWeights.medium,
  },
  cardList: {
    maxHeight: 400,
  },
  cardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderBottomWidth: 1,
  },
  colorIndicator: {
    width: 4,
    height: 40,
    borderRadius: 2,
    marginRight: Spacing.md,
  },
  cardInfo: {
    flex: 1,
  },
  cardName: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
    marginBottom: 4,
  },
  cardLimit: {
    fontSize: FontSizes.sm,
  },
  checkmark: {
    fontSize: 20,
    color: Colors.success,
    fontWeight: FontWeights.bold,
  },
});
