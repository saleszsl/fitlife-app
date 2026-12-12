import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { colors, radius, shadow, spacing } from '../theme';

export function RestTimerBar() {
  const { restTimer, adjustRestTimer, stopRestTimer } = useApp();

  if (!restTimer.isRunning && restTimer.remainingSeconds === 0) {
    return null;
  }

  const mins = Math.floor(restTimer.remainingSeconds / 60);
  const secs = restTimer.remainingSeconds % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const pct =
    restTimer.totalSeconds > 0
      ? Math.max(0, Math.min(100, (restTimer.remainingSeconds / restTimer.totalSeconds) * 100))
      : 0;

  return (
    <View style={styles.container}>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${pct}%` }]} />
      </View>
      <View style={styles.row}>
        <View style={styles.left}>
          <View style={styles.iconBadge}>
            <Ionicons name="timer" size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label} numberOfLines={1}>
              Descanso • {restTimer.exerciseName}
            </Text>
            <Text style={styles.time}>{formatted}</Text>
          </View>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.pillBtn}
            onPress={() => adjustRestTimer(-15)}
            activeOpacity={0.75}
          >
            <Text style={styles.pillText}>-15s</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.pillBtn}
            onPress={() => adjustRestTimer(15)}
            activeOpacity={0.75}
          >
            <Text style={styles.pillText}>+15s</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.skipBtn}
            onPress={stopRestTimer}
            activeOpacity={0.75}
          >
            <Ionicons name="close" size={16} color={colors.textOnDark} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.surfaceDark,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...shadow.floating,
  },
  progressTrack: {
    height: 4,
    backgroundColor: colors.surfaceDarkElevated,
    width: '100%',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    gap: spacing.sm,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: spacing.sm,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  label: {
    color: colors.textOnDarkMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  time: {
    color: colors.textOnDark,
    fontSize: 20,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pillBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceDarkElevated,
  },
  pillText: {
    color: colors.textOnDark,
    fontSize: 12,
    fontWeight: '700',
  },
  skipBtn: {
    width: 30,
    height: 30,
    borderRadius: radius.full,
    backgroundColor: 'rgba(239, 68, 68, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
