import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radius, spacing } from '../theme';
import { useStore } from '../store';
import { formatCountdown, msUntilNextUnlock } from '../lib/logic';

export function Screen({ title, children, showBack = true }: { title?: string; children: React.ReactNode; showBack?: boolean }) {
  const s = useStore();
  const rtl = s.lang === 'ar';
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={[styles.header, rtl && styles.rowReverse]}>
        {showBack ? (
          <Pressable onPress={s.back} style={styles.backBtn} accessibilityLabel={s.t.back}>
            <Text style={styles.backText}>{rtl ? '›' : '‹'} {s.t.back}</Text>
          </Pressable>
        ) : <View style={{ width: 70 }} />}
        <Text style={styles.logo}>AIVRR</Text>
        <View style={{ width: 70 }} />
      </View>
      {title ? <Text style={[styles.title, rtl && styles.rtl]}>{title}</Text> : null}
      {!s.serverConfigured ? <View style={styles.demoBanner}><Text style={[styles.demoText, rtl && styles.rtl]}>{s.t.demoMode}</Text></View> : null}
      {children}
    </ScrollView>
  );
}

export function Card({ children, onPress }: { children: React.ReactNode; onPress?: () => void }) {
  if (onPress) return <Pressable onPress={onPress} style={styles.card}>{children}</Pressable>;
  return <View style={styles.card}>{children}</View>;
}

export function Btn({ label, onPress, tone = 'gold', disabled }: { label: string; onPress: () => void; tone?: 'gold' | 'ghost' | 'red'; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled}
      style={[styles.btn, tone === 'ghost' && styles.btnGhost, tone === 'red' && styles.btnRed, disabled && { opacity: 0.45 }]}>
      <Text style={[styles.btnText, tone !== 'gold' && { color: colors.text }]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, value, onChangeText, placeholder, secure, multiline }: {
  label: string; value: string; onChangeText: (v: string) => void; placeholder?: string; secure?: boolean; multiline?: boolean;
}) {
  const s = useStore(); const rtl = s.lang === 'ar';
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={[styles.label, rtl && styles.rtl]}>{label}</Text>
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder}
        placeholderTextColor={colors.muted} secureTextEntry={secure} multiline={multiline}
        autoCapitalize="none" style={[styles.input, rtl && styles.rtl, multiline && { minHeight: 90, textAlignVertical: 'top' }]} />
    </View>
  );
}

export function Chip({ label, tone }: { label: string; tone?: 'gold' | 'red' | 'muted' }) {
  return <View style={[styles.chip, tone === 'red' && { borderColor: colors.red }]}><Text style={[styles.chipText, tone === 'gold' && { color: colors.gold }]}>{label}</Text></View>;
}

export function Body({ children, muted }: { children: React.ReactNode; muted?: boolean }) {
  const s = useStore();
  return <Text style={[styles.body, muted && { color: colors.muted }, s.lang === 'ar' && styles.rtl]}>{children}</Text>;
}

export function Countdown() {
  const s = useStore();
  const [ms, setMs] = useState(() => msUntilNextUnlock(s.seasonStartISO));
  useEffect(() => {
    const id = setInterval(() => setMs(msUntilNextUnlock(s.seasonStartISO)), 1000);
    return () => clearInterval(id);
  }, [s.seasonStartISO]);
  return (
    <Card>
      <Body muted>{s.t.nextEvent}</Body>
      <Text style={styles.countdown}>{formatCountdown(ms, s.lang)}</Text>
    </Card>
  );
}

export function ProgressBar({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(1, value));
  return <View style={styles.track}><View style={[styles.fill, { width: `${pct * 100}%` }]} /></View>;
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md, paddingBottom: 110 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 44, marginBottom: spacing.md },
  rowReverse: { flexDirection: 'row-reverse' },
  logo: { color: colors.gold, fontSize: 20, letterSpacing: 6, fontWeight: '700' },
  backBtn: { width: 70 }, backText: { color: colors.gold, fontSize: 15 },
  title: { color: colors.text, fontSize: 26, fontWeight: '700', marginBottom: spacing.md },
  rtl: { textAlign: 'right', writingDirection: 'rtl' },
  demoBanner: { backgroundColor: colors.secondary, borderColor: colors.red, borderWidth: 1, borderRadius: radius.sm, padding: spacing.sm, marginBottom: spacing.md },
  demoText: { color: colors.text, fontSize: 12 },
  card: { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
  btn: { backgroundColor: colors.gold, borderRadius: radius.md, paddingVertical: 13, paddingHorizontal: spacing.md, alignItems: 'center', marginBottom: spacing.sm },
  btnGhost: { backgroundColor: colors.secondary, borderColor: colors.border, borderWidth: 1 },
  btnRed: { backgroundColor: colors.red },
  btnText: { color: '#14100A', fontSize: 16, fontWeight: '700' },
  label: { color: colors.muted, fontSize: 13, marginBottom: 6 },
  input: { backgroundColor: colors.secondary, color: colors.text, borderColor: colors.border, borderWidth: 1, borderRadius: radius.sm, padding: spacing.sm, fontSize: 16 },
  chip: { borderColor: colors.border, borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start', marginRight: 6, marginBottom: 6 },
  chipText: { color: colors.muted, fontSize: 12 },
  body: { color: colors.text, fontSize: 15, lineHeight: 23, marginBottom: spacing.sm },
  countdown: { color: colors.gold, fontSize: 22, fontWeight: '700', marginTop: 4 },
  track: { height: 8, backgroundColor: colors.secondary, borderRadius: 4, overflow: 'hidden', marginVertical: spacing.sm },
  fill: { height: 8, backgroundColor: colors.gold },
});
