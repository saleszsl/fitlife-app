import { EXERCISES, EXERCISE_MAP } from '../data/exercises';
import {
  CompletedWorkoutSession,
  ExperienceLevel,
  GoalType,
  WorkoutDayPlan,
  WorkoutExercisePlan,
  WorkoutLocation,
} from '../types';

export function getTodayISO(): string {
  const now = new Date();
  return formatDateISO(now);
}

export function formatDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftDateISO(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return formatDateISO(dt);
}

export function formatShortDatePT(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const today = getTodayISO();
  if (isoDate === today) return 'Hoje';
  if (isoDate === shiftDateISO(today, -1)) return 'Ontem';
  const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  return `${d} ${months[m - 1]}`;
}

export function getCurrentWeekDates(): { iso: string; label: string; isToday: boolean }[] {
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0 = Sun, 1 = Mon
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() + diffToMonday);
  const labels = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  const todayIso = getTodayISO();

  return labels.map((label, idx) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx);
    const iso = formatDateISO(d);
    return {
      iso,
      label,
      isToday: iso === todayIso,
    };
  });
}

function getSetRepConfig(goal: GoalType, level: ExperienceLevel) {
  const baseSets = level === 'beginner' ? 3 : level === 'intermediate' ? 4 : 4;
  switch (goal) {
    case 'hypertrophy':
      return { sets: baseSets, repRange: '8-12', minReps: 8, maxReps: 12, restFactor: 1.0 };
    case 'fat_loss':
      return { sets: baseSets, repRange: '12-15', minReps: 12, maxReps: 15, restFactor: 0.75 };
    case 'endurance':
      return { sets: baseSets, repRange: '15-20', minReps: 15, maxReps: 20, restFactor: 0.65 };
    case 'maintenance':
    default:
      return { sets: 3, repRange: '10-12', minReps: 10, maxReps: 12, restFactor: 0.9 };
  }
}

function makePlanItem(
  exerciseId: string,
  goal: GoalType,
  level: ExperienceLevel,
  overrideReps?: { repRange: string; min: number; max: number; sets?: number }
): WorkoutExercisePlan {
  const ex = EXERCISE_MAP[exerciseId] ?? EXERCISES[0];
  const cfg = getSetRepConfig(goal, level);
  const isPlank = exerciseId === 'prancha-abdominal';
  const isBurpee = exerciseId === 'burpee';

  const sets = overrideReps?.sets ?? (isPlank ? 3 : cfg.sets);
  const repRange = isPlank ? '40-60s' : isBurpee ? '10-15' : overrideReps?.repRange ?? cfg.repRange;
  const targetMinReps = isPlank ? 40 : isBurpee ? 10 : overrideReps?.min ?? cfg.minReps;
  const targetMaxReps = isPlank ? 60 : isBurpee ? 15 : overrideReps?.max ?? cfg.maxReps;
  const restSeconds = Math.max(30, Math.round((ex.defaultRestSeconds * cfg.restFactor) / 5) * 5);

  return {
    exerciseId: ex.id,
    sets,
    repRange,
    targetMinReps,
    targetMaxReps,
    restSeconds,
  };
}

