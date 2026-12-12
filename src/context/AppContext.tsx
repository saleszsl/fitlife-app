import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { EXERCISE_MAP } from '../data/exercises';
import {
  ActiveWorkoutSession,
  BodyMeasurement,
  CompletedWorkoutSession,
  ExperienceLevel,
  GoalType,
  HydrationLog,
  MealEntry,
  MealType,
  ProgressPhoto,
  Recipe,
  RestTimerState,
  UserProfile,
  WorkoutDayPlan,
  WorkoutLocation,
  WorkoutSetLog,
} from '../types';
import {
  calculateStreakDays,
  generateWorkoutPlan,
  getCurrentWeekDates,
  getExerciseProgression,
  getTodayISO,
  shiftDateISO,
} from '../utils/workoutGenerator';

const STORAGE_KEY = '@fitlife_state_v1';

interface PersistedState {
  profile: UserProfile;
  workoutPlan: WorkoutDayPlan[];
  workoutHistory: CompletedWorkoutSession[];
  activeWorkout: ActiveWorkoutSession | null;
  meals: MealEntry[];
  hydration: HydrationLog;
  measurements: BodyMeasurement[];
  progressPhotos: ProgressPhoto[];
  favoriteRecipeIds: string[];
}

function buildInitialState(): PersistedState {
  const today = getTodayISO();
  const profile: UserProfile = {
    name: 'Atleta',
    goal: 'hypertrophy',
    level: 'intermediate',
    location: 'gym',
    daysPerWeek: 4,
    dailyCalorieGoal: 2350,
    dailyProteinGoal: 165,
    dailyCarbsGoal: 255,
    dailyFatGoal: 70,
    dailyWaterGoalMl: 2500,
    trainingDayExtraKcal: 250,
    trainingDayExtraWaterMl: 500,
  };

  const workoutPlan = generateWorkoutPlan(
    profile.goal,
    profile.level,
    profile.location,
    profile.daysPerWeek
  );

  // Realistic recent history so progression suggestions, PRs, streak & charts are immediately useful
  const workoutHistory: CompletedWorkoutSession[] = [
    {
      id: 'seed-w-1',
      date: shiftDateISO(today, -1),
      dayId: 'day-b',
      dayCode: 'Treino B',
      dayTitle: 'Inferiores A (Quadríceps)',
      durationMinutes: 52,
      totalVolumeKg: 6420,
      totalSetsCompleted: 18,
      exerciseLogs: [
        {
          exerciseId: 'agachamento-livre',
          exerciseName: 'Agachamento Livre',
          bestWeightKg: 60,
          bestReps: 12,
          allSetsHitMaxReps: true,
          sets: [
            { setNumber: 1, weightKg: 60, reps: 12, completed: true },
            { setNumber: 2, weightKg: 60, reps: 12, completed: true },
            { setNumber: 3, weightKg: 60, reps: 12, completed: true },
            { setNumber: 4, weightKg: 60, reps: 12, completed: true },
          ],
        },
        {
          exerciseId: 'leg-press-45',
          exerciseName: 'Leg Press 45°',
          bestWeightKg: 140,
          bestReps: 10,
          allSetsHitMaxReps: false,
          sets: [
            { setNumber: 1, weightKg: 140, reps: 10, completed: true },
            { setNumber: 2, weightKg: 140, reps: 10, completed: true },
            { setNumber: 3, weightKg: 140, reps: 9, completed: true },
          ],
        },
      ],
    },
    {
      id: 'seed-w-2',
      date: shiftDateISO(today, -3),
      dayId: 'day-a',
      dayCode: 'Treino A',
      dayTitle: 'Superiores A (Força)',
      durationMinutes: 48,
      totalVolumeKg: 4860,
      totalSetsCompleted: 18,
      exerciseLogs: [
        {
          exerciseId: 'supino-reto-barra',
          exerciseName: 'Supino Reto com Barra',
          bestWeightKg: 50,
          bestReps: 12,
          allSetsHitMaxReps: true,
          sets: [
            { setNumber: 1, weightKg: 50, reps: 12, completed: true },
            { setNumber: 2, weightKg: 50, reps: 12, completed: true },
            { setNumber: 3, weightKg: 50, reps: 12, completed: true },
            { setNumber: 4, weightKg: 50, reps: 12, completed: true },
          ],
        },
        {
          exerciseId: 'puxada-frontal',
          exerciseName: 'Puxada Frontal na Polia',
          bestWeightKg: 45,
          bestReps: 10,
          allSetsHitMaxReps: false,
          sets: [
            { setNumber: 1, weightKg: 45, reps: 10, completed: true },
            { setNumber: 2, weightKg: 45, reps: 10, completed: true },
            { setNumber: 3, weightKg: 45, reps: 9, completed: true },
          ],
        },
      ],
    },
  ];

  const meals: MealEntry[] = [
    {
      id: 'seed-m-1',
      date: today,
      mealType: 'breakfast',
      name: 'Ovo de Galinha Cozido / Mexido',
      portionLabel: '1 unidade (50g)',
      quantity: 3,
      calories: 222,
      protein: 18.9,
      carbs: 1.8,
      fat: 15,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'seed-m-2',
      date: today,
      mealType: 'breakfast',
      name: 'Pão de Forma Integral',
      portionLabel: '2 fatias (50g)',
      quantity: 1,
      calories: 126,
      protein: 5.5,
      carbs: 22,
      fat: 1.8,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'seed-m-3',
      date: today,
      mealType: 'breakfast',
      name: 'Banana Prata',
      portionLabel: '1 unidade média (70g)',
      quantity: 1,
      calories: 69,
      protein: 0.9,
      carbs: 18.2,
      fat: 0.1,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'seed-m-4',
      date: shiftDateISO(today, -1),
      mealType: 'lunch',
      name: 'Bowl Brasileiro de Patinho Moído',
      portionLabel: '1 porção',
      quantity: 1,
      calories: 540,
      protein: 47,
      carbs: 55,
      fat: 14,
      createdAt: new Date().toISOString(),
    },
  ];

  const hydration: HydrationLog = {
    [today]: 900,
    [shiftDateISO(today, -1)]: 2800,
    [shiftDateISO(today, -2)]: 2500,
  };

  const measurements: BodyMeasurement[] = [
    { id: 'bm-1', date: shiftDateISO(today, -21), weightKg: 78.4, waistCm: 84, armCm: 35.5, thighCm: 56.0 },
    { id: 'bm-2', date: shiftDateISO(today, -14), weightKg: 77.9, waistCm: 83.2, armCm: 35.8, thighCm: 56.2 },
    { id: 'bm-3', date: shiftDateISO(today, -7), weightKg: 77.4, waistCm: 82.5, armCm: 36.0, thighCm: 56.5 },
    { id: 'bm-4', date: today, weightKg: 76.9, waistCm: 81.8, armCm: 36.2, thighCm: 56.8, note: 'Energia excelente nos treinos' },
  ];

  return {
    profile,
    workoutPlan,
    workoutHistory,
    activeWorkout: null,
    meals,
    hydration,
    measurements,
    progressPhotos: [],
    favoriteRecipeIds: ['crepioca-frango', 'frango-pure-batata-doce'],
  };
}

