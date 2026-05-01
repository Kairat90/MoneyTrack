import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useDb } from '../context/DbContext';
import type { MoreStackParamList } from '../navigation/RootNavigator';
import * as categoriesRepo from '../repositories/categoriesRepo';
import type { Category } from '../types/models';
import { CategoryIcon } from '../components/CategoryIcon';
import { colors, radius, spacing } from '../theme';

type Props = NativeStackScreenProps<MoreStackParamList, 'Categories'>;

function depthFor(c: Category, map: Map<string, Category>): number {
  let d = 0;
  let p: string | null = c.parentId;
  while (p) {
    d++;
    p = map.get(p)?.parentId ?? null;
  }
  return d;
}

export function CategoriesScreen({ navigation }: Props): React.ReactElement {
  const { db, ready, refreshKey, refresh } = useDb();
  const [rows, setRows] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!db || !ready) return;
    setLoading(true);
    const list = await categoriesRepo.listCategories(db);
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
        <Pressable onPress={() => navigation.navigate('CategoryForm', {})} hitSlop={12} style={{ marginRight: spacing.sm }}>
          <Ionicons name="add-circle-outline" size={26} color={colors.primary} />
        </Pressable>
      ),
    });
  }, [navigation]);

  const idMap = useMemo(() => new Map(rows.map((c) => [c.id, c])), [rows]);

  const onDelete = (c: Category) => {
    if (!db) return;
    Alert.alert('Удалить категорию?', c.name, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: async () => {
          try {
            await categoriesRepo.deleteCategory(db, c.id);
            refresh();
          } catch (e) {
            Alert.alert('Ошибка', e instanceof Error ? e.message : 'Не удалось удалить');
          }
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
      renderItem={({ item }) => {
        const depth = depthFor(item, idMap);
        const path = categoriesRepo.categoryPathLabel(rows, item.id);
        return (
          <View style={[styles.row, { marginLeft: depth * 14 }]}>
            <Pressable
              style={styles.rowMain}
              onPress={() => navigation.navigate('CategoryForm', { id: item.id })}
              onLongPress={() => onDelete(item)}
            >
              <CategoryIcon icon={item.icon} color={item.color} />
              <View style={styles.mid}>
                <Text style={styles.name}>{path}</Text>
                <Text style={styles.meta}>{item.type === 'income' ? 'Доход' : 'Расход'}</Text>
              </View>
            </Pressable>
            <Pressable
              hitSlop={10}
              style={styles.addChild}
              onPress={() =>
                navigation.navigate('CategoryForm', { parentId: item.id, lockType: item.type })
              }
            >
              <Ionicons name="add-circle-outline" size={26} color={colors.primary} />
            </Pressable>
            <Pressable hitSlop={8} onPress={() => navigation.navigate('CategoryForm', { id: item.id })}>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </Pressable>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  mid: { flex: 1 },
  name: { color: colors.text, fontSize: 16, fontWeight: '600' },
  meta: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  addChild: { padding: spacing.xs },
});