export function generateWorkoutPlan(
  goal: GoalType,
  level: ExperienceLevel,
  location: WorkoutLocation,
  daysPerWeek: 3 | 4 | 5
): WorkoutDayPlan[] {
  const isGym = location === 'gym';
  const addCardioFinisher = goal === 'fat_loss' || goal === 'endurance';

  if (daysPerWeek === 3) {
    // Full Body A / B / C or ABC
    const dayAIds = isGym
      ? ['supino-reto-barra', 'puxada-frontal', 'agachamento-livre', 'desenvolvimento-halteres', 'triceps-corda', 'prancha-abdominal']
      : ['flexao-braco', 'remada-serrote', 'agachamento-livre', 'desenvolvimento-halteres', 'triceps-testa', 'prancha-abdominal'];

    const dayBIds = isGym
      ? ['supino-inclinado-halteres', 'remada-baixa', 'leg-press-45', 'stiff', 'rosca-direta', 'abdominal-supra']
      : ['supino-inclinado-halteres', 'remada-curvada', 'agachamento-bulgaro', 'stiff', 'rosca-direta', 'abdominal-supra'];

    const dayCIds = isGym
      ? ['crucifixo-halteres', 'remada-curvada', 'elevacao-pelvica', 'elevacao-lateral', 'rosca-martelo', 'panturrilha-pe']
      : ['flexao-braco', 'remada-serrote', 'elevacao-pelvica', 'elevacao-lateral', 'rosca-martelo', 'panturrilha-pe'];

    if (addCardioFinisher) {
      dayAIds.push('burpee');
      dayCIds.push('burpee');
    }

    return [
      {
        id: 'day-a',
        code: 'Treino A',
        title: 'Full Body Força & Base',
        focus: 'Peito, Costas, Pernas e Core',
        estimatedMinutes: 50,
        exercises: dayAIds.map((id) => makePlanItem(id, goal, level)),
      },
      {
        id: 'day-b',
        code: 'Treino B',
        title: 'Full Body Hipertrofia',
        focus: 'Superiores, Posterior e Braços',
        estimatedMinutes: 50,
        exercises: dayBIds.map((id) => makePlanItem(id, goal, level)),
      },
      {
        id: 'day-c',
        code: 'Treino C',
        title: 'Full Body Metabólico',
        focus: 'Glúteos, Ombros e Costas',
        estimatedMinutes: 45,
        exercises: dayCIds.map((id) => makePlanItem(id, goal, level)),
      },
    ];
  }

  if (daysPerWeek === 4) {
    // Upper / Lower A-B
    const upperA = isGym
      ? ['supino-reto-barra', 'puxada-frontal', 'desenvolvimento-halteres', 'remada-baixa', 'triceps-corda', 'rosca-direta']
      : ['flexao-braco', 'remada-serrote', 'desenvolvimento-halteres', 'crucifixo-halteres', 'triceps-testa', 'rosca-direta'];

    const lowerA = isGym
      ? ['agachamento-livre', 'leg-press-45', 'mesa-flexora', 'elevacao-pelvica', 'panturrilha-pe', 'prancha-abdominal']
      : ['agachamento-livre', 'agachamento-bulgaro', 'stiff', 'elevacao-pelvica', 'panturrilha-pe', 'prancha-abdominal'];

    const upperB = isGym
      ? ['supino-inclinado-halteres', 'remada-curvada', 'elevacao-lateral', 'crucifixo-halteres', 'rosca-martelo', 'triceps-testa']
      : ['supino-inclinado-halteres', 'remada-curvada', 'elevacao-lateral', 'flexao-braco', 'rosca-martelo', 'triceps-testa'];

    const lowerB = isGym
      ? ['stiff', 'agachamento-bulgaro', 'cadeira-extensora', 'elevacao-pelvica', 'panturrilha-pe', 'abdominal-supra']
      : ['stiff', 'agachamento-livre', 'agachamento-bulgaro', 'elevacao-pelvica', 'panturrilha-pe', 'abdominal-supra'];

    if (addCardioFinisher) {
      lowerA.push('burpee');
      lowerB.push('burpee');
    }

    return [
      {
        id: 'day-a',
        code: 'Treino A',
        title: 'Superiores A (Força)',
        focus: 'Peito, Costas, Ombros e Braços',
        estimatedMinutes: 55,
        exercises: upperA.map((id) => makePlanItem(id, goal, level)),
      },
      {
        id: 'day-b',
        code: 'Treino B',
        title: 'Inferiores A (Quadríceps)',
        focus: 'Pernas, Glúteos e Core',
        estimatedMinutes: 55,
        exercises: lowerA.map((id) => makePlanItem(id, goal, level)),
      },
      {
        id: 'day-c',
        code: 'Treino C',
        title: 'Superiores B (Definição)',
        focus: 'Peitoral Superior, Dorsais e Braços',
        estimatedMinutes: 50,
        exercises: upperB.map((id) => makePlanItem(id, goal, level)),
      },
      {
        id: 'day-d',
        code: 'Treino D',
        title: 'Inferiores B (Posterior & Glúteo)',
        focus: 'Posterior de Coxa, Glúteos e Abdômen',
        estimatedMinutes: 50,
        exercises: lowerB.map((id) => makePlanItem(id, goal, level)),
      },
    ];
  }

  // 5 days/week: Push / Pull / Legs / Upper / Lower+Core
  const push = isGym
    ? ['supino-reto-barra', 'supino-inclinado-halteres', 'crucifixo-halteres', 'desenvolvimento-halteres', 'elevacao-lateral', 'triceps-corda']
    : ['flexao-braco', 'supino-inclinado-halteres', 'crucifixo-halteres', 'desenvolvimento-halteres', 'elevacao-lateral', 'triceps-testa'];

  const pull = isGym
    ? ['puxada-frontal', 'remada-curvada', 'remada-baixa', 'remada-serrote', 'rosca-direta', 'rosca-martelo']
    : ['barra-fixa', 'remada-curvada', 'remada-serrote', 'rosca-direta', 'rosca-martelo', 'prancha-abdominal'];

  const legs = isGym
    ? ['agachamento-livre', 'leg-press-45', 'cadeira-extensora', 'mesa-flexora', 'panturrilha-pe', 'abdominal-supra']
    : ['agachamento-livre', 'agachamento-bulgaro', 'stiff', 'elevacao-pelvica', 'panturrilha-pe', 'abdominal-supra'];

  const upper = isGym
    ? ['supino-inclinado-halteres', 'barra-fixa', 'elevacao-lateral', 'triceps-testa', 'rosca-direta', 'prancha-abdominal']
    : ['flexao-braco', 'remada-serrote', 'desenvolvimento-halteres', 'elevacao-lateral', 'triceps-testa', 'rosca-martelo'];

  const glutesCore = isGym
    ? ['elevacao-pelvica', 'stiff', 'agachamento-bulgaro', 'panturrilha-pe', 'prancha-abdominal', 'burpee']
    : ['elevacao-pelvica', 'stiff', 'agachamento-bulgaro', 'panturrilha-pe', 'prancha-abdominal', 'burpee'];

  return [
    {
      id: 'day-a',
      code: 'Treino A',
      title: 'Empurrar (Push)',
      focus: 'Peito, Ombros e Tríceps',
      estimatedMinutes: 55,
      exercises: push.map((id) => makePlanItem(id, goal, level)),
    },
    {
      id: 'day-b',
      code: 'Treino B',
      title: 'Puxar (Pull)',
      focus: 'Costas e Bíceps',
      estimatedMinutes: 55,
      exercises: pull.map((id) => makePlanItem(id, goal, level)),
    },
    {
      id: 'day-c',
      code: 'Treino C',
      title: 'Pernas Completo (Legs)',
      focus: 'Quadríceps, Posterior e Panturrilha',
      estimatedMinutes: 60,
      exercises: legs.map((id) => makePlanItem(id, goal, level)),
    },
    {
      id: 'day-d',
      code: 'Treino D',
      title: 'Superiores Mix',
      focus: 'Tronco, Ombros e Braços',
      estimatedMinutes: 50,
      exercises: upper.map((id) => makePlanItem(id, goal, level)),
    },
    {
      id: 'day-e',
      code: 'Treino E',
      title: 'Glúteos, Posterior & Condicionamento',
      focus: 'Glúteos, Core e Metabólico',
      estimatedMinutes: 45,
      exercises: glutesCore.map((id) => makePlanItem(id, goal, level)),
    },
  ];
}

