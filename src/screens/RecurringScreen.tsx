import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useDb } from '../context/DbContext';
import type { MoreStackParamList } from '../navigation/RootNavigator';
import * as accountsRepo from '../repositories/accountsRepo';
import * as recurringRepo from '../repositories/recurringRepo';
import type { RecurringRule } from '../types/models';
import { cancelRecurringReminder } from '../utils/notifications';
import { colors, radius, spacing } from '../theme';
import { formatMoney } from '../utils/money';

type Props = NativeStackScreenProps<MoreStackParamList, 'RecurringList'>;

type Row = RecurringRule & { currencyCode: string };

export function RecurringScreen({ navigation }: Props): React.ReactElement {
  const { db, ready, refreshKey, refresh } = useDb();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!db || !ready) return;
    setLoading(true);
    const list = await recurringRepo.listRecurring(db);
    const withCur: Row[] = [];
    for (const r of list) {
      const a = await accountsRepo.getAccount(db, r.accountId);
      withCur.push({ ...r, currencyCode: a?.currencyCode ?? 'KZT' });
    }
    setRows(withCur);
    setLoading(false);
  }, [db, ready]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  React.useEffect(() => {
    void load();
  }, [load, refreshKey]);

  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable onPress={() => navigation.navigate('RecurringForm', {})} hitSlop={12} style={{ marginRight: spacing.sm }}>
          <Ionicons name="add-circle-outline" size={26} color={colors.primary} />
        </Pressable>
      ),
    });
  }, [navigation]);

  const onDelete = (r: Row) => {
    if (!db) return;
    Alert.alert('Удалить правило?', r.title, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: async () => {
          await cancelRecurringReminder(r.id);
          await recurringRepo.deleteRecurring(db, r.id);
          refresh();
        },
      },
    ]);
  };

  if (loading && rows.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <FlatList
      data={rows}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xl }}
      ListEmptyComponent={
        <Text style={styles.empty}>
          Нет правил. Операции создаются автоматически в указанные даты при открытии приложения.
        </Text>
      }
      renderItem={({ item }) => (
        <Pressable
          style={styles.card}
          onPress={() => navigation.navigate('RecurringForm', { id: item.id })}
          onLongPress={() => onDelete(item)}
        >
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.meta}>Следующий запуск: {item.nextRunDate}</Text>
          <Text style={styles.meta}>Интервал: {item.intervalDays} дн.</Text>
          <Text style={styles.amount}>{formatMoney(item.amountCents, item.currencyCode)}</Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: { color: colors.text, fontSize: 17, fontWeight: '700' },
  meta: { color: colors.textMuted, marginTop: spacing.xs },
  amount: { color: colors.text, fontWeight: '700', marginTop: spacing.sm },
  empty: { color: colors.textMuted, lineHeight: 20 },
});
