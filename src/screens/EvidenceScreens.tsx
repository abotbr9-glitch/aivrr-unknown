import React, { useEffect, useRef, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { Audio } from 'expo-av';
import * as Crypto from 'expo-crypto';
import { Body, Btn, Card, Chip, Field, Screen } from '../components/ui';
import { useStore } from '../store';
import { season } from '../data/season';
import { colors, spacing } from '../theme';
import { normalizeAnswer } from '../lib/logic';
import { api } from '../services/api';
import type { DayItem, EvidenceItem } from '../types';

function dayFromParams(s: ReturnType<typeof useStore>): DayItem {
  return season.days.find((d) => d.day === Number(s.nav.params.day)) ?? season.days[0];
}
function evidenceFromParams(s: ReturnType<typeof useStore>): { day: DayItem; ev: EvidenceItem } {
  const day = dayFromParams(s);
  const ev = day.evidence.find((e) => e.id === s.nav.params.evidenceId) ?? day.evidence[0];
  return { day, ev };
}

export function EvidenceListScreen() {
  const s = useStore(); const ar = s.lang === 'ar';
  const day = dayFromParams(s);
  const openViewer = (ev: EvidenceItem) => {
    const route = ev.type === 'photo' ? 'imageViewer' : ev.type === 'audio' ? 'audioPlayer'
      : ev.type === 'video' ? 'videoPlayer' : 'documentViewer';
    s.go(route, { day: String(day.day), evidenceId: ev.id });
  };
  return (
    <Screen title={`${s.t.day} ${day.day}: ${ar ? day.title_ar : day.title_en}`}>
      <Body>{ar ? day.event_ar : day.event_en}</Body>
      <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700', marginVertical: spacing.sm, textAlign: ar ? 'right' : 'left' }}>{s.t.evidence}</Text>
      {day.evidence.map((ev, i) => (
        <Card key={ev.id} onPress={() => openViewer(ev)}>
          <Body>{i + 1}. {ar ? ev.title_ar : ev.title_en}</Body>
          <Chip label={ev.type} tone="gold" />
        </Card>
      ))}
      {day.puzzle ? (
        <Btn label={`${s.t.puzzle}${s.solved.includes(day.puzzle.id) ? ' ✓' : ''}`}
          onPress={() => s.go('puzzle', { day: String(day.day) })} />
      ) : null}
      <Btn label={s.t.board} tone="ghost" onPress={() => s.go('board')} />
      <Btn label={s.t.theories} tone="ghost" onPress={() => s.go('theories')} />
    </Screen>
  );
}

function NoteBox({ evidenceId }: { evidenceId: string }) {
  const s = useStore();
  const [text, setText] = useState(s.notes[evidenceId] ?? '');
  const [msg, setMsg] = useState('');
  return (
    <Card>
      <Field label={s.t.notes} value={text} onChangeText={setText} placeholder={s.t.notePlaceholder} multiline />
      <Btn label={s.t.save} tone="ghost" onPress={() => { s.update({ notes: { ...s.notes, [evidenceId]: text } }); setMsg(s.t.saved); }} />
      {msg ? <Body muted>{msg}</Body> : null}
    </Card>
  );
}

export function DocumentViewerScreen() {
  const s = useStore(); const ar = s.lang === 'ar';
  const { ev } = evidenceFromParams(s);
  const [scale, setScale] = useState(1);
  return (
    <Screen title={ar ? ev.title_ar : ev.title_en}>
      <Card>
        <Text style={{ color: colors.text, fontSize: 16 * scale, lineHeight: 26 * scale, textAlign: ar ? 'right' : 'left' }}>
          {ar ? ev.body_ar : ev.body_en}
        </Text>
      </Card>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <View style={{ flex: 1 }}><Btn label={s.t.zoomIn} tone="ghost" onPress={() => setScale(Math.min(1.8, scale + 0.2))} /></View>
        <View style={{ flex: 1 }}><Btn label={s.t.zoomOut} tone="ghost" onPress={() => setScale(Math.max(0.8, scale - 0.2))} /></View>
      </View>
      <NoteBox evidenceId={ev.id} />
      <Btn label={s.t.report} tone="ghost" onPress={() => s.go('report', { target: ev.id })} />
    </Screen>
  );
}

export function ImageViewerScreen() {
  const s = useStore(); const ar = s.lang === 'ar';
  const { ev } = evidenceFromParams(s);
  const [scale, setScale] = useState(1);
  return (
    <Screen title={ar ? ev.title_ar : ev.title_en}>
      <View style={{ overflow: 'hidden', borderRadius: 14, marginBottom: spacing.md }}>
        <Image source={require('../../assets/evidence-corridor.png')}
          style={{ width: '100%', height: 320, transform: [{ scale }] }} resizeMode="cover" />
      </View>
      <Body>{ar ? ev.body_ar : ev.body_en}</Body>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <View style={{ flex: 1 }}><Btn label={s.t.zoomIn} tone="ghost" onPress={() => setScale(Math.min(2.5, scale + 0.5))} /></View>
        <View style={{ flex: 1 }}><Btn label={s.t.zoomOut} tone="ghost" onPress={() => setScale(Math.max(1, scale - 0.5))} /></View>
      </View>
      <NoteBox evidenceId={ev.id} />
    </Screen>
  );
}

export function AudioPlayerScreen() {
  const s = useStore(); const ar = s.lang === 'ar';
  const { ev } = evidenceFromParams(s);
  const soundRef = useRef<any>(null);
  const [playing, setPlaying] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => () => { soundRef.current?.unloadAsync?.().catch(() => undefined); }, []);
  const toggle = async () => {
    try {
      if (!soundRef.current) {
        const { sound } = await Audio.Sound.createAsync(require('../../assets/morse-day4.wav'));
        soundRef.current = sound;
      }
      if (playing) { await soundRef.current.pauseAsync(); setPlaying(false); }
      else { await soundRef.current.playAsync(); setPlaying(true); }
    } catch (e: any) { setMsg(e?.message ?? 'audio_unavailable'); }
  };
  return (
    <Screen title={ar ? ev.title_ar : ev.title_en}>
      <Card><Body>{ar ? ev.body_ar : ev.body_en}</Body></Card>
      <Btn label={playing ? s.t.pause : s.t.play} onPress={toggle} />
      {msg ? <Body muted>{msg}</Body> : null}
      <NoteBox evidenceId={ev.id} />
    </Screen>
  );
}

