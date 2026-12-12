export type GoalType = 'hypertrophy' | 'fat_loss' | 'endurance' | 'maintenance';
export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type WorkoutLocation = 'gym' | 'home';
export type MealType = 'breakfast' | 'lunch' | 'snack' | 'dinner';
export type MuscleGroup =
  | 'Peito'
  | 'Costas'
  | 'Pernas'
  | 'Ombros'
  | 'Bíceps'
  | 'Tríceps'
  | 'Glúteos'
  | 'Abdômen'
  | 'Cardio';

export type AnimationMotionType =
  | 'press'
  | 'squat'
  | 'pull'
  | 'hinge'
  | 'curl'
  | 'extension'
  | 'raise'
  | 'plank'
  | 'pushup'
  | 'lunge'
  | 'crunch'
  | 'calf'
  | 'burpee';

export interface UserProfile {
  name: string;
  goal: GoalType;
  level: ExperienceLevel;
  location: WorkoutLocation;
  daysPerWeek: 3 | 4 | 5;
  dailyCalorieGoal: number;
  dailyProteinGoal: number;
  dailyCarbsGoal: number;
  dailyFatGoal: number;
  dailyWaterGoalMl: number;
  trainingDayExtraKcal: number;
  trainingDayExtraWaterMl: number;
}

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  secondaryMuscles: string[];
  equipment: string;
  location: ('gym' | 'home')[];
  difficulty: ExperienceLevel;
  youtubeId: string;
  youtubeTitle: string;
  animationType: AnimationMotionType;
  cadence: string; // e.g., "3s desce • 1s pausa • 1s sobe"
  steps: string[];
  mistakes: string[];
  tips: string;
  defaultRestSeconds: number;
}

export interface WorkoutSetLog {
  setNumber: number;
  weightKg: number;
  reps: number;
  completed: boolean;
}

export interface WorkoutExercisePlan {
  exerciseId: string;
  sets: number;
  repRange: string; // e.g., "8-12"
  targetMinReps: number;
  targetMaxReps: number;
  restSeconds: number;
}

export interface WorkoutDayPlan {
  id: string;
  code: string; // e.g., "Treino A"
  title: string; // e.g., "Peito, Ombros e Tríceps"
  focus: string;
  estimatedMinutes: number;
  exercises: WorkoutExercisePlan[];
}

export interface ActiveWorkoutExerciseState {
  exerciseId: string;
  sets: WorkoutSetLog[];
}

export interface ActiveWorkoutSession {
  dayId: string;
  startedAt: string;
  exercises: Record<string, WorkoutSetLog[]>;
}

export interface CompletedWorkoutSession {
  id: string;
  date: string; // YYYY-MM-DD
  dayId: string;
  dayCode: string;
  dayTitle: string;
  durationMinutes: number;
  totalVolumeKg: number;
  totalSetsCompleted: number;
  exerciseLogs: {
    exerciseId: string;
    exerciseName: string;
    bestWeightKg: number;
    bestReps: number;
    allSetsHitMaxReps: boolean;
    sets: WorkoutSetLog[];
  }[];
}

export interface FoodItem {
  id: string;
  name: string;
  portionLabel: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  category: 'Proteínas' | 'Carboidratos' | 'Frutas & Vegetais' | 'Laticínios & Ovos' | 'Gorduras Boas' | 'Pratos & Suplementos';
}

export interface MealEntry {
  id: string;
  date: string; // YYYY-MM-DD
  mealType: MealType;
  name: string;
  portionLabel: string;
  quantity: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  createdAt: string;
}

export interface Recipe {
  id: string;
  title: string;
  subtitle: string;
  mealType: MealType;
  prepMinutes: number;
  difficulty: 'Fácil' | 'Médio';
  servings: number;
  tags: ('Alta Proteína' | 'Rápida' | 'Low Carb' | 'Econômica' | 'Pré-Treino' | 'Pós-Treino')[];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  accentColor: string;
  iconName: string;
  ingredients: string[];
  instructions: string[];
}

export interface BodyMeasurement {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  waistCm?: number;
  armCm?: number;
  thighCm?: number;
  bodyFatPct?: number;
  note?: string;
}

export interface ProgressPhoto {
  id: string;
  date: string; // YYYY-MM-DD
  uri: string;
  pose: 'Frente' | 'Lateral' | 'Costas';
  weightKg?: number;
  note?: string;
}

export interface HydrationLog {
  [date: string]: number; // ml consumed
}

export interface RestTimerState {
  isRunning: boolean;
  remainingSeconds: number;
  totalSeconds: number;
  exerciseName: string;
}
