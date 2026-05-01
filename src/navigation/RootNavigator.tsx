import { Ionicons } from '@expo/vector-icons';
import type { NavigatorScreenParams } from '@react-navigation/native';
import type { ReactElement } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AccountsScreen } from '../screens/AccountsScreen';
import { AccountFormScreen } from '../screens/AccountFormScreen';
import { BudgetFormScreen } from '../screens/BudgetFormScreen';
import { BudgetsScreen } from '../screens/BudgetsScreen';
import { CategoriesScreen } from '../screens/CategoriesScreen';
import { CategoryFormScreen } from '../screens/CategoryFormScreen';
import { CurrenciesScreen } from '../screens/CurrenciesScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { DisplayCurrencyScreen } from '../screens/DisplayCurrencyScreen';
import { ExchangeRatesScreen } from '../screens/ExchangeRatesScreen';
import { ExportScreen } from '../screens/ExportScreen';
import { MainHomeScreen } from '../screens/MainHomeScreen';
import { MoreScreen } from '../screens/MoreScreen';
import { RecurringFormScreen } from '../screens/RecurringFormScreen';
import { RecurringScreen } from '../screens/RecurringScreen';
import { TransactionFormScreen } from '../screens/TransactionFormScreen';
import { TransactionsScreen } from '../screens/TransactionsScreen';
import { colors } from '../theme';

export type HomeStackParamList = {
  MainHome: undefined;
  DashboardFull: undefined;
};

export type TransactionsStackParamList = {
  TransactionList: undefined;
  TransactionForm: { id?: string; defaultType?: 'income' | 'expense'; pickedCategoryId?: string };
  CategoryQuickForm: { parentId?: string; lockType: 'income' | 'expense' };
};

export type AccountsStackParamList = {
  AccountList: undefined;
  AccountForm: { id?: string };
};

export type BudgetsStackParamList = {
  BudgetList: undefined;
  BudgetForm: { id?: string };
};

export type MoreStackParamList = {
  MoreHome: undefined;
  Categories: undefined;
  CategoryForm: { id?: string; parentId?: string; lockType?: 'income' | 'expense' };
  RecurringList: undefined;
  RecurringForm: { id?: string };
  Export: undefined;
  ExchangeRates: undefined;
  DisplayCurrency: undefined;
  Currencies: undefined;
};

export type RootTabParamList = {
  Home: NavigatorScreenParams<HomeStackParamList>;
  Transactions: NavigatorScreenParams<TransactionsStackParamList>;
  Accounts: NavigatorScreenParams<AccountsStackParamList>;
  Budgets: NavigatorScreenParams<BudgetsStackParamList>;
  More: NavigatorScreenParams<MoreStackParamList>;
};

const Tab = createBottomTabNavigator<RootTabParamList>();
const HomeStack = createNativeStackNavigator<HomeStackParamList>();
const TransStack = createNativeStackNavigator<TransactionsStackParamList>();
const AccStack = createNativeStackNavigator<AccountsStackParamList>();
const BudStack = createNativeStackNavigator<BudgetsStackParamList>();
const MoreSt = createNativeStackNavigator<MoreStackParamList>();

function HomeStackNav(): ReactElement {
  return (
    <HomeStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <HomeStack.Screen name="MainHome" component={MainHomeScreen} options={{ headerShown: false }} />
      <HomeStack.Screen name="DashboardFull" component={DashboardScreen} options={{ title: 'Обзор' }} />
    </HomeStack.Navigator>
  );
}

function TransactionsStackNav(): ReactElement {
  return (
    <TransStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <TransStack.Screen name="TransactionList" component={TransactionsScreen} options={{ title: 'Операции' }} />
      <TransStack.Screen name="TransactionForm" component={TransactionFormScreen} options={{ title: 'Операция' }} />
      <TransStack.Screen name="CategoryQuickForm" component={CategoryFormScreen} options={{ title: 'Новая категория' }} />
    </TransStack.Navigator>
  );
}

function AccountsStackNav(): ReactElement {
  return (
    <AccStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <AccStack.Screen name="AccountList" component={AccountsScreen} options={{ title: 'Счета' }} />
      <AccStack.Screen name="AccountForm" component={AccountFormScreen} options={{ title: 'Счёт' }} />
    </AccStack.Navigator>
  );
}

function BudgetsStackNav(): ReactElement {
  return (
    <BudStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <BudStack.Screen name="BudgetList" component={BudgetsScreen} options={{ title: 'Бюджеты' }} />
      <BudStack.Screen name="BudgetForm" component={BudgetFormScreen} options={{ title: 'Бюджет' }} />
    </BudStack.Navigator>
  );
}

function MoreStackNav(): ReactElement {
  return (
    <MoreSt.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <MoreSt.Screen name="MoreHome" component={MoreScreen} options={{ title: 'Ещё' }} />
      <MoreSt.Screen name="Categories" component={CategoriesScreen} options={{ title: 'Категории' }} />
      <MoreSt.Screen name="CategoryForm" component={CategoryFormScreen} options={{ title: 'Категория' }} />
      <MoreSt.Screen name="RecurringList" component={RecurringScreen} options={{ title: 'Повторы' }} />
      <MoreSt.Screen name="RecurringForm" component={RecurringFormScreen} options={{ title: 'Повтор' }} />
      <MoreSt.Screen name="Export" component={ExportScreen} options={{ title: 'Экспорт' }} />
      <MoreSt.Screen name="ExchangeRates" component={ExchangeRatesScreen} options={{ title: 'Курсы валют' }} />
      <MoreSt.Screen name="DisplayCurrency" component={DisplayCurrencyScreen} options={{ title: 'Валюта отчётов' }} />
      <MoreSt.Screen name="Currencies" component={CurrenciesScreen} options={{ title: 'Валюты' }} />
    </MoreSt.Navigator>
  );
}

export function RootNavigator(): ReactElement {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeStackNav}
        options={{
          title: 'Главная',
          tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Transactions"
        component={TransactionsStackNav}
        options={{
          title: 'Операции',
          tabBarIcon: ({ color, size }) => <Ionicons name="receipt-outline" color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Accounts"
        component={AccountsStackNav}
        options={{
          title: 'Счета',
          tabBarIcon: ({ color, size }) => <Ionicons name="wallet-outline" color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Budgets"
        component={BudgetsStackNav}
        options={{
          title: 'Бюджеты',
          tabBarIcon: ({ color, size }) => <Ionicons name="pie-chart-outline" color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="More"
        component={MoreStackNav}
        options={{
          title: 'Ещё',
          tabBarIcon: ({ color, size }) => <Ionicons name="ellipsis-horizontal-circle-outline" color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
}
