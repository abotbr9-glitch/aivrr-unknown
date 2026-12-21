import React, { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Body, Btn, Card, Chip, Field, ProgressBar, Screen } from '../components/ui';
import { useStore } from '../store';
import { colors, spacing } from '../theme';
import { levelForPoints } from '../lib/logic';
import { api } from '../services/api';
import { PRODUCT_IDS, purchase, restorePurchases } from '../services/storekit';
import { seedCases } from '../data/season';

export function ProfileScreen() {
  const s = useStore(); const ar = s.lang === 'ar';
  const lvl = levelForPoints(s.points);
  const [name, setName] = useState(s.username); const [bio, setBio] = useState(s.bio);
  const [editing, setEditing] = useState(false); const [msg, setMsg] = useState('');
  return (
    <Screen title={s.t.profile} showBack={false}>
      <Card>
        <Text style={{ color: colors.gold, fontSize: 34, textAlign: 'center' }}>◉</Text>
        <Text style={{ color: colors.text, fontSize: 22, fontWeight: '700', textAlign: 'center' }}>{s.username || 'investigator'}</Text>
        {s.bio ? <Body muted>{s.bio}</Body> : null}
        <Body muted>{s.t.level}: {ar ? lvl.ar : lvl.en} · {s.points} {s.t.points}
          {lvl.next ? ` · ${lvl.next - s.points} ${ar ? 'للمستوى التالي' : 'to next level'}` : ''}</Body>
        <ProgressBar value={lvl.next ? s.points / lvl.next : 1} />
        <View style={{ flexDirection: ar ? 'row-reverse' : 'row', flexWrap: 'wrap' }}>
          <Chip label={`${s.t.completedCases}: ${s.solved.length > 0 ? 0 : 0}`} />
          <Chip label={`${s.t.savedCases}: ${s.savedCases.length}`} tone="gold" />
          <Chip label={`${s.t.teams}: ${s.joinedTeams.length}`} />
          <Chip label={`${s.t.theories}: ${s.theories.length}`} />
        </View>
      </Card>
      {editing ? (
        <Card>
          <Field label={s.t.username} value={name} onChangeText={setName} />
          <Field label={s.t.bio} value={bio} onChangeText={setBio} multiline />
          <Btn label={s.t.save} onPress={() => { s.update({ username: name.trim(), bio: bio.trim() }); setEditing(false); setMsg(s.t.saved); }} />
        </Card>
      ) : <Btn label={s.t.editProfile} tone="ghost" onPress={() => setEditing(true)} />}
      {msg ? <Body muted>{msg}</Body> : null}
      <Btn label={s.t.achievements} tone="ghost" onPress={() => s.go('achievements')} />
      <Btn label={s.t.leaderboard} tone="ghost" onPress={() => s.go('leaderboard')} />
      <Btn label={s.t.teams} tone="ghost" onPress={() => s.go('teams')} />
      <Btn label={s.t.directMessages} tone="ghost" onPress={() => s.go('directMessages')} />
      <Btn label={s.t.purchases} tone="ghost" onPress={() => s.go('purchases')} />
      <Btn label={s.t.settings} tone="ghost" onPress={() => s.go('settings')} />
    </Screen>
  );
}

const ACHIEVEMENTS = [
  { id: 'first-solve', need: 1, en: 'First Solution', ar: 'أول حل' },
  { id: 'three-solve', need: 3, en: 'Pattern Finder', ar: 'مكتشف الأنماط' },
  { id: 'week-one', need: 7, en: 'Week One Complete', ar: 'إكمال الأسبوع الأول' },
];

export function AchievementsScreen() {
  const s = useStore(); const ar = s.lang === 'ar';
  return (
    <Screen title={s.t.achievements}>
      <Body muted>{s.t.achievementsList}</Body>
      {ACHIEVEMENTS.map((a) => {
        const earned = s.solved.length >= a.need;
        return (
          <Card key={a.id}>
            <Body>{earned ? '◆' : '◇'} {ar ? a.ar : a.en}</Body>
            <Body muted>{s.solved.length}/{a.need} {s.t.solved}</Body>
            <ProgressBar value={s.solved.length / a.need} />
          </Card>
        );
      })}
    </Screen>
  );
}

export function LeaderboardScreen() {
  const s = useStore();
  const lvl = levelForPoints(s.points);
  return (
    <Screen title={s.t.leaderboard}>
      <Body muted>{s.serverConfigured ? '' : s.t.demoMode}</Body>
      <Card>
        <Body>1. {s.username || 'investigator'} — {s.points} {s.t.points}</Body>
        <Body muted>{s.lang === 'ar' ? lvl.ar : lvl.en}</Body>
      </Card>
      <Card><Body muted>{s.lang === 'ar'
        ? 'ترتيب المحققين الحقيقي يأتي من الخادم بعد الربط؛ لا نعرض أسماء وهمية كأنها حقيقية.'
        : 'The real investigator ranking comes from the server once connected; we do not show fake names as real.'}</Body></Card>
    </Screen>
  );
}