export function getAlternativeExercises(exerciseId: string, location: WorkoutLocation) {
  const current = EXERCISE_MAP[exerciseId];
  if (!current) return [];
  return EXERCISES.filter(
    (ex) =>
      ex.id !== exerciseId &&
      ex.muscleGroup === current.muscleGroup &&
      (location === 'gym' ? true : ex.location.includes('home'))
  );
}

export interface ExerciseProgressionInfo {
  lastWeightKg: number | null;
  lastReps: number | null;
  personalRecordKg: number | null;
  readyToProgress: boolean;
  suggestedNextWeightKg: number | null;
}

export function getExerciseProgression(
  exerciseId: string,
  history: CompletedWorkoutSession[]
): ExerciseProgressionInfo {
  let lastWeightKg: number | null = null;
  let lastReps: number | null = null;
  let personalRecordKg: number | null = null;
  let readyToProgress = false;

  // History is sorted newest first
  for (const session of history) {
    const found = session.exerciseLogs.find((log) => log.exerciseId === exerciseId);
    if (found) {
      if (lastWeightKg === null) {
        lastWeightKg = found.bestWeightKg;
        lastReps = found.bestReps;
        readyToProgress = found.allSetsHitMaxReps && found.bestWeightKg > 0;
      }
      if (personalRecordKg === null || found.bestWeightKg > personalRecordKg) {
        personalRecordKg = found.bestWeightKg;
      }
    }
  }

  const increment = lastWeightKg !== null && lastWeightKg >= 40 ? 2.5 : 2;
  const suggestedNextWeightKg =
    readyToProgress && lastWeightKg !== null ? lastWeightKg + increment : lastWeightKg;

  return {
    lastWeightKg,
    lastReps,
    personalRecordKg,
    readyToProgress,
    suggestedNextWeightKg,
  };
}

export function calculateStreakDays(
  history: CompletedWorkoutSession[],
  mealDates: Set<string>,
  hydrationDates: Set<string>
): number {
  const activeDates = new Set<string>();
  history.forEach((h) => activeDates.add(h.date));
  mealDates.forEach((d) => activeDates.add(d));
  hydrationDates.forEach((d) => activeDates.add(d));

  const today = getTodayISO();
  let cursor = activeDates.has(today) ? today : shiftDateISO(today, -1);
  let streak = 0;

  while (activeDates.has(cursor)) {
    streak += 1;
    cursor = shiftDateISO(cursor, -1);
  }
  return streak;
}

export function getGoalLabel(goal: GoalType): string {
  switch (goal) {
    case 'hypertrophy':
      return 'Hipertrofia';
    case 'fat_loss':
      return 'Emagrecimento';
    case 'endurance':
      return 'Resistência';
    case 'maintenance':
      return 'Manutenção';
  }
}

export function getLevelLabel(level: ExperienceLevel): string {
  switch (level) {
    case 'beginner':
      return 'Iniciante';
    case 'intermediate':
      return 'Intermediário';
    case 'advanced':
      return 'Avançado';
  }
}
