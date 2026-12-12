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
import { useApp } from '../context/AppContext';
import { RECIPES } from '../data/recipes';
import { colors, radius, shadow, spacing } from '../theme';
import { MealType, Recipe } from '../types';

const MEAL_FILTERS: { key: 'all' | MealType; label: string }[] = [
  { key: 'all', label: 'Todas' },
  { key: 'breakfast', label: 'Café da Manhã' },
  { key: 'lunch', label: 'Almoço' },
  { key: 'snack', label: 'Lanche' },
  { key: 'dinner', label: 'Jantar' },
];

const TAG_FILTERS = ['Todas', 'Favoritas', 'Alta Proteína', 'Rápida', 'Low Carb', 'Econômica'];

function getMealLabel(type: MealType): string {
  switch (type) {
    case 'breakfast':
      return 'Café da Manhã';
    case 'lunch':
      return 'Almoço';
    case 'snack':
      return 'Lanche';
    case 'dinner':
      return 'Jantar';
  }
}

export function RecipesScreen() {
  const { favoriteRecipeIds, toggleFavoriteRecipe, addRecipeToDiary } = useApp();

  const [mealFilter, setMealFilter] = useState<'all' | MealType>('all');
  const [tagFilter, setTagFilter] = useState<string>('Todas');
  const [search, setSearch] = useState('');
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<number, boolean>>({});
  const [addedToast, setAddedToast] = useState<string | null>(null);

  const filteredRecipes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return RECIPES.filter((r) => {
      const mealOk = mealFilter === 'all' || r.mealType === mealFilter;
      const tagOk =
        tagFilter === 'Todas'
          ? true
          : tagFilter === 'Favoritas'
          ? favoriteRecipeIds.includes(r.id)
          : r.tags.includes(tagFilter as Recipe['tags'][number]);
      const searchOk =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.ingredients.some((ing) => ing.toLowerCase().includes(q));
      return mealOk && tagOk && searchOk;
    });
  }, [mealFilter, tagFilter, search, favoriteRecipeIds]);

  const openRecipe = (recipe: Recipe) => {
    setSelectedRecipe(recipe);
    setCheckedIngredients({});
  };

  const handleLogRecipe = (recipe: Recipe) => {
    addRecipeToDiary(recipe);
    setSelectedRecipe(null);
    setAddedToast(`"${recipe.title}" adicionada ao ${getMealLabel(recipe.mealType)}!`);
    setTimeout(() => setAddedToast(null), 3200);
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View>
          <Text style={styles.eyebrow}>IDEIAS POR TIPO DE REFEIÇÃO</Text>
          <Text style={styles.pageTitle}>Receitas Fit</Text>
        </View>

        {addedToast ? (
          <View style={styles.toast}>
            <Ionicons name="checkmark-circle" size={18} color="#065F46" />
            <Text style={styles.toastText}>{addedToast}</Text>
          </View>
        ) : null}

        {/* Search */}
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar receita ou ingrediente (ex: frango, aveia)..."
            placeholderTextColor={colors.textMuted}
          />
        </View>

        {/* Meal Type Filter */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {MEAL_FILTERS.map((f) => (
            <TouchableOpacity
              key={f.key}
              style={[styles.mealPill, mealFilter === f.key && styles.mealPillActive]}
              onPress={() => setMealFilter(f.key)}
            >
              <Text
                style={[styles.mealPillText, mealFilter === f.key && styles.mealPillTextActive]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Goal / Attribute Tags */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {TAG_FILTERS.map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.tagPill, tagFilter === t && styles.tagPillActive]}
              onPress={() => setTagFilter(t)}
            >
              {t === 'Favoritas' ? (
                <Ionicons
                  name="heart"
                  size={12}
                  color={tagFilter === t ? colors.surface : colors.coral}
                />
              ) : null}
              <Text style={[styles.tagPillText, tagFilter === t && styles.tagPillTextActive]}>
                {t}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Recipe Cards */}
        {filteredRecipes.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="restaurant-outline" size={32} color={colors.textMuted} />
            <Text style={styles.emptyText}>Nenhuma receita encontrada com esses filtros.</Text>
          </View>
        ) : (
          filteredRecipes.map((recipe) => {
            const isFav = favoriteRecipeIds.includes(recipe.id);
            return (
              <TouchableOpacity
                key={recipe.id}
                style={styles.recipeCard}
                onPress={() => openRecipe(recipe)}
                activeOpacity={0.85}
              >
                <View style={styles.cardTop}>
                  <View
                    style={[styles.iconTile, { backgroundColor: `${recipe.accentColor}1E` }]}
                  >
                    <Ionicons
                      name={(recipe.iconName as keyof typeof Ionicons.glyphMap) || 'restaurant'}
                      size={22}
                      color={recipe.accentColor}
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <View style={styles.badgeLine}>
                      <Text style={[styles.mealBadge, { color: recipe.accentColor }]}>
                        {getMealLabel(recipe.mealType).toUpperCase()}
                      </Text>
                      <Text style={styles.prepTime}>• {recipe.prepMinutes} min</Text>
                    </View>
                    <Text style={styles.recipeTitle}>{recipe.title}</Text>
                    <Text style={styles.recipeSub} numberOfLines={2}>
                      {recipe.subtitle}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => toggleFavoriteRecipe(recipe.id)}
                    style={styles.favBtn}
                  >
                    <Ionicons
                      name={isFav ? 'heart' : 'heart-outline'}
                      size={20}
                      color={isFav ? colors.coral : colors.textMuted}
                    />
                  </TouchableOpacity>
                </View>

                {/* Macros bar */}
                <View style={styles.macroStrip}>
                  <View style={styles.macroCell}>
                    <Text style={styles.macroVal}>{recipe.calories}</Text>
                    <Text style={styles.macroLbl}>kcal</Text>
                  </View>
                  <View style={styles.macroDivider} />
                  <View style={styles.macroCell}>
                    <Text style={[styles.macroVal, { color: colors.primaryDark }]}>
                      {recipe.protein}g
                    </Text>
                    <Text style={styles.macroLbl}>Prot</Text>
                  </View>
                  <View style={styles.macroDivider} />
                  <View style={styles.macroCell}>
                    <Text style={styles.macroVal}>{recipe.carbs}g</Text>
                    <Text style={styles.macroLbl}>Carb</Text>
                  </View>
                  <View style={styles.macroDivider} />
                  <View style={styles.macroCell}>
                    <Text style={styles.macroVal}>{recipe.fat}g</Text>
                    <Text style={styles.macroLbl}>Gord</Text>
                  </View>
                </View>

                <View style={styles.tagsLine}>
                  {recipe.tags.map((tg) => (
                    <View key={tg} style={styles.miniTag}>
                      <Text style={styles.miniTagText}>{tg}</Text>
                    </View>
                  ))}
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Recipe Detail Modal */}
      <Modal
        visible={selectedRecipe !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSelectedRecipe(null)}
      >
        {selectedRecipe ? (
          <View style={styles.modalWrap}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.mealBadge, { color: selectedRecipe.accentColor }]}>
                  {getMealLabel(selectedRecipe.mealType).toUpperCase()} • {selectedRecipe.prepMinutes} MIN • {selectedRecipe.difficulty.toUpperCase()}
                </Text>
                <Text style={styles.modalTitle}>{selectedRecipe.title}</Text>
              </View>
              <TouchableOpacity
                onPress={() => setSelectedRecipe(null)}
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={20} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.modalSubtitle}>{selectedRecipe.subtitle}</Text>

              {/* Nutritional Box */}
              <View style={styles.modalMacrosCard}>
                <View style={styles.macroCell}>
                  <Text style={styles.modalMacroNum}>{selectedRecipe.calories}</Text>
                  <Text style={styles.macroLbl}>kcal</Text>
                </View>
                <View style={styles.macroCell}>
                  <Text style={[styles.modalMacroNum, { color: colors.primaryDark }]}>
                    {selectedRecipe.protein}g
                  </Text>
                  <Text style={styles.macroLbl}>Proteína</Text>
                </View>
                <View style={styles.macroCell}>
                  <Text style={[styles.modalMacroNum, { color: '#D97706' }]}>
                    {selectedRecipe.carbs}g
                  </Text>
                  <Text style={styles.macroLbl}>Carbo</Text>
                </View>
                <View style={styles.macroCell}>
                  <Text style={[styles.modalMacroNum, { color: colors.coral }]}>
                    {selectedRecipe.fat}g
                  </Text>
                  <Text style={styles.macroLbl}>Gordura</Text>
                </View>
              </View>

              {/* Ingredients with Interactive Checklist */}
              <View style={styles.detailCard}>
                <Text style={styles.detailHeading}>Ingredientes ({selectedRecipe.servings} porção)</Text>
                {selectedRecipe.ingredients.map((ing, idx) => {
                  const done = !!checkedIngredients[idx];
                  return (
                    <TouchableOpacity
                      key={idx}
                      style={styles.ingRow}
                      onPress={() =>
                        setCheckedIngredients((prev) => ({ ...prev, [idx]: !prev[idx] }))
                      }
                      activeOpacity={0.7}
                    >
                      <Ionicons
                        name={done ? 'checkbox' : 'square-outline'}
                        size={20}
                        color={done ? colors.primary : colors.textMuted}
                      />
                      <Text style={[styles.ingText, done && styles.ingTextDone]}>{ing}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Step-by-step */}
              <View style={styles.detailCard}>
                <Text style={styles.detailHeading}>Modo de Preparo</Text>
                {selectedRecipe.instructions.map((step, idx) => (
                  <View key={idx} style={styles.stepRow}>
                    <View style={styles.stepCircle}>
                      <Text style={styles.stepCircleText}>{idx + 1}</Text>
                    </View>
                    <Text style={styles.stepText}>{step}</Text>
                  </View>
                ))}
              </View>

              {/* Log directly into Today's Diary */}
              <TouchableOpacity
                style={styles.logRecipeBtn}
                onPress={() => handleLogRecipe(selectedRecipe)}
                activeOpacity={0.85}
              >
                <Ionicons name="add-circle" size={20} color={colors.surface} />
                <Text style={styles.logRecipeBtnText}>
                  Registrar no Diário ({getMealLabel(selectedRecipe.mealType)})
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        ) : null}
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
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primaryDark,
    letterSpacing: 0.6,
  },
  pageTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primarySoft,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  toastText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: '#065F46',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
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
  filterRow: {
    gap: 8,
  },
  mealPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  mealPillActive: {
    backgroundColor: colors.surfaceDark,
    borderColor: colors.surfaceDark,
  },
  mealPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  mealPillTextActive: {
    color: colors.surface,
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
  },
  tagPillActive: {
    backgroundColor: colors.primary,
  },
  tagPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  tagPillTextActive: {
    color: colors.surface,
  },
  emptyBox: {
    alignItems: 'center',
    padding: spacing.xxl,
    gap: 8,
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
  },
  recipeCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  iconTile: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mealBadge: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  prepTime: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },
  recipeTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginTop: 2,
  },
  recipeSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 17,
  },
  favBtn: {
    padding: 4,
  },
  macroStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    paddingVertical: 8,
  },
  macroCell: {
    flex: 1,
    alignItems: 'center',
  },
  macroVal: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  macroLbl: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textMuted,
  },
  macroDivider: {
    width: 1,
    height: 22,
    backgroundColor: colors.border,
  },
  tagsLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  miniTag: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  miniTagText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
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
    gap: spacing.sm,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.text,
    marginTop: 2,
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
    paddingBottom: 40,
    gap: spacing.md,
  },
  modalSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  modalMacrosCard: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalMacroNum: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  detailCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  detailHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 4,
  },
  ingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 3,
  },
  ingText: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
  },
  ingTextDone: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 1,
  },
  stepCircleText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  logRecipeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: radius.md,
  },
  logRecipeBtnText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: '800',
  },
});
