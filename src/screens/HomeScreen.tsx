import React, { useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CalorieRing, MacroBar } from '../components/Charts';
import { useApp } from '../context/AppContext';
import { RECIPES } from '../data/recipes';
import { colors, radius, shadow, spacing } from '../theme';
import { GoalType } from '../types';
import { getCurrentWeekDates, getGoalLabel, getTodayISO } from '../utils/workoutGenerator';

export type TabKey = 'home' | 'workouts' | 'nutrition' | 'recipes' | 'progress';

interface HomeScreenProps {
  onNavigate: (tab: TabKey) => void;
}

export function HomeScreen({ onNavigate }: HomeScreenProps) {
  const {
    profile,
    workoutPlan,
    workoutHistory,
    activeWorkout,
    meals,
    hydration,
    streakDays,
    weeklyWorkoutsCount,
    trainedToday,
    effectiveCalorieGoalToday,
    effectiveWaterGoalToday,
    addWater,
    updateProfile,
    startWorkout,
  } = useApp();

  const [showGoalsModal, setShowGoalsModal] = useState(false);
  const [nameInput, setNameInput] = useState(profile.name);
  const [calInput, setCalInput] = useState(String(profile.dailyCalorieGoal));
  const [protInput, setProtInput] = useState(String(profile.dailyProteinGoal));
  const [carbInput, setCarbInput] = useState(String(profile.dailyCarbsGoal));
  const [fatInput, setFatInput] = useState(String(profile.dailyFatGoal));
  const [waterInput, setWaterInput] = useState(String(profile.dailyWaterGoalMl));
  const [goalInput, setGoalInput] = useState<GoalType>(profile.goal);

  const today = getTodayISO();
  const weekDays = useMemo(() => getCurrentWeekDates(), []);
  const trainedDatesSet = useMemo(() => new Set(workoutHistory.map((w) => w.date)), [workoutHistory]);

  const todayMacros = useMemo(() => {
    return meals
      .filter((m) => m.date === today)
      .reduce(
        (acc, m) => ({
          calories: acc.calories + m.calories,
          protein: acc.protein + m.protein,
          carbs: acc.carbs + m.carbs,
          fat: acc.fat + m.fat,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 }
      );
  }, [meals, today]);

  const waterTodayMl = hydration[today] ?? 0;
  const waterPct = Math.min(100, Math.round((waterTodayMl / Math.max(1, effectiveWaterGoalToday)) * 100));

  // Suggest next workout day in rotation
  const nextWorkoutDay = useMemo(() => {
    if (activeWorkout) {
      return workoutPlan.find((d) => d.id === activeWorkout.dayId) ?? workoutPlan[0];
    }
    if (workoutHistory.length === 0) return workoutPlan[0];
    const lastId = workoutHistory[0].dayId;
    const lastIdx = workoutPlan.findIndex((d) => d.id === lastId);
    if (lastIdx === -1) return workoutPlan[0];
    return workoutPlan[(lastIdx + 1) % workoutPlan.length];
  }, [activeWorkout, workoutHistory, workoutPlan]);

  // Suggest a contextual recipe for the current time of day
  const suggestedRecipe = useMemo(() => {
    const hour = new Date().getHours();
    const targetMeal =
      hour < 10 ? 'breakfast' : hour < 14 ? 'lunch' : hour < 18 ? 'snack' : 'dinner';
    return RECIPES.find((r) => r.mealType === targetMeal) ?? RECIPES[0];
  }, []);

  const openGoalsEditor = () => {
    setNameInput(profile.name);
    setCalInput(String(profile.dailyCalorieGoal));
    setProtInput(String(profile.dailyProteinGoal));
    setCarbInput(String(profile.dailyCarbsGoal));
    setFatInput(String(profile.dailyFatGoal));
    setWaterInput(String(profile.dailyWaterGoalMl));
    setGoalInput(profile.goal);
    setShowGoalsModal(true);
  };

  const saveGoals = () => {
    updateProfile({
      name: nameInput.trim() || 'Atleta',
      goal: goalInput,
      dailyCalorieGoal: Math.max(1200, Number(calInput) || profile.dailyCalorieGoal),
      dailyProteinGoal: Math.max(50, Number(protInput) || profile.dailyProteinGoal),
      dailyCarbsGoal: Math.max(30, Number(carbInput) || profile.dailyCarbsGoal),
      dailyFatGoal: Math.max(20, Number(fatInput) || profile.dailyFatGoal),
      dailyWaterGoalMl: Math.max(1000, Number(waterInput) || profile.dailyWaterGoalMl),
    });
    setShowGoalsModal(false);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Greeting Header */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.greetingSub}>Foco: {getGoalLabel(profile.goal)}</Text>
          <Text style={styles.greeting}>Olá, {profile.name}!</Text>
        </View>
        <TouchableOpacity style={styles.settingsBtn} onPress={openGoalsEditor} activeOpacity={0.75}>
          <Ionicons name="options-outline" size={20} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Streak & Weekly Goal Dark Hero Card */}
      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <View style={styles.streakPill}>
            <Ionicons name="flame" size={16} color={colors.warning} />
            <Text style={styles.streakText}>
              {streakDays} {streakDays === 1 ? 'dia ativo' : 'dias seguidos'}
            </Text>
          </View>
          <Text style={styles.weeklyGoalBadge}>
            {weeklyWorkoutsCount} / {profile.daysPerWeek} treinos na semana
          </Text>
        </View>

        <Text style={styles.heroMotivation}>
          {weeklyWorkoutsCount >= profile.daysPerWeek
            ? 'Meta semanal concluída! Excelente consistência.'
            : `Faltam ${Math.max(0, profile.daysPerWeek - weeklyWorkoutsCount)} treinos para bater sua meta semanal.`}
        </Text>

        {/* Mon-Sun Week Strip */}
        <View style={styles.weekRow}>
          {weekDays.map((day) => {
            const done = trainedDatesSet.has(day.iso);
            return (
              <View key={day.iso} style={styles.weekDayCol}>
                <View
                  style={[
                    styles.weekCircle,
                    done && styles.weekCircleDone,
                    day.isToday && !done && styles.weekCircleToday,
                  ]}
                >
                  {done ? (
                    <Ionicons name="checkmark" size={15} color={colors.surfaceDark} />
                  ) : (
                    <View
                      style={[
                        styles.weekDot,
                        day.isToday && { backgroundColor: colors.primary },
                      ]}
                    />
                  )}
                </View>
                <Text style={[styles.weekLabel, day.isToday && styles.weekLabelToday]}>
                  {day.label}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Today's Calories & Macros Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.cardTitle}>Alimentação de Hoje</Text>
            {trainedToday ? (
              <Text style={styles.bonusBadge}>
                +{profile.trainingDayExtraKcal} kcal ajustadas pelo dia de treino
              </Text>
            ) : (
              <Text style={styles.cardSub}>Meta diária de calorias e macros</Text>
            )}
          </View>
          <TouchableOpacity
            style={styles.textLinkBtn}
            onPress={() => onNavigate('nutrition')}
          >
            <Text style={styles.textLink}>Registrar</Text>
            <Ionicons name="chevron-forward" size={14} color={colors.primaryDark} />
          </TouchableOpacity>
        </View>

        <View style={styles.nutritionRow}>
          <CalorieRing
            consumed={todayMacros.calories}
            goal={effectiveCalorieGoalToday}
            size={138}
          />
          <View style={styles.macrosCol}>
            <MacroBar
              label="Proteínas"
              current={todayMacros.protein}
              goal={profile.dailyProteinGoal}
              color={colors.primary}
            />
            <MacroBar
              label="Carboidratos"
              current={todayMacros.carbs}
              goal={profile.dailyCarbsGoal}
              color={colors.warning}
            />
            <MacroBar
              label="Gorduras"
              current={todayMacros.fat}
              goal={profile.dailyFatGoal}
              color={colors.coral}
            />
          </View>
        </View>
      </View>

      {/* Hydration Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.waterTitleRow}>
            <View style={styles.waterIconCircle}>
              <Ionicons name="water" size={18} color={colors.accent} />
            </View>
            <View>
              <Text style={styles.cardTitle}>Hidratação</Text>
              <Text style={styles.cardSub}>
                {waterTodayMl} ml de {effectiveWaterGoalToday} ml ({waterPct}%)
                {trainedToday ? ' • +500ml treino' : ''}
              </Text>
            </View>
          </View>
          {waterTodayMl > 0 ? (
            <TouchableOpacity onPress={() => addWater(-200)} style={styles.undoWaterBtn}>
              <Ionicons name="remove" size={16} color={colors.textSecondary} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.waterBarTrack}>
          <View style={[styles.waterBarFill, { width: `${waterPct}%` }]} />
        </View>

        <View style={styles.waterActions}>
          {[200, 350, 500].map((ml) => (
            <TouchableOpacity
              key={ml}
              style={styles.waterChip}
              onPress={() => addWater(ml)}
              activeOpacity={0.75}
            >
              <Ionicons name="add" size={15} color={colors.accent} />
              <Text style={styles.waterChipText}>{ml} ml</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Today's Workout Card */}
      {nextWorkoutDay ? (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.smallEyebrow}>
                {activeWorkout ? 'TREINO EM ANDAMENTO' : 'PRÓXIMO TREINO SUGERIDO'}
              </Text>
              <Text style={styles.cardTitle}>
                {nextWorkoutDay.code} — {nextWorkoutDay.title}
              </Text>
            </View>
            <View style={styles.offlineMiniPill}>
              <Ionicons name="flash" size={12} color={colors.primaryDark} />
              <Text style={styles.offlineMiniText}>{nextWorkoutDay.estimatedMinutes} min</Text>
            </View>
          </View>
          <Text style={styles.cardSub}>
            {nextWorkoutDay.focus} • {nextWorkoutDay.exercises.length} exercícios com vídeos
          </Text>

          <TouchableOpacity
            style={styles.primaryCta}
            onPress={() => {
              if (!activeWorkout) {
                startWorkout(nextWorkoutDay.id);
              }
              onNavigate('workouts');
            }}
            activeOpacity={0.85}
          >
            <Ionicons
              name={activeWorkout ? 'play-forward' : 'barbell'}
              size={18}
              color={colors.surface}
            />
            <Text style={styles.primaryCtaText}>
              {activeWorkout ? 'Continuar Treino Ativo' : 'Iniciar Treino de Hoje'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Contextual Recipe Suggestion */}
      <TouchableOpacity
        style={styles.recipeTeaser}
        onPress={() => onNavigate('recipes')}
        activeOpacity={0.85}
      >
        <View style={[styles.recipeIconBox, { backgroundColor: `${suggestedRecipe.accentColor}20` }]}>
          <Ionicons
            name="restaurant"
            size={22}
            color={suggestedRecipe.accentColor}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.smallEyebrow}>IDEIA DE REFEIÇÃO PARA AGORA</Text>
          <Text style={styles.recipeTeaserTitle}>{suggestedRecipe.title}</Text>
          <Text style={styles.cardSub}>
            {suggestedRecipe.calories} kcal • {suggestedRecipe.protein}g proteína • {suggestedRecipe.prepMinutes} min
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
      </TouchableOpacity>

      {/* Profile & Goals Edit Modal */}
      <Modal
        visible={showGoalsModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowGoalsModal(false)}
      >
        <View style={styles.modalWrap}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Suas Metas Diárias</Text>
            <TouchableOpacity onPress={() => setShowGoalsModal(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.modalScroll}>
            <Text style={styles.fieldLabel}>Seu nome</Text>
            <TextInput
              style={styles.input}
              value={nameInput}
              onChangeText={setNameInput}
              placeholder="Como prefere ser chamado?"
            />

            <Text style={styles.fieldLabel}>Objetivo principal</Text>
            <View style={styles.goalGrid}>
              {(['hypertrophy', 'fat_loss', 'endurance', 'maintenance'] as GoalType[]).map((g) => (
                <TouchableOpacity
                  key={g}
                  style={[styles.goalChip, goalInput === g && styles.goalChipActive]}
                  onPress={() => setGoalInput(g)}
                >
                  <Text style={[styles.goalChipText, goalInput === g && styles.goalChipTextActive]}>
                    {getGoalLabel(g)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.rowInputs}>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Meta Calorias (kcal)</Text>
                <TextInput
                  style={styles.input}
                  value={calInput}
                  onChangeText={setCalInput}
                  keyboardType="numeric"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Meta Água (ml)</Text>
                <TextInput
                  style={styles.input}
                  value={waterInput}
                  onChangeText={setWaterInput}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <View style={styles.rowInputs}>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Proteína (g)</Text>
                <TextInput
                  style={styles.input}
                  value={protInput}
                  onChangeText={setProtInput}
                  keyboardType="numeric"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Carbo (g)</Text>
                <TextInput
                  style={styles.input}
                  value={carbInput}
                  onChangeText={setCarbInput}
                  keyboardType="numeric"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Gordura (g)</Text>
                <TextInput
                  style={styles.input}
                  value={fatInput}
                  onChangeText={setFatInput}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <TouchableOpacity style={styles.primaryCta} onPress={saveGoals}>
              <Text style={styles.primaryCtaText}>Salvar Metas</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: 32,
    gap: spacing.md,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greetingSub: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  greeting: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
  },
  settingsBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  heroCard: {
    backgroundColor: colors.surfaceDark,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
    ...shadow.floating,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  streakText: {
    color: '#FCD34D',
    fontSize: 13,
    fontWeight: '800',
  },
  weeklyGoalBadge: {
    color: colors.textOnDark,
    fontSize: 12,
    fontWeight: '700',
  },
  heroMotivation: {
    color: colors.textOnDarkMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  weekDayCol: {
    alignItems: 'center',
    gap: 6,
  },
  weekCircle: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceDarkElevated,
    justifyContent: 'center',
    alignItems: 'center',
  },
  weekCircleDone: {
    backgroundColor: colors.primary,
  },
  weekCircleToday: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  weekDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#475569',
  },
  weekLabel: {
    color: colors.textOnDarkMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  weekLabelToday: {
    color: colors.primary,
    fontWeight: '800',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  cardSub: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  bonusBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
    marginTop: 2,
  },
  textLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
  },
  textLink: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  nutritionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  macrosCol: {
    flex: 1,
  },
  waterTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  waterIconCircle: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.accentSoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  undoWaterBtn: {
    width: 30,
    height: 30,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  waterBarTrack: {
    height: 10,
    backgroundColor: colors.accentSoft,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  waterBarFill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: radius.full,
  },
  waterActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  waterChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
  },
  waterChipText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.accent,
  },
  smallEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.primaryDark,
    letterSpacing: 0.7,
    marginBottom: 2,
  },
  offlineMiniPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  offlineMiniText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  primaryCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 13,
    borderRadius: radius.md,
  },
  primaryCtaText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: '800',
  },
  recipeTeaser: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  recipeIconBox: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  recipeTeaserTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  modalWrap: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalScroll: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 4,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    fontSize: 15,
    color: colors.text,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  goalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  goalChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  goalChipActive: {
    backgroundColor: colors.surfaceDark,
    borderColor: colors.surfaceDark,
  },
  goalChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  goalChipTextActive: {
    color: colors.surface,
  },
});
