import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { useDb } from '../context/DbContext';
import type { MoreStackParamList } from '../navigation/RootNavigator';
import * as settingsRepo from '../repositories/settingsRepo';
import { PrimaryButton } from '../components/PrimaryButton';
import { colors, radius, spacing } from '../theme';

type Props = NativeStackScreenProps<MoreStackParamList, 'DisplayCurrency'>;

export function DisplayCurrencyScreen({}: Props): React.ReactElement {
  const { db, ready, refresh } = useDb();
  const [code, setCode] = useState('KZT');

  useEffect(() => {
    if (!db || !ready) return;
    void (async () => {
      const c = await settingsRepo.getDisplayCurrency(db);
      setCode(c);
    })();
  }, [db, ready]);

  const save = async () => {
    if (!db) return;
    const c = code.trim().toUpperCase();
    if (c.length !== 3) {
      Alert.alert('Код', 'Нужен код из 3 букв (например KZT)');
      return;
    }
    await settingsRepo.setDisplayCurrency(db, c);
    refresh();
    Alert.alert('Сохранено', `Диаграмма расходов на обзоре использует ${c}`);
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ padding: spacing.md }}>
      <Text style={styles.hint}>Влияет на блок «Расходы по категориям» на вкладке «Обзор».</Text>
      <Text style={styles.label}>Код валюты ISO 4217</Text>
      <TextInput value={code} onChangeText={setCode} maxLength={3} autoCapitalize="characters" style={styles.input} />
      <PrimaryButton title="Сохранить" onPress={() => void save()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  hint: { color: colors.textMuted, lineHeight: 20, marginBottom: spacing.md },
  label: { color: colors.textMuted, marginBottom: spacing.xs },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
});
