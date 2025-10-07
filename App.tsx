import React, { useState } from 'react';
import { View, Button, Alert, StyleSheet } from 'react-native';

export default function App() {
  const [user, setUser] = useState(null); // <- define o user

  // App.tsx - adicione após a criação do usuário
  const createTestAccounts = async () => {
    if (!user) {
      Alert.alert('Erro', 'Crie um usuário primeiro');
      return;
    }

    try {
      console.log('🏦 Creating default accounts...');

      const accounts = await DatabaseService.createDefaultAccounts(user.id);

      Alert.alert('✅ Sucesso!', `${accounts.length} contas criadas!`);

      // Update stats
      const stats = await DatabaseService.getDatabaseStats();
      setDbStats(stats);
    } catch (error) {
      console.error('❌ Error creating accounts:', error);
      Alert.alert('❌ Erro', 'Erro ao criar contas');
    }
  };

  return (
    <>
      <View style={styles.buttonSpace} />
      <Button
        title="Criar Conta Teste"
        onPress={createTestAccounts}
        disabled={!user} // só habilita quando user não for null
      />
    </>
  );
}

const styles = StyleSheet.create({
  buttonSpace: {
    marginVertical: 10,
  },
});