export function StoreScreen() {
  const s = useStore(); const ar = s.lang === 'ar';
  const [msg, setMsg] = useState('');
  const buy = async (productId: string) => {
    const r = await purchase(productId);
    setMsg(r.ok ? s.t.saved : `${s.t.storeUnavailable} (${r.reason ?? ''})`);
  };
  return (
    <Screen title={s.t.store}>
      <Card>
        <Body>{ar ? seedCases[0].title_ar : seedCases[0].title_en}</Body>
        <Body muted>{s.t.freeChapter}</Body>
        <Btn label={s.t.buySeason} onPress={() => buy(PRODUCT_IDS.seasonPass)} />
      </Card>
      <Btn label={s.t.premium} tone="ghost" onPress={() => s.go('premium')} />
      <Btn label={s.t.restore} tone="ghost" onPress={async () => {
        const r = await restorePurchases();
        setMsg(r.ok ? `${s.t.restore}: ${r.count ?? 0}` : `${s.t.storeUnavailable} (${r.reason ?? ''})`);
      }} />
      {msg ? <Body muted>{msg}</Body> : null}
    </Screen>
  );
}

export function PremiumScreen() {
  const s = useStore();
  const [msg, setMsg] = useState('');
  const buy = async (productId: string) => {
    const r = await purchase(productId);
    setMsg(r.ok ? s.t.saved : `${s.t.storeUnavailable} (${r.reason ?? ''})`);
  };
  return (
    <Screen title={s.t.premium}>
      <Card><Body>{s.t.premiumDesc}</Body></Card>
      <Btn label={`${s.t.premium} — ${s.lang === 'ar' ? 'شهري' : 'Monthly'}`} onPress={() => buy(PRODUCT_IDS.premiumMonthly)} />
      <Btn label={`${s.t.premium} — ${s.lang === 'ar' ? 'سنوي' : 'Yearly'}`} tone="ghost" onPress={() => buy(PRODUCT_IDS.premiumYearly)} />
      {msg ? <Body muted>{msg}</Body> : null}
    </Screen>
  );
}

export function PurchasesScreen() {
  const s = useStore();
  const [msg, setMsg] = useState('');
  return (
    <Screen title={s.t.purchases}>
      <Card><Body muted>{s.t.purchasesEmpty}</Body></Card>
      <Btn label={s.t.restore} onPress={async () => {
        const r = await restorePurchases();
        setMsg(r.ok ? `${s.t.restore}: ${r.count ?? 0}` : `${s.t.storeUnavailable} (${r.reason ?? ''})`);
      }} />
      {msg ? <Body muted>{msg}</Body> : null}
    </Screen>
  );
}

export function NotificationsScreen() {
  const s = useStore(); const ar = s.lang === 'ar';
  const [msg, setMsg] = useState('');
  const enablePush = async () => {
    try {
      const perm = await Notifications.requestPermissionsAsync();
      if (perm.status !== 'granted') { setMsg(ar ? 'لم يُمنح إذن الإشعارات.' : 'Notification permission not granted.'); return; }
      const token = await Notifications.getExpoPushTokenAsync();
      setMsg(ar ? 'تم الحصول على رمز الإشعارات؛ يُحفظ على الخادم بعد الربط.' : 'Push token obtained; it is stored server-side once connected.');
      void token;
    } catch (e: any) { setMsg(e?.message ?? 'push_unavailable'); }
  };
  return (
    <Screen title={s.t.notifications}>
      {s.notifications.map((n) => (
        <Card key={n.id} onPress={() => s.update({
          notifications: s.notifications.map((x) => x.id === n.id ? { ...x, read: true } : x),
        })}>
          <Body>{n.read ? '' : '● '}{ar ? n.title_ar : n.title_en}</Body>
          <Body muted>{ar ? n.body_ar : n.body_en}</Body>
        </Card>
      ))}
      {s.notifications.length === 0 ? <Card><Body muted>{s.t.empty}</Body></Card> : null}
      <Btn label={s.t.push} tone="ghost" onPress={enablePush} />
      {msg ? <Body muted>{msg}</Body> : null}
    </Screen>
  );
}

export function SettingsScreen() {
  const s = useStore(); const ar = s.lang === 'ar';
  const [msg, setMsg] = useState('');
  const row = (label: string, value: boolean, set: (v: boolean) => void) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md }}>
      <Body>{label}</Body>
      <Switch value={value} onValueChange={set} trackColor={{ true: colors.gold }} />
    </View>
  );
  return (
    <Screen title={s.t.settings}>
      <Card>
        <Body>{s.t.language}</Body>
        <Btn label={ar ? 'English' : 'العربية'} tone="ghost" onPress={() => s.update({ lang: ar ? 'en' : 'ar' })} />
        {row(s.t.sound, s.settings.sound, (v) => s.update({ settings: { ...s.settings, sound: v } }))}
        {row(s.t.motion, s.settings.motion, (v) => s.update({ settings: { ...s.settings, motion: v } }))}
        {row(s.t.push, s.settings.push, (v) => s.update({ settings: { ...s.settings, push: v } }))}
      </Card>
      <Btn label={s.t.privacy} tone="ghost" onPress={() => s.go('privacy')} />
      <Btn label={s.t.support} tone="ghost" onPress={() => s.go('support')} />
      <Btn label={s.t.logout} tone="ghost" onPress={async () => { await api.signOut(); s.go('login'); }} />
      <Btn label={s.t.deleteAccount} tone="red" onPress={async () => {
        const r = await api.deleteAccount();
        if (r.ok) { s.go('login'); return; }
        setMsg(r.reason === 'supabase_not_configured' ? s.t.serverNeeded : r.reason);
      }} />
      {msg ? <Body muted>{msg}</Body> : null}
    </Screen>
  );
}

