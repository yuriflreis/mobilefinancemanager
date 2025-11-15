import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  Animated,
} from 'react-native';
import { useTheme } from '../hooks/useTheme';

interface FloatingActionButtonProps {
  onSelectAccount: () => void;
  onSelectCard: () => void;
}

export default function FloatingActionButton({
  onSelectAccount,
  onSelectCard,
}: FloatingActionButtonProps) {
  const { theme } = useTheme();
  const [menuVisible, setMenuVisible] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));

  const openMenu = () => {
    setMenuVisible(true);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  };

  const closeMenu = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => setMenuVisible(false));
  };

  const handleSelectAccount = () => {
    closeMenu();
    setTimeout(() => {
      onSelectAccount();
    }, 250);
  };

  const handleSelectCard = () => {
    closeMenu();
    setTimeout(() => {
      onSelectCard();
    }, 250);
  };

  return (
    <>
      <TouchableOpacity
        style={[styles.mainButton, { backgroundColor: theme.colors.primary }]}
        onPress={openMenu}
        activeOpacity={0.8}>
        <Text style={styles.mainButtonText}>+</Text>
      </TouchableOpacity>

      <Modal
        visible={menuVisible}
        transparent
        animationType="none"
        onRequestClose={closeMenu}>
        <Pressable style={styles.modalOverlay} onPress={closeMenu}>
          <View style={styles.menuContainer} pointerEvents="box-none">
            <Animated.View
              style={{
                opacity: fadeAnim,
                transform: [
                  {
                    scale: fadeAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.8, 1],
                    }),
                  },
                ],
              }}>
              <TouchableOpacity
                style={[styles.menuItem, { backgroundColor: theme.colors.card }]}
                onPress={handleSelectAccount}
                activeOpacity={0.7}>
                <View style={[styles.iconCircle, { backgroundColor: theme.colors.primary + '20' }]}>
                  <Text style={styles.iconEmoji}>🏦</Text>
                </View>
                <Text style={[styles.menuText, { color: theme.colors.text }]}>
                  Despesa em Conta
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.menuItem, { backgroundColor: theme.colors.card, marginTop: 12 }]}
                onPress={handleSelectCard}
                activeOpacity={0.7}>
                <View style={[styles.iconCircle, { backgroundColor: theme.colors.primary + '20' }]}>
                  <Text style={styles.iconEmoji}>💳</Text>
                </View>
                <Text style={[styles.menuText, { color: theme.colors.text }]}>
                  Despesa no Cartão
                </Text>
              </TouchableOpacity>
            </Animated.View>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  mainButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    zIndex: 999,
  },
  mainButtonText: {
    fontSize: 36,
    color: '#FFFFFF',
    fontWeight: 'bold',
    lineHeight: 36,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
  },
  menuContainer: {
    marginBottom: 90,
    marginRight: 20,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    minWidth: 200,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  iconEmoji: {
    fontSize: 24,
  },
  menuText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
