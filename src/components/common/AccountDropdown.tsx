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
import type { Account } from '../../database/models/Account';

interface AccountDropdownProps {
  label: string;
  accounts: Account[];
  selectedAccountId: string;
  onSelect: (accountId: string) => void;
}

function AccountDropdownComponent({
  label,
  accounts,
  selectedAccountId,
  onSelect,
}: AccountDropdownProps) {
  const { theme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [showValues, setShowValues] = useState(false);

  const selectedAccount = accounts.find(acc => acc.id === selectedAccountId);

  const handleSelect = (accountId: string) => {
    onSelect(accountId);
    setIsOpen(false);
  };

  const formatValue = (value: string) => {
    return showValues ? value : '••••';
  };

  const renderAccount = ({ item }: { item: Account }) => {
    const isSelected = item.id === selectedAccountId;

    return (
      <TouchableOpacity
        style={[
          styles.accountItem,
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
        <View style={styles.accountInfo}>
          <Text style={[styles.accountName, { color: theme.colors.text }]}>
            {item.name}
          </Text>
          <Text style={[styles.accountBalance, { color: theme.colors.textSecondary }]}>
            {formatValue(item.formattedBalance)}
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
        {selectedAccount ? (
          <>
            <View
              style={[
                styles.selectedColorIndicator,
                { backgroundColor: selectedAccount.color },
              ]}
            />
            <View style={styles.selectedInfo}>
              <Text style={[styles.selectedName, { color: theme.colors.text }]}>
                {selectedAccount.name}
              </Text>
              <Text style={[styles.selectedBalance, { color: theme.colors.textSecondary }]}>
                {formatValue(selectedAccount.formattedBalance)}
              </Text>
            </View>
            <Text style={[styles.arrow, { color: theme.colors.textSecondary }]}>▼</Text>
          </>
        ) : (
          <Text style={[styles.placeholder, { color: theme.colors.textSecondary }]}>
            Selecione uma conta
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
                Selecionar Conta
              </Text>
              <View style={styles.headerActions}>
                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => setShowValues(!showValues)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.eyeIcon}>
                    {showValues ? '👁️' : '🙈'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setIsOpen(false)}>
                  <Text style={[styles.closeButton, { color: theme.colors.textSecondary }]}>✕</Text>
                </TouchableOpacity>
              </View>
            </View>
            
            <FlatList
              data={accounts}
              keyExtractor={item => item.id}
              renderItem={renderAccount}
              style={styles.accountList}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

export default React.memo(AccountDropdownComponent, (prevProps, nextProps) => {
  return (
    prevProps.selectedAccountId === nextProps.selectedAccountId &&
    prevProps.accounts.length === nextProps.accounts.length &&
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
  selectedBalance: {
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  eyeButton: {
    padding: 4,
  },
  eyeIcon: {
    fontSize: 22,
  },
  closeButton: {
    fontSize: 24,
    fontWeight: FontWeights.medium,
  },
  accountList: {
    maxHeight: 400,
  },
  accountItem: {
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
  accountInfo: {
    flex: 1,
  },
  accountName: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
    marginBottom: 4,
  },
  accountBalance: {
    fontSize: FontSizes.sm,
  },
  checkmark: {
    fontSize: 20,
    color: Colors.success,
    fontWeight: FontWeights.bold,
  },
});
