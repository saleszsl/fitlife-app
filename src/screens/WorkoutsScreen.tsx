import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ExerciseVideoModal } from '../components/ExerciseVideoModal';
import { useApp } from '../context/AppContext';
import { EXERCISE_MAP } from '../data/exercises';
import { colors, radius, shadow, spacing } from '../theme';
import {
  Exercise,
  ExperienceLevel,
  GoalType,
  WorkoutLocation,
} from '../types';
import {
  getAlternativeExercises,
  getExerciseProgression,
  getGoalLabel,
  getLevelLabel,
  getTodayISO,
} from '../utils/workoutGenerator';

export function WorkoutsScreen() {
  const {
    profile,
    workoutPlan,
    workoutHistory,
    activeWorkout,
    regenerateWorkoutPlan,
    swapExerciseInDay,
    startWorkout,
    cancelActiveWorkout,
    updateSetLog,
    addSetToExercise,
    finishActiveWorkout,
    startRestTimer,
  } = useApp();

  const [selectedDayId, setSelectedDayId] = useState<string>(
    activeWorkout?.dayId ?? workoutPlan[0]?.id ?? 'day-a'
  );
  const [videoExercise, setVideoExercise] = useState<Exercise | null>(null);
  const [swapTarget, setSwapTarget] = useState<{ dayId: string; exerciseId: string } | null>(null);
  const [showGenerator, setShowGenerator] = useState(false);
  const [completionBanner, setCompletionBanner] = useState<{
    title: string;
    volumeKg: number;
    sets: number;
  } | null>(null);

  // Generator form state
  const [genGoal, setGenGoal] = useState<GoalType>(profile.goal);
  const [genLevel, setGenLevel] = useState<ExperienceLevel>(profile.level);
  const [genLocation, setGenLocation] = useState<WorkoutLocation>(profile.location);
  const [genDays, setGenDays] = useState<3 | 4 | 5>(profile.daysPerWeek);

  const selectedDay = useMemo(() => {
    const activeDay = activeWorkout
      ? workoutPlan.find((d) => d.id === activeWorkout.dayId)
      : null;
    if (activeDay && activeDay.id === selectedDayId) return activeDay;
    return workoutPlan.find((d) => d.id === selectedDayId) ?? workoutPlan[0];
  }, [workoutPlan, selectedDayId, activeWorkout]);

  const isViewingActive = activeWorkout !== null && selectedDay && activeWorkout.dayId === selectedDay.id;
  const today = getTodayISO();

  const activeProgress = useMemo(() => {
    if (!isViewingActive || !activeWorkout) return { done: 0, total: 0 };
    let done = 0;
    let total = 0;
    Object.values(activeWorkout.exercises).forEach((sets) => {
      sets.forEach((s) => {
        total += 1;
        if (s.completed) done += 1;
      });
    });
    return { done, total };
  }, [isViewingActive, activeWorkout]);

  const handleFinish = () => {
    if (activeProgress.done === 0) {
      if (Platform.OS === 'web') {
        setCompletionBanner({
          title: 'Marque pelo menos 1 série concluída antes de finalizar.',
          volumeKg: 0,
          sets: 0,
        });
      } else {
        Alert.alert('Nenhuma série concluída', 'Marque pelo menos 1 série concluída para salvar o treino.');
      }
      return;
    }
    const result = finishActiveWorkout();
    if (result) {
      setCompletionBanner({
        title: `${result.dayCode} concluído!`,
        volumeKg: result.totalVolumeKg,
        sets: result.totalSetsCompleted,
      });
    }
  };

  const handleGenerate = () => {
    regenerateWorkoutPlan(genGoal, genLevel, genLocation, genDays);
    setSelectedDayId('day-a');
    setShowGenerator(false);
  };

  const swapOptions = useMemo(() => {
    if (!swapTarget) return [];
    return getAlternativeExercises(swapTarget.exerciseId, profile.location);
  }, [swapTarget, profile.location]);

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Top Header */}
        <View style={styles.topRow}>
          <View>
            <View style={styles.offlineRow}>
              <View style={styles.offlinePill}>
                <Ionicons name="cloud-offline-outline" size={12} color={colors.primaryDark} />
                <Text style={styles.offlinePillText}>Modo Offline Ativo</Text>
              </View>
              <Text style={styles.metaLabel}>
                {profile.location === 'gym' ? 'Academia' : 'Em Casa'} • {profile.daysPerWeek}x/sem
              </Text>
            </View>
            <Text style={styles.pageTitle}>Meus Treinos</Text>
          </View>
          <TouchableOpacity
            style={styles.generateBtn}
            onPress={() => {
              setGenGoal(profile.goal);
              setGenLevel(profile.level);
              setGenLocation(profile.location);
              setGenDays(profile.daysPerWeek);
              setShowGenerator(true);
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="sparkles" size={16} color={colors.surface} />
            <Text style={styles.generateBtnText}>Gerar</Text>
          </TouchableOpacity>
        </View>

        {/* Completion Feedback Banner */}
        {completionBanner ? (
          <View style={styles.bannerSuccess}>
            <View style={{ flex: 1 }}>
              <Text style={styles.bannerTitle}>{completionBanner.title}</Text>
              {completionBanner.sets > 0 ? (
                <Text style={styles.bannerSub}>
                  {completionBanner.sets} séries concluídas • Volume total: {completionBanner.volumeKg.toLocaleString('pt-BR')} kg
                </Text>
              ) : null}
            </View>
            <TouchableOpacity onPress={() => setCompletionBanner(null)}>
              <Ionicons name="close" size={18} color="#065F46" />
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Day Selector Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dayTabsRow}
        >
          {workoutPlan.map((day) => {
            const active = selectedDay?.id === day.id;
            const isRunning = activeWorkout?.dayId === day.id;
            const doneToday = workoutHistory.some((h) => h.dayId === day.id && h.date === today);
            return (
              <TouchableOpacity
                key={day.id}
                style={[styles.dayTab, active && styles.dayTabActive]}
                onPress={() => setSelectedDayId(day.id)}
                activeOpacity={0.8}
              >
                <View style={styles.dayTabTop}>
                  <Text style={[styles.dayTabCode, active && styles.dayTabTextActive]}>
                    {day.code}
                  </Text>
                  {isRunning ? (
                    <View style={styles.liveDot} />
                  ) : doneToday ? (
                    <Ionicons name="checkmark-circle" size={14} color={colors.primary} />
                  ) : null}
                </View>
                <Text
                  style={[styles.dayTabTitle, active && styles.dayTabSubActive]}
                  numberOfLines={1}
                >
                  {day.title}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Selected Day Action Hero */}
        {selectedDay ? (
          <View style={styles.dayHeroCard}>
            <View style={styles.dayHeroTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.dayHeroTitle}>
                  {selectedDay.code}: {selectedDay.title}
                </Text>
                <Text style={styles.dayHeroFocus}>
                  {selectedDay.focus} • ~{selectedDay.estimatedMinutes} min
                </Text>
              </View>
              {isViewingActive ? (
                <View style={styles.progressBadge}>
                  <Text style={styles.progressBadgeText}>
                    {activeProgress.done}/{activeProgress.total} séries
                  </Text>
                </View>
              ) : null}
            </View>

            {isViewingActive ? (
              <View style={styles.activeBtnsRow}>
                <TouchableOpacity
                  style={styles.finishBtn}
                  onPress={handleFinish}
                  activeOpacity={0.85}
                >
                  <Ionicons name="checkmark-done" size={18} color={colors.surface} />
                  <Text style={styles.finishBtnText}>Finalizar Treino</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={cancelActiveWorkout}
                  activeOpacity={0.75}
                >
                  <Text style={styles.cancelBtnText}>Cancelar</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.startBtn}
                onPress={() => startWorkout(selectedDay.id)}
                activeOpacity={0.85}
              >
                <Ionicons name="play" size={17} color={colors.surface} />
                <Text style={styles.startBtnText}>
                  {activeWorkout ? 'Trocar para Este Treino' : 'Iniciar Treino & Registrar Cargas'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : null}

        {/* Exercise List */}
        {selectedDay?.exercises.map((planItem, exIdx) => {
          const exercise = EXERCISE_MAP[planItem.exerciseId];
          if (!exercise) return null;

          const progression = getExerciseProgression(exercise.id, workoutHistory);
          const activeSets = isViewingActive
            ? activeWorkout?.exercises[exercise.id] ?? []
            : [];

          return (
            <View key={`${planItem.exerciseId}-${exIdx}`} style={styles.exerciseCard}>
              {/* Header */}
              <View style={styles.exHeader}>
                <View style={styles.exIndexBadge}>
                  <Text style={styles.exIndexText}>{exIdx + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.exName}>{exercise.name}</Text>
                  <Text style={styles.exMeta}>
                    {exercise.muscleGroup} • {planItem.sets} séries × {planItem.repRange} reps • Descanso {planItem.restSeconds}s
                  </Text>
                </View>
              </View>

              {/* Progression & Personal Record Strip */}
              <View style={styles.progRow}>
                {progression.lastWeightKg !== null ? (
                  <View style={styles.progChip}>
                    <Ionicons name="trending-up" size={13} color={colors.textSecondary} />
                    <Text style={styles.progChipText}>
                      Última: {progression.lastWeightKg}kg × {progression.lastReps}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.progChip}>
                    <Ionicons name="sparkles-outline" size={13} color={colors.textSecondary} />
                    <Text style={styles.progChipText}>Primeira sessão registrada</Text>
                  </View>
                )}

                {progression.personalRecordKg !== null && progression.personalRecordKg > 0 ? (
                  <View style={styles.prChip}>
                    <Ionicons name="trophy" size={12} color="#B45309" />
                    <Text style={styles.prChipText}>PR: {progression.personalRecordKg}kg</Text>
                  </View>
                ) : null}

                {progression.readyToProgress && progression.suggestedNextWeightKg ? (
                  <View style={styles.upgradeChip}>
                    <Ionicons name="arrow-up-circle" size={13} color={colors.primaryDark} />
                    <Text style={styles.upgradeChipText}>
                      Subir p/ {progression.suggestedNextWeightKg}kg!
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* Video, Rest & Swap Actions */}
              <View style={styles.exActionRow}>
                <TouchableOpacity
                  style={styles.videoBtn}
                  onPress={() => setVideoExercise(exercise)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="play-circle" size={17} color={colors.accent} />
                  <Text style={styles.videoBtnText}>Vídeo & Execução</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.smallGhostBtn}
                  onPress={() => startRestTimer(planItem.restSeconds, exercise.name)}
                  activeOpacity={0.75}
                >
                  <Ionicons name="timer-outline" size={15} color={colors.textSecondary} />
                  <Text style={styles.smallGhostText}>{planItem.restSeconds}s</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.smallGhostBtn}
                  onPress={() => setSwapTarget({ dayId: selectedDay.id, exerciseId: exercise.id })}
                  activeOpacity={0.75}
                >
                  <Ionicons name="swap-horizontal" size={15} color={colors.textSecondary} />
                  <Text style={styles.smallGhostText}>Trocar</Text>
                </TouchableOpacity>
              </View>

              {/* Interactive Set & Load Logger when workout is active */}
              {isViewingActive && activeSets.length > 0 ? (
                <View style={styles.setsTable}>
                  <View style={styles.setsHeaderRow}>
                    <Text style={[styles.setsColHead, { width: 46 }]}>Série</Text>
                    <Text style={[styles.setsColHead, { flex: 1 }]}>Carga (kg)</Text>
                    <Text style={[styles.setsColHead, { flex: 1 }]}>
                      {exercise.id === 'prancha-abdominal' ? 'Segundos' : 'Reps'}
                    </Text>
                    <Text style={[styles.setsColHead, { width: 44, textAlign: 'center' }]}>OK</Text>
                  </View>

                  {activeSets.map((setItem, sIdx) => (
                    <View
                      key={setItem.setNumber}
                      style={[styles.setRow, setItem.completed && styles.setRowDone]}
                    >
                      <Text style={styles.setNumText}>{setItem.setNumber}</Text>

                      <TextInput
                        style={styles.setInput}
                        value={String(setItem.weightKg)}
                        keyboardType="numeric"
                        onChangeText={(txt) => {
                          const num = Number(txt.replace(',', '.'));
                          updateSetLog(exercise.id, sIdx, {
                            weightKg: Number.isNaN(num) ? 0 : num,
                          });
                        }}
                      />

                      <TextInput
                        style={styles.setInput}
                        value={String(setItem.reps)}
                        keyboardType="numeric"
                        onChangeText={(txt) => {
                          const num = parseInt(txt, 10);
                          updateSetLog(exercise.id, sIdx, {
                            reps: Number.isNaN(num) ? 0 : num,
                          });
                        }}
                      />

                      <TouchableOpacity
                        style={[styles.checkBox, setItem.completed && styles.checkBoxDone]}
                        onPress={() =>
                          updateSetLog(
                            exercise.id,
                            sIdx,
                            { completed: !setItem.completed },
                            !setItem.completed ? planItem.restSeconds : undefined
                          )
                        }
                        activeOpacity={0.75}
                      >
                        <Ionicons
                          name="checkmark"
                          size={18}
                          color={setItem.completed ? colors.surface : colors.textMuted}
                        />
                      </TouchableOpacity>
                    </View>
                  ))}

                  <TouchableOpacity
                    style={styles.addSetBtn}
                    onPress={() => addSetToExercise(exercise.id)}
                  >
                    <Ionicons name="add-circle-outline" size={15} color={colors.primaryDark} />
                    <Text style={styles.addSetText}>Adicionar série extra</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>
          );
        })}
      </ScrollView>

      {/* Exercise Video & Offline Animation Modal */}
      <ExerciseVideoModal
        exercise={videoExercise}
        visible={videoExercise !== null}
        onClose={() => setVideoExercise(null)}
      />

      {/* Smart Workout Generator Modal */}
      <Modal
        visible={showGenerator}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowGenerator(false)}
      >
        <View style={styles.modalWrap}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Gerador Inteligente de Treino</Text>
            <TouchableOpacity onPress={() => setShowGenerator(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.modalScroll}>
            <Text style={styles.genSectionTitle}>1. Qual é o seu objetivo?</Text>
            <View style={styles.chipsWrap}>
              {(['hypertrophy', 'fat_loss', 'endurance', 'maintenance'] as GoalType[]).map((g) => (
                <TouchableOpacity
                  key={g}
                  style={[styles.choiceChip, genGoal === g && styles.choiceChipActive]}
                  onPress={() => setGenGoal(g)}
                >
                  <Text style={[styles.choiceText, genGoal === g && styles.choiceTextActive]}>
                    {getGoalLabel(g)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.genSectionTitle}>2. Seu nível de experiência</Text>
            <View style={styles.chipsWrap}>
              {(['beginner', 'intermediate', 'advanced'] as ExperienceLevel[]).map((lvl) => (
                <TouchableOpacity
                  key={lvl}
                  style={[styles.choiceChip, genLevel === lvl && styles.choiceChipActive]}
                  onPress={() => setGenLevel(lvl)}
                >
                  <Text style={[styles.choiceText, genLevel === lvl && styles.choiceTextActive]}>
                    {getLevelLabel(lvl)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.genSectionTitle}>3. Onde você vai treinar?</Text>
            <View style={styles.rowChoice}>
              <TouchableOpacity
                style={[styles.bigChoice, genLocation === 'gym' && styles.choiceChipActive]}
                onPress={() => setGenLocation('gym')}
              >
                <Ionicons
                  name="barbell"
                  size={22}
                  color={genLocation === 'gym' ? colors.surface : colors.text}
                />
                <Text style={[styles.choiceText, genLocation === 'gym' && styles.choiceTextActive]}>
                  Academia
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.bigChoice, genLocation === 'home' && styles.choiceChipActive]}
                onPress={() => setGenLocation('home')}
              >
                <Ionicons
                  name="home"
                  size={22}
                  color={genLocation === 'home' ? colors.surface : colors.text}
                />
                <Text style={[styles.choiceText, genLocation === 'home' && styles.choiceTextActive]}>
                  Em Casa
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.genSectionTitle}>4. Quantos dias por semana?</Text>
            <View style={styles.rowChoice}>
              {([3, 4, 5] as const).map((d) => (
                <TouchableOpacity
                  key={d}
                  style={[styles.bigChoice, genDays === d && styles.choiceChipActive]}
                  onPress={() => setGenDays(d)}
                >
                  <Text
                    style={[
                      styles.dayNumberBig,
                      genDays === d && styles.choiceTextActive,
                    ]}
                  >
                    {d}x
                  </Text>
                  <Text
                    style={[
                      styles.daySplitHint,
                      genDays === d && { color: colors.textOnDarkMuted },
                    ]}
                  >
                    {d === 3 ? 'Full Body' : d === 4 ? 'Upper/Lower' : 'ABCDE / PPL'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.generateConfirmBtn} onPress={handleGenerate}>
              <Ionicons name="sparkles" size={18} color={colors.surface} />
              <Text style={styles.generateConfirmText}>Gerar Plano Personalizado</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      {/* Swap Exercise Modal */}
      <Modal
        visible={swapTarget !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSwapTarget(null)}
      >
        <View style={styles.modalWrap}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Trocar Exercício</Text>
            <TouchableOpacity onPress={() => setSwapTarget(null)} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalScroll}>
            <Text style={styles.swapHint}>
              Escolha uma alternativa equivalente para o mesmo grupo muscular:
            </Text>
            {swapOptions.length === 0 ? (
              <Text style={styles.cardSub}>
                Não há outras variações cadastradas para este local/músculo.
              </Text>
            ) : (
              swapOptions.map((alt) => (
                <TouchableOpacity
                  key={alt.id}
                  style={styles.swapOptionCard}
                  onPress={() => {
                    if (swapTarget) {
                      swapExerciseInDay(swapTarget.dayId, swapTarget.exerciseId, alt.id);
                    }
                    setSwapTarget(null);
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.exName}>{alt.name}</Text>
                    <Text style={styles.exMeta}>
                      {alt.equipment} • {alt.muscleGroup}
                    </Text>
                  </View>
                  <Ionicons name="swap-horizontal" size={20} color={colors.primaryDark} />
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        </View>
      </Modal>
    </View>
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
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  offlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  offlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  offlinePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  metaLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  pageTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
  },
  generateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surfaceDark,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.full,
  },
  generateBtnText: {
    color: colors.surface,
    fontSize: 13,
    fontWeight: '800',
  },
  bannerSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    padding: spacing.md,
    borderRadius: radius.lg,
    gap: spacing.sm,
  },
  bannerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#065F46',
  },
  bannerSub: {
    fontSize: 12,
    color: '#047857',
    marginTop: 2,
  },
  dayTabsRow: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  dayTab: {
    minWidth: 124,
    maxWidth: 160,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dayTabActive: {
    backgroundColor: colors.surfaceDark,
    borderColor: colors.surfaceDark,
  },
  dayTabTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  dayTabCode: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
  },
  dayTabTextActive: {
    color: colors.surface,
  },
  dayTabTitle: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  dayTabSubActive: {
    color: colors.textOnDarkMuted,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  dayHeroCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  dayHeroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  dayHeroTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  dayHeroFocus: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  progressBadge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  progressBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 13,
    borderRadius: radius.md,
  },
  startBtnText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: '800',
  },
  activeBtnsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  finishBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: radius.md,
  },
  finishBtnText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '800',
  },
  cancelBtn: {
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
  },
  cancelBtnText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  exerciseCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  exHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  exIndexBadge: {
    width: 28,
    height: 28,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceDark,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  exIndexText: {
    color: colors.surface,
    fontSize: 13,
    fontWeight: '800',
  },
  exName: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  exMeta: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  progRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  progChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  progChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  prChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.warningSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  prChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#92400E',
  },
  upgradeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  upgradeChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  exActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: 2,
  },
  videoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.accentSoft,
    paddingVertical: 9,
    borderRadius: radius.md,
  },
  videoBtnText: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '800',
  },
  smallGhostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: radius.md,
  },
  smallGhostText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  setsTable: {
    marginTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    gap: 6,
  },
  setsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: 4,
  },
  setsColHead: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.bg,
    padding: 6,
    borderRadius: radius.md,
    width: '100%',
  },
  setRowDone: {
    backgroundColor: '#ECFDF5',
  },
  setNumText: {
    width: 38,
    flexShrink: 0,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '800',
    color: colors.textSecondary,
  },
  setInput: {
    flex: 1,
    minWidth: 0,
    width: '100%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingVertical: 7,
    paddingHorizontal: 8,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  checkBox: {
    width: 40,
    height: 36,
    flexShrink: 0,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkBoxDone: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  addSetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
  },
  addSetText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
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
  genSectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    marginTop: 4,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  choiceChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  choiceChipActive: {
    backgroundColor: colors.surfaceDark,
    borderColor: colors.surfaceDark,
  },
  choiceText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  choiceTextActive: {
    color: colors.surface,
  },
  rowChoice: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  bigChoice: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 16,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dayNumberBig: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
  },
  daySplitHint: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  generateConfirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 15,
    borderRadius: radius.md,
    marginTop: spacing.md,
  },
  generateConfirmText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '800',
  },
  swapHint: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  swapOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  cardSub: {
    fontSize: 13,
    color: colors.textSecondary,
  },
});