interface AppContextValue {
  isLoaded: boolean;
  profile: UserProfile;
  workoutPlan: WorkoutDayPlan[];
  workoutHistory: CompletedWorkoutSession[];
  activeWorkout: ActiveWorkoutSession | null;
  meals: MealEntry[];
  hydration: HydrationLog;
  measurements: BodyMeasurement[];
  progressPhotos: ProgressPhoto[];
  favoriteRecipeIds: string[];
  restTimer: RestTimerState;
  streakDays: number;
  weeklyWorkoutsCount: number;
  trainedToday: boolean;
  effectiveCalorieGoalToday: number;
  effectiveWaterGoalToday: number;

  // Profile & Plan
  updateProfile: (partial: Partial<UserProfile>) => void;
  regenerateWorkoutPlan: (
    goal: GoalType,
    level: ExperienceLevel,
    location: WorkoutLocation,
    daysPerWeek: 3 | 4 | 5
  ) => void;
  swapExerciseInDay: (dayId: string, oldExerciseId: string, newExerciseId: string) => void;

  // Active Workout & Timer
  startWorkout: (dayId: string) => void;
  cancelActiveWorkout: () => void;
  updateSetLog: (
    exerciseId: string,
    setIndex: number,
    patch: Partial<WorkoutSetLog>,
    restSecondsIfCompleted?: number
  ) => void;
  addSetToExercise: (exerciseId: string) => void;
  finishActiveWorkout: () => CompletedWorkoutSession | null;
  startRestTimer: (seconds: number, exerciseName: string) => void;
  adjustRestTimer: (deltaSeconds: number) => void;
  stopRestTimer: () => void;

