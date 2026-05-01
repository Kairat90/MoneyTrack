import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useDb } from '../context/DbContext';
import type { BudgetsStackParamList } from '../navigation/RootNavigator';
import * as budgetsRepo from '../repositories/budgetsRepo';
import { colors, radius, spacing } from '../theme';
import { formatMoney } from '../utils/money';

type Props = NativeStackScreenProps<BudgetsStackParamList, 'BudgetList'>;

export function BudgetsScreen({ navigation }: Props): React.ReactElement {
  const { db, ready, refreshKey, refresh } = useDb();
  const [rows, setRows] = useState<budgetsRepo.BudgetProgress[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!db || !ready) return;
    setLoading(true);
    const list = await budgetsRepo.listBudgetsWithProgress(db);
    setRows(list);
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
        <Pressable onPress={() => navigation.navigate('BudgetForm', {})} hitSlop={12} style={{ marginRight: spacing.sm }}>
          <Ionicons name="add-circle-outline" size={26} color={colors.primary} />
        </Pressable>
      ),
    });
  }, [navigation]);

  const onDelete = (budgetId: string) => {
    if (!db) return;
    Alert.alert('Удалить бюджет?', undefined, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: async () => {
          await budgetsRepo.deleteBudget(db, budgetId);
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
      keyExtractor={(item) => item.budget.id}
      contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xl }}
      ListEmptyComponent={<Text style={styles.empty}>Нет бюджетов. Добавьте лимит по категории.</Text>}
      renderItem={({ item }) => {
        const pct = item.budget.limitCents > 0 ? Math.min(100, (item.spentCents / item.budget.limitCents) * 100) : 0;
        const over = item.spentCents > item.budget.limitCents;
        return (
          <Pressable
            style={styles.card}
            onPress={() => navigation.navigate('BudgetForm', { id: item.budget.id })}
            onLongPress={() => onDelete(item.budget.id)}
          >
            <Text style={styles.cat}>{item.categoryName}</Text>
            <Text style={styles.period}>
              {item.budget.periodStart} — {item.budget.periodEnd}
            </Text>
            <View style={styles.row}>
              <Text style={styles.muted}>Потрачено</Text>
              <Text style={over ? styles.bad : styles.ok}>
                {formatMoney(item.spentCents, item.budget.currencyCode)} /{' '}
                {formatMoney(item.budget.limitCents, item.budget.currencyCode)}
              </Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${pct}%`, backgroundColor: over ? colors.expense : item.color }]} />
            </View>
          </Pressable>
        );
      }}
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
  cat: { color: colors.text, fontSize: 18, fontWeight: '700' },
  period: { color: colors.textMuted, marginTop: spacing.xs, marginBottom: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  muted: { color: colors.textMuted },
  ok: { color: colors.text, fontWeight: '600' },
  bad: { color: colors.expense, fontWeight: '700' },
  track: { height: 8, backgroundColor: colors.surfaceHover, borderRadius: 4, marginTop: spacing.sm, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  empty: { color: colors.textMuted },
});
