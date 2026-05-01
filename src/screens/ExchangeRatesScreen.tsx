import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { useDb } from '../context/DbContext';
import type { MoreStackParamList } from '../navigation/RootNavigator';
import * as exchangeRatesRepo from '../repositories/exchangeRatesRepo';
import type { ExchangeRate } from '../types/models';
import { PrimaryButton } from '../components/PrimaryButton';
import { colors, radius, spacing } from '../theme';

type Props = NativeStackScreenProps<MoreStackParamList, 'ExchangeRates'>;

export function ExchangeRatesScreen({}: Props): React.ReactElement {
  const { db, ready, refreshKey, refresh } = useDb();
  const [rows, setRows] = useState<ExchangeRate[]>([]);
  const [from, setFrom] = useState('USD');
  const [to, setTo] = useState('KZT');
  const [rate, setRate] = useState('');

  const load = useCallback(async () => {
    if (!db || !ready) return;
    const list = await exchangeRatesRepo.listRates(db);
    setRows(list);
  }, [db, ready]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  React.useEffect(() => {
    void load();
  }, [load, refreshKey]);

  const addRate = async () => {
    if (!db) return;
    const r = Number(rate.replace(',', '.'));
    if (!Number.isFinite(r) || r <= 0) {
      Alert.alert('Курс', 'Введите положительное число');
      return;
    }
    const f = from.trim().toUpperCase();
    const t = to.trim().toUpperCase();
    if (f.length !== 3 || t.length !== 3) {
      Alert.alert('Коды', 'Используйте 3 буквы ISO');
      return;
    }
    await exchangeRatesRepo.upsertRate(db, f, t, r);
    setRate('');
    refresh();
  };

  return (
    <FlatList
      data={rows}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={
        <View style={{ paddingBottom: spacing.md }}>
          <Text style={styles.hint}>
            Укажите прямой курс: сколько единиц валюты «Во что» даёт одна единица валюты «Из». Например: USD→KZT = 500
            означает 1 USD = 500 KZT.
          </Text>
          <Text style={styles.label}>Из</Text>
          <TextInput value={from} onChangeText={setFrom} maxLength={3} autoCapitalize="characters" style={styles.input} />
          <Text style={styles.label}>Во что</Text>
          <TextInput value={to} onChangeText={setTo} maxLength={3} autoCapitalize="characters" style={styles.input} />
          <Text style={styles.label}>Курс</Text>
          <TextInput
            value={rate}
            onChangeText={setRate}
            keyboardType="decimal-pad"
            placeholder="92.5"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />
          <PrimaryButton title="Сохранить курс" onPress={() => void addRate()} />
        </View>
      }
      contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xl }}
      renderItem={({ item }) => (
        <View style={styles.row}>
          <Text style={styles.rowText}>
            1 {item.fromCurrency} = {item.rate} {item.toCurrency}
          </Text>
        </View>
      )}
      ListEmptyComponent={<Text style={styles.empty}>Пока нет курсов. Они пригодятся для будущего пересчёта отчётов.</Text>}
    />
  );
}

const styles = StyleSheet.create({
  hint: { color: colors.textMuted, lineHeight: 20, marginBottom: spacing.md },
  label: { color: colors.textMuted, marginBottom: spacing.xs, marginTop: spacing.sm },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: {
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowText: { color: colors.text },
  empty: { color: colors.textMuted, marginTop: spacing.md },
});