export function VideoPlayerScreen() {
  const s = useStore(); const ar = s.lang === 'ar';
  const { ev } = evidenceFromParams(s);
  return (
    <Screen title={ar ? ev.title_ar : ev.title_en}>
      <Card>
        <Body>{ar ? ev.body_ar : ev.body_en}</Body>
        <Body muted>{s.t.mediaPending}</Body>
      </Card>
      <NoteBox evidenceId={ev.id} />
    </Screen>
  );
}

export function PuzzleScreen() {
  const s = useStore(); const ar = s.lang === 'ar';
  const day = dayFromParams(s);
  const puzzle = day.puzzle;
  const [answer, setAnswer] = useState('');
  const [msg, setMsg] = useState('');
  if (!puzzle) return <Screen title={s.t.puzzle}><Card><Body muted>{s.t.draftOutline}</Body></Card></Screen>;
  const already = s.solved.includes(puzzle.id);
  const submit = async () => {
    if (!answer.trim()) return;
    // Production: server checks the answer and grants points.
    const server = await api.submitPuzzle(puzzle.id, answer);
    if (server.ok) {
      const data: any = server.data;
      if (data?.correct && !already) {
        s.update({ solved: [...s.solved, puzzle.id], points: s.points + (data.points ?? puzzle.points) });
        setMsg(s.t.correct);
      } else setMsg(data?.correct ? s.t.correct : s.t.wrong);
      return;
    }
    if (server.reason !== 'supabase_not_configured') { setMsg(server.reason); return; }
    // Offline demo: compare SHA-256 hash only; the solution itself is not in the app.
    const hash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, normalizeAnswer(answer));
    if (hash === puzzle.answer_hash) {
      if (!already) s.update({ solved: [...s.solved, puzzle.id], points: s.points + puzzle.points });
      setMsg(s.t.correct);
    } else setMsg(s.t.wrong);
  };
  return (
    <Screen title={`${s.t.puzzle} — ${s.t.day} ${day.day}`}>
      <Card>
        <Body>{ar ? puzzle.question_ar : puzzle.question_en}</Body>
        <Chip label={`${puzzle.points} ${s.t.points}`} tone="gold" />
        {already ? <Chip label={s.t.solved} /> : null}
      </Card>
      <Field label={s.t.puzzle} value={answer} onChangeText={setAnswer} placeholder={s.t.answerPlaceholder} />
      {msg ? <Body muted>{msg}</Body> : null}
      <Btn label={s.t.submitAnswer} onPress={submit} />
      <Btn label={s.t.hints} tone="ghost" onPress={() => s.go('hints', { day: String(day.day) })} />
      <Btn label={s.t.evidence} tone="ghost" onPress={() => s.go('evidenceList', { day: String(day.day) })} />
    </Screen>
  );
}

export function HintsScreen() {
  const s = useStore(); const ar = s.lang === 'ar';
  const day = dayFromParams(s);
  const puzzle = day.puzzle;
  if (!puzzle) return <Screen title={s.t.hints}><Card><Body muted>{s.t.empty}</Body></Card></Screen>;
  const used = s.hintsUsed[puzzle.id] ?? 0;
  const hints = ar ? puzzle.hints_ar : puzzle.hints_en;
  return (
    <Screen title={s.t.hints}>
      {hints.slice(0, used).map((h, i) => (
        <Card key={i}><Body>{i + 1}. {h}</Body></Card>
      ))}
      {used === 0 ? <Card><Body muted>{s.t.empty}</Body></Card> : null}
      {used < hints.length ? (
        <Btn label={`${s.t.hints} ${used + 1}/${hints.length}`}
          onPress={() => s.update({ hintsUsed: { ...s.hintsUsed, [puzzle.id]: used + 1 } })} />
      ) : null}
    </Screen>
  );
}
