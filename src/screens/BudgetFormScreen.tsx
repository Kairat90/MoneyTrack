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
import type { BudgetsStackParamList } from '../navigation/RootNavigator';
import * as budgetsRepo from '../repositories/budgetsRepo';
import * as categoriesRepo from '../repositories/categoriesRepo';
import * as settingsRepo from '../repositories/settingsRepo';
import type { Category } from '../types/models';
import { PrimaryButton } from '../components/PrimaryButton';
import { colors, radius, spacing } from '../theme';
import { toISODate } from '../utils/dates';
import { parseMoneyInputToCents } from '../utils/money';

type Props = NativeStackScreenProps<BudgetsStackParamList, 'BudgetForm'>;

export function BudgetFormScreen({ navigation, route }: Props): React.ReactElement {
  const { db, ready, refresh } = useDb();
  const id = route.params?.id;
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [limit, setLimit] = useState('');
  const [currency, setCurrency] = useState('KZT');
  const [start, setStart] = useState(new Date());
  const [end, setEnd] = useState(new Date());
  const [showStart, setShowStart] = useState(false);
  const [showEnd, setShowEnd] = useState(false);
  const [pickCat, setPickCat] = useState(false);

  useEffect(() => {
    if (!db || !ready) return;
    (async () => {
      const dc = await settingsRepo.getDisplayCurrency(db);
      setCurrency(dc);
      const cats = await categoriesRepo.listCategories(db, 'expense');
      setCategories(cats);
      if (cats.length) {
        setCategoryId((prev) => prev ?? cats[0].id);
      }
    })();
  }, [db, ready]);

  useEffect(() => {
    if (!db || !ready || !id) return;
    (async () => {
      const b = await budgetsRepo.getBudget(db, id);
      if (!b) return;
      setCategoryId(b.categoryId);
      setLimit((b.limitCents / 100).toFixed(2));
      setCurrency(b.currencyCode);
      setStart(new Date(b.periodStart + 'T12:00:00'));
      setEnd(new Date(b.periodEnd + 'T12:00:00'));
    })();
  }, [db, ready, id]);

  const catLabel =
    categoryId && categories.some((c) => c.id === categoryId)
      ? categoriesRepo.categoryPathLabel(categories, categoryId)
      : 'Категория';

  const onSave = async () => {
    if (!db) return;
    const cents = parseMoneyInputToCents(limit);
    if (cents === null || cents <= 0) {
      Alert.alert('Лимит', 'Введите положительный лимит');
      return;
    }
    if (!categoryId) {
      Alert.alert('Категория', 'Выберите категорию расхода');
      return;
    }
    const cur = currency.trim().toUpperCase();
    if (cur.length !== 3) {
      Alert.alert('Валюта', 'Код валюты — 3 буквы');
      return;
    }
    const ps = toISODate(start);
    const pe = toISODate(end);
    if (ps > pe) {
      Alert.alert('Период', 'Начало позже конца');
      return;
    }
    if (id) {
      await budgetsRepo.updateBudget(db, id, {
        categoryId,
        periodStart: ps,
        periodEnd: pe,
        limitCents: cents,
        currencyCode: cur,
      });
    } else {
      await budgetsRepo.createBudget(db, {
        categoryId,
        periodStart: ps,
        periodEnd: pe,
        limitCents: cents,
        currencyCode: cur,
      });
    }
    refresh();
    navigation.goBack();
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xl }}>
      <Text style={styles.label}>Категория (расход)</Text>
      <Pressable style={styles.select} onPress={() => setPickCat(true)}>
        <Text style={styles.selectText}>{catLabel}</Text>
      </Pressable>

      <Text style={styles.label}>Лимит</Text>
      <TextInput
        value={limit}
        onChangeText={setLimit}
        keyboardType="decimal-pad"
        placeholder="0,00"
        placeholderTextColor={colors.textMuted}
        style={styles.input}
      />

      <Text style={styles.label}>Валюта бюджета</Text>
      <TextInput
        value={currency}
        onChangeText={setCurrency}
        autoCapitalize="characters"
        maxLength={3}
        style={styles.input}
      />
      <Text style={styles.hint}>Учитываются только расходы со счетов в этой валюте.</Text>

      <Text style={styles.label}>Начало периода</Text>
      <Pressable style={styles.select} onPress={() => setShowStart(true)}>
        <Text style={styles.selectText}>{toISODate(start)}</Text>
      </Pressable>
      {showStart && (
        <DateTimePicker
          value={start}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(_, d) => {
            if (Platform.OS === 'android') setShowStart(false);
            if (d) setStart(d);
          }}
        />
      )}

      <Text style={styles.label}>Конец периода</Text>
      <Pressable style={styles.select} onPress={() => setShowEnd(true)}>
        <Text style={styles.selectText}>{toISODate(end)}</Text>
      </Pressable>
      {showEnd && (
        <DateTimePicker
          value={end}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(_, d) => {
            if (Platform.OS === 'android') setShowEnd(false);
            if (d) setEnd(d);
          }}
        />
      )}

      <PrimaryButton title={id ? 'Сохранить' : 'Создать'} onPress={() => void onSave()} />

      <Modal visible={pickCat} animationType="slide" transparent>
        <View style={styles.modalRoot}>
          <Pressable style={styles.modalBackdrop} onPress={() => setPickCat(false)} />
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Категория</Text>
            <ScrollView>
              {categories.map((c) => (
                <Pressable
                  key={c.id}
                  style={styles.modalRow}
                  onPress={() => {
                    setCategoryId(c.id);
                    setPickCat(false);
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
  hint: { color: colors.textMuted, fontSize: 12, marginBottom: spacing.sm },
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
