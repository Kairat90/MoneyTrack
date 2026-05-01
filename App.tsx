import './src/setup/rnWebWarnings';

import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { enableScreens } from 'react-native-screens';
import { DbProvider, useDb } from './src/context/DbContext';
import { RootNavigator } from './src/navigation/RootNavigator';
import { colors } from './src/theme';

/** На вебе нативные экраны дают лишние предупреждения (pointerEvents, touch) и конфликты a11y с Modal. */
if (Platform.OS === 'web') {
  enableScreens(false);
}

/** На вебе без высоты у корня `flex:1` даёт экран высотой 0 — пустая страница. */
const webShell = { minHeight: '100vh' as const, width: '100%' as const };

const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
  },
};

function Gate(): React.ReactElement {
  const { ready, initError } = useDb();
  if (initError) {
    return (
      <View style={styles.boot}>
        <Text style={styles.errTitle}>Не удалось запустить приложение</Text>
        <Text style={styles.errText}>{initError}</Text>
        <Text style={styles.errHint}>
          Для полной функциональности (SQLite, уведомления) используйте Android или iOS через Expo Go. В браузере
          поддержка ограничена.
        </Text>
      </View>
    );
  }
  if (!ready) {
    return (
      <View style={styles.boot}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingHint}>Загрузка базы…</Text>
      </View>
    );
  }
  return (
    <>
      <StatusBar style="light" />
      <RootNavigator />
    </>
  );
}

export default function App(): React.ReactElement {
  return (
    <View style={[styles.shell, Platform.OS === 'web' && webShell]}>
      <SafeAreaProvider style={styles.fill}>
        <DbProvider>
          <NavigationContainer theme={navTheme}>
            <Gate />
          </NavigationContainer>
        </DbProvider>
      </SafeAreaProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, backgroundColor: colors.background },
  fill: { flex: 1 },
  boot: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingHint: { color: colors.textMuted, marginTop: 16 },
  errTitle: { color: colors.text, fontSize: 18, fontWeight: '700', marginBottom: 12, textAlign: 'center' },
  errText: { color: colors.expense, marginBottom: 16, textAlign: 'center' },
  errHint: { color: colors.textMuted, textAlign: 'center', lineHeight: 22 },
});
