import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { RestTimerBar } from './src/components/RestTimerBar';
import { AppProvider, useApp } from './src/context/AppContext';
import { HomeScreen, TabKey } from './src/screens/HomeScreen';
import { NutritionScreen } from './src/screens/NutritionScreen';
import { ProgressScreen } from './src/screens/ProgressScreen';
import { RecipesScreen } from './src/screens/RecipesScreen';
import { WorkoutsScreen } from './src/screens/WorkoutsScreen';
import { colors, radius, shadow, spacing } from './src/theme';

const TABS: {
  key: TabKey;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}[] = [
  { key: 'home', label: 'Início', icon: 'home-outline', activeIcon: 'home' },
  { key: 'workouts', label: 'Treinos', icon: 'barbell-outline', activeIcon: 'barbell' },
  { key: 'nutrition', label: 'Diário', icon: 'nutrition-outline', activeIcon: 'nutrition' },
  { key: 'recipes', label: 'Receitas', icon: 'restaurant-outline', activeIcon: 'restaurant' },
  { key: 'progress', label: 'Progresso', icon: 'stats-chart-outline', activeIcon: 'stats-chart' },
];

function MainAppShell() {
  const { isLoaded, activeWorkout } = useApp();
  const [activeTab, setActiveTab] = useState<TabKey>('home');

  if (!isLoaded) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Carregando seus dados offline...</Text>
      </View>
    );
  }

  const renderScreen = () => {
    switch (activeTab) {
      case 'home':
        return <HomeScreen onNavigate={setActiveTab} />;
      case 'workouts':
        return <WorkoutsScreen />;
      case 'nutrition':
        return <NutritionScreen />;
      case 'recipes':
        return <RecipesScreen />;
      case 'progress':
        return <ProgressScreen />;
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <View style={styles.appFrame}>
        <View style={styles.body}>{renderScreen()}</View>

        {/* Floating Rest Timer persists across all tabs */}
        <RestTimerBar />

        {/* Bottom Tab Bar */}
        <View style={styles.tabBar}>
          {TABS.map((tab) => {
            const focused = activeTab === tab.key;
            const showWorkoutLive = tab.key === 'workouts' && activeWorkout !== null;
            return (
              <TouchableOpacity
                key={tab.key}
                style={styles.tabItem}
                onPress={() => setActiveTab(tab.key)}
                activeOpacity={0.7}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
              >
                <View style={styles.iconContainer}>
                  <Ionicons
                    name={focused ? tab.activeIcon : tab.icon}
                    size={22}
                    color={focused ? colors.primaryDark : colors.textMuted}
                  />
                  {showWorkoutLive ? <View style={styles.liveBadge} /> : null}
                </View>
                <Text style={[styles.tabLabel, focused && styles.tabLabelFocused]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <View style={styles.outerWebBg}>
          <MainAppShell />
        </View>
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  outerWebBg: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? '#E2E8F0' : colors.bg,
    alignItems: Platform.OS === 'web' ? 'center' : 'stretch',
  },
  safeArea: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 460 : undefined,
    backgroundColor: colors.bg,
    ...(Platform.OS === 'web' ? shadow.floating : {}),
  },
  appFrame: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  body: {
    flex: 1,
  },
  loadingWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.bg,
    gap: spacing.sm,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 6 : 10,
    paddingHorizontal: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  iconContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 24,
  },
  liveBadge: {
    position: 'absolute',
    top: -1,
    right: 1,
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },
  tabLabelFocused: {
    color: colors.primaryDark,
    fontWeight: '800',
  },
});
