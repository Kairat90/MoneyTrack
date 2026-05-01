import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useRoute } from '@react-navigation/native';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useDb } from '../context/DbContext';
import type { MoreStackParamList, TransactionsStackParamList } from '../navigation/RootNavigator';
import * as categoriesRepo from '../repositories/categoriesRepo';
import type { Category, CategoryType } from '../types/models';
import { PrimaryButton } from '../components/PrimaryButton';
import { colors, radius, spacing } from '../theme';

type Props =
  | NativeStackScreenProps<MoreStackParamList, 'CategoryForm'>
  | NativeStackScreenProps<TransactionsStackParamList, 'CategoryQuickForm'>;

const ICON_PRESETS = ['cart', 'car', 'home', 'film', 'medical', 'cash', 'laptop', 'gift', 'folder', 'ellipsis-horizontal'];

const COLOR_PRESETS = ['#f97316', '#3b82f6', '#8b5cf6', '#ec4899', '#10b981', '#22c55e', '#eab308', '#64748b', '#ef4444'];

export function CategoryFormScreen({ navigation, route }: Props): React.ReactElement {
  const navRoute = useRoute();
  const isQuickForm = navRoute.name === 'CategoryQuickForm';

  const { db, ready, refresh } = useDb();
  const id = route.params && 'id' in route.params ? route.params.id : undefined;
  const paramParentId =
    route.params && 'parentId' in route.params && route.params.parentId ? route.params.parentId : undefined;
  const lockType =
    route.params && 'lockType' in route.params ? route.params.lockType : undefined;

  const [name, setName] = useState('');
  const [type, setType] = useState<CategoryType>(lockType ?? 'expense');
  const [icon, setIcon] = useState('folder');
  const [color, setColor] = useState('#64748b');
  const [parentId, setParentId] = useState<string | null>(paramParentId ?? null);
  const [eligibleParents, setEligibleParents] = useState<Category[]>([]);
  const [pickParent, setPickParent] = useState(false);

  useEffect(() => {
    if (lockType) {
      setType(lockType);
    }
  }, [lockType]);

  useEffect(() => {
    if (!id && paramParentId) {
      setParentId(paramParentId);
    }
  }, [id, paramParentId]);

  useEffect(() => {
    if (!db || !ready || !id) return;
    void (async () => {
      const c = await categoriesRepo.getCategory(db, id);
      if (!c) return;
      setName(c.name);
      setType(c.type);
      setIcon(c.icon);
      setColor(c.color);
      setParentId(c.parentId);
    })();
  }, [db, ready, id]);

  useEffect(() => {
    if (!db || !ready) return;
    void (async () => {
      const list = await categoriesRepo.listEligibleParents(db, type, id ?? null);
      setEligibleParents(list);
    })();
  }, [db, ready, type, id]);

  useEffect(() => {
    if (!parentId || eligibleParents.length === 0) return;
    if (!eligibleParents.some((p) => p.id === parentId)) {
      setParentId(null);
    }
  }, [eligibleParents, parentId]);

  const parentLabelResolved = (() => {
    if (parentId === null) return 'Без родительской категории';
    const hit = eligibleParents.find((p) => p.id === parentId);
    if (hit) return categoriesRepo.categoryPathLabel(eligibleParents, parentId);
    return '…';
  })();

  const onSave = async () => {
    if (!db) return;
    if (!name.trim()) {
      Alert.alert('Название', 'Укажите название');
      return;
    }
    try {
      if (id) {
        await categoriesRepo.updateCategory(db, id, { name, type, icon, color, parentId });
      } else {
        const created = await categoriesRepo.createCategory(db, { name, type, icon, color, parentId });
        refresh();
        if (isQuickForm) {
          navigation.navigate('TransactionForm', { pickedCategoryId: created.id, merge: true });
          navigation.goBack();
          return;
        }
        navigation.goBack();
        return;
      }
      refresh();
      navigation.goBack();
    } catch (e) {
      Alert.alert('Ошибка', e instanceof Error ? e.message : 'Не удалось сохранить');
    }
  };

  const typeLocked = Boolean(lockType);

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xl }}>
      <View style={styles.segment}>
        <Pressable
          onPress={() => {
            if (!typeLocked) {
              setType('expense');
              setParentId(null);
            }
          }}
          style={[styles.segBtn, type === 'expense' && styles.segActive, typeLocked && styles.segDisabled]}
        >
          <Text style={[styles.segText, type === 'expense' && styles.segTextActive]}>Расход</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            if (!typeLocked) {
              setType('income');
              setParentId(null);
            }
          }}
          style={[styles.segBtn, type === 'income' && styles.segActive, typeLocked && styles.segDisabled]}
        >
          <Text style={[styles.segText, type === 'income' && styles.segTextActive]}>Доход</Text>
        </Pressable>
      </View>

      <Text style={styles.label}>Родительская категория</Text>
      <Pressable style={styles.select} onPress={() => setPickParent(true)}>
        <Text style={styles.selectText}>{parentLabelResolved}</Text>
      </Pressable>

      <Text style={styles.label}>Название</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Например: Кафе"
        placeholderTextColor={colors.textMuted}
        style={styles.input}
      />

      <Text style={styles.label}>Иконка (пресет)</Text>
      <View style={styles.chips}>
        {ICON_PRESETS.map((i) => (
          <Pressable key={i} onPress={() => setIcon(i)} style={[styles.chip, icon === i && styles.chipActive]}>
            <Text style={styles.chipText}>{i}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Цвет</Text>
      <View style={styles.chips}>
        {COLOR_PRESETS.map((c) => (
          <Pressable
            key={c}
            onPress={() => setColor(c)}
            style={[styles.colorDot, { backgroundColor: c }, color === c && styles.colorRing]}
          />
        ))}
      </View>
      <TextInput
        value={color}
        onChangeText={setColor}
        placeholder="#RRGGBB"
        placeholderTextColor={colors.textMuted}
        autoCapitalize="none"
        style={styles.input}
      />

      <PrimaryButton title={id ? 'Сохранить' : 'Создать'} onPress={() => void onSave()} />

      <Modal visible={pickParent} animationType="slide" transparent>
        <View style={styles.modalRoot}>
          <Pressable style={styles.modalBackdrop} onPress={() => setPickParent(false)} />
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Родитель</Text>
            <ScrollView>
              <Pressable
                style={styles.modalRow}
                onPress={() => {
                  setParentId(null);
                  setPickParent(false);
                }}
              >
                <Text style={styles.modalRowText}>Без родительской категории</Text>
              </Pressable>
              {eligibleParents.map((p) => {
                const label = categoriesRepo.categoryPathLabel(eligibleParents, p.id);
                const depth = (() => {
                  let d = 0;
                  let cur: string | null = p.parentId;
                  const map = new Map(eligibleParents.map((x) => [x.id, x]));
                  while (cur) {
                    d++;
                    cur = map.get(cur)?.parentId ?? null;
                  }
                  return d;
                })();
                return (
                  <Pressable
                    key={p.id}
                    style={styles.modalRow}
                    onPress={() => {
                      setParentId(p.id);
                      setPickParent(false);
                    }}
                  >
                    <Text style={[styles.modalRowText, { marginLeft: depth * 12 }]}>{label}</Text>
                  </Pressable>
                );
              })}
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
  segDisabled: { opacity: 0.85 },
  segText: { color: colors.textMuted },
  segTextActive: { color: colors.text, fontWeight: '700' },
  label: { color: colors.textMuted, marginBottom: spacing.xs, marginTop: spacing.sm },
  select: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.xs,
  },
  selectText: { color: colors.text },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.sm },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { borderColor: colors.primary },
  chipText: { color: colors.text, fontSize: 12 },
  colorDot: { width: 32, height: 32, borderRadius: 16 },
  colorRing: { borderWidth: 2, borderColor: colors.text },
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
  modalSheet: {
    maxHeight: '70%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.md,
  },
  modalTitle: { color: colors.text, fontSize: 18, fontWeight: '700', marginBottom: spacing.sm },
  modalRow: { paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalRowText: { color: colors.text, fontSize: 16 },
});
