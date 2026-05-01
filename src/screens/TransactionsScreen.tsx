import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { format, parseISO } from 'date-fns';
import { ru } from 'date-fns/locale/ru';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useDb } from '../context/DbContext';
import type { TransactionsStackParamList } from '../navigation/RootNavigator';
import * as transactionsRepo from '../repositories/transactionsRepo';
import type { TransactionWithLabels } from '../types/models';
import { colors, radius, spacing } from '../theme';
import { monthRange } from '../utils/dates';
import { formatMoney } from '../utils/money';
import { CategoryIcon } from '../components/CategoryIcon';

type Props = NativeStackScreenProps<TransactionsStackParamList, 'TransactionList'>;

function groupSections(rows: TransactionWithLabels[]): { title: string; data: TransactionWithLabels[] }[] {
  const map = new Map<string, TransactionWithLabels[]>();
  for (const r of rows) {
    const arr = map.get(r.date) ?? [];
    arr.push(r);
    map.set(r.date, arr);
  }
  const keys = [...map.keys()].sort((a, b) => b.localeCompare(a));
  return keys.map((k) => ({
    title: format(parseISO(k), 'd MMMM yyyy', { locale: ru }),
    data: map.get(k)!,
  }));
}

export function TransactionsScreen({ navigation }: Props): React.ReactElement {
  const { db, ready, refreshKey, runRecurring, refresh } = useDb();
  const now = useMemo(() => new Date(), []);
  const { start, end } = useMemo(() => monthRange(now.getFullYear(), now.getMonth()), [now]);
  const [sections, setSections] = useState<{ title: string; data: TransactionWithLabels[] }[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!db || !ready) return;
    setLoading(true);
    const rows = await transactionsRepo.listTransactionsInRange(db, start, end);
    setSections(groupSections(rows));
    setLoading(false);
  }, [db, ready, start, end]);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        await runRecurring();
        if (alive) refresh();
      })();
      return () => {
        alive = false;
      };
    }, [runRecurring, refresh])
  );

  React.useEffect(() => {
    load();
  }, [load, refreshKey]);

  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable onPress={() => navigation.navigate('TransactionForm', {})} hitSlop={12} style={{ marginRight: spacing.sm }}>
          <Ionicons name="add-circle-outline" size={26} color={colors.primary} />
        </Pressable>
      ),
    });
  }, [navigation]);

  const confirmDelete = (item: TransactionWithLabels) => {
    if (!db) return;
    Alert.alert('Удалить операцию?', `${item.categoryName} · ${formatMoney(item.amountCents, item.currencyCode)}`, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: async () => {
          await transactionsRepo.deleteTransaction(db, item.id);
          refresh();
        },
      },
    ]);
  };

  if (loading && sections.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <Text style={styles.sub}>Текущий месяц (как в обзоре)</Text>
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: spacing.xl }}
        ListEmptyComponent={<Text style={styles.empty}>Нет операций. Нажмите + чтобы добавить.</Text>}
        renderSectionHeader={({ section: { title } }) => (
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>{title}</Text>
          </View>
        )}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => navigation.navigate('TransactionForm', { id: item.id })}
            onLongPress={() => confirmDelete(item)}
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]}
          >
            <CategoryIcon icon={item.categoryIcon} color={item.categoryColor} size={22} />
            <View style={styles.rowMid}>
              <Text style={styles.cat}>{item.categoryName}</Text>
              <Text style={styles.meta}>
                {item.accountName} · {item.note || '—'}
              </Text>
            </View>
            <Text style={item.categoryType === 'income' ? styles.sumIn : styles.sumOut}>
              {item.categoryType === 'income' ? '+' : '−'}
              {formatMoney(item.amountCents, item.currencyCode)}
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  sub: { color: colors.textMuted, paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xs },
  sectionHead: {
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  sectionTitle: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  rowMid: { flex: 1 },
  cat: { color: colors.text, fontSize: 16, fontWeight: '600' },
  meta: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  sumIn: { color: colors.income, fontWeight: '700' },
  sumOut: { color: colors.expense, fontWeight: '700' },
  empty: { color: colors.textMuted, padding: spacing.lg },
});
