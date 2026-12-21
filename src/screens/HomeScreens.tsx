import React, { useState } from 'react';
import { Image, Text, View } from 'react-native';
import { Body, Btn, Card, Chip, Countdown, Field, ProgressBar, Screen } from '../components/ui';
import { useStore } from '../store';
import { seedCases, season } from '../data/season';
import { colors, spacing } from '../theme';
import { isDayUnlockedLocal } from '../lib/logic';

const covers: Record<string, any> = {
  'the-last-signal': require('../../assets/cover-last-signal.png'),
  'seed-upcoming': require('../../assets/cover-archive.png'),
  'seed-completed': require('../../assets/cover-listener.png'),
};

export function CaseCard({ c }: { c: typeof seedCases[number] }) {
  const s = useStore(); const ar = s.lang === 'ar';
  return (
    <Card onPress={() => s.go('caseDetail', { caseId: c.id })}>
      <Image source={covers[c.id]} style={{ width: '100%', height: 170, borderRadius: 12, marginBottom: spacing.sm }} />
      <Text style={{ color: colors.text, fontSize: 20, fontWeight: '700', textAlign: ar ? 'right' : 'left' }}>{ar ? c.title_ar : c.title_en}</Text>
      <Body muted>{ar ? c.desc_ar : c.desc_en}</Body>
      <View style={{ flexDirection: ar ? 'row-reverse' : 'row', flexWrap: 'wrap' }}>
        <Chip label={`${c.durationDays} ${s.t.days}`} tone="gold" />
        <Chip label={`${s.t.difficulty}: ${'◆'.repeat(c.difficulty)}`} />
        <Chip label={c.status === 'active' ? s.t.activeCases : c.status === 'upcoming' ? s.t.upcoming : s.t.completed} tone={c.status === 'active' ? 'gold' : 'muted'} />
      </View>
    </Card>
  );
}

export function HomeScreen() {
  const s = useStore(); const ar = s.lang === 'ar';
  const unlockedWritten = season.days.filter((d) => d.status === 'written' && isDayUnlockedLocal(d.day, s.seasonStartISO));
  const latest = unlockedWritten[unlockedWritten.length - 1];
  return (
    <Screen showBack={false}>
      <Body muted>{s.t.greeting}{s.username ? `، ${s.username}` : ''} · {s.points} {s.t.points}</Body>
      <Text style={{ color: colors.gold, fontSize: 14, marginBottom: spacing.sm }}>{s.t.caseOfDay}</Text>
      <CaseCard c={seedCases[0]} />
      <Countdown />
      <Text style={{ color: colors.text, fontSize: 19, fontWeight: '700', marginVertical: spacing.sm, textAlign: ar ? 'right' : 'left' }}>{s.t.latestEvidence}</Text>
      {latest ? (
        <Card onPress={() => s.go('evidenceList', { day: String(latest.day) })}>
          <Body>{s.t.day} {latest.day}: {ar ? latest.title_ar : latest.title_en}</Body>
          <Body muted>{ar ? latest.event_ar : latest.event_en}</Body>
        </Card>
      ) : <Card><Body muted>{s.t.empty}</Body></Card>}
      <Text style={{ color: colors.text, fontSize: 19, fontWeight: '700', marginVertical: spacing.sm, textAlign: ar ? 'right' : 'left' }}>{s.t.activeCases}</Text>
      {seedCases.filter((c) => c.status === 'active').map((c) => <CaseCard key={c.id} c={c} />)}
      <Text style={{ color: colors.text, fontSize: 19, fontWeight: '700', marginVertical: spacing.sm, textAlign: ar ? 'right' : 'left' }}>{s.t.communityTheories}</Text>
      {s.theories.slice(0, 3).map((th) => (
        <Card key={th.id} onPress={() => s.go('theoryDetail', { id: th.id })}>
          <Body>{th.title}</Body><Body muted>{th.author} · {th.votes} {s.t.vote}</Body>
        </Card>
      ))}
      {s.theories.length === 0 ? <Card><Body muted>{s.t.empty}</Body></Card> : null}
      <Btn label={s.t.discover} tone="ghost" onPress={() => s.go('discover')} />
      <Btn label={s.t.notifications} tone="ghost" onPress={() => s.go('notifications')} />
    </Screen>
  );
}

