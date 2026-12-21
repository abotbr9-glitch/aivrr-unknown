import React, { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, Text, View } from 'react-native';
import { Body, Btn, Card, Field, Screen } from '../components/ui';
import { useStore } from '../store';
import { season } from '../data/season';
import { colors, radius, spacing } from '../theme';
import type { BoardCard } from '../types';

const CARD_W = 118; const CARD_H = 64;

function DraggableCard({ card, selected, onMove, onTap }: {
  card: BoardCard; selected: boolean; onMove: (id: string, x: number, y: number) => void; onTap: (id: string) => void;
}) {
  const start = useRef({ x: card.x, y: card.y });
  const moved = useRef(false);
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { start.current = { x: card.x, y: card.y }; moved.current = false; },
    onPanResponderMove: (_e: any, g: any) => {
      if (Math.abs(g.dx) + Math.abs(g.dy) > 6) moved.current = true;
      onMove(card.id, Math.max(0, start.current.x + g.dx), Math.max(0, start.current.y + g.dy));
    },
    onPanResponderRelease: () => { if (!moved.current) onTap(card.id); },
  }), [card.id, card.x, card.y, onMove, onTap]);
  return (
    <View {...responder.panHandlers}
      style={{ position: 'absolute', left: card.x, top: card.y, width: CARD_W, minHeight: CARD_H,
        backgroundColor: colors.secondary, borderRadius: radius.sm, padding: 8,
        borderWidth: selected ? 2 : 1, borderColor: selected ? colors.gold : colors.border }}>
      <Text style={{ color: card.kind === 'character' ? colors.gold : colors.text, fontSize: 12, fontWeight: '700' }}>{card.label}</Text>
      <Text style={{ color: colors.muted, fontSize: 10 }}>{card.kind}</Text>
    </View>
  );
}

export function BoardScreen() {
  const s = useStore(); const ar = s.lang === 'ar';
  const [selected, setSelected] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [zoom, setZoom] = useState(1);
  const cards = s.boardCards;
  const byId = (id: string) => cards.find((c) => c.id === id);

  const seedBoard = () => {
    const seeded: BoardCard[] = [
      ...season.characters.slice(0, 4).map((ch, i) => ({
        id: `char-${ch.id}`, kind: 'character' as const,
        label: ar ? ch.name_ar : ch.name_en, x: 10 + (i % 2) * 170, y: 10 + Math.floor(i / 2) * 110,
      })),
      ...season.days.slice(0, 4).map((d, i) => ({
        id: `day-${d.day}`, kind: 'evidence' as const,
        label: `${s.t.day} ${d.day}: ${ar ? d.title_ar : d.title_en}`, x: 10 + (i % 2) * 170, y: 240 + Math.floor(i / 2) * 110,
      })),
    ];
    s.update({ boardCards: seeded, boardLinks: [] });
  };

  const move = (id: string, x: number, y: number) =>
    s.update({ boardCards: cards.map((c) => (c.id === id ? { ...c, x, y } : c)) });

  const tap = (id: string) => {
    if (!selected) { setSelected(id); return; }
    if (selected === id) { setSelected(null); return; }
    const exists = s.boardLinks.some((l) => (l.from === selected && l.to === id) || (l.from === id && l.to === selected));
    if (!exists) s.update({ boardLinks: [...s.boardLinks, { id: `l-${Date.now()}`, from: selected, to: id }] });
    setSelected(null);
  };

  return (
    <Screen title={s.t.board}>
      <Body muted>{s.t.connectBoard}. {ar ? 'اسحب البطاقات لتحريكها؛ يُحفظ عملك تلقائياً على الجهاز، وعلى حسابك بعد ربط الخادم.' : 'Drag cards to move them; work auto-saves on device, and to your account once the server is connected.'}</Body>
      {cards.length === 0 ? (
        <Btn label={ar ? 'ابدأ ببطاقات القضية' : 'Start with case cards'} onPress={seedBoard} />
      ) : (
        <View style={{ height: 520, backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, overflow: 'hidden', marginBottom: spacing.md }}>
          <View style={{ flex: 1, transform: [{ scale: zoom }] }}>
            {s.boardLinks.map((l) => {
              const a = byId(l.from); const b = byId(l.to);
              if (!a || !b) return null;
              const x1 = a.x + CARD_W / 2; const y1 = a.y + CARD_H / 2;
              const x2 = b.x + CARD_W / 2; const y2 = b.y + CARD_H / 2;
              const len = Math.hypot(x2 - x1, y2 - y1);
              const angle = Math.atan2(y2 - y1, x2 - x1);
              return (
                <View key={l.id} style={{ position: 'absolute', left: x1, top: y1, width: len, height: 2,
                  backgroundColor: colors.red, transform: [{ rotate: `${angle}rad` }], transformOrigin: '0 50%' } as any} />
              );
            })}
            {cards.map((c) => (
              <DraggableCard key={c.id} card={c} selected={selected === c.id} onMove={move} onTap={tap} />
            ))}
          </View>
        </View>
      )}
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <View style={{ flex: 1 }}><Btn label={`${s.t.zoom} +`} tone="ghost" onPress={() => setZoom(Math.min(1.6, zoom + 0.2))} /></View>
        <View style={{ flex: 1 }}><Btn label={`${s.t.zoom} −`} tone="ghost" onPress={() => setZoom(Math.max(0.6, zoom - 0.2))} /></View>
      </View>
      <Field label={s.t.addNoteCard} value={note} onChangeText={setNote} placeholder={s.t.notePlaceholder} />
      <Btn label={s.t.addNoteCard} tone="ghost" onPress={() => {
        if (!note.trim()) return;
        s.update({ boardCards: [...cards, { id: `note-${Date.now()}`, kind: 'note', label: note.trim(), x: 20, y: 430 }] });
        setNote('');
      }} />
      {s.boardLinks.length > 0 ? (
        <Btn label={ar ? 'حذف كل الروابط' : 'Remove all links'} tone="red" onPress={() => s.update({ boardLinks: [] })} />
      ) : null}
      <Card><Body muted>{cards.length} {ar ? 'بطاقة' : 'cards'} · {s.boardLinks.length} {ar ? 'رابط' : 'links'}</Body></Card>
    </Screen>
  );
}
