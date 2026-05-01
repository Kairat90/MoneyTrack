import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useDb } from '../context/DbContext';
import type { MoreStackParamList } from '../navigation/RootNavigator';
import { PrimaryButton } from '../components/PrimaryButton';
import { colors, spacing } from '../theme';
import { shareCsvTransactions, shareJsonExport } from '../utils/exportData';

type Props = NativeStackScreenProps<MoreStackParamList, 'Export'>;

export function ExportScreen({}: Props): React.ReactElement {
  const { db, ready } = useDb();
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    if (!db || !ready) return;
    try {
      setBusy(true);
      await fn();
    } catch (e) {
      Alert.alert('Ошибка экспорта', e instanceof Error ? e.message : 'Не удалось поделиться файлом');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xl }}>
      <Text style={styles.p}>
        Экспорт для резервной копии или анализа в Excel. Импорт в приложение в этой версии не реализован.
      </Text>
      <PrimaryButton
        title="Поделиться JSON (полный снимок)"
        loading={busy}
        onPress={() => void run(() => shareJsonExport(db!))}
      />
      <View style={{ height: spacing.md }} />
      <PrimaryButton
        title="Поделиться CSV (операции)"
        loading={busy}
        onPress={() => void run(() => shareCsvTransactions(db!))}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  p: { color: colors.textMuted, lineHeight: 20, marginBottom: spacing.lg },
});
