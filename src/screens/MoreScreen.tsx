import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { MoreStackParamList } from '../navigation/RootNavigator';
import { colors, radius, spacing } from '../theme';

type Props = NativeStackScreenProps<MoreStackParamList, 'MoreHome'>;

const Row = ({
  title,
  subtitle,
  icon,
  onPress,
}: {
  title: string;
  subtitle?: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}) => (
  <Pressable style={({ pressed }) => [styles.row, pressed && { opacity: 0.9 }]} onPress={onPress}>
    <Ionicons name={icon} size={22} color={colors.primary} style={styles.rowIcon} />
    <View style={styles.rowText}>
      <Text style={styles.rowTitle}>{title}</Text>
      {subtitle ? <Text style={styles.rowSub}>{subtitle}</Text> : null}
    </View>
    <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
  </Pressable>
);

export function MoreScreen({ navigation }: Props): React.ReactElement {
  return (
    <ScrollView style={styles.root} contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xl }}>
      <Text style={styles.section}>Данные</Text>
      <Row
        title="Категории"
        subtitle="Доходы и расходы"
        icon="pricetags-outline"
        onPress={() => navigation.navigate('Categories')}
      />
      <Row
        title="Повторяющиеся операции"
        subtitle="Напоминания и автосоздание"
        icon="repeat-outline"
        onPress={() => navigation.navigate('RecurringList')}
      />
      <Row title="Экспорт" subtitle="JSON и CSV" icon="download-outline" onPress={() => navigation.navigate('Export')} />

      <Text style={styles.section}>Валюты</Text>
      <Row
        title="Справочник валют"
        subtitle="Коды и символы (KZT по умолчанию)"
        icon="cash-outline"
        onPress={() => navigation.navigate('Currencies')}
      />
      <Row
        title="Валюта отчётов"
        subtitle="Для диаграммы на обзоре"
        icon="analytics-outline"
        onPress={() => navigation.navigate('DisplayCurrency')}
      />
      <Row title="Курсы валют" subtitle="Ручной ввод пар" icon="swap-horizontal-outline" onPress={() => navigation.navigate('ExchangeRates')} />

      <Text style={styles.muted}>Fin Mobile · локальные данные · без PIN и биометрии (по вашему запросу)</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  section: { color: colors.textMuted, fontSize: 13, fontWeight: '700', marginTop: spacing.lg, marginBottom: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowIcon: { marginRight: spacing.md },
  rowText: { flex: 1 },
  rowTitle: { color: colors.text, fontSize: 16, fontWeight: '600' },
  rowSub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  muted: { color: colors.textMuted, fontSize: 12, marginTop: spacing.xl, lineHeight: 18 },
});