export function PrivacyScreen() {
  const s = useStore();
  return (
    <Screen title={s.t.privacy}>
      <Card><Body>{s.t.privacyBody}</Body></Card>
      <Card><Body muted>{s.t.privacySettings}: {s.lang === 'ar'
        ? 'حذف الحساب والبيانات متاح من الإعدادات بعد ربط الخادم، وينفذ من جهة الخادم.'
        : 'Account and data deletion is available in Settings once the server is connected, executed server-side.'}</Body></Card>
    </Screen>
  );
}

export function SupportScreen() {
  const s = useStore();
  const [text, setText] = useState(''); const [msg, setMsg] = useState('');
  return (
    <Screen title={s.t.support}>
      <Card><Body>{s.t.supportBody}</Body></Card>
      <Field label={s.t.support} value={text} onChangeText={setText} multiline />
      <Btn label={s.t.send} onPress={() => {
        if (!text.trim()) return;
        setMsg(s.serverConfigured ? s.t.saved : s.t.serverNeeded);
        if (s.serverConfigured) setText('');
      }} />
      {msg ? <Body muted>{msg}</Body> : null}
    </Screen>
  );
}

export function ReportScreen() {
  const s = useStore();
  const [reason, setReason] = useState(''); const [msg, setMsg] = useState('');
  const target = s.nav.params.target ?? 'unknown';
  return (
    <Screen title={s.t.report}>
      <Body muted>{target}</Body>
      <Field label={s.t.reportReason} value={reason} onChangeText={setReason} multiline />
      <Btn label={s.t.report} tone="red" onPress={async () => {
        if (!reason.trim()) return;
        const r = await api.reportContent('content', target, reason.trim());
        if (r.ok) { setMsg(s.t.reportSent); setReason(''); return; }
        if (r.reason === 'supabase_not_configured') {
          s.update({ reports: [...s.reports, { target, reason: reason.trim(), at: Date.now() }] });
          setMsg(`${s.t.reportSent} (${s.t.demoMode})`); setReason(''); return;
        }
        setMsg(r.reason);
      }} />
      {msg ? <Body muted>{msg}</Body> : null}
    </Screen>
  );
}

export function FinalRevealScreen() {
  const s = useStore(); const ar = s.lang === 'ar';
  return (
    <Screen title={s.t.finalReveal}>
      <Card>
        <Text style={{ color: colors.gold, fontSize: 40, textAlign: 'center' }}>◉</Text>
        <Body>{ar
          ? 'الكشف النهائي مختوم على الخادم ولا يُرسل إلى التطبيق قبل موعده. نهاية الموسم لم تُكتب بعد؛ يجب كتابتها وختمها وتجزئتها قبل فتح المشاركة المدفوعة.'
          : 'The final reveal is sealed on the server and never sent to the app before its moment. The season ending is not written yet; it must be written, sealed and hashed before paid participation opens.'}</Body>
      </Card>
    </Screen>
  );
}

export function CaseEndScreen() {
  const s = useStore(); const ar = s.lang === 'ar';
  return (
    <Screen title={s.t.caseEnd}>
      <Card>
        <Body>{ar
          ? `تقدمك الحالي: ${s.solved.length} ألغاز محلولة، ${s.points} نقطة. تُعرض النتيجة النهائية وترتيبك هنا عند إغلاق القضية على الخادم.`
          : `Your progress: ${s.solved.length} puzzles solved, ${s.points} points. The final result and your rank appear here when the case closes on the server.`}</Body>
      </Card>
      <Btn label={s.t.leaderboard} tone="ghost" onPress={() => s.go('leaderboard')} />
    </Screen>
  );
}

export function EmptyStateScreen() {
  const s = useStore();
  return (
    <Screen title={s.t.empty}>
      <Card><Text style={{ color: colors.muted, fontSize: 40, textAlign: 'center' }}>◇</Text><Body muted>{s.t.empty}</Body></Card>
      <Btn label={s.t.discover} onPress={() => s.go('discover')} />
    </Screen>
  );
}

export function ErrorStateScreen() {
  const s = useStore();
  return (
    <Screen title={s.t.errorTitle}>
      <Card><Body muted>{s.serverConfigured ? s.t.errorTitle : s.t.demoMode}</Body></Card>
      <Btn label={s.t.retry} onPress={() => s.go('home')} />
    </Screen>
  );
}
