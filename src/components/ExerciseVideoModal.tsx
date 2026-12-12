import React, { useEffect, useState } from 'react';
import {
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Line, Rect } from 'react-native-svg';
import { colors, radius, spacing } from '../theme';
import { AnimationMotionType, Exercise } from '../types';

// Lazy-load WebView only on native so web renders a clean native iframe
let NativeWebView: React.ComponentType<{
  source: { uri: string };
  style?: object;
  allowsFullscreenVideo?: boolean;
  javaScriptEnabled?: boolean;
}> | null = null;

if (Platform.OS !== 'web') {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    NativeWebView = require('react-native-webview').WebView;
  } catch {
    NativeWebView = null;
  }
}

interface ExerciseVideoModalProps {
  exercise: Exercise | null;
  visible: boolean;
  onClose: () => void;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

interface BiomechanicsPlayerProps {
  type: AnimationMotionType;
  cadence: string;
}

function OfflineBiomechanicsPlayer({ type, cadence }: BiomechanicsPlayerProps) {
  const [playing, setPlaying] = useState(true);
  const [slowMo, setSlowMo] = useState(false);
  const [phase, setPhase] = useState(0); // 0..1 smooth triangle wave

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const stepMs = slowMo ? 55 : 28;
    const id = setInterval(() => {
      frame = (frame + 1) % 80;
      // Smooth ease-in-out oscillation 0 -> 1 -> 0
      const raw = frame < 40 ? frame / 40 : (80 - frame) / 40;
      const eased = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;
      setPhase(eased);
    }, stepMs);
    return () => clearInterval(id);
  }, [playing, slowMo]);

  const phaseLabel =
    type === 'plank'
      ? 'Isometria Ativa • Core Travado'
      : phase < 0.35
      ? 'Posição Inicial • Controle'
      : phase > 0.7
      ? 'Contração Máxima • Pausa'
      : 'Execução Controlada';

  const renderFigure = () => {
    const strokeMain = '#F8FAFC';
    const strokeAccent = '#10B981';
    const barColor = '#38BDF8';

    switch (type) {
      case 'squat':
      case 'lunge': {
        const hipY = lerp(82, 118, phase);
        const hipX = lerp(120, 102, phase);
        const kneeX = lerp(124, 142, phase);
        const kneeY = lerp(124, 126, phase);
        const shoulderX = lerp(122, 130, phase);
        const shoulderY = lerp(44, 78, phase);
        return (
          <>
            {/* Floor */}
            <Line x1="40" y1="162" x2="200" y2="162" stroke="#334155" strokeWidth="3" />
            {/* Legs */}
            <Line x1={hipX} y1={hipY} x2={kneeX} y2={kneeY} stroke={strokeAccent} strokeWidth="7" strokeLinecap="round" />
            <Line x1={kneeX} y1={kneeY} x2="122" y2="160" stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            {/* Torso */}
            <Line x1={hipX} y1={hipY} x2={shoulderX} y2={shoulderY} stroke={strokeMain} strokeWidth="7" strokeLinecap="round" />
            {/* Head */}
            <Circle cx={shoulderX + 2} cy={shoulderY - 14} r="10" fill={strokeMain} />
            {/* Barbell */}
            <Line x1={shoulderX - 18} y1={shoulderY + 2} x2={shoulderX + 20} y2={shoulderY + 2} stroke={barColor} strokeWidth="5" strokeLinecap="round" />
            <Circle cx={shoulderX - 18} cy={shoulderY + 2} r="7" fill={barColor} />
          </>
        );
      }

      case 'press': {
        const handY = lerp(92, 46, phase);
        const elbowY = lerp(110, 74, phase);
        return (
          <>
            {/* Bench */}
            <Rect x="62" y="122" width="118" height="10" rx="4" fill="#334155" />
            <Line x1="78" y1="132" x2="78" y2="160" stroke="#334155" strokeWidth="5" />
            <Line x1="164" y1="132" x2="164" y2="160" stroke="#334155" strokeWidth="5" />
            {/* Athlete lying on bench */}
            <Circle cx="76" cy="110" r="10" fill={strokeMain} />
            <Line x1="88" y1="114" x2="152" y2="114" stroke={strokeMain} strokeWidth="8" strokeLinecap="round" />
            <Line x1="152" y1="114" x2="178" y2="156" stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            {/* Pressing Arm */}
            <Line x1="106" y1="112" x2="112" y2={elbowY} stroke={strokeAccent} strokeWidth="6" strokeLinecap="round" />
            <Line x1="112" y1={elbowY} x2="108" y2={handY} stroke={strokeAccent} strokeWidth="6" strokeLinecap="round" />
            {/* Weight */}
            <Circle cx="108" cy={handY} r="9" fill={barColor} />
          </>
        );
      }

      case 'pushup':
      case 'plank': {
        const drop = type === 'plank' ? Math.sin(phase * Math.PI) * 2 : lerp(0, 26, phase);
        const shoulderY = 96 + drop;
        const hipY = 104 + drop * 0.65;
        return (
          <>
            <Line x1="34" y1="156" x2="206" y2="156" stroke="#334155" strokeWidth="3" />
            {/* Body line */}
            <Circle cx="72" cy={shoulderY - 12} r="9" fill={strokeMain} />
            <Line x1="80" y1={shoulderY} x2="134" y2={hipY} stroke={strokeAccent} strokeWidth="7" strokeLinecap="round" />
            <Line x1="134" y1={hipY} x2="184" y2="152" stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            {/* Arms */}
            <Line x1="84" y1={shoulderY} x2="88" y2="154" stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
          </>
        );
      }

      case 'pull': {
        const barY = lerp(34, 78, phase);
        const elbowY = lerp(62, 98, phase);
        return (
          <>
            {/* Cable */}
            <Line x1="120" y1="14" x2="120" y2={barY} stroke="#64748B" strokeWidth="2.5" strokeDasharray="4 3" />
            {/* Seated athlete */}
            <Rect x="94" y="138" width="52" height="10" rx="4" fill="#334155" />
            <Circle cx="120" cy="70" r="10" fill={strokeMain} />
            <Line x1="120" y1="82" x2="120" y2="136" stroke={strokeMain} strokeWidth="8" strokeLinecap="round" />
            {/* Left & Right Arms */}
            <Line x1="112" y1="88" x2="84" y2={elbowY} stroke={strokeAccent} strokeWidth="6" strokeLinecap="round" />
            <Line x1="84" y1={elbowY} x2="88" y2={barY} stroke={strokeAccent} strokeWidth="6" strokeLinecap="round" />
            <Line x1="128" y1="88" x2="156" y2={elbowY} stroke={strokeAccent} strokeWidth="6" strokeLinecap="round" />
            <Line x1="156" y1={elbowY} x2="152" y2={barY} stroke={strokeAccent} strokeWidth="6" strokeLinecap="round" />
            {/* Pull bar */}
            <Line x1="78" y1={barY} x2="162" y2={barY} stroke={barColor} strokeWidth="5" strokeLinecap="round" />
          </>
        );
      }

      case 'hinge': {
        const shoulderX = lerp(120, 158, phase);
        const shoulderY = lerp(52, 92, phase);
        const hipX = lerp(116, 94, phase);
        const barY = lerp(104, 138, phase);
        return (
          <>
            <Line x1="40" y1="162" x2="200" y2="162" stroke="#334155" strokeWidth="3" />
            {/* Legs */}
            <Line x1={hipX} y1="100" x2="120" y2="160" stroke={strokeAccent} strokeWidth="7" strokeLinecap="round" />
            {/* Torso */}
            <Line x1={hipX} y1="100" x2={shoulderX} y2={shoulderY} stroke={strokeMain} strokeWidth="7" strokeLinecap="round" />
            <Circle cx={shoulderX + 8} cy={shoulderY - 10} r="9" fill={strokeMain} />
            {/* Arms + Bar */}
            <Line x1={shoulderX - 2} y1={shoulderY + 4} x2={shoulderX - 6} y2={barY} stroke={strokeMain} strokeWidth="5" strokeLinecap="round" />
            <Circle cx={shoulderX - 6} cy={barY} r="9" fill={barColor} />
          </>
        );
      }

      case 'raise': {
        const handXLeft = lerp(98, 56, phase);
        const handXRight = lerp(142, 184, phase);
        const handY = lerp(114, 68, phase);
        return (
          <>
            <Line x1="50" y1="162" x2="190" y2="162" stroke="#334155" strokeWidth="3" />
            <Circle cx="120" cy="48" r="10" fill={strokeMain} />
            <Line x1="120" y1="60" x2="120" y2="112" stroke={strokeMain} strokeWidth="8" strokeLinecap="round" />
            <Line x1="114" y1="112" x2="108" y2="160" stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            <Line x1="126" y1="112" x2="132" y2="160" stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            {/* Raising arms */}
            <Line x1="112" y1="68" x2={handXLeft} y2={handY} stroke={strokeAccent} strokeWidth="6" strokeLinecap="round" />
            <Line x1="128" y1="68" x2={handXRight} y2={handY} stroke={strokeAccent} strokeWidth="6" strokeLinecap="round" />
            <Circle cx={handXLeft} cy={handY} r="6" fill={barColor} />
            <Circle cx={handXRight} cy={handY} r="6" fill={barColor} />
          </>
        );
      }

      case 'curl':
      case 'extension':
      default: {
        const handX = type === 'curl' ? lerp(128, 138, phase) : lerp(128, 146, phase);
        const handY = type === 'curl' ? lerp(122, 68, phase) : lerp(76, 126, phase);
        return (
          <>
            <Line x1="50" y1="162" x2="190" y2="162" stroke="#334155" strokeWidth="3" />
            <Circle cx="114" cy="48" r="10" fill={strokeMain} />
            <Line x1="114" y1="60" x2="114" y2="112" stroke={strokeMain} strokeWidth="8" strokeLinecap="round" />
            <Line x1="114" y1="112" x2="108" y2="160" stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            <Line x1="114" y1="112" x2="122" y2="160" stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            {/* Upper Arm fixed at side */}
            <Line x1="116" y1="68" x2="122" y2="98" stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            {/* Moving Forearm */}
            <Line x1="122" y1="98" x2={handX} y2={handY} stroke={strokeAccent} strokeWidth="6" strokeLinecap="round" />
            <Circle cx={handX} cy={handY} r="7" fill={barColor} />
          </>
        );
      }
    }
  };

  return (
    <View style={styles.offlineBox}>
      <View style={styles.offlineTopRow}>
        <View style={styles.offlineBadge}>
          <Ionicons name="cloud-offline-outline" size={13} color={colors.primary} />
          <Text style={styles.offlineBadgeText}>Guia Animado 100% Offline</Text>
        </View>
        <Text style={styles.phasePill}>{phaseLabel}</Text>
      </View>

      <View style={styles.svgStage}>
        <Svg width={240} height={175} viewBox="0 0 240 175">
          {renderFigure()}
        </Svg>
      </View>

      <View style={styles.offlineControls}>
        <TouchableOpacity
          style={styles.controlBtn}
          onPress={() => setPlaying((p) => !p)}
          activeOpacity={0.8}
        >
          <Ionicons name={playing ? 'pause' : 'play'} size={15} color={colors.textOnDark} />
          <Text style={styles.controlBtnText}>{playing ? 'Pausar' : 'Reproduzir'}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.controlBtn, slowMo && styles.controlBtnActive]}
          onPress={() => setSlowMo((s) => !s)}
          activeOpacity={0.8}
        >
          <Ionicons name="speedometer-outline" size={15} color={colors.textOnDark} />
          <Text style={styles.controlBtnText}>{slowMo ? 'Velocidade 0.5x' : 'Velocidade 1x'}</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.cadenceFoot}>Cadência recomendada: {cadence}</Text>
    </View>
  );
}

