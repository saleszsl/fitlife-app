import React, { useMemo, useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { WeightLineChart } from '../components/Charts';
import { useApp } from '../context/AppContext';
import { colors, radius, shadow, spacing } from '../theme';
import { ProgressPhoto } from '../types';
import {
  formatShortDatePT,
  getCurrentWeekDates,
  getTodayISO,
} from '../utils/workoutGenerator';

export function ProgressScreen() {
  const {
    profile,
    workoutHistory,
    meals,
    measurements,
    progressPhotos,
    streakDays,
    weeklyWorkoutsCount,
    addMeasurement,
    deleteMeasurement,
    addProgressPhoto,
    deleteProgressPhoto,
  } = useApp();

  const [showMeasureModal, setShowMeasureModal] = useState(false);
  const [weightInput, setWeightInput] = useState(
    measurements.length > 0 ? String(measurements[measurements.length - 1].weightKg) : '75'
  );
  const [waistInput, setWaistInput] = useState('');
  const [armInput, setArmInput] = useState('');
  const [thighInput, setThighInput] = useState('');
  const [noteInput, setNoteInput] = useState('');

  const [selectedPose, setSelectedPose] = useState<ProgressPhoto['pose']>('Frente');
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [beforeIdx, setBeforeIdx] = useState(0);
  const [afterIdx, setAfterIdx] = useState(0);

  // Weekly Summary calculations
  const weeklySummary = useMemo(() => {
    const weekIsos = new Set(getCurrentWeekDates().map((d) => d.iso));
    const weekWorkouts = workoutHistory.filter((w) => weekIsos.has(w.date));
    const totalVolumeKg = weekWorkouts.reduce((acc, w) => acc + w.totalVolumeKg, 0);

    const kcalByDate: Record<string, { kcal: number; prot: number }> = {};
    meals.forEach((m) => {
      if (!weekIsos.has(m.date)) return;
      if (!kcalByDate[m.date]) kcalByDate[m.date] = { kcal: 0, prot: 0 };
      kcalByDate[m.date].kcal += m.calories;
      kcalByDate[m.date].prot += m.protein;
    });

    const loggedDays = Object.values(kcalByDate);
    const avgCalories =
      loggedDays.length > 0
        ? Math.round(loggedDays.reduce((s, d) => s + d.kcal, 0) / loggedDays.length)
        : 0;
    const proteinHitDays = loggedDays.filter(
      (d) => d.prot >= profile.dailyProteinGoal * 0.9
    ).length;

    return {
      totalVolumeKg,
      avgCalories,
      proteinHitDays,
    };
  }, [workoutHistory, meals, profile.dailyProteinGoal]);

  // Weight delta
  const weightStats = useMemo(() => {
    if (measurements.length === 0) return { current: null, delta: null };
    const first = measurements[0].weightKg;
    const latest = measurements[measurements.length - 1].weightKg;
    return {
      current: latest,
      delta: Number((latest - first).toFixed(1)),
    };
  }, [measurements]);

  // Personal Records across all completed workouts
  const personalRecords = useMemo(() => {
    const map: Record<string, { name: string; weightKg: number; reps: number; date: string }> = {};
    workoutHistory.forEach((session) => {
      session.exerciseLogs.forEach((log) => {
        if (log.bestWeightKg <= 0) return;
        const prev = map[log.exerciseId];
        if (!prev || log.bestWeightKg > prev.weightKg) {
          map[log.exerciseId] = {
            name: log.exerciseName,
            weightKg: log.bestWeightKg,
            reps: log.bestReps,
            date: session.date,
          };
        }
      });
    });
    return Object.values(map).sort((a, b) => b.weightKg - a.weightKg).slice(0, 6);
  }, [workoutHistory]);

  const handleSaveMeasurement = () => {
    const w = Number(weightInput.replace(',', '.'));
    if (Number.isNaN(w) || w <= 20) return;
    addMeasurement({
      date: getTodayISO(),
      weightKg: Number(w.toFixed(1)),
      waistCm: waistInput ? Number(waistInput.replace(',', '.')) : undefined,
      armCm: armInput ? Number(armInput.replace(',', '.')) : undefined,
      thighCm: thighInput ? Number(thighInput.replace(',', '.')) : undefined,
      note: noteInput.trim() || undefined,
    });
    setWaistInput('');
    setArmInput('');
    setThighInput('');
    setNoteInput('');
    setShowMeasureModal(false);
  };

  const handlePickPhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [3, 4],
        quality: 0.75,
      });
      if (!result.canceled && result.assets[0]?.uri) {
        addProgressPhoto({
          date: getTodayISO(),
          uri: result.assets[0].uri,
          pose: selectedPose,
          weightKg: weightStats.current ?? undefined,
        });
      }
    } catch {
      // Permission denied or picker dismissed
    }
  };

  const openCompare = () => {
    if (progressPhotos.length < 2) return;
    setBeforeIdx(progressPhotos.length - 1); // oldest
    setAfterIdx(0); // newest
    setShowCompareModal(true);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View>
        <Text style={styles.eyebrow}>ACOMPANHAMENTO & MOTIVAÇÃO</Text>
        <Text style={styles.pageTitle}>Seu Progresso</Text>
      </View>

      {/* Weekly Summary Panel */}
      <View style={styles.summaryDarkCard}>
        <View style={styles.summaryDarkHeader}>
          <Text style={styles.summaryDarkTitle}>Resumo Semanal</Text>
          <View style={styles.streakMini}>
            <Ionicons name="flame" size={14} color={colors.warning} />
            <Text style={styles.streakMiniText}>{streakDays}d streak</Text>
          </View>
        </View>

        <View style={styles.kpiGrid}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiValue}>
              {weeklyWorkoutsCount}/{profile.daysPerWeek}
            </Text>
            <Text style={styles.kpiLabel}>Treinos</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiValue}>{weeklySummary.avgCalories || '—'}</Text>
            <Text style={styles.kpiLabel}>Média kcal/dia</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiValue}>{weeklySummary.proteinHitDays}d</Text>
            <Text style={styles.kpiLabel}>Proteína batida</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiValue}>
              {weeklySummary.totalVolumeKg > 0
                ? `${(weeklySummary.totalVolumeKg / 1000).toFixed(1)}t`
                : '0t'}
            </Text>
            <Text style={styles.kpiLabel}>Volume erguido</Text>
          </View>
        </View>
      </View>

      {/* Body Weight & Measurements Evolution */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.cardTitle}>Evolução Corporal</Text>
            <Text style={styles.cardSub}>
              {weightStats.current !== null
                ? `Atual: ${weightStats.current.toFixed(1)} kg (${
                    weightStats.delta !== null && weightStats.delta > 0 ? '+' : ''
                  }${weightStats.delta} kg no período)`
                : 'Acompanhe peso e medidas'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.smallPrimaryBtn}
            onPress={() => {
              if (weightStats.current) setWeightInput(String(weightStats.current));
              setShowMeasureModal(true);
            }}
          >
            <Ionicons name="add" size={16} color={colors.surface} />
            <Text style={styles.smallPrimaryText}>Registrar</Text>
          </TouchableOpacity>
        </View>

        <WeightLineChart measurements={measurements} />

        {/* Latest measurements history */}
        <View style={styles.historyList}>
          {measurements
            .slice(-4)
            .reverse()
            .map((m) => (
              <View key={m.id} style={styles.measureRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.measureMain}>
                    {m.weightKg.toFixed(1)} kg •{' '}
                    <Text style={styles.measureDate}>{formatShortDatePT(m.date)}</Text>
                  </Text>
                  <Text style={styles.measureDetails}>
                    {[
                      m.waistCm ? `Cintura ${m.waistCm}cm` : null,
                      m.armCm ? `Braço ${m.armCm}cm` : null,
                      m.thighCm ? `Coxa ${m.thighCm}cm` : null,
                    ]
                      .filter(Boolean)
                      .join(' • ') || 'Somente peso'}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => deleteMeasurement(m.id)} style={{ padding: 4 }}>
                  <Ionicons name="trash-outline" size={16} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            ))}
        </View>
      </View>

      {/* Private Progress Photos Gallery (Before / After) */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Ionicons name="lock-closed" size={13} color={colors.primaryDark} />
              <Text style={styles.privacyTag}>100% PRIVADO NO DISPOSITIVO</Text>
            </View>
            <Text style={styles.cardTitle}>Fotos de Progresso</Text>
          </View>
          {progressPhotos.length >= 2 ? (
            <TouchableOpacity style={styles.compareBtn} onPress={openCompare}>
              <Ionicons name="git-compare-outline" size={14} color={colors.accent} />
              <Text style={styles.compareBtnText}>Antes / Depois</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Pose selector + add photo button */}
        <View style={styles.poseRow}>
          {(['Frente', 'Lateral', 'Costas'] as const).map((pose) => (
            <TouchableOpacity
              key={pose}
              style={[styles.poseChip, selectedPose === pose && styles.poseChipActive]}
              onPress={() => setSelectedPose(pose)}
            >
              <Text
                style={[styles.poseChipText, selectedPose === pose && styles.poseChipTextActive]}
              >
                {pose}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={styles.addPhotoBtn} onPress={handlePickPhoto}>
            <Ionicons name="camera-outline" size={16} color={colors.surface} />
            <Text style={styles.addPhotoText}>Foto</Text>
          </TouchableOpacity>
        </View>

        {progressPhotos.length === 0 ? (
          <View style={styles.emptyGallery}>
            <Ionicons name="images-outline" size={28} color={colors.textMuted} />
            <Text style={styles.emptyGalleryText}>
              Salve fotos mensais de frente, lateral ou costas para comparar seu antes e depois. Nenhuma foto sai do seu aparelho.
            </Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.photoGrid}
          >
            {progressPhotos.map((photo) => (
              <View key={photo.id} style={styles.photoCard}>
                <Image source={{ uri: photo.uri }} style={styles.photoImg} />
                <View style={styles.photoCaption}>
                  <Text style={styles.photoMeta}>
                    {photo.pose} • {formatShortDatePT(photo.date)}
                  </Text>
                  {photo.weightKg ? (
                    <Text style={styles.photoWeight}>{photo.weightKg.toFixed(1)} kg</Text>
                  ) : null}
                </View>
                <TouchableOpacity
                  style={styles.photoDelBtn}
                  onPress={() => deleteProgressPhoto(photo.id)}
                >
                  <Ionicons name="close" size={14} color={colors.surface} />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        )}
      </View>

      {/* Personal Records (PRs) */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Recordes Pessoais (PRs)</Text>
        {personalRecords.length === 0 ? (
          <Text style={styles.cardSub}>Finalize treinos com cargas para desbloquear seus recordes.</Text>
        ) : (
          <View style={styles.prList}>
            {personalRecords.map((pr, idx) => (
              <View key={idx} style={styles.prRow}>
                <View style={styles.prIcon}>
                  <Ionicons name="trophy" size={16} color="#D97706" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.prName}>{pr.name}</Text>
                  <Text style={styles.prDate}>{formatShortDatePT(pr.date)}</Text>
                </View>
                <Text style={styles.prScore}>
                  {pr.weightKg} kg × {pr.reps}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Recent Completed Workouts */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Histórico de Treinos</Text>
        {workoutHistory.length === 0 ? (
          <Text style={styles.cardSub}>Nenhum treino concluído ainda.</Text>
        ) : (
          workoutHistory.slice(0, 5).map((session) => (
            <View key={session.id} style={styles.sessionRow}>
              <View style={styles.sessionBadge}>
                <Ionicons name="checkmark-done" size={16} color={colors.primaryDark} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.prName}>
                  {session.dayCode} — {session.dayTitle}
                </Text>
                <Text style={styles.prDate}>
                  {formatShortDatePT(session.date)} • {session.durationMinutes} min •{' '}
                  {session.totalSetsCompleted} séries
                </Text>
              </View>
              <Text style={styles.volText}>
                {session.totalVolumeKg.toLocaleString('pt-BR')} kg
              </Text>
            </View>
          ))
        )}
      </View>

      {/* Add Body Measurement Modal */}
      <Modal
        visible={showMeasureModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowMeasureModal(false)}
      >
        <View style={styles.modalWrap}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Registrar Peso & Medidas</Text>
            <TouchableOpacity onPress={() => setShowMeasureModal(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.modalScroll}>
            <Text style={styles.fieldLabel}>Peso atual (kg) *</Text>
            <TextInput
              style={styles.input}
              value={weightInput}
              onChangeText={setWeightInput}
              keyboardType="numeric"
              placeholder="Ex: 76.5"
            />

            <View style={styles.row3}>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Cintura (cm)</Text>
                <TextInput
                  style={styles.input}
                  value={waistInput}
                  onChangeText={setWaistInput}
                  keyboardType="numeric"
                  placeholder="81.5"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Braço (cm)</Text>
                <TextInput
                  style={styles.input}
                  value={armInput}
                  onChangeText={setArmInput}
                  keyboardType="numeric"
                  placeholder="36.5"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Coxa (cm)</Text>
                <TextInput
                  style={styles.input}
                  value={thighInput}
                  onChangeText={setThighInput}
                  keyboardType="numeric"
                  placeholder="57.0"
                />
              </View>
            </View>

            <Text style={styles.fieldLabel}>Observação (opcional)</Text>
            <TextInput
              style={styles.input}
              value={noteInput}
              onChangeText={setNoteInput}
              placeholder="Ex: Pesagem em jejum"
            />

            <TouchableOpacity style={styles.saveBtn} onPress={handleSaveMeasurement}>
              <Text style={styles.saveBtnText}>Salvar Registro</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      {/* Before / After Photo Comparison Modal */}
      <Modal
        visible={showCompareModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowCompareModal(false)}
      >
        <View style={styles.modalWrap}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Comparação Antes / Depois</Text>
            <TouchableOpacity onPress={() => setShowCompareModal(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>

          {progressPhotos.length >= 2 ? (
            <View style={styles.compareBody}>
              <View style={styles.compareRow}>
                <View style={styles.compareCol}>
                  <Text style={styles.compareTag}>ANTES</Text>
                  <Image
                    source={{ uri: progressPhotos[beforeIdx]?.uri }}
                    style={styles.compareImg}
                  />
                  <Text style={styles.compareInfo}>
                    {formatShortDatePT(progressPhotos[beforeIdx]?.date ?? getTodayISO())}
                    {progressPhotos[beforeIdx]?.weightKg
                      ? ` • ${progressPhotos[beforeIdx].weightKg?.toFixed(1)} kg`
                      : ''}
                  </Text>
                  <TouchableOpacity
                    style={styles.cycleBtn}
                    onPress={() => setBeforeIdx((i) => (i + 1) % progressPhotos.length)}
                  >
                    <Text style={styles.cycleBtnText}>Trocar foto</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.compareCol}>
                  <Text style={[styles.compareTag, { color: colors.primaryDark }]}>DEPOIS</Text>
                  <Image
                    source={{ uri: progressPhotos[afterIdx]?.uri }}
                    style={styles.compareImg}
                  />
                  <Text style={styles.compareInfo}>
                    {formatShortDatePT(progressPhotos[afterIdx]?.date ?? getTodayISO())}
                    {progressPhotos[afterIdx]?.weightKg
                      ? ` • ${progressPhotos[afterIdx].weightKg?.toFixed(1)} kg`
                      : ''}
                  </Text>
                  <TouchableOpacity
                    style={styles.cycleBtn}
                    onPress={() => setAfterIdx((i) => (i + 1) % progressPhotos.length)}
                  >
                    <Text style={styles.cycleBtnText}>Trocar foto</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ) : null}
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
  summaryDarkCard: {
    backgroundColor: colors.surfaceDark,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
    ...shadow.floating,
  },
  summaryDarkHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryDarkTitle: {
    color: colors.textOnDark,
    fontSize: 17,
    fontWeight: '800',
  },
  streakMini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  streakMiniText: {
    color: '#FCD34D',
    fontSize: 12,
    fontWeight: '800',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  kpiBox: {
    width: '48%',
    backgroundColor: colors.surfaceDarkElevated,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  kpiValue: {
    color: colors.textOnDark,
    fontSize: 22,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  kpiLabel: {
    color: colors.textOnDarkMuted,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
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
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  smallPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  smallPrimaryText: {
    color: colors.surface,
    fontSize: 12,
    fontWeight: '800',
  },
  historyList: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    gap: 8,
  },
  measureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
  },
  measureMain: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
  },
  measureDate: {
    fontWeight: '600',
    color: colors.textSecondary,
  },
  measureDetails: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 1,
  },
  privacyTag: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.primaryDark,
    letterSpacing: 0.5,
  },
  compareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  compareBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accent,
  },
  poseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  poseChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
  },
  poseChipActive: {
    backgroundColor: colors.surfaceDark,
  },
  poseChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  poseChipTextActive: {
    color: colors.surface,
  },
  addPhotoBtn: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  addPhotoText: {
    color: colors.surface,
    fontSize: 12,
    fontWeight: '800',
  },
  emptyGallery: {
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    padding: spacing.lg,
    alignItems: 'center',
    gap: 6,
  },
  emptyGalleryText: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  photoGrid: {
    gap: spacing.sm,
  },
  photoCard: {
    width: 132,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  photoImg: {
    width: 132,
    height: 168,
    resizeMode: 'cover',
  },
  photoCaption: {
    padding: 8,
  },
  photoMeta: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.text,
  },
  photoWeight: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  photoDelBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  prList: {
    gap: 10,
  },
  prRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  prIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    backgroundColor: colors.warningSoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  prName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  prDate: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  prScore: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 4,
  },
  sessionBadge: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  volText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primaryDark,
    fontVariant: ['tabular-nums'],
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
  row3: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  saveBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: radius.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  saveBtnText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: '800',
  },
  compareBody: {
    flex: 1,
    padding: spacing.lg,
  },
  compareRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  compareCol: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  compareTag: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textSecondary,
    letterSpacing: 0.7,
  },
  compareImg: {
    width: '100%',
    height: 280,
    borderRadius: radius.lg,
    resizeMode: 'cover',
    backgroundColor: colors.surfaceMuted,
  },
  compareInfo: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  cycleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
  },
  cycleBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
});
