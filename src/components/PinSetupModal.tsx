import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Vibration,
} from 'react-native';
import { useTheme } from '../hooks/useTheme';
import AuthService from '../services/AuthService';
import { ToastService } from '../services/ToastService';

interface PinSetupModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type Step = 'create' | 'confirm';
const PIN_LENGTH = 4;

export default function PinSetupModal({ visible, onClose, onSuccess }: PinSetupModalProps) {
  const { theme } = useTheme();
  const [step, setStep] = useState<Step>('create');
  const [pin, setPin] = useState('');
  const [firstPin, setFirstPin] = useState('');
  const [error, setError] = useState(false);

  const reset = () => {
    setStep('create');
    setPin('');
    setFirstPin('');
    setError(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleKeyPress = async (digit: string) => {
    if (pin.length >= PIN_LENGTH) return;

    const newPin = pin + digit;
    setPin(newPin);
    setError(false);

    if (newPin.length === PIN_LENGTH) {
      if (step === 'create') {
        setFirstPin(newPin);
        setPin('');
        setStep('confirm');
      } else {
        if (newPin === firstPin) {
          const saved = await AuthService.setPin(newPin);
          await AuthService.enableAuth();
          if (saved) {
            ToastService.success('PIN configurado com sucesso!');
            reset();
            onSuccess();
          } else {
            ToastService.error('Erro ao salvar PIN');
          }
        } else {
          Vibration.vibrate(200);
          setError(true);
          setTimeout(() => {
            setPin('');
            setError(false);
          }, 500);
        }
      }
    }
  };

  const handleDelete = () => {
    setPin(pin.slice(0, -1));
    setError(false);
  };

  const renderDots = () => {
    const dots = [];
    for (let i = 0; i < PIN_LENGTH; i++) {
      const isFilled = i < pin.length;
      dots.push(
        <View
          key={i}
          style={[
            styles.dot,
            {
              backgroundColor: isFilled
                ? error ? '#F44336' : theme.colors.primary
                : 'transparent',
              borderColor: error ? '#F44336' : theme.colors.primary,
            },
          ]}
        />
      );
    }
    return dots;
  };

  const renderKey = (value: string, onPress: () => void, isBackspace?: boolean) => (
    <TouchableOpacity
      style={[styles.key, { backgroundColor: theme.colors.inputBackground }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      {isBackspace ? (
        <Text style={styles.backspaceIcon}>⌫</Text>
      ) : (
        <Text style={[styles.keyText, { color: theme.colors.text }]}>{value}</Text>
      )}
    </TouchableOpacity>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
          <View style={[styles.header, { borderBottomColor: theme.colors.divider }]}>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Text style={styles.closeIcon}>✕</Text>
            </TouchableOpacity>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              {step === 'create' ? 'Criar PIN' : 'Confirmar PIN'}
            </Text>
            <View style={styles.closeButton} />
          </View>

          <View style={styles.content}>
            <Text style={styles.lockIcon}>
              {step === 'create' ? '🔐' : '✅'}
            </Text>
            <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
              {step === 'create'
                ? 'Digite um PIN de 4 dígitos'
                : 'Digite o PIN novamente'}
            </Text>
            {error && (
              <Text style={styles.errorText}>Os PINs não coincidem</Text>
            )}

            <View style={styles.dotsContainer}>{renderDots()}</View>

            <View style={styles.keypad}>
              <View style={styles.keyRow}>
                {renderKey('1', () => handleKeyPress('1'))}
                {renderKey('2', () => handleKeyPress('2'))}
                {renderKey('3', () => handleKeyPress('3'))}
              </View>
              <View style={styles.keyRow}>
                {renderKey('4', () => handleKeyPress('4'))}
                {renderKey('5', () => handleKeyPress('5'))}
                {renderKey('6', () => handleKeyPress('6'))}
              </View>
              <View style={styles.keyRow}>
                {renderKey('7', () => handleKeyPress('7'))}
                {renderKey('8', () => handleKeyPress('8'))}
                {renderKey('9', () => handleKeyPress('9'))}
              </View>
              <View style={styles.keyRow}>
                <View style={styles.keyPlaceholder} />
                {renderKey('0', () => handleKeyPress('0'))}
                {renderKey('', handleDelete, true)}
              </View>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  container: {
    flex: 1,
    marginTop: 50,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
  },
  closeButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeIcon: {
    fontSize: 20,
    color: '#666',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 30,
  },
  lockIcon: {
    fontSize: 48,
  },
  subtitle: {
    fontSize: 16,
    marginTop: 16,
    marginBottom: 8,
  },
  errorText: {
    color: '#F44336',
    fontSize: 14,
    marginTop: 4,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 30,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    marginHorizontal: 10,
  },
  keypad: {
    width: '100%',
    maxWidth: 280,
    alignItems: 'center',
  },
  keyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 12,
  },
  key: {
    width: 65,
    height: 65,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  keyText: {
    fontSize: 24,
    fontWeight: '500',
  },
  backspaceIcon: {
    fontSize: 24,
  },
  keyPlaceholder: {
    width: 65,
    height: 65,
  },
});
