import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDb } from '../context/DbContext';
import * as settingsRepo from '../repositories/settingsRepo';
import * as transactionsRepo from '../repositories/transactionsRepo';
import { colors, radius, spacing } from '../theme';
import { formatMonthTitle, monthRange, nextMonth, prevMonth } from '../utils/dates';
import { formatMoney } from '../utils/money';

export function DashboardScreen(): React.ReactElement {
  const insets = useSafeAreaInsets();
  const { db, ready, refreshKey, runRecurring, refresh } = useDb();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [displayCurrency, setDisplayCurrency] = useState('KZT');
  const [totals, setTotals] = useState<Awaited<ReturnType<typeof transactionsRepo.getPeriodTotalsByCurrency>>>([]);
  const [top, setTop] = useState<Awaited<ReturnType<typeof transactionsRepo.getExpenseByCategory>>>([]);
  const [loading, setLoading] = useState(true);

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
    if (!db || !ready) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      const { start, end } = monthRange(year, month);
      const dc = await settingsRepo.getDisplayCurrency(db);
      const t = await transactionsRepo.getPeriodTotalsByCurrency(db, start, end);
      const topRows = await transactionsRepo.getExpenseByCategory(db, start, end, dc);
      if (!cancelled) {
        setDisplayCurrency(dc);
        setTotals(t);
        setTop(topRows);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [db, ready, refreshKey, year, month]);

  const maxExpense = Math.max(...top.map((x) => x.expenseCents), 1);

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={{ paddingTop: insets.top + spacing.md, paddingBottom: spacing.xl }}
    >
      <Text style={styles.h1}>Обзор</Text>

      <View style={styles.monthRow}>
        <Pressable
          onPress={() => {
            const [ny, nm] = prevMonth(year, month);
            setYear(ny);
            setMonth(nm);
          }}
          style={styles.monthBtn}
        >
          <Text style={styles.monthNav}>‹</Text>
        </Pressable>
        <Text style={styles.monthTitle}>{formatMonthTitle(year, month)}</Text>
        <Pressable
          onPress={() => {
            const [ny, nm] = nextMonth(year, month);
            setYear(ny);
            setMonth(nm);
          }}
          style={styles.monthBtn}
        >
          <Text style={styles.monthNav}>›</Text>
        </Pressable>
      </View>

      {loading || !db ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} />
      ) : (
        <>
          <Text style={styles.hint}>Валюта диаграммы расходов: {displayCurrency} (задаётся в «Ещё»)</Text>
          {totals.length === 0 ? (
            <Text style={styles.empty}>Нет операций за этот месяц</Text>
          ) : (
            totals.map((row) => {
              const balance = row.incomeCents - row.expenseCents;
              return (
                <View key={row.currencyCode} style={styles.card}>
                  <Text style={styles.cardTitle}>{row.currencyCode}</Text>
                  <View style={styles.row}>
                    <Text style={styles.muted}>Доходы</Text>
                    <Text style={styles.income}>{formatMoney(row.incomeCents, row.currencyCode)}</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.muted}>Расходы</Text>
                    <Text style={styles.expense}>{formatMoney(row.expenseCents, row.currencyCode)}</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.muted}>Баланс периода</Text>
                    <Text style={balance >= 0 ? styles.income : styles.expense}>{formatMoney(balance, row.currencyCode)}</Text>
                  </View>
                </View>
              );
            })
          )}

          <Text style={styles.h2}>Расходы по категориям ({displayCurrency})</Text>
          {top.length === 0 ? (
            <Text style={styles.empty}>Нет расходов</Text>
          ) : (
            top.map((c) => (
              <View key={c.categoryId} style={styles.barWrap}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barName} numberOfLines={1}>
                    {c.categoryName}
                  </Text>
                  <Text style={styles.barSum}>{formatMoney(c.expenseCents, displayCurrency)}</Text>
                </View>
                <View style={styles.barTrack}>
                  <View
                    style={[styles.barFill, { width: `${(c.expenseCents / maxExpense) * 100}%`, backgroundColor: c.color }]}
                  />
                </View>
              </View>
            ))
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.md },
  h1: { color: colors.text, fontSize: 28, fontWeight: '700', marginBottom: spacing.sm },
  h2: { color: colors.text, fontSize: 18, fontWeight: '600', marginTop: spacing.lg, marginBottom: spacing.sm },
  hint: { color: colors.textMuted, fontSize: 12, marginBottom: spacing.md },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.md, marginBottom: spacing.md },
  monthBtn: { padding: spacing.sm },
  monthNav: { color: colors.primary, fontSize: 28, fontWeight: '700' },
  monthTitle: { color: colors.text, fontSize: 18, fontWeight: '600', minWidth: 160, textAlign: 'center' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: { color: colors.textMuted, fontSize: 12, marginBottom: spacing.sm, textTransform: 'uppercase' },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.xs },
  muted: { color: colors.textMuted },
  income: { color: colors.income, fontWeight: '600' },
  expense: { color: colors.expense, fontWeight: '600' },
  empty: { color: colors.textMuted, marginTop: spacing.sm },
  barWrap: { marginBottom: spacing.md },
  barLabelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.xs },
  barName: { color: colors.text, flex: 1, marginRight: spacing.sm },
  barSum: { color: colors.text, fontWeight: '600' },
  barTrack: { height: 8, backgroundColor: colors.surfaceHover, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
});
