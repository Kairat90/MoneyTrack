import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useDb } from '../context/DbContext';
import type { AccountsStackParamList } from '../navigation/RootNavigator';
import * as accountsRepo from '../repositories/accountsRepo';
import type { Account } from '../types/models';
import { colors, radius, spacing } from '../theme';
import { formatMoney } from '../utils/money';

type Props = NativeStackScreenProps<AccountsStackParamList, 'AccountList'>;

export function AccountsScreen({ navigation }: Props): React.ReactElement {
  const { db, ready, refreshKey } = useDb();
  const [rows, setRows] = useState<{ account: Account; balance: number }[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!db || !ready) return;
    setLoading(true);
    const acc = await accountsRepo.listAccounts(db);
    const withBal = await Promise.all(
      acc.map(async (a) => ({
        account: a,
        balance: await accountsRepo.getAccountBalanceCents(db, a.id),
      }))
    );
    setRows(withBal);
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
        <Pressable onPress={() => navigation.navigate('AccountForm', {})} hitSlop={12} style={{ marginRight: spacing.sm }}>
          <Ionicons name="add-circle-outline" size={26} color={colors.primary} />
        </Pressable>
      ),
    });
  }, [navigation]);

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
      keyExtractor={(item) => item.account.id}
      contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xl }}
      ListEmptyComponent={<Text style={styles.empty}>Нет счетов. Создайте первый.</Text>}
      renderItem={({ item }) => (
        <Pressable
          style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}
          onPress={() => navigation.navigate('AccountForm', { id: item.account.id })}
        >
          <Text style={styles.name}>{item.account.name}</Text>
          <Text style={styles.meta}>{item.account.currencyCode}</Text>
          <Text style={[styles.bal, item.balance >= 0 ? styles.pos : styles.neg]}>
            {formatMoney(item.balance, item.account.currencyCode)}
          </Text>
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
  name: { color: colors.text, fontSize: 18, fontWeight: '700' },
  meta: { color: colors.textMuted, marginTop: spacing.xs },
  bal: { marginTop: spacing.sm, fontSize: 20, fontWeight: '800' },
  pos: { color: colors.income },
  neg: { color: colors.expense },
  empty: { color: colors.textMuted },
});
