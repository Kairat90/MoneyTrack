import { Ionicons } from '@expo/vector-icons';
import type { CompositeScreenProps } from '@react-navigation/native';
import { useFocusEffect } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDb } from '../context/DbContext';
import type { HomeStackParamList, RootTabParamList } from '../navigation/RootNavigator';
import * as accountsRepo from '../repositories/accountsRepo';
import * as categoriesRepo from '../repositories/categoriesRepo';
import * as recurringRepo from '../repositories/recurringRepo';
import * as settingsRepo from '../repositories/settingsRepo';
import type { Category, RecurringRule } from '../types/models';
import { colors, radius, spacing } from '../theme';
import { formatMoney } from '../utils/money';

type Props = CompositeScreenProps<
  NativeStackScreenProps<HomeStackParamList, 'MainHome'>,
  BottomTabScreenProps<RootTabParamList>
>;

type RecurringRow = RecurringRule & { currencyCode: string; categoryName: string };

function formatRuDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}.${m}.${y}`;
}

function MenuRow(props: {
  icon: keyof typeof Ionicons.glyphMap;
  iconBg: string;
  title: string;
  subtitle?: string;
  onPress: () => void;
  rightAction?: { icon: keyof typeof Ionicons.glyphMap; color: string; onPress: () => void };
}): React.ReactElement {
  return (
    <Pressable style={({ pressed }) => [styles.menuRow, pressed && { opacity: 0.92 }]} onPress={props.onPress}>
      <View style={[styles.menuIconWrap, { backgroundColor: props.iconBg }]}>
        <Ionicons name={props.icon} size={20} color="#fff" />
      </View>
      <View style={styles.menuText}>
        <Text style={styles.menuTitle}>{props.title}</Text>
        {props.subtitle ? <Text style={styles.menuSub}>{props.subtitle}</Text> : null}
      </View>
      {props.rightAction ? (
        <Pressable onPress={props.rightAction.onPress} hitSlop={10} style={styles.menuPlus}>
          <Ionicons name={props.rightAction.icon} size={22} color={props.rightAction.color} />
        </Pressable>
      ) : (
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      )}
    </Pressable>
  );
}

function Card({ children }: { children: React.ReactNode }): React.ReactElement {
  return <View style={styles.card}>{children}</View>;
}

export function MainHomeScreen({ navigation }: Props): React.ReactElement {
  const insets = useSafeAreaInsets();
  const { db, ready, refreshKey } = useDb();
  const [loading, setLoading] = useState(true);
  const [incomeCats, setIncomeCats] = useState<Category[]>([]);
  const [expenseCats, setExpenseCats] = useState<Category[]>([]);
  const [displayCurrency, setDisplayCurrency] = useState('KZT');
  const [upcoming, setUpcoming] = useState<RecurringRow[]>([]);

  const load = useCallback(async () => {
    if (!db || !ready) return;
    setLoading(true);
    const [inc, exp, disp, rules] = await Promise.all([
      categoriesRepo.listCategories(db, 'income'),
      categoriesRepo.listCategories(db, 'expense'),
      settingsRepo.getDisplayCurrency(db),
      recurringRepo.listRecurring(db),
    ]);
    setIncomeCats(inc);
    setExpenseCats(exp);
    setDisplayCurrency(disp);
    const preview: RecurringRow[] = [];
    for (const r of rules.slice(0, 5)) {
      const acc = await accountsRepo.getAccount(db, r.accountId);
      const cat = await categoriesRepo.getCategory(db, r.categoryId);
      preview.push({
        ...r,
        currencyCode: acc?.currencyCode ?? 'KZT',
        categoryName: cat?.name ?? '—',
      });
    }
    setUpcoming(preview);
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

  const incomePreview =
    incomeCats.length === 0 ? 'нет' : incomeCats
        .slice(0, 3)
        .map((c) => c.name)
        .join(', ') + (incomeCats.length > 3 ? '…' : '');
  const expensePreview =
    expenseCats.length === 0 ? 'нет' : expenseCats
        .slice(0, 3)
        .map((c) => c.name)
        .join(', ') + (expenseCats.length > 3 ? '…' : '');

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + spacing.md,
          paddingHorizontal: spacing.md,
          paddingBottom: insets.bottom + spacing.xl + 56,
        }}
      >
        <Text style={styles.pageTitle}>Главная</Text>
        <Text style={styles.pageSub}>Валюта отчётов: {displayCurrency} · по умолчанию тенге (KZT)</Text>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} />
        ) : null}

        <Card>
          <MenuRow
            icon="wallet-outline"
            iconBg="#ca8a04"
            title="Счета"
            subtitle="Кошельки и остатки"
            onPress={() => navigation.navigate('Accounts', { screen: 'AccountList' })}
          />
          <View style={styles.divider} />
          <MenuRow
            icon="arrow-down-circle-outline"
            iconBg={colors.income}
            title="Доход"
            subtitle="Новая операция"
            onPress={() =>
              navigation.navigate('Transactions', { screen: 'TransactionForm', params: { defaultType: 'income' } })
            }
            rightAction={{
              icon: 'add-circle',
              color: colors.income,
              onPress: () =>
                navigation.navigate('Transactions', { screen: 'TransactionForm', params: { defaultType: 'income' } }),
            }}
          />
          <View style={styles.divider} />
          <MenuRow
            icon="arrow-up-circle-outline"
            iconBg={colors.expense}
            title="Расход"
            subtitle="Новая операция"
            onPress={() =>
              navigation.navigate('Transactions', { screen: 'TransactionForm', params: { defaultType: 'expense' } })
            }
            rightAction={{
              icon: 'add-circle',
              color: colors.expense,
              onPress: () =>
                navigation.navigate('Transactions', { screen: 'TransactionForm', params: { defaultType: 'expense' } }),
            }}
          />
          <View style={styles.divider} />
          <MenuRow
            icon="swap-horizontal-outline"
            iconBg={colors.primaryDark}
            title="Перевод между счетами"
            subtitle="Два шага: расход с одного, доход на другой"
            onPress={() =>
              Alert.alert(
                'Перевод',
                'Создайте расход на исходном счёте и доход на целевом с той же суммой. Отдельный тип «перевод» можно добавить позже.'
              )
            }
          />
          <View style={styles.divider} />
          <MenuRow
            icon="receipt-outline"
            iconBg="#0d9488"
            title="Все операции"
            subtitle="Журнал"
            onPress={() => navigation.navigate('Transactions', { screen: 'TransactionList' })}
          />
        </Card>

        <Text style={styles.sectionLabel}>Категории</Text>
        <Card>
          <Pressable
            style={({ pressed }) => [styles.compactRow, pressed && { opacity: 0.92 }]}
            onPress={() => navigation.navigate('More', { screen: 'Categories' })}
          >
            <View>
              <Text style={styles.compactTitle}>Категории доходов</Text>
              <Text style={styles.compactSub}>
                {incomeCats.length} шт. · {incomePreview}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>
          <View style={styles.divider} />
          <Pressable
            style={({ pressed }) => [styles.compactRow, pressed && { opacity: 0.92 }]}
            onPress={() => navigation.navigate('More', { screen: 'Categories' })}
          >
            <View>
              <Text style={styles.compactTitle}>Категории расходов</Text>
              <Text style={styles.compactSub}>
                {expenseCats.length} шт. · {expensePreview}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>
        </Card>

        <Text style={styles.sectionLabel}>Валюты</Text>
        <Card>
          <Pressable
            style={({ pressed }) => [styles.compactRow, pressed && { opacity: 0.92 }]}
            onPress={() => navigation.navigate('More', { screen: 'Currencies' })}
          >
            <View>
              <Text style={styles.compactTitle}>Справочник и настройка</Text>
              <Text style={styles.compactSub}>KZT (₸) — базовая; курсы и валюта отчётов в разделе «Ещё»</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>
        </Card>

        <Text style={styles.sectionLabel}>Ещё возможности</Text>
        <Card>
          <MenuRow
            icon="stats-chart-outline"
            iconBg={colors.primary}
            title="Обзор за месяц"
            subtitle="Доходы, расходы, топ категорий"
            onPress={() => navigation.navigate('DashboardFull')}
          />
          <View style={styles.divider} />
          <MenuRow
            icon="pie-chart-outline"
            iconBg="#6366f1"
            title="Бюджеты"
            onPress={() => navigation.navigate('Budgets', { screen: 'BudgetList' })}
          />
          <View style={styles.divider} />
          <MenuRow
            icon="repeat-outline"
            iconBg="#0891b2"
            title="Повторы и напоминания"
            onPress={() => navigation.navigate('More', { screen: 'RecurringList' })}
          />
          <View style={styles.divider} />
          <MenuRow
            icon="people-outline"
            iconBg={colors.warning}
            title="Долги и займы"
            subtitle="Идея: учёт «вам должны / вы должны»"
            onPress={() => Alert.alert('Долги', 'Можно добавить отдельный модуль или метки в операциях — в планах развития.')}
          />
          <View style={styles.divider} />
          <MenuRow
            icon="cloud-outline"
            iconBg={colors.textMuted}
            title="Синхронизация"
            subtitle="Идея: бэкап в облако или общий семейный учёт"
            onPress={() => Alert.alert('Синхронизация', 'Сейчас данные только на устройстве. Экспорт — в разделе «Ещё».')}
          />
          <View style={styles.divider} />
          <MenuRow
            icon="ellipsis-horizontal-circle-outline"
            iconBg="#64748b"
            title="Все настройки"
            onPress={() => navigation.navigate('More', { screen: 'MoreHome' })}
          />
        </Card>

        {upcoming.length > 0 ? (
          <>
            <Text style={styles.sectionLabel}>Ближайшие повторы</Text>
            <Card>
              {upcoming.map((item, idx) => (
                <View key={item.id}>
                  {idx > 0 ? <View style={styles.divider} /> : null}
                  <Pressable
                    style={({ pressed }) => [styles.upRow, pressed && { opacity: 0.92 }]}
                    onPress={() => navigation.navigate('More', { screen: 'RecurringList' })}
                  >
                    <View style={styles.upIcon}>
                      <Ionicons name="card-outline" size={18} color={colors.expense} />
                    </View>
                    <View style={styles.upMid}>
                      <Text style={styles.upTitle}>{item.title}</Text>
                      <Text style={styles.upSub}>{item.categoryName}</Text>
                    </View>
                    <View style={styles.upRight}>
                      <Text style={styles.upAmount}>{formatMoney(item.amountCents, item.currencyCode)}</Text>
                      <Text style={styles.upDate}>{formatRuDate(item.nextRunDate)}</Text>
                    </View>
                  </Pressable>
                </View>
              ))}
            </Card>
          </>
        ) : null}

        <Text style={styles.ideas}>
          Идеи: цели накоплений, импорт банковских выписок, раздельные сценарии «семья / бизнес», тёмная/светлая тема
          оформления (сейчас — тёмная как в приложении).
        </Text>
      </ScrollView>

      <Pressable
        style={[styles.fab, { bottom: insets.bottom + spacing.md }]}
        onPress={() => navigation.navigate('Transactions', { screen: 'TransactionForm', params: {} })}
      >
        <Ionicons name="add" size={22} color={colors.background} />
        <Text style={[styles.fabText, { marginLeft: spacing.xs }]}>Добавить</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  pageTitle: { color: colors.text, fontSize: 26, fontWeight: '800' },
  pageSub: { color: colors.textMuted, fontSize: 14, marginTop: spacing.xs, marginBottom: spacing.md, lineHeight: 20 },
  sectionLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  menuIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  menuText: { flex: 1 },
  menuTitle: { color: colors.text, fontSize: 16, fontWeight: '600' },
  menuSub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  menuPlus: { marginLeft: spacing.sm, padding: spacing.xs },
  divider: { height: 1, backgroundColor: colors.border, marginLeft: spacing.md + 36 + spacing.md },
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  compactTitle: { color: colors.text, fontSize: 16, fontWeight: '600' },
  compactSub: { color: colors.textMuted, fontSize: 12, marginTop: 4, maxWidth: 280 },
  upRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  upIcon: { marginRight: spacing.sm },
  upMid: { flex: 1 },
  upTitle: { color: colors.text, fontSize: 15, fontWeight: '600' },
  upSub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  upRight: { alignItems: 'flex-end' },
  upAmount: { color: colors.expense, fontSize: 14, fontWeight: '700' },
  upDate: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  ideas: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  fab: {
    position: 'absolute',
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    borderRadius: 28,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  fabText: { color: colors.background, fontSize: 16, fontWeight: '700' },
});
