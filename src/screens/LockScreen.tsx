import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Vibration,
} from 'react-native';
import { useTheme } from '../hooks/useTheme';
import AuthService, { AuthConfig } from '../services/AuthService';

interface LockScreenProps {
  onUnlock: () => void;
}

const PIN_LENGTH = 4;

export default function LockScreen({ onUnlock }: LockScreenProps) {
  const { theme } = useTheme();
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [authConfig, setAuthConfig] = useState<AuthConfig | null>(null);

  useEffect(() => {
    loadAuthConfig();
  }, []);

  useEffect(() => {
    if (authConfig?.useBiometrics && authConfig?.hasBiometrics) {
      handleBiometricAuth();
    }
  }, [authConfig]);

  const loadAuthConfig = async () => {
    const config = await AuthService.getAuthConfig();
    setAuthConfig(config);
  };

  const handleBiometricAuth = async () => {
    const result = await AuthService.authenticateWithBiometrics();
    if (result.success) {
      onUnlock();
    }
  };

  const handleKeyPress = async (digit: string) => {
    if (pin.length >= PIN_LENGTH) return;

    const newPin = pin + digit;
    setPin(newPin);
    setError(false);

    if (newPin.length === PIN_LENGTH) {
      const isValid = await AuthService.verifyPin(newPin);
      if (isValid) {
        onUnlock();
      } else {
        Vibration.vibrate(200);
        setError(true);
        setTimeout(() => {
          setPin('');
          setError(false);
        }, 500);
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
                ? error
                  ? '#F44336'
                  : theme.colors.primary
                : 'transparent',
              borderColor: error ? '#F44336' : theme.colors.primary,
            },
          ]}
        />
      );
    }
    return dots;
  };

  const renderKey = (value: string, onPress: () => void, isBackspace?: boolean, isBiometric?: boolean) => (
    <TouchableOpacity
      style={[styles.key, { backgroundColor: theme.colors.card }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      {isBackspace ? (
        <Text style={styles.iconText}>⌫</Text>
      ) : isBiometric ? (
        <Text style={styles.iconText}>👆</Text>
      ) : (
        <Text style={[styles.keyText, { color: theme.colors.text }]}>{value}</Text>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text style={styles.lockIcon}>🔒</Text>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          Digite seu PIN
        </Text>
        {error && (
          <Text style={styles.errorText}>PIN incorreto</Text>
        )}
      </View>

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
          {authConfig?.useBiometrics && authConfig?.hasBiometrics ? (
            renderKey('', handleBiometricAuth, false, true)
          ) : (
            <View style={styles.keyPlaceholder} />
          )}
          {renderKey('0', () => handleKeyPress('0'))}
          {renderKey('', handleDelete, true)}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  lockIcon: {
    fontSize: 48,
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
    marginTop: 16,
  },
  errorText: {
    color: '#F44336',
    fontSize: 14,
    marginTop: 8,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 40,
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
    maxWidth: 300,
  },
  keyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  key: {
    width: 75,
    height: 75,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  keyText: {
    fontSize: 28,
    fontWeight: '500',
  },
  iconText: {
    fontSize: 28,
  },
  keyPlaceholder: {
    width: 75,
    height: 75,
  },
});
