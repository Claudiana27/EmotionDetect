import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import {
  Camera,
  runAsync,
  useCameraDevice,
  useCameraPermission,
  useFrameProcessor,
} from 'react-native-vision-camera';
import { Worklets } from 'react-native-worklets-core';
import {
  type Face,
  type FrameFaceDetectionOptions,
  useFaceDetector,
} from 'react-native-vision-camera-face-detector';

import { Fonts } from '@/constants/theme';

const COLORS = {
  bg: '#0B0B10',
  panel: '#15151D',
  panelSoft: '#1D1D28',
  accent: '#6EE7FF',
  accentMuted: '#2E7687',
  text: '#F3F5F7',
  textMuted: '#A6B0BD',
  danger: '#FF6B6B',
  warning: '#FFC857',
  success: '#5CFFB0',
  neutral: '#8B90A1',
};

type EmotionLabel = 'Heureux' | 'Triste' | 'En colere' | 'Neutre' | 'Aucun visage';

type EmotionState = {
  label: EmotionLabel;
  confidence: number;
  faces: number;
};

const DEFAULT_STATE: EmotionState = {
  label: 'Aucun visage',
  confidence: 0,
  faces: 0,
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function inferEmotion(face?: Face): Omit<EmotionState, 'faces'> {
  if (!face) {
    return { label: 'Aucun visage', confidence: 0 };
  }

  const smile = clamp(face.smilingProbability ?? 0, 0, 1);
  const leftEye = clamp(face.leftEyeOpenProbability ?? 0, 0, 1);
  const rightEye = clamp(face.rightEyeOpenProbability ?? 0, 0, 1);
  const eyesOpen = (leftEye + rightEye) / 2;

  if (smile > 0.7) {
    return { label: 'Heureux', confidence: smile };
  }

  if (smile < 0.2 && eyesOpen < 0.5) {
    return { label: 'Triste', confidence: 1 - Math.max(smile, eyesOpen) };
  }

  if (smile < 0.2 && eyesOpen > 0.7) {
    return { label: 'En colere', confidence: clamp(eyesOpen, 0, 1) };
  }

  return { label: 'Neutre', confidence: 0.45 + smile * 0.2 };
}

export default function HomeScreen() {
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('front');
  const [isActive, setIsActive] = useState(true);
  const [emotion, setEmotion] = useState<EmotionState>(DEFAULT_STATE);
  const lastUpdate = useRef(0);
  const faceDetectionOptions = useRef<FrameFaceDetectionOptions>({
    performanceMode: 'fast',
    landmarkMode: 'none',
    contourMode: 'none',
    classificationMode: 'all',
    minFaceSize: 0.15,
    trackingEnabled: true,
    cameraFacing: 'front',
  }).current;
  const { detectFaces, stopListeners } = useFaceDetector(faceDetectionOptions);

  const updateEmotion = useCallback((faces: Face[]) => {
    const now = Date.now();
    if (now - lastUpdate.current < 250) {
      return;
    }
    lastUpdate.current = now;

    const face = faces[0];
    const next = inferEmotion(face);
    setEmotion((prev) => {
      const facesCount = faces.length;
      if (
        prev.label === next.label &&
        Math.abs(prev.confidence - next.confidence) < 0.05 &&
        prev.faces === facesCount
      ) {
        return prev;
      }
      return { ...next, faces: facesCount };
    });
  }, []);

  useEffect(() => {
    return () => {
      stopListeners();
    };
  }, [stopListeners]);

  const handleDetectedFaces = useMemo(
    () =>
      Worklets.createRunOnJS((faces: Face[]) => {
        updateEmotion(faces);
      }),
    [updateEmotion]
  );

  const frameProcessor = useFrameProcessor(
    (frame) => {
      'worklet';
      runAsync(frame, () => {
        'worklet';
        const faces = detectFaces(frame);
        handleDetectedFaces(faces);
      });
    },
    [detectFaces, handleDetectedFaces]
  );

  const emotionStyle = useMemo(() => {
    switch (emotion.label) {
      case 'Heureux':
        return { color: COLORS.success, glow: COLORS.success };
      case 'Triste':
        return { color: COLORS.accent, glow: COLORS.accent };
      case 'En colere':
        return { color: COLORS.danger, glow: COLORS.danger };
      case 'Neutre':
        return { color: COLORS.warning, glow: COLORS.warning };
      default:
        return { color: COLORS.neutral, glow: COLORS.neutral };
    }
  }, [emotion.label]);

  if (!hasPermission) {
    return (
      <SafeAreaView style={styles.permissionRoot}>
        <StatusBar style="light" />
        <View style={styles.permissionCard}>
          <Text style={styles.permissionTitle}>Autoriser la camera</Text>
          <Text style={styles.permissionText}>
            EmotionDetect a besoin d&apos;acceder a la camera pour analyser les expressions en temps reel.
          </Text>
          <Pressable
            onPress={requestPermission}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.primaryButtonPressed,
            ]}>
            <Text style={styles.primaryButtonText}>Autoriser</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (!device) {
    return (
      <SafeAreaView style={styles.permissionRoot}>
        <StatusBar style="light" />
        <View style={styles.permissionCard}>
          <Text style={styles.permissionTitle}>Camera indisponible</Text>
          <Text style={styles.permissionText}>
            Aucune camera compatible n&apos;a ete detectee.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="light" />
      <View style={styles.backdrop}>
        <View style={styles.blobLeft} />
        <View style={styles.blobRight} />
      </View>

      <View style={styles.header}>
        <View style={styles.brandChip}>
          <Text style={styles.brandChipText}>EMOTION</Text>
        </View>
        <Text style={styles.title}>EmotionDetect</Text>
        <Text style={styles.subtitle}>Vision emotionnelle en temps reel</Text>
      </View>

      <View style={styles.cameraCard}>
        <Camera
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={isActive}
          frameProcessor={frameProcessor}
          frameProcessorFps={6}
        />
        <View style={styles.cameraOverlay}>
          <View style={styles.scanFrame}>
            <View style={[styles.corner, styles.cornerTopLeft]} />
            <View style={[styles.corner, styles.cornerTopRight]} />
            <View style={[styles.corner, styles.cornerBottomLeft]} />
            <View style={[styles.corner, styles.cornerBottomRight]} />
          </View>
          <View style={styles.liveBadge}>
            <View style={[styles.liveDot, { backgroundColor: isActive ? COLORS.success : COLORS.neutral }]} />
            <Text style={styles.liveText}>{isActive ? 'Scan actif' : 'Scan en pause'}</Text>
          </View>
        </View>
      </View>

      <View style={styles.resultCard}>
        <View>
          <Text style={styles.resultLabel}>Emotion detectee</Text>
          <Text style={[styles.resultValue, { color: emotionStyle.color }]}>{emotion.label}</Text>
        </View>
        <View style={styles.resultRight}>
          <Text style={styles.confidenceLabel}>Confiance</Text>
          <Text style={styles.confidenceValue}>{Math.round(emotion.confidence * 100)}%</Text>
          <Text style={styles.facesCount}>{emotion.faces} visage(s)</Text>
        </View>
      </View>

      <View style={styles.controls}>
        <Pressable
          onPress={() => setIsActive((prev) => !prev)}
          style={({ pressed }) => [
            styles.secondaryButton,
            pressed && styles.secondaryButtonPressed,
          ]}>
          <Text style={styles.secondaryButtonText}>{isActive ? 'Mettre en pause' : 'Reprendre'}</Text>
        </Pressable>
        <View style={styles.enginePill}>
          <Text style={styles.engineText}>Prototype IA: VisionCamera + ML Kit</Text>
        </View>
      </View>

      <View style={styles.footerNote}>
        <Text style={styles.footerText}>
          Roadmap: TensorFlow.js + face-api pour emotions avancees et historique personnalise.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  permissionRoot: {
    flex: 1,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    padding: 24,
  },
  permissionCard: {
    backgroundColor: COLORS.panel,
    borderRadius: 24,
    padding: 24,
    gap: 12,
  },
  permissionTitle: {
    color: COLORS.text,
    fontSize: 24,
    fontFamily: Fonts.serif,
  },
  permissionText: {
    color: COLORS.textMuted,
    fontSize: 15,
    lineHeight: 22,
    fontFamily: Fonts.sans,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  blobLeft: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(110, 231, 255, 0.12)',
    top: -40,
    left: -60,
  },
  blobRight: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(92, 255, 176, 0.08)',
    bottom: -80,
    right: -80,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 12,
    gap: 6,
  },
  brandChip: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.panelSoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(110, 231, 255, 0.2)',
  },
  brandChipText: {
    color: COLORS.accent,
    fontSize: 11,
    letterSpacing: 2,
    fontFamily: Fonts.mono,
  },
  title: {
    color: COLORS.text,
    fontSize: 32,
    fontFamily: Fonts.serif,
  },
  subtitle: {
    color: COLORS.textMuted,
    fontSize: 15,
    fontFamily: Fonts.sans,
  },
  cameraCard: {
    marginTop: 18,
    marginHorizontal: 20,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: COLORS.panel,
    aspectRatio: 3 / 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  cameraOverlay: {
    ...StyleSheet.absoluteFillObject,
    padding: 18,
    justifyContent: 'space-between',
  },
  scanFrame: {
    flex: 1,
    margin: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(110, 231, 255, 0.2)',
  },
  corner: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderColor: COLORS.accent,
  },
  cornerTopLeft: {
    top: -1,
    left: -1,
    borderLeftWidth: 3,
    borderTopWidth: 3,
    borderTopLeftRadius: 16,
  },
  cornerTopRight: {
    top: -1,
    right: -1,
    borderRightWidth: 3,
    borderTopWidth: 3,
    borderTopRightRadius: 16,
  },
  cornerBottomLeft: {
    bottom: -1,
    left: -1,
    borderLeftWidth: 3,
    borderBottomWidth: 3,
    borderBottomLeftRadius: 16,
  },
  cornerBottomRight: {
    bottom: -1,
    right: -1,
    borderRightWidth: 3,
    borderBottomWidth: 3,
    borderBottomRightRadius: 16,
  },
  liveBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  liveText: {
    color: COLORS.text,
    fontSize: 12,
    fontFamily: Fonts.mono,
  },
  resultCard: {
    marginTop: 18,
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 18,
    backgroundColor: COLORS.panel,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  resultLabel: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontFamily: Fonts.mono,
  },
  resultValue: {
    fontSize: 26,
    fontFamily: Fonts.serif,
  },
  resultRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  confidenceLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontFamily: Fonts.mono,
  },
  confidenceValue: {
    color: COLORS.text,
    fontSize: 20,
    fontFamily: Fonts.serif,
  },
  facesCount: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontFamily: Fonts.sans,
  },
  controls: {
    marginTop: 16,
    marginHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  primaryButton: {
    backgroundColor: COLORS.accent,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  primaryButtonPressed: {
    transform: [{ scale: 0.98 }],
  },
  primaryButtonText: {
    color: COLORS.bg,
    fontSize: 15,
    fontFamily: Fonts.serif,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: COLORS.panelSoft,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(110, 231, 255, 0.2)',
  },
  secondaryButtonPressed: {
    transform: [{ scale: 0.98 }],
  },
  secondaryButtonText: {
    color: COLORS.text,
    fontSize: 14,
    fontFamily: Fonts.mono,
  },
  enginePill: {
    backgroundColor: COLORS.panelSoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  engineText: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontFamily: Fonts.mono,
  },
  footerNote: {
    marginTop: 14,
    marginHorizontal: 24,
  },
  footerText: {
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 18,
    fontFamily: Fonts.sans,
  },
});