export function DiscoverScreen() {
  const s = useStore(); const ar = s.lang === 'ar';
  const [query, setQuery] = useState('');
  const filtered = seedCases.filter((c) => (c.title_en + c.title_ar).toLowerCase().includes(query.toLowerCase()));
  const section = (label: string, status: string) => (
    <View key={status}>
      <Text style={{ color: colors.text, fontSize: 19, fontWeight: '700', marginVertical: spacing.sm, textAlign: ar ? 'right' : 'left' }}>{label}</Text>
      {filtered.filter((c) => c.status === status).map((c) => <CaseCard key={c.id} c={c} />)}
      {filtered.filter((c) => c.status === status).length === 0 ? <Card><Body muted>{s.t.empty}</Body></Card> : null}
    </View>
  );
  return (
    <Screen title={s.t.discover}>
      <Field label={s.t.allCases} value={query} onChangeText={setQuery} placeholder="THE LAST SIGNAL" />
      {section(s.t.mostActive, 'active')}
      {section(s.t.upcoming, 'upcoming')}
      {section(s.t.completed, 'completed')}
      <Text style={{ color: colors.text, fontSize: 19, fontWeight: '700', marginVertical: spacing.sm, textAlign: ar ? 'right' : 'left' }}>{s.t.forYou}</Text>
      <CaseCard c={seedCases[0]} />
    </Screen>
  );
}

export function CaseDetailScreen() {
  const s = useStore(); const ar = s.lang === 'ar';
  const c = seedCases.find((x) => x.id === s.nav.params.caseId) ?? seedCases[0];
  const isMain = c.id === 'the-last-signal';
  const saved = s.savedCases.includes(c.id);
  return (
    <Screen title={ar ? c.title_ar : c.title_en}>
      <Image source={covers[c.id]} style={{ width: '100%', height: 220, borderRadius: 14, marginBottom: spacing.md }} />
      <Body>{ar ? c.desc_ar : c.desc_en}</Body>
      <View style={{ flexDirection: ar ? 'row-reverse' : 'row', flexWrap: 'wrap' }}>
        <Chip label={`${c.durationDays} ${s.t.days}`} tone="gold" />
        <Chip label={`${s.t.difficulty}: ${'◆'.repeat(c.difficulty)}`} />
        {isMain ? <Chip label={`${season.written_days} ${s.t.writtenDays}`} /> : null}
      </View>
      {isMain ? (
        <>
          <Body muted>{s.t.seasonProgress}: {s.solved.length}/{season.written_days} {s.t.solved}</Body>
          <ProgressBar value={season.written_days ? s.solved.length / season.written_days : 0} />
          <Countdown />
          <Text style={{ color: colors.text, fontSize: 19, fontWeight: '700', marginVertical: spacing.sm, textAlign: ar ? 'right' : 'left' }}>{s.t.chapters}</Text>
          {season.chapters.map((ch) => (
            <Card key={ch.id} onPress={() => s.go('chapterDetail', { chapter: String(ch.id) })}>
              <Body>{ch.id}. {ar ? ch.title_ar : ch.title_en} · {s.t.day} {ch.day_from}–{ch.day_to}</Body>
              <Body muted>{ar ? ch.summary_ar : ch.summary_en}</Body>
            </Card>
          ))}
          <Btn label={s.t.finalReveal} tone="ghost" onPress={() => s.go('finalReveal')} />
          <Btn label={s.t.caseEnd} tone="ghost" onPress={() => s.go('caseEnd')} />
        </>
      ) : <Card><Body muted>{s.t.serverNeeded}</Body></Card>}
      <Btn label={saved ? '★ ' + s.t.savedCases : '☆ ' + s.t.savedCases} tone="ghost"
        onPress={() => s.update({ savedCases: saved ? s.savedCases.filter((x) => x !== c.id) : [...s.savedCases, c.id] })} />
      <Btn label={s.t.report} tone="ghost" onPress={() => s.go('report', { target: c.id })} />
    </Screen>
  );
}

export function ChapterDetailScreen() {
  const s = useStore(); const ar = s.lang === 'ar';
  const ch = season.chapters.find((x) => x.id === Number(s.nav.params.chapter)) ?? season.chapters[0];
  const days = season.days.filter((d) => d.chapter === ch.id);
  return (
    <Screen title={`${ch.id}. ${ar ? ch.title_ar : ch.title_en}`}>
      <Body muted>{ar ? ch.summary_ar : ch.summary_en}</Body>
      {days.map((d) => {
        const unlocked = isDayUnlockedLocal(d.day, s.seasonStartISO);
        const written = d.status === 'written';
        return (
          <Card key={d.day} onPress={written && unlocked ? () => s.go('evidenceList', { day: String(d.day) }) : undefined}>
            <Body>{s.t.day} {d.day}: {ar ? d.title_ar : d.title_en}</Body>
            <Body muted>{written ? (unlocked ? s.t.open : s.t.locked) : s.t.draftOutline}
              {d.puzzle ? ` · ${s.solved.includes(d.puzzle.id) ? s.t.solved : s.t.unsolved}` : ''}</Body>
          </Card>
        );
      })}
    </Screen>
  );
}
