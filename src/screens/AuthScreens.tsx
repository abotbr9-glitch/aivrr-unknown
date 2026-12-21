import React, { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { Body, Btn, Card, Field, Screen, styles } from '../components/ui';
import { useStore } from '../store';
import { colors, spacing } from '../theme';
import { api } from '../services/api';
import { validEmail } from '../lib/logic';

export function SplashScreen() {
  const s = useStore();
  useEffect(() => {
    const id = setTimeout(() => s.go(s.onboarded ? 'home' : 'onboarding'), 1400);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: spacing.lg }}>
      <Image source={require('../../assets/icon.png')} style={{ width: 170, height: 170, borderRadius: 36 }} />
      <Text style={{ color: colors.text, fontSize: 40, letterSpacing: 10, fontWeight: '800', marginTop: spacing.lg }}>AIVRR</Text>
      <Text style={{ color: colors.gold, fontSize: 15, marginTop: spacing.sm }}>{s.t.tagline}</Text>
      <Text style={{ color: colors.muted, marginTop: spacing.xl }}>THE UNKNOWN</Text>
    </View>
  );
}

export function OnboardingScreen() {
  const s = useStore();
  const [step, setStep] = useState(0);
  const texts = [s.t.onboarding1, s.t.onboarding2, s.t.onboarding3];
  return (
    <Screen showBack={false}>
      <Image source={require('../../assets/cover-last-signal.png')} style={{ width: '100%', height: 300, borderRadius: 18, marginBottom: spacing.lg }} />
      <Card><Body>{texts[step]}</Body></Card>
      <Btn label={step < 2 ? s.t.continue : s.t.startInvestigating}
        onPress={() => { if (step < 2) setStep(step + 1); else { s.update({ onboarded: true }); s.go('login'); } }} />
      <Btn label={s.t.language + ': ' + (s.lang === 'ar' ? 'English' : 'العربية')} tone="ghost"
        onPress={() => s.update({ lang: s.lang === 'ar' ? 'en' : 'ar' })} />
    </Screen>
  );
}

function useAuthForm() {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [username, setUsername] = useState(''); const [msg, setMsg] = useState('');
  return { email, setEmail, password, setPassword, username, setUsername, msg, setMsg };
}

export function LoginScreen() {
  const s = useStore(); const f = useAuthForm();
  const submit = async () => {
    if (!validEmail(f.email)) return f.setMsg(s.lang === 'ar' ? 'بريد غير صحيح.' : 'Invalid email.');
    if (f.password.length < 6) return f.setMsg(s.lang === 'ar' ? 'كلمة المرور 6 أحرف على الأقل.' : 'Password needs 6+ characters.');
    const r = await api.signIn(f.email, f.password);
    if (r.ok) { s.go('home'); return; }
    if (r.reason === 'supabase_not_configured') {
      s.update({ username: s.username || f.email.split('@')[0] });
      f.setMsg(s.t.demoMode); s.go('home'); return;
    }
    f.setMsg(r.reason);
  };
  return (
    <Screen title={s.t.login}>
      <Field label={s.t.email} value={f.email} onChangeText={f.setEmail} placeholder="you@example.com" />
      <Field label={s.t.password} value={f.password} onChangeText={f.setPassword} secure />
      {f.msg ? <Body muted>{f.msg}</Body> : null}
      <Btn label={s.t.login} onPress={submit} />
      <Btn label={s.t.signInApple} tone="ghost" onPress={() => f.setMsg(s.t.serverNeeded)} />
      <Btn label={s.t.register} tone="ghost" onPress={() => s.go('register')} />
      <Btn label={s.t.forgot} tone="ghost" onPress={() => s.go('resetPassword')} />
    </Screen>
  );
}

export function RegisterScreen() {
  const s = useStore(); const f = useAuthForm();
  const submit = async () => {
    if (f.username.trim().length < 3) return f.setMsg(s.lang === 'ar' ? 'اسم المستخدم 3 أحرف على الأقل.' : 'Username needs 3+ characters.');
    if (!validEmail(f.email)) return f.setMsg(s.lang === 'ar' ? 'بريد غير صحيح.' : 'Invalid email.');
    if (f.password.length < 6) return f.setMsg(s.lang === 'ar' ? 'كلمة المرور 6 أحرف على الأقل.' : 'Password needs 6+ characters.');
    const r = await api.signUp(f.email, f.password, f.username.trim());
    if (r.ok || r.reason === 'supabase_not_configured') {
      s.update({ username: f.username.trim() });
      if (!r.ok) f.setMsg(s.t.demoMode);
      s.go('home'); return;
    }
    f.setMsg(r.reason);
  };
  return (
    <Screen title={s.t.register}>
      <Field label={s.t.username} value={f.username} onChangeText={f.setUsername} />
      <Field label={s.t.email} value={f.email} onChangeText={f.setEmail} placeholder="you@example.com" />
      <Field label={s.t.password} value={f.password} onChangeText={f.setPassword} secure />
      {f.msg ? <Body muted>{f.msg}</Body> : null}
      <Btn label={s.t.register} onPress={submit} />
      <Btn label={s.t.signInApple} tone="ghost" onPress={() => f.setMsg(s.t.serverNeeded)} />
    </Screen>
  );
}

export function ResetPasswordScreen() {
  const s = useStore(); const f = useAuthForm();
  const submit = async () => {
    if (!validEmail(f.email)) return f.setMsg(s.lang === 'ar' ? 'بريد غير صحيح.' : 'Invalid email.');
    const r = await api.resetPassword(f.email);
    f.setMsg(r.ok ? (s.lang === 'ar' ? 'أُرسل رابط الاستعادة.' : 'Reset link sent.') : (r.reason === 'supabase_not_configured' ? s.t.serverNeeded : r.reason));
  };
  return (
    <Screen title={s.t.forgot}>
      <Field label={s.t.email} value={f.email} onChangeText={f.setEmail} placeholder="you@example.com" />
      {f.msg ? <Body muted>{f.msg}</Body> : null}
      <Btn label={s.t.reset} onPress={submit} />
    </Screen>
  );
}
