import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop, Line, Text as SvgText } from 'react-native-svg';
import { colors, radius, spacing } from '../theme';
import { BodyMeasurement } from '../types';
import { formatShortDatePT } from '../utils/workoutGenerator';

interface CalorieRingProps {
  consumed: number;
  goal: number;
  size?: number;
}

export function CalorieRing({ consumed, goal, size = 148 }: CalorieRingProps) {
  const strokeWidth = 13;
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const safeGoal = Math.max(1, goal);
  const ratio = Math.min(1, consumed / safeGoal);
  const strokeDashoffset = circumference * (1 - ratio);
  const remaining = Math.max(0, Math.round(goal - consumed));
  const over = consumed > goal;

  return (
    <View style={[styles.ringContainer, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.surfaceMuted}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={over ? colors.coral : colors.primary}
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="none"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.ringCenter}>
        <Text style={styles.ringNumber}>{over ? `+${Math.round(consumed - goal)}` : remaining}</Text>
        <Text style={styles.ringLabel}>{over ? 'kcal acima' : 'kcal restantes'}</Text>
        <Text style={styles.ringSub}>
          {Math.round(consumed)} / {Math.round(goal)}
        </Text>
      </View>
    </View>
  );
}

interface MacroBarProps {
  label: string;
  current: number;
  goal: number;
  color: string;
}

export function MacroBar({ label, current, goal, color }: MacroBarProps) {
  const pct = Math.min(100, Math.round((current / Math.max(1, goal)) * 100));
  return (
    <View style={styles.macroWrap}>
      <View style={styles.macroHeader}>
        <Text style={styles.macroLabel}>{label}</Text>
        <Text style={styles.macroValue}>
          <Text style={{ fontWeight: '700', color: colors.text }}>{Math.round(current)}g</Text>
          <Text style={{ color: colors.textMuted }}> / {Math.round(goal)}g</Text>
        </Text>
      </View>
      <View style={styles.macroTrack}>
        <View style={[styles.macroFill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

interface WeightLineChartProps {
  measurements: BodyMeasurement[];
  width?: number;
  height?: number;
}

export function WeightLineChart({ measurements, width = 320, height = 175 }: WeightLineChartProps) {
  const recent = measurements.slice(-8);

  if (recent.length === 0) {
    return (
      <View style={[styles.emptyChart, { height }]}>
        <Text style={styles.emptyChartText}>Registre seu peso para visualizar o gráfico de evolução.</Text>
      </View>
    );
  }

  const padLeft = 38;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 30;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const weights = recent.map((m) => m.weightKg);
  const rawMin = Math.min(...weights);
  const rawMax = Math.max(...weights);
  const minW = Math.floor(rawMin - 1);
  const maxW = Math.ceil(rawMax + 1);
  const span = Math.max(1, maxW - minW);

  const points = recent.map((m, idx) => {
    const x =
      recent.length === 1
        ? padLeft + innerW / 2
        : padLeft + (idx / (recent.length - 1)) * innerW;
    const y = padTop + innerH - ((m.weightKg - minW) / span) * innerH;
    return { x, y, m };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
      : '';

  const yTicks = [maxW, Number(((maxW + minW) / 2).toFixed(1)), minW];

  return (
    <View style={styles.chartBox}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id="weightArea" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.primary} stopOpacity="0.28" />
            <Stop offset="1" stopColor={colors.primary} stopOpacity="0.02" />
          </LinearGradient>
        </Defs>

        {yTicks.map((tick, i) => {
          const y = padTop + (i / 2) * innerH;
          return (
            <React.Fragment key={i}>
              <Line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke={colors.border}
                strokeDasharray="4 4"
                strokeWidth={1}
              />
              <SvgText
                x={padLeft - 6}
                y={y + 4}
                fontSize="10"
                fill={colors.textMuted}
                textAnchor="end"
              >
                {tick}kg
              </SvgText>
            </React.Fragment>
          );
        })}

        {areaPath ? <Path d={areaPath} fill="url(#weightArea)" /> : null}
        {points.length > 1 ? (
          <Path
            d={linePath}
            fill="none"
            stroke={colors.primary}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}

        {points.map((pt, idx) => {
          const showDateLabel =
            recent.length <= 4 || idx === 0 || idx === recent.length - 1 || idx === Math.floor(recent.length / 2);
          return (
            <React.Fragment key={pt.m.id}>
              <Circle
                cx={pt.x}
                cy={pt.y}
                r={5}
                fill={colors.surface}
                stroke={colors.primary}
                strokeWidth={2.5}
              />
              <SvgText
                x={pt.x}
                y={pt.y - 9}
                fontSize="10"
                fontWeight="700"
                fill={colors.text}
                textAnchor="middle"
              >
                {pt.m.weightKg.toFixed(1)}
              </SvgText>
              {showDateLabel ? (
                <SvgText
                  x={pt.x}
                  y={height - 8}
                  fontSize="10"
                  fill={colors.textSecondary}
                  textAnchor="middle"
                >
                  {formatShortDatePT(pt.m.date)}
                </SvgText>
              ) : null}
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  ringContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
  },
  ringNumber: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  ringLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 1,
  },
  ringSub: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  macroWrap: {
    marginBottom: spacing.sm,
  },
  macroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  macroLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  macroValue: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  macroTrack: {
    height: 7,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  macroFill: {
    height: '100%',
    borderRadius: radius.full,
  },
  chartBox: {
    width: '100%',
    alignItems: 'center',
  },
  emptyChart: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: spacing.lg,
  },
  emptyChartText: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
});
