import { Ionicons } from '@expo/vector-icons';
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
import type { TransactionsStackParamList } from '../navigation/RootNavigator';
import * as accountsRepo from '../repositories/accountsRepo';
import * as categoriesRepo from '../repositories/categoriesRepo';
import * as transactionsRepo from '../repositories/transactionsRepo';
import type { Account, Category, CategoryType } from '../types/models';
import { PrimaryButton } from '../components/PrimaryButton';
import { colors, radius, spacing } from '../theme';
import { toISODate } from '../utils/dates';
import { parseMoneyInputToCents } from '../utils/money';

type Props = NativeStackScreenProps<TransactionsStackParamList, 'TransactionForm'>;

export function TransactionFormScreen({ navigation, route }: Props): React.ReactElement {
  const { db, ready, refresh, refreshKey } = useDb();
  const id = route.params?.id;
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [type, setType] = useState<CategoryType>(() =>
    !route.params?.id && route.params?.defaultType === 'income' ? 'income' : 'expense'
  );
  const [accountId, setAccountId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(new Date());
  const [showDate, setShowDate] = useState(false);
  const [pickAccount, setPickAccount] = useState(false);
  const [pickCategory, setPickCategory] = useState(false);

  useEffect(() => {
    if (id) return;
    const d = route.params?.defaultType;
    if (d === 'income' || d === 'expense') {
      setType(d);
    } else {
      setType('expense');
    }
  }, [id, route.params?.defaultType]);

  useEffect(() => {
    if (!db || !ready) return;
    (async () => {
      const acc = await accountsRepo.listAccounts(db);
      setAccounts(acc);
      if (!id && acc.length) {
        setAccountId((prev) => prev ?? acc[0].id);
      }
    })();
  }, [db, ready, id]);

  useEffect(() => {
    if (!db || !ready) return;
    (async () => {
      const cats = await categoriesRepo.listCategories(db, type);
      setCategories(cats);
      setCategoryId((prev) => {
        if (prev && cats.some((c) => c.id === prev)) {
          return prev;
        }
        return cats[0]?.id ?? null;
      });
    })();
  }, [db, ready, type, refreshKey]);

  useEffect(() => {
    const p = route.params?.pickedCategoryId;
    if (!p || !db || !ready) return;
    void (async () => {
      const c = await categoriesRepo.getCategory(db, p);
      if (c) {
        setType(c.type);
        setCategoryId(p);
      }
      navigation.setParams({ pickedCategoryId: undefined });
    })();
  }, [route.params?.pickedCategoryId, db, ready, navigation]);

  useEffect(() => {
    if (!db || !ready || !id) return;
    (async () => {
      const t = await transactionsRepo.getTransaction(db, id);
      if (!t) return;
      const cat = await categoriesRepo.getCategory(db, t.categoryId);
      if (cat) {
        setType(cat.type);
      }
      setAccountId(t.accountId);
      setCategoryId(t.categoryId);
      setAmount((t.amountCents / 100).toFixed(2));
      setNote(t.note);
      setDate(new Date(t.date + 'T12:00:00'));
    })();
  }, [db, ready, id]);

  const accountLabel = accounts.find((a) => a.id === accountId)?.name ?? 'Выберите счёт';
  const categoryLabel =
    categoryId && categories.some((c) => c.id === categoryId)
      ? categoriesRepo.categoryPathLabel(categories, categoryId)
      : 'Выберите категорию';

  const onSave = async () => {
    if (!db) return;
    const cents = parseMoneyInputToCents(amount);
    if (cents === null || cents <= 0) {
      Alert.alert('Сумма', 'Введите положительную сумму');
      return;
    }
    if (!accountId || !categoryId) {
      Alert.alert('Данные', 'Выберите счёт и категорию');
      return;
    }
    const cat = await categoriesRepo.getCategory(db, categoryId);
    if (!cat || cat.type !== type) {
      Alert.alert('Категория', 'Категория не соответствует типу операции');
      return;
    }
    const iso = toISODate(date);
    if (id) {
      await transactionsRepo.updateTransaction(db, id, {
        accountId,
        categoryId,
        amountCents: cents,
        note,
        date: iso,
      });
    } else {
      await transactionsRepo.createTransaction(db, {
        accountId,
        categoryId,
        amountCents: cents,
        note,
        date: iso,
      });
    }
    refresh();
    navigation.goBack();
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xl }}>
      <View style={styles.segment}>
        <Pressable onPress={() => setType('expense')} style={[styles.segBtn, type === 'expense' && styles.segActive]}>
          <Text style={[styles.segText, type === 'expense' && styles.segTextActive]}>Расход</Text>
        </Pressable>
        <Pressable onPress={() => setType('income')} style={[styles.segBtn, type === 'income' && styles.segActive]}>
          <Text style={[styles.segText, type === 'income' && styles.segTextActive]}>Доход</Text>
        </Pressable>
      </View>

      <Text style={styles.label}>Счёт</Text>
      <Pressable style={styles.select} onPress={() => setPickAccount(true)}>
        <Text style={styles.selectText}>{accountLabel}</Text>
      </Pressable>

      <Text style={styles.label}>Категория</Text>
      <Pressable style={styles.select} onPress={() => setPickCategory(true)}>
        <Text style={styles.selectText}>{categoryLabel}</Text>
      </Pressable>

      <Text style={styles.label}>Сумма</Text>
      <TextInput
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        placeholder="0,00"
        placeholderTextColor={colors.textMuted}
        style={styles.input}
      />

      <Text style={styles.label}>Дата</Text>
      <Pressable style={styles.select} onPress={() => setShowDate(true)}>
        <Text style={styles.selectText}>{toISODate(date)}</Text>
      </Pressable>
      {showDate && (
        <DateTimePicker
          value={date}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(_, d) => {
            if (Platform.OS === 'android') {
              setShowDate(false);
            }
            if (d) {
              setDate(d);
            }
          }}
        />
      )}
      {Platform.OS === 'ios' && showDate && (
        <Pressable onPress={() => setShowDate(false)} style={{ marginTop: spacing.sm }}>
          <Text style={{ color: colors.primary }}>Готово</Text>
        </Pressable>
      )}

      <Text style={styles.label}>Комментарий</Text>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="Необязательно"
        placeholderTextColor={colors.textMuted}
        style={[styles.input, { minHeight: 80 }]}
        multiline
      />

      <PrimaryButton title={id ? 'Сохранить' : 'Добавить'} onPress={() => void onSave()} />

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
                  <Text style={styles.modalRowText}>
                    {a.name} · {a.currencyCode}
                  </Text>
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
              <Pressable
                style={styles.modalRow}
                onPress={() => {
                  setPickCategory(false);
                  navigation.navigate('CategoryQuickForm', { lockType: type });
                }}
              >
                <Text style={[styles.modalRowText, styles.modalRowAccent]}>+ Создать категорию</Text>
              </Pressable>
              {categories.map((c) => (
                <View key={c.id} style={styles.modalRowSplit}>
                  <Pressable
                    style={styles.modalRowFlex}
                    onPress={() => {
                      setCategoryId(c.id);
                      setPickCategory(false);
                    }}
                  >
                    <Text style={styles.modalRowText}>{categoriesRepo.categoryPathLabel(categories, c.id)}</Text>
                  </Pressable>
                  <Pressable
                    style={styles.modalAddSub}
                    onPress={() => {
                      setPickCategory(false);
                      navigation.navigate('CategoryQuickForm', { parentId: c.id, lockType: type });
                    }}
                  >
                    <Ionicons name="add-circle-outline" size={24} color={colors.primary} />
                  </Pressable>
                </View>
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
  segment: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.md, marginBottom: spacing.md },
  segBtn: { flex: 1, paddingVertical: spacing.sm, alignItems: 'center', borderRadius: radius.md },
  segActive: { backgroundColor: colors.surfaceHover },
  segText: { color: colors.textMuted },
  segTextActive: { color: colors.text, fontWeight: '700' },
  label: { color: colors.textMuted, marginBottom: spacing.xs, marginTop: spacing.sm },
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
  modalRowAccent: { color: colors.primary, fontWeight: '700' },
  modalRowSplit: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalRowFlex: { flex: 1, paddingVertical: spacing.md, paddingRight: spacing.sm },
  modalAddSub: { paddingVertical: spacing.md, paddingHorizontal: spacing.sm },
});