export function ExerciseVideoModal({ exercise, visible, onClose }: ExerciseVideoModalProps) {
  const [tab, setTab] = useState<'video' | 'offline'>('video');

  if (!exercise) return null;

  const embedUrl = `https://www.youtube.com/embed/${exercise.youtubeId}?rel=0&modestbranding=1&playsinline=1`;
  const watchUrl = `https://www.youtube.com/watch?v=${exercise.youtubeId}`;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.muscleTag}>{exercise.muscleGroup.toUpperCase()} • {exercise.equipment}</Text>
            <Text style={styles.title}>{exercise.name}</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
            <Ionicons name="close" size={22} color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* Mode Switcher */}
        <View style={styles.segmentWrap}>
          <TouchableOpacity
            style={[styles.segmentBtn, tab === 'video' && styles.segmentBtnActive]}
            onPress={() => setTab('video')}
          >
            <Ionicons
              name="play-circle"
              size={16}
              color={tab === 'video' ? colors.surface : colors.textSecondary}
            />
            <Text style={[styles.segmentText, tab === 'video' && styles.segmentTextActive]}>
              Vídeo de Execução
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segmentBtn, tab === 'offline' && styles.segmentBtnActive]}
            onPress={() => setTab('offline')}
          >
            <Ionicons
              name="body"
              size={16}
              color={tab === 'offline' ? colors.surface : colors.textSecondary}
            />
            <Text style={[styles.segmentText, tab === 'offline' && styles.segmentTextActive]}>
              Guia Animado Offline
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {tab === 'video' ? (
            <View style={styles.videoCard}>
              <View style={styles.videoFrame}>
                {Platform.OS === 'web' ? (
                  React.createElement('iframe', {
                    src: embedUrl,
                    title: exercise.youtubeTitle,
                    style: { width: '100%', height: '100%', border: 0 },
                    allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture',
                    allowFullScreen: true,
                  })
                ) : NativeWebView ? (
                  <NativeWebView
                    source={{ uri: embedUrl }}
                    style={{ flex: 1, backgroundColor: '#000' }}
                    allowsFullscreenVideo
                    javaScriptEnabled
                  />
                ) : (
                  <View style={styles.fallbackVideo}>
                    <Ionicons name="logo-youtube" size={44} color="#FF0000" />
                    <Text style={styles.fallbackText}>Toque abaixo para assistir no YouTube</Text>
                  </View>
                )}
              </View>
              <View style={styles.videoFooter}>
                <Text style={styles.videoTitle} numberOfLines={1}>
                  {exercise.youtubeTitle}
                </Text>
                <TouchableOpacity
                  style={styles.youtubeLinkBtn}
                  onPress={() => Linking.openURL(watchUrl).catch(() => {})}
                >
                  <Ionicons name="open-outline" size={14} color={colors.accent} />
                  <Text style={styles.youtubeLinkText}>Abrir no YouTube</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <OfflineBiomechanicsPlayer type={exercise.animationType} cadence={exercise.cadence} />
          )}

          {/* Target Muscles & Cadence */}
          <View style={styles.infoRow}>
            <View style={styles.infoChip}>
              <Ionicons name="fitness-outline" size={15} color={colors.primaryDark} />
              <Text style={styles.infoChipText}>
                Músculos: {exercise.muscleGroup}, {exercise.secondaryMuscles.join(', ')}
              </Text>
            </View>
            <View style={styles.infoChip}>
              <Ionicons name="time-outline" size={15} color={colors.accent} />
              <Text style={styles.infoChipText}>Cadência: {exercise.cadence}</Text>
            </View>
          </View>

          {/* Step-by-step Execution */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Como executar corretamente</Text>
            {exercise.steps.map((step, i) => (
              <View key={i} style={styles.stepRow}>
                <View style={styles.stepNum}>
                  <Text style={styles.stepNumText}>{i + 1}</Text>
                </View>
                <Text style={styles.stepText}>{step}</Text>
              </View>
            ))}
          </View>

          {/* Common Mistakes */}
          <View style={styles.mistakeCard}>
            <View style={styles.mistakeHeader}>
              <Ionicons name="warning-outline" size={18} color={colors.danger} />
              <Text style={styles.mistakeTitle}>Erros comuns a evitar</Text>
            </View>
            {exercise.mistakes.map((m, i) => (
              <Text key={i} style={styles.mistakeItem}>
                • {m}
              </Text>
            ))}
          </View>

          {/* Pro Tip */}
          <View style={styles.tipCard}>
            <View style={styles.mistakeHeader}>
              <Ionicons name="bulb-outline" size={18} color={colors.primaryDark} />
              <Text style={styles.tipTitle}>Dica do Treinador</Text>
            </View>
            <Text style={styles.tipText}>{exercise.tips}</Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  muscleTag: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryDark,
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.sm,
  },
  segmentWrap: {
    flexDirection: 'row',
    margin: spacing.lg,
    marginBottom: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    padding: 4,
    borderRadius: radius.md,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: radius.sm,
    gap: 6,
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
  scrollContent: {
    padding: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: 40,
    gap: spacing.md,
  },
  videoCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  videoFrame: {
    width: '100%',
    height: 215,
    backgroundColor: '#000',
  },
  fallbackVideo: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  fallbackText: {
    color: colors.surface,
    fontSize: 13,
  },
  videoFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    gap: spacing.sm,
  },
  videoTitle: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  youtubeLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: colors.accentSoft,
  },
  youtubeLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accent,
  },
  offlineBox: {
    backgroundColor: colors.surfaceDark,
    borderRadius: radius.lg,
    padding: spacing.md,
    alignItems: 'center',
  },
  offlineTopRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  offlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  offlineBadgeText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  phasePill: {
    color: colors.textOnDark,
    fontSize: 11,
    fontWeight: '600',
  },
  svgStage: {
    height: 175,
    justifyContent: 'center',
    alignItems: 'center',
  },
  offlineControls: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  controlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceDarkElevated,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  controlBtnActive: {
    backgroundColor: colors.primaryDark,
  },
  controlBtnText: {
    color: colors.textOnDark,
    fontSize: 12,
    fontWeight: '700',
  },
  cadenceFoot: {
    color: colors.textOnDarkMuted,
    fontSize: 11,
    marginTop: spacing.sm,
  },
  infoRow: {
    gap: spacing.xs,
  },
  infoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoChipText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 1,
  },
  stepNumText: {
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
  mistakeCard: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 6,
  },
  mistakeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  mistakeTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#991B1B',
  },
  mistakeItem: {
    fontSize: 13,
    lineHeight: 19,
    color: '#7F1D1D',
  },
  tipCard: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 4,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#065F46',
  },
  tipText: {
    fontSize: 13,
    lineHeight: 19,
    color: '#064E3B',
  },
});
