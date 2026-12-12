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
import { BRAZILIAN_FOODS } from '../data/foods';
import { colors, radius, shadow, spacing } from '../theme';
import { FoodItem, MealType } from '../types';
import { formatShortDatePT, getTodayISO, shiftDateISO } from '../utils/workoutGenerator';

const MEAL_SECTIONS: {
  type: MealType;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  tint: string;
}[] = [
  { type: 'breakfast', label: 'Café da Manhã', icon: 'sunny-outline', tint: '#F59E0B' },
  { type: 'lunch', label: 'Almoço', icon: 'restaurant-outline', tint: '#10B981' },
  { type: 'snack', label: 'Lanche', icon: 'cafe-outline', tint: '#8B5CF6' },
  { type: 'dinner', label: 'Jantar', icon: 'moon-outline', tint: '#2563EB' },
];

const QUANTITIES = [0.5, 1, 1.5, 2, 3];

export function NutritionScreen() {
  const {
    profile,
    meals,
    workoutHistory,
    effectiveCalorieGoalToday,
    addMealEntry,
    removeMealEntry,
  } = useApp();

  const today = getTodayISO();
  const [selectedDate, setSelectedDate] = useState(today);
  const [modalMealType, setModalMealType] = useState<MealType | null>(null);
  const [modalTab, setModalTab] = useState<'database' | 'custom'>('database');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [quantity, setQuantity] = useState<number>(1);

  // Custom food inputs
  const [customName, setCustomName] = useState('');
  const [customPortion, setCustomPortion] = useState('1 porção');
  const [customKcal, setCustomKcal] = useState('');
  const [customProt, setCustomProt] = useState('');
  const [customCarb, setCustomCarb] = useState('');
  const [customFat, setCustomFat] = useState('');

  const dateMeals = useMemo(
    () => meals.filter((m) => m.date === selectedDate),
    [meals, selectedDate]
  );

  const dayTotals = useMemo(
    () =>
      dateMeals.reduce(
        (acc, m) => ({
          calories: acc.calories + m.calories,
          protein: acc.protein + m.protein,
          carbs: acc.carbs + m.carbs,
          fat: acc.fat + m.fat,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 }
      ),
    [dateMeals]
  );

  const trainedOnDate = useMemo(
    () => workoutHistory.some((w) => w.date === selectedDate),
    [workoutHistory, selectedDate]
  );

  const calorieGoal =
    selectedDate === today
      ? effectiveCalorieGoalToday
      : profile.dailyCalorieGoal + (trainedOnDate ? profile.trainingDayExtraKcal : 0);

  const categories = [
    'Todos',
    'Proteínas',
    'Carboidratos',
    'Laticínios & Ovos',
    'Frutas & Vegetais',
    'Gorduras Boas',
    'Pratos & Suplementos',
  ];

  const filteredFoods = useMemo(() => {
    const q = search.trim().toLowerCase();
    return BRAZILIAN_FOODS.filter((f) => {
      const catOk = selectedCategory === 'Todos' || f.category === selectedCategory;
      const searchOk = !q || f.name.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [search, selectedCategory]);

  const openAddModal = (mealType: MealType) => {
    setModalMealType(mealType);
    setModalTab('database');
    setSearch('');
    setSelectedCategory('Todos');
    setSelectedFood(null);
    setQuantity(1);
    setCustomName('');
    setCustomPortion('1 porção');
    setCustomKcal('');
    setCustomProt('');
    setCustomCarb('');
    setCustomFat('');
  };

  const confirmAddFood = (food: FoodItem, qty: number) => {
    if (!modalMealType) return;
    addMealEntry({
      date: selectedDate,
      mealType: modalMealType,
      name: food.name,
      portionLabel: food.portionLabel,
      quantity: qty,
      calories: Math.round(food.calories * qty),
      protein: Number((food.protein * qty).toFixed(1)),
      carbs: Number((food.carbs * qty).toFixed(1)),
      fat: Number((food.fat * qty).toFixed(1)),
    });
    setModalMealType(null);
  };

  const confirmAddCustom = () => {
    if (!modalMealType || !customName.trim()) return;
    const kcal = Math.max(0, Number(customKcal) || 0);
    const prot = Math.max(0, Number(customProt) || 0);
    const carb = Math.max(0, Number(customCarb) || 0);
    const fat = Math.max(0, Number(customFat) || 0);
    const inferredKcal = kcal > 0 ? kcal : Math.round(prot * 4 + carb * 4 + fat * 9);

    addMealEntry({
      date: selectedDate,
      mealType: modalMealType,
      name: customName.trim(),
      portionLabel: customPortion.trim() || '1 porção',
      quantity: 1,
      calories: inferredKcal,
      protein: prot,
      carbs: carb,
      fat: fat,
    });
    setModalMealType(null);
  };

  const currentMealLabel =
    MEAL_SECTIONS.find((m) => m.type === modalMealType)?.label ?? 'Refeição';

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header & Date Selector */}
        <View style={styles.headerRow}>
          <Text style={styles.pageTitle}>Diário Alimentar</Text>
          <View style={styles.dateSelector}>
            <TouchableOpacity
              onPress={() => setSelectedDate((d) => shiftDateISO(d, -1))}
              style={styles.dateArrow}
            >
              <Ionicons name="chevron-back" size={18} color={colors.text} />
            </TouchableOpacity>
            <Text style={styles.dateText}>{formatShortDatePT(selectedDate)}</Text>
            <TouchableOpacity
              onPress={() =>
                setSelectedDate((d) => (d < today ? shiftDateISO(d, 1) : d))
              }
              style={[styles.dateArrow, selectedDate >= today && { opacity: 0.35 }]}
              disabled={selectedDate >= today}
            >
              <Ionicons name="chevron-forward" size={18} color={colors.text} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Summary Card */}
        <View style={styles.summaryCard}>
          {trainedOnDate || (selectedDate === today && calorieGoal > profile.dailyCalorieGoal) ? (
            <View style={styles.bonusBanner}>
              <Ionicons name="flame-outline" size={14} color={colors.primaryDark} />
              <Text style={styles.bonusBannerText}>
                Meta ajustada em +{profile.trainingDayExtraKcal} kcal pelo treino do dia
              </Text>
            </View>
          ) : null}
          <View style={styles.summaryRow}>
            <CalorieRing consumed={dayTotals.calories} goal={calorieGoal} size={136} />
            <View style={{ flex: 1 }}>
              <MacroBar
                label="Proteína"
                current={dayTotals.protein}
                goal={profile.dailyProteinGoal}
                color={colors.primary}
              />
              <MacroBar
                label="Carboidrato"
                current={dayTotals.carbs}
                goal={profile.dailyCarbsGoal}
                color={colors.warning}
              />
              <MacroBar
                label="Gordura"
                current={dayTotals.fat}
                goal={profile.dailyFatGoal}
                color={colors.coral}
              />
            </View>
          </View>
        </View>

        {/* Meal Sections */}
        {MEAL_SECTIONS.map((section) => {
          const items = dateMeals.filter((m) => m.mealType === section.type);
          const sectionKcal = items.reduce((sum, i) => sum + i.calories, 0);
          const sectionProt = items.reduce((sum, i) => sum + i.protein, 0);

          return (
            <View key={section.type} style={styles.mealCard}>
              <View style={styles.mealHeader}>
                <View style={styles.mealHeaderLeft}>
                  <View style={[styles.mealIconWrap, { backgroundColor: `${section.tint}1A` }]}>
                    <Ionicons name={section.icon} size={18} color={section.tint} />
                  </View>
                  <View>
                    <Text style={styles.mealTitle}>{section.label}</Text>
                    <Text style={styles.mealSub}>
                      {Math.round(sectionKcal)} kcal • {Math.round(sectionProt)}g prot
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.addBtn}
                  onPress={() => openAddModal(section.type)}
                  activeOpacity={0.75}
                >
                  <Ionicons name="add" size={16} color={colors.surface} />
                  <Text style={styles.addBtnText}>Adicionar</Text>
                </TouchableOpacity>
              </View>

              {items.length === 0 ? (
                <Text style={styles.emptyMealText}>
                  Nenhum alimento registrado nesta refeição.
                </Text>
              ) : (
                <View style={styles.itemsList}>
                  {items.map((item) => (
                    <View key={item.id} style={styles.foodRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.foodName}>
                          {item.quantity !== 1 ? `${item.quantity}x ` : ''}
                          {item.name}
                        </Text>
                        <Text style={styles.foodMacros}>
                          {item.quantity !== 1 ? `${item.quantity} × ${item.portionLabel}` : item.portionLabel} • P{' '}
                          {Math.round(item.protein)}g • C {Math.round(item.carbs)}g • G{' '}
                          {Math.round(item.fat)}g
                        </Text>
                      </View>
                      <Text style={styles.foodKcal}>{Math.round(item.calories)} kcal</Text>
                      <TouchableOpacity
                        onPress={() => removeMealEntry(item.id)}
                        style={styles.trashBtn}
                      >
                        <Ionicons name="trash-outline" size={16} color={colors.textMuted} />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>

      {/* Add Food Modal */}
      <Modal
        visible={modalMealType !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalMealType(null)}
      >
        <View style={styles.modalWrap}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Adicionar • {currentMealLabel}</Text>
            <TouchableOpacity onPress={() => setModalMealType(null)} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.segmentWrap}>
            <TouchableOpacity
              style={[styles.segmentBtn, modalTab === 'database' && styles.segmentBtnActive]}
              onPress={() => setModalTab('database')}
            >
              <Text style={[styles.segmentText, modalTab === 'database' && styles.segmentTextActive]}>
                Alimentos (Base BR)
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segmentBtn, modalTab === 'custom' && styles.segmentBtnActive]}
              onPress={() => setModalTab('custom')}
            >
              <Text style={[styles.segmentText, modalTab === 'custom' && styles.segmentTextActive]}>
                Alimento Manual
              </Text>
            </TouchableOpacity>
          </View>

          {modalTab === 'database' ? (
            <View style={{ flex: 1 }}>
              <View style={styles.searchWrap}>
                <Ionicons name="search" size={18} color={colors.textMuted} />
                <TextInput
                  style={styles.searchInput}
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Buscar arroz, frango, ovo, tapioca, whey..."
                  placeholderTextColor={colors.textMuted}
                />
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.catScroll}
                contentContainerStyle={styles.catRow}
              >
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.catChip, selectedCategory === cat && styles.catChipActive]}
                    onPress={() => setSelectedCategory(cat)}
                  >
                    <Text
                      style={[
                        styles.catChipText,
                        selectedCategory === cat && styles.catChipTextActive,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Selected food portion confirmation bar */}
              {selectedFood ? (
                <View style={styles.selectedPanel}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.selectedTitle}>{selectedFood.name}</Text>
                      <Text style={styles.selectedSub}>
                        {quantity}x ({selectedFood.portionLabel}) •{' '}
                        {Math.round(selectedFood.calories * quantity)} kcal • P{' '}
                        {(selectedFood.protein * quantity).toFixed(1)}g
                      </Text>
                    </View>
                    <TouchableOpacity onPress={() => setSelectedFood(null)}>
                      <Ionicons name="close-circle" size={20} color={colors.textMuted} />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.qtyRow}>
                    {QUANTITIES.map((q) => (
                      <TouchableOpacity
                        key={q}
                        style={[styles.qtyChip, quantity === q && styles.qtyChipActive]}
                        onPress={() => setQuantity(q)}
                      >
                        <Text style={[styles.qtyText, quantity === q && styles.qtyTextActive]}>
                          {q}x
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <TouchableOpacity
                    style={styles.confirmBtn}
                    onPress={() => confirmAddFood(selectedFood, quantity)}
                  >
                    <Text style={styles.confirmBtnText}>Adicionar ao Diário</Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              <ScrollView contentContainerStyle={styles.foodListScroll}>
                {filteredFoods.map((food) => {
                  const isPicked = selectedFood?.id === food.id;
                  return (
                    <TouchableOpacity
                      key={food.id}
                      style={[styles.dbRow, isPicked && styles.dbRowPicked]}
                      onPress={() => {
                        setSelectedFood(food);
                        setQuantity(1);
                      }}
                      activeOpacity={0.75}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.dbName}>{food.name}</Text>
                        <Text style={styles.dbSub}>
                          {food.portionLabel} • P {food.protein}g • C {food.carbs}g • G {food.fat}g
                        </Text>
                      </View>
                      <View style={styles.dbRight}>
                        <Text style={styles.dbKcal}>{food.calories} kcal</Text>
                        <TouchableOpacity
                          style={styles.quickPlusBtn}
                          onPress={() => confirmAddFood(food, 1)}
                        >
                          <Ionicons name="add" size={16} color={colors.primaryDark} />
                        </TouchableOpacity>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.customScroll}>
              <Text style={styles.fieldLabel}>Nome do alimento ou refeição</Text>
              <TextInput
                style={styles.input}
                value={customName}
                onChangeText={setCustomName}
                placeholder="Ex: Marmita fit de carne com legumes"
              />

              <Text style={styles.fieldLabel}>Porção</Text>
              <TextInput
                style={styles.input}
                value={customPortion}
                onChangeText={setCustomPortion}
                placeholder="Ex: 1 prato (300g)"
              />

              <Text style={styles.fieldLabel}>Calorias (kcal) — opcional, calcula pelos macros</Text>
              <TextInput
                style={styles.input}
                value={customKcal}
                onChangeText={setCustomKcal}
                keyboardType="numeric"
                placeholder="Ex: 420"
              />

              <View style={styles.row3}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Proteína (g)</Text>
                  <TextInput
                    style={styles.input}
                    value={customProt}
                    onChangeText={setCustomProt}
                    keyboardType="numeric"
                    placeholder="35"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Carbo (g)</Text>
                  <TextInput
                    style={styles.input}
                    value={customCarb}
                    onChangeText={setCustomCarb}
                    keyboardType="numeric"
                    placeholder="45"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Gordura (g)</Text>
                  <TextInput
                    style={styles.input}
                    value={customFat}
                    onChangeText={setCustomFat}
                    keyboardType="numeric"
                    placeholder="10"
                  />
                </View>
              </View>

              <TouchableOpacity
                style={[styles.confirmBtn, !customName.trim() && { opacity: 0.5 }]}
                onPress={confirmAddCustom}
                disabled={!customName.trim()}
              >
                <Text style={styles.confirmBtnText}>Salvar no Diário</Text>
              </TouchableOpacity>
            </ScrollView>
          )}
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pageTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: colors.text,
  },
  dateSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 4,
    paddingVertical: 4,
    gap: 6,
  },
  dateArrow: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    minWidth: 52,
    textAlign: 'center',
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  bonusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.md,
  },
  bonusBannerText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  mealCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  mealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mealHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  mealIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mealTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  mealSub: {
    fontSize: 12,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceDark,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  addBtnText: {
    color: colors.surface,
    fontSize: 12,
    fontWeight: '700',
  },
  emptyMealText: {
    fontSize: 13,
    color: colors.textMuted,
    fontStyle: 'italic',
    paddingVertical: 4,
  },
  itemsList: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.xs,
    gap: 8,
  },
  foodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 4,
  },
  foodName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  foodMacros: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  foodKcal: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  trashBtn: {
    padding: 4,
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
  segmentWrap: {
    flexDirection: 'row',
    margin: spacing.md,
    backgroundColor: colors.surfaceMuted,
    padding: 4,
    borderRadius: radius.md,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: radius.sm,
  },
  segmentBtnActive: {
    backgroundColor: colors.surfaceDark,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  segmentTextActive: {
    color: colors.surface,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    marginHorizontal: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.text,
  },
  catScroll: {
    height: 44,
    minHeight: 44,
    maxHeight: 44,
    flexGrow: 0,
    flexShrink: 0,
    marginTop: spacing.sm,
  },
  catRow: {
    paddingHorizontal: spacing.md,
    gap: 6,
    alignItems: 'center',
    height: 44,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  catChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  catChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  catChipTextActive: {
    color: colors.surface,
  },
  selectedPanel: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.primary,
    gap: spacing.sm,
  },
  selectedTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  selectedSub: {
    fontSize: 12,
    color: colors.primaryDark,
    fontWeight: '700',
  },
  qtyRow: {
    flexDirection: 'row',
    gap: 6,
  },
  qtyChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 7,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceMuted,
  },
  qtyChipActive: {
    backgroundColor: colors.surfaceDark,
  },
  qtyText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  qtyTextActive: {
    color: colors.surface,
  },
  foodListScroll: {
    padding: spacing.md,
    gap: 8,
    paddingBottom: 40,
  },
  dbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  dbRowPicked: {
    borderColor: colors.primary,
    backgroundColor: '#ECFDF5',
  },
  dbName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  dbSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  dbRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dbKcal: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
  },
  quickPlusBtn: {
    width: 30,
    height: 30,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  customScroll: {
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
  row3: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  confirmBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 13,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  confirmBtnText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: '800',
  },
});
