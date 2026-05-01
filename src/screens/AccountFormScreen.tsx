import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useDb } from '../context/DbContext';
import type { AccountsStackParamList } from '../navigation/RootNavigator';
import * as accountsRepo from '../repositories/accountsRepo';
import { PrimaryButton } from '../components/PrimaryButton';
import { colors, radius, spacing } from '../theme';
import { parseMoneyInputToCents } from '../utils/money';

type Props = NativeStackScreenProps<AccountsStackParamList, 'AccountForm'>;

export function AccountFormScreen({ navigation, route }: Props): React.ReactElement {
  const { db, ready, refresh } = useDb();
  const id = route.params?.id;
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('KZT');
  const [initialBalance, setInitialBalance] = useState('0');

  useEffect(() => {
    if (!db || !ready || !id) return;
    (async () => {
      const a = await accountsRepo.getAccount(db, id);
      if (!a) return;
      setName(a.name);
      setCurrency(a.currencyCode);
      setInitialBalance((a.initialBalanceCents / 100).toFixed(2));
    })();
  }, [db, ready, id]);

  const onSave = async () => {
    if (!db) return;
    if (!name.trim()) {
      Alert.alert('Название', 'Укажите название счёта');
      return;
    }
    const cur = currency.trim().toUpperCase();
    if (cur.length !== 3) {
      Alert.alert('Валюта', 'Код валюты — 3 буквы (например KZT, USD)');
      return;
    }
    const cents = parseMoneyInputToCents(initialBalance);
    if (cents === null) {
      Alert.alert('Баланс', 'Некорректное число');
      return;
    }
    if (id) {
      await accountsRepo.updateAccount(db, id, { name, currencyCode: cur, initialBalanceCents: cents });
    } else {
      await accountsRepo.createAccount(db, { name, currencyCode: cur, initialBalanceCents: cents });
    }
    refresh();
    navigation.goBack();
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xl }}>
      <Text style={styles.label}>Название</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Например: Основная карта"
        placeholderTextColor={colors.textMuted}
        style={styles.input}
      />
      <Text style={styles.label}>Валюта (ISO 4217)</Text>
      <TextInput
        value={currency}
        onChangeText={setCurrency}
        autoCapitalize="characters"
        maxLength={3}
        placeholder="KZT"
        placeholderTextColor={colors.textMuted}
        style={styles.input}
      />
      <Text style={styles.label}>Начальный баланс</Text>
      <TextInput
        value={initialBalance}
        onChangeText={setInitialBalance}
        keyboardType="decimal-pad"
        placeholder="0,00"
        placeholderTextColor={colors.textMuted}
        style={styles.input}
      />
      <PrimaryButton title={id ? 'Сохранить' : 'Создать'} onPress={() => void onSave()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  label: { color: colors.textMuted, marginBottom: spacing.xs, marginTop: spacing.sm },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
