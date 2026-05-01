import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { MoreStackParamList } from '../navigation/RootNavigator';
import { REFERENCE_CURRENCIES } from '../data/referenceCurrencies';
import { colors, radius, spacing } from '../theme';

type Props = NativeStackScreenProps<MoreStackParamList, 'Currencies'>;

export function CurrenciesScreen({ navigation }: Props): React.ReactElement {
  return (
    <View style={styles.root}>
      <Pressable
        style={({ pressed }) => [styles.banner, pressed && { opacity: 0.92 }]}
        onPress={() => navigation.navigate('DisplayCurrency')}
      >
        <Text style={styles.bannerTitle}>Валюта отчётов</Text>
        <Text style={styles.bannerSub}>Нажмите, чтобы задать валюту сводки на обзоре (по умолчанию — KZT)</Text>
      </Pressable>
      <Text style={styles.section}>Справочник кодов</Text>
      <FlatList
        data={REFERENCE_CURRENCIES}
        keyExtractor={(item) => item.code}
        contentContainerStyle={styles.listPad}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.name}>{item.nameRu}</Text>
            <Text style={styles.code}>{item.symbol ? `${item.code} · ${item.symbol}` : item.code}</Text>
          </View>
        )}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  banner: {
    margin: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bannerTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  bannerSub: { color: colors.textMuted, fontSize: 13, marginTop: spacing.xs, lineHeight: 18 },
  section: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  listPad: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
  },
  name: { color: colors.text, fontSize: 16, flex: 1, marginRight: spacing.sm },
  code: { color: colors.textMuted, fontSize: 14 },
  sep: { height: spacing.xs },
});
