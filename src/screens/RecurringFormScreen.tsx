import DateTimePicker from '@react-native-community/datetimepicker';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useDb } from '../context/DbContext';
import type { MoreStackParamList } from '../navigation/RootNavigator';
import * as accountsRepo from '../repositories/accountsRepo';
import * as categoriesRepo from '../repositories/categoriesRepo';
import * as recurringRepo from '../repositories/recurringRepo';
import type { Account, Category } from '../types/models';
import { PrimaryButton } from '../components/PrimaryButton';
import { colors, radius, spacing } from '../theme';
import { toISODate } from '../utils/dates';
import { parseMoneyInputToCents } from '../utils/money';
import { cancelRecurringReminder, scheduleRecurringReminder } from '../utils/notifications';

type Props = NativeStackScreenProps<MoreStackParamList, 'RecurringForm'>;

export function RecurringFormScreen({ navigation, route }: Props): React.ReactElement {
  const { db, ready, refresh } = useDb();
  const id = route.params?.id;
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState('');
  const [accountId, setAccountId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [intervalDays, setIntervalDays] = useState('30');
  const [nextRun, setNextRun] = useState(new Date());
  const [note, setNote] = useState('');
  const [showDate, setShowDate] = useState(false);
  const [pickAccount, setPickAccount] = useState(false);
  const [pickCategory, setPickCategory] = useState(false);

  useEffect(() => {
    if (!db || !ready) return;
    (async () => {
      const acc = await accountsRepo.listAccounts(db);
      const cats = await categoriesRepo.listCategories(db);
      setAccounts(acc);
      setCategories(cats);
      if (!id && acc.length) setAccountId((prev) => prev ?? acc[0].id);
      if (!id && cats.length) setCategoryId((prev) => prev ?? cats[0].id);
    })();
  }, [db, ready, id]);

  useEffect(() => {
    if (!db || !ready || !id) return;
    (async () => {
      const r = await recurringRepo.getRecurring(db, id);
      if (!r) return;
      setTitle(r.title);
      setAccountId(r.accountId);
      setCategoryId(r.categoryId);
      setAmount((r.amountCents / 100).toFixed(2));
      setIntervalDays(String(r.intervalDays));
      setNextRun(new Date(r.nextRunDate + 'T12:00:00'));
      setNote(r.note);
    })();
  }, [db, ready, id]);

  const accLabel = accounts.find((a) => a.id === accountId)?.name ?? 'Счёт';
  const catLabel =
    categoryId && categories.some((c) => c.id === categoryId)
      ? categoriesRepo.categoryPathLabel(categories, categoryId)
      : 'Категория';

  const onSave = async () => {
    if (!db) return;
    if (!title.trim()) {
      Alert.alert('Название', 'Укажите название');
      return;
    }
    const cents = parseMoneyInputToCents(amount);
    if (cents === null || cents <= 0) {
      Alert.alert('Сумма', 'Введите положительную сумму');
      return;
    }
    const interval = Math.max(1, Math.floor(Number(intervalDays)) || 1);
    if (!accountId || !categoryId) {
      Alert.alert('Данные', 'Выберите счёт и категорию');
      return;
    }
    const nextIso = toISODate(nextRun);
    if (id) {
      await cancelRecurringReminder(id);
      await recurringRepo.updateRecurring(db, id, {
        accountId,
        categoryId,
        amountCents: cents,
        title,
        intervalDays: interval,
        nextRunDate: nextIso,
        note,
      });
      await scheduleRecurringReminder(id, title, nextIso);
    } else {
      const created = await recurringRepo.createRecurring(db, {
        accountId,
        categoryId,
        amountCents: cents,
        title,
        intervalDays: interval,
        nextRunDate: nextIso,
        note,
      });
      await scheduleRecurringReminder(created.id, created.title, created.nextRunDate);
    }
    refresh();
    navigation.goBack();
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xl }}>
      <Text style={styles.label}>Название</Text>
      <TextInput
        value={title}
        onChangeText={setTitle}
        placeholder="Например: Аренда"
        placeholderTextColor={colors.textMuted}
        style={styles.input}
      />

      <Text style={styles.label}>Счёт</Text>
      <Pressable style={styles.select} onPress={() => setPickAccount(true)}>
        <Text style={styles.selectText}>{accLabel}</Text>
      </Pressable>

      <Text style={styles.label}>Категория</Text>
      <Pressable style={styles.select} onPress={() => setPickCategory(true)}>
        <Text style={styles.selectText}>{catLabel}</Text>
      </Pressable>

      <Text style={styles.label}>Сумма</Text>
      <TextInput
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        style={styles.input}
      />

      <Text style={styles.label}>Интервал, дней</Text>
      <TextInput
        value={intervalDays}
        onChangeText={setIntervalDays}
        keyboardType="number-pad"
        style={styles.input}
      />

      <Text style={styles.label}>Следующая дата</Text>
      <Pressable style={styles.select} onPress={() => setShowDate(true)}>
        <Text style={styles.selectText}>{toISODate(nextRun)}</Text>
      </Pressable>
      {showDate && (
        <DateTimePicker
          value={nextRun}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(_, d) => {
            if (Platform.OS === 'android') setShowDate(false);
            if (d) setNextRun(d);
          }}
        />
      )}

      <Text style={styles.label}>Комментарий в операции</Text>
      <TextInput
        value={note}
        onChangeText={setNote}
        style={[styles.input, { minHeight: 72 }]}
        multiline
      />

      <Text style={styles.hint}>Напоминание планируется на 09:00 в день следующего запуска (если разрешены уведомления).</Text>

      <PrimaryButton title={id ? 'Сохранить' : 'Создать'} onPress={() => void onSave()} />

      <Modal visible={pickAccount} animationType="slide" transparent>
        <View style={styles.modalRoot}>
          <Pressable style={styles.modalBackdrop} onPress={() => setPickAccount(false)} />
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Счёт</Text>
            <ScrollView>
              {accounts.map((a) => (
                <Pressable
                  key={a.id}
                  style={styles.modalRow}
                  onPress={() => {
                    setAccountId(a.id);
                    setPickAccount(false);
                  }}
                >
                  <Text style={styles.modalRowText}>{a.name} · {a.currencyCode}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={pickCategory} animationType="slide" transparent>
        <View style={styles.modalRoot}>
          <Pressable style={styles.modalBackdrop} onPress={() => setPickCategory(false)} />
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Категория</Text>
            <ScrollView>
              {categories.map((c) => (
                <Pressable
                  key={c.id}
                  style={styles.modalRow}
                  onPress={() => {
                    setCategoryId(c.id);
                    setPickCategory(false);
                  }}
                >
                  <Text style={styles.modalRowText}>{categoriesRepo.categoryPathLabel(categories, c.id)}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  label: { color: colors.textMuted, marginBottom: spacing.xs, marginTop: spacing.sm },
  hint: { color: colors.textMuted, fontSize: 12, marginBottom: spacing.md, lineHeight: 18 },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  select: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selectText: { color: colors.text },
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
  modalSheet: {
    maxHeight: '60%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.md,
  },
  modalTitle: { color: colors.text, fontSize: 18, fontWeight: '700', marginBottom: spacing.sm },
  modalRow: { paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalRowText: { color: colors.text, fontSize: 16 },
});