  // Nutrition & Recipes
  addMealEntry: (entry: Omit<MealEntry, 'id' | 'createdAt'>) => void;
  addRecipeToDiary: (recipe: Recipe, date?: string, mealTypeOverride?: MealType) => void;
  removeMealEntry: (id: string) => void;
  toggleFavoriteRecipe: (recipeId: string) => void;

  // Hydration
  addWater: (deltaMl: number, date?: string) => void;

  // Progress
  addMeasurement: (m: Omit<BodyMeasurement, 'id'>) => void;
  deleteMeasurement: (id: string) => void;
  addProgressPhoto: (photo: Omit<ProgressPhoto, 'id'>) => void;
  deleteProgressPhoto: (id: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => buildInitialState());
  const [isLoaded, setIsLoaded] = useState(false);

  const [restTimer, setRestTimer] = useState<RestTimerState>({
    isRunning: false,
    remainingSeconds: 0,
    totalSeconds: 0,
    exerciseName: '',
  });

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load persisted data from AsyncStorage
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw && mounted) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          setState((prev) => ({
            ...prev,
            ...parsed,
            profile: { ...prev.profile, ...(parsed.profile ?? {}) },
          }));
        }
      } catch {
        // Fallback to initial seeded state cleanly
      } finally {
        if (mounted) setIsLoaded(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Persist state whenever it changes after load
  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, isLoaded]);

  // Rest timer countdown effect
  useEffect(() => {
    if (!restTimer.isRunning) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    timerRef.current = setInterval(() => {
      setRestTimer((prev) => {
        if (!prev.isRunning) return prev;
        if (prev.remainingSeconds <= 1) {
          if (Platform.OS !== 'web') {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          }
          return { ...prev, isRunning: false, remainingSeconds: 0 };
        }
        return { ...prev, remainingSeconds: prev.remainingSeconds - 1 };
      });
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [restTimer.isRunning]);

  const triggerLightHaptic = useCallback(() => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  }, []);

  const updateProfile = useCallback((partial: Partial<UserProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...partial },
    }));
  }, []);

  const regenerateWorkoutPlan = useCallback(
    (
      goal: GoalType,
      level: ExperienceLevel,
      location: WorkoutLocation,
      daysPerWeek: 3 | 4 | 5
    ) => {
      const nextPlan = generateWorkoutPlan(goal, level, location, daysPerWeek);
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, goal, level, location, daysPerWeek },
        workoutPlan: nextPlan,
        activeWorkout: null,
      }));
      triggerLightHaptic();
    },
    [triggerLightHaptic]
  );

  const swapExerciseInDay = useCallback(
    (dayId: string, oldExerciseId: string, newExerciseId: string) => {
      setState((prev) => {
        const nextPlan = prev.workoutPlan.map((day) => {
          if (day.id !== dayId) return day;
          return {
            ...day,
            exercises: day.exercises.map((item) =>
              item.exerciseId === oldExerciseId
                ? {
                    ...item,
                    exerciseId: newExerciseId,
                    restSeconds: EXERCISE_MAP[newExerciseId]?.defaultRestSeconds ?? item.restSeconds,
                  }
                : item
            ),
          };
        });

        let nextActive = prev.activeWorkout;
        if (nextActive && nextActive.dayId === dayId && nextActive.exercises[oldExerciseId]) {
          const updatedExercises = { ...nextActive.exercises };
          updatedExercises[newExerciseId] = updatedExercises[oldExerciseId];
          delete updatedExercises[oldExerciseId];
          nextActive = { ...nextActive, exercises: updatedExercises };
        }

        return { ...prev, workoutPlan: nextPlan, activeWorkout: nextActive };
      });
      triggerLightHaptic();
    },
    [triggerLightHaptic]
  );

  const startRestTimer = useCallback((seconds: number, exerciseName: string) => {
    setRestTimer({
      isRunning: true,
      remainingSeconds: seconds,
      totalSeconds: seconds,
      exerciseName,
    });
  }, []);

  const adjustRestTimer = useCallback((deltaSeconds: number) => {
    setRestTimer((prev) => {
      const nextRemaining = Math.max(5, prev.remainingSeconds + deltaSeconds);
      return {
        ...prev,
        remainingSeconds: nextRemaining,
        totalSeconds: Math.max(prev.totalSeconds, nextRemaining),
      };
    });
  }, []);

  const stopRestTimer = useCallback(() => {
    setRestTimer({
      isRunning: false,
      remainingSeconds: 0,
      totalSeconds: 0,
      exerciseName: '',
    });
  }, []);

  const startWorkout = useCallback(
    (dayId: string) => {
      setState((prev) => {
        const day = prev.workoutPlan.find((d) => d.id === dayId);
        if (!day) return prev;

        const exercisesMap: Record<string, WorkoutSetLog[]> = {};
        day.exercises.forEach((planItem) => {
          const prog = getExerciseProgression(planItem.exerciseId, prev.workoutHistory);
          const defaultWeight = prog.suggestedNextWeightKg ?? (planItem.exerciseId === 'prancha-abdominal' ? 0 : 20);
          const defaultReps = planItem.targetMinReps;

          exercisesMap[planItem.exerciseId] = Array.from({ length: planItem.sets }, (_, idx) => ({
            setNumber: idx + 1,
            weightKg: defaultWeight,
            reps: defaultReps,
            completed: false,
          }));
        });

        return {
          ...prev,
          activeWorkout: {
            dayId,
            startedAt: new Date().toISOString(),
            exercises: exercisesMap,
          },
        };
      });
      triggerLightHaptic();
    },
    [triggerLightHaptic]
  );

  const cancelActiveWorkout = useCallback(() => {
    setState((prev) => ({ ...prev, activeWorkout: null }));
    stopRestTimer();
  }, [stopRestTimer]);

  const updateSetLog = useCallback(
    (
      exerciseId: string,
      setIndex: number,
      patch: Partial<WorkoutSetLog>,
      restSecondsIfCompleted?: number
    ) => {
      setState((prev) => {
        if (!prev.activeWorkout) return prev;
        const currentSets = prev.activeWorkout.exercises[exerciseId];
        if (!currentSets || !currentSets[setIndex]) return prev;

        const nextSets = currentSets.map((s, idx) =>
          idx === setIndex ? { ...s, ...patch } : s
        );

        return {
          ...prev,
          activeWorkout: {
            ...prev.activeWorkout,
            exercises: {
              ...prev.activeWorkout.exercises,
              [exerciseId]: nextSets,
            },
          },
        };
      });

      if (patch.completed === true && restSecondsIfCompleted) {
        triggerLightHaptic();
        const exName = EXERCISE_MAP[exerciseId]?.name ?? 'Descanso';
        startRestTimer(restSecondsIfCompleted, exName);
      }
    },
    [startRestTimer, triggerLightHaptic]
  );

  const addSetToExercise = useCallback((exerciseId: string) => {
    setState((prev) => {
      if (!prev.activeWorkout) return prev;
      const currentSets = prev.activeWorkout.exercises[exerciseId] ?? [];
      const last = currentSets[currentSets.length - 1];
      const newSet: WorkoutSetLog = {
        setNumber: currentSets.length + 1,
        weightKg: last?.weightKg ?? 20,
        reps: last?.reps ?? 10,
        completed: false,
      };
      return {
        ...prev,
        activeWorkout: {
          ...prev.activeWorkout,
          exercises: {
            ...prev.activeWorkout.exercises,
            [exerciseId]: [...currentSets, newSet],
          },
        },
      };
    });
  }, []);

  const finishActiveWorkout = useCallback((): CompletedWorkoutSession | null => {
    let created: CompletedWorkoutSession | null = null;
    setState((prev) => {
      if (!prev.activeWorkout) return prev;
      const day = prev.workoutPlan.find((d) => d.id === prev.activeWorkout?.dayId);
      if (!day) return prev;

      const started = new Date(prev.activeWorkout.startedAt).getTime();
      const elapsedMinutes = Math.max(12, Math.round((Date.now() - started) / 60000));

      let totalVolumeKg = 0;
      let totalSetsCompleted = 0;
      const exerciseLogs: CompletedWorkoutSession['exerciseLogs'] = [];

      day.exercises.forEach((planItem) => {
        const sets = prev.activeWorkout?.exercises[planItem.exerciseId] ?? [];
        const doneSets = sets.filter((s) => s.completed);
        if (doneSets.length === 0) return;

        let bestWeightKg = 0;
        let bestReps = 0;
        let allHitMax = doneSets.length >= planItem.sets;

        doneSets.forEach((s) => {
          totalSetsCompleted += 1;
          totalVolumeKg += Math.max(0, s.weightKg) * Math.max(0, s.reps);
          if (s.weightKg > bestWeightKg || (s.weightKg === bestWeightKg && s.reps > bestReps)) {
            bestWeightKg = s.weightKg;
            bestReps = s.reps;
          }
          if (s.reps < planItem.targetMaxReps) {
            allHitMax = false;
          }
        });

        exerciseLogs.push({
          exerciseId: planItem.exerciseId,
          exerciseName: EXERCISE_MAP[planItem.exerciseId]?.name ?? planItem.exerciseId,
          bestWeightKg,
          bestReps,
          allSetsHitMaxReps: allHitMax,
          sets: doneSets,
        });
      });

      created = {
        id: `workout-${Date.now()}`,
        date: getTodayISO(),
        dayId: day.id,
        dayCode: day.code,
        dayTitle: day.title,
        durationMinutes: elapsedMinutes,
        totalVolumeKg: Math.round(totalVolumeKg),
        totalSetsCompleted,
        exerciseLogs,
      };

      return {
        ...prev,
        activeWorkout: null,
        workoutHistory: [created, ...prev.workoutHistory],
      };
    });

    stopRestTimer();
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    return created;
  }, [stopRestTimer]);

  const addMealEntry = useCallback(
    (entry: Omit<MealEntry, 'id' | 'createdAt'>) => {
      const created: MealEntry = {
        ...entry,
        id: `meal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, meals: [created, ...prev.meals] }));
      triggerLightHaptic();
    },
    [triggerLightHaptic]
  );

  const addRecipeToDiary = useCallback(
    (recipe: Recipe, date?: string, mealTypeOverride?: MealType) => {
      addMealEntry({
        date: date ?? getTodayISO(),
        mealType: mealTypeOverride ?? recipe.mealType,
        name: recipe.title,
        portionLabel: '1 porção (receita)',
        quantity: 1,
        calories: recipe.calories,
        protein: recipe.protein,
        carbs: recipe.carbs,
        fat: recipe.fat,
      });
    },
    [addMealEntry]
  );

  const removeMealEntry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      meals: prev.meals.filter((m) => m.id !== id),
    }));
  }, []);

  const toggleFavoriteRecipe = useCallback(
    (recipeId: string) => {
      setState((prev) => {
        const exists = prev.favoriteRecipeIds.includes(recipeId);
        return {
          ...prev,
          favoriteRecipeIds: exists
            ? prev.favoriteRecipeIds.filter((id) => id !== recipeId)
            : [...prev.favoriteRecipeIds, recipeId],
        };
      });
      triggerLightHaptic();
    },
    [triggerLightHaptic]
  );

  const addWater = useCallback(
    (deltaMl: number, date?: string) => {
      const targetDate = date ?? getTodayISO();
      setState((prev) => {
        const current = prev.hydration[targetDate] ?? 0;
        return {
          ...prev,
          hydration: {
            ...prev.hydration,
            [targetDate]: Math.max(0, current + deltaMl),
          },
        };
      });
      triggerLightHaptic();
    },
    [triggerLightHaptic]
  );

  const addMeasurement = useCallback(
    (m: Omit<BodyMeasurement, 'id'>) => {
      const created: BodyMeasurement = { ...m, id: `bm-${Date.now()}` };
      setState((prev) => {
        const updated = [...prev.measurements, created].sort((a, b) =>
          a.date.localeCompare(b.date)
        );
        return { ...prev, measurements: updated };
      });
      triggerLightHaptic();
    },
    [triggerLightHaptic]
  );

  const deleteMeasurement = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      measurements: prev.measurements.filter((m) => m.id !== id),
    }));
  }, []);

  const addProgressPhoto = useCallback(
    (photo: Omit<ProgressPhoto, 'id'>) => {
      const created: ProgressPhoto = { ...photo, id: `photo-${Date.now()}` };
      setState((prev) => ({
        ...prev,
        progressPhotos: [created, ...prev.progressPhotos],
      }));
      triggerLightHaptic();
    },
    [triggerLightHaptic]
  );

  const deleteProgressPhoto = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      progressPhotos: prev.progressPhotos.filter((p) => p.id !== id),
    }));
  }, []);

  // Derived metrics
  const today = getTodayISO();

  const trainedToday = useMemo(
    () => state.workoutHistory.some((w) => w.date === today) || state.activeWorkout !== null,
    [state.workoutHistory, state.activeWorkout, today]
  );

  const effectiveCalorieGoalToday = useMemo(
    () => state.profile.dailyCalorieGoal + (trainedToday ? state.profile.trainingDayExtraKcal : 0),
    [state.profile.dailyCalorieGoal, state.profile.trainingDayExtraKcal, trainedToday]
  );

  const effectiveWaterGoalToday = useMemo(
    () => state.profile.dailyWaterGoalMl + (trainedToday ? state.profile.trainingDayExtraWaterMl : 0),
    [state.profile.dailyWaterGoalMl, state.profile.trainingDayExtraWaterMl, trainedToday]
  );

  const weeklyWorkoutsCount = useMemo(() => {
    const weekIsos = new Set(getCurrentWeekDates().map((d) => d.iso));
    const uniqueTrainedDays = new Set<string>();
    state.workoutHistory.forEach((w) => {
      if (weekIsos.has(w.date)) uniqueTrainedDays.add(w.date);
    });
    return uniqueTrainedDays.size;
  }, [state.workoutHistory]);

  const streakDays = useMemo(() => {
    const mealDates = new Set(state.meals.map((m) => m.date));
    const hydrationDates = new Set(
      Object.entries(state.hydration)
        .filter(([, ml]) => ml >= 500)
        .map(([d]) => d)
    );
    return calculateStreakDays(state.workoutHistory, mealDates, hydrationDates);
  }, [state.workoutHistory, state.meals, state.hydration]);

  const value: AppContextValue = {
    isLoaded,
    profile: state.profile,
    workoutPlan: state.workoutPlan,
    workoutHistory: state.workoutHistory,
    activeWorkout: state.activeWorkout,
    meals: state.meals,
    hydration: state.hydration,
    measurements: state.measurements,
    progressPhotos: state.progressPhotos,
    favoriteRecipeIds: state.favoriteRecipeIds,
    restTimer,
    streakDays,
    weeklyWorkoutsCount,
    trainedToday,
    effectiveCalorieGoalToday,
    effectiveWaterGoalToday,
    updateProfile,
    regenerateWorkoutPlan,
    swapExerciseInDay,
    startWorkout,
    cancelActiveWorkout,
    updateSetLog,
    addSetToExercise,
    finishActiveWorkout,
    startRestTimer,
    adjustRestTimer,
    stopRestTimer,
    addMealEntry,
    addRecipeToDiary,
    removeMealEntry,
    toggleFavoriteRecipe,
    addWater,
    addMeasurement,
    deleteMeasurement,
    addProgressPhoto,
    deleteProgressPhoto,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
