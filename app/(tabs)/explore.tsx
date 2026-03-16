import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { Fonts } from '@/constants/theme';

const COLORS = {
  bg: '#0B0B10',
  panel: '#15151D',
  panelSoft: '#1D1D28',
  accent: '#6EE7FF',
  text: '#F3F5F7',
  textMuted: '#A6B0BD',
};

const ROADMAP = [
  'Integration TensorFlow.js + face-api (expressions avancees).',
  'Historique des emotions et tendances sur 7 jours.',
  'Mode discret avec alertes personnalisables.',
  'Calibration par utilisateur pour plus de precision.',
];

const PRINCIPES = [
  'Tout le traitement se fait localement sur l’appareil.',
  'Aucune image n’est stockee sans consentement.',
  'Les resultats sont explicites et faciles a comprendre.',
];

export default function ExploreScreen() {
  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.kicker}>LABORATOIRE</Text>
          <Text style={styles.title}>Comment ca marche</Text>
          <Text style={styles.subtitle}>
            Le flux temps reel detecte le visage, mesure les expressions et retourne une emotion
            dominante pour chaque frame.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Pipeline actuel</Text>
          <Text style={styles.cardText}>Camera frontale en temps reel.</Text>
          <Text style={styles.cardText}>Detection du visage via VisionCamera + ML Kit.</Text>
          <Text style={styles.cardText}>Heuristique emotionnelle rapide (prototype).</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Principes</Text>
          {PRINCIPES.map((item) => (
            <Text key={item} style={styles.cardText}>
              {item}
            </Text>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Prochaine evolution</Text>
          {ROADMAP.map((item) => (
            <Text key={item} style={styles.cardText}>
              {item}
            </Text>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    padding: 24,
    gap: 18,
  },
  header: {
    gap: 8,
  },
  kicker: {
    color: COLORS.accent,
    letterSpacing: 3,
    fontSize: 11,
    fontFamily: Fonts.mono,
  },
  title: {
    color: COLORS.text,
    fontSize: 30,
    fontFamily: Fonts.serif,
  },
  subtitle: {
    color: COLORS.textMuted,
    fontSize: 15,
    lineHeight: 22,
    fontFamily: Fonts.sans,
  },
  card: {
    backgroundColor: COLORS.panel,
    borderRadius: 20,
    padding: 18,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontFamily: Fonts.serif,
  },
  cardText: {
    color: COLORS.textMuted,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: Fonts.sans,
  },
});
