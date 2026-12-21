import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AppNotification, BoardCard, BoardLink, CommentItem, Lang, Route, Team, Theory } from './types';
import { strings, type Strings } from './i18n';
import { isServerConfigured } from './services/supabase';

export interface NavState { route: Route; params: Record<string, string> }

interface Persisted {
  lang: Lang; username: string; bio: string; onboarded: boolean;
  solved: string[]; points: number; hintsUsed: Record<string, number>;
  notes: Record<string, string>; theories: Theory[]; comments: CommentItem[];
  teams: Team[]; joinedTeams: string[]; boardCards: BoardCard[]; boardLinks: BoardLink[];
  notifications: AppNotification[]; reports: { target: string; reason: string; at: number }[];
  settings: { sound: boolean; motion: boolean; push: boolean };
  seasonStartISO: string; savedCases: string[]; teamMessages: Record<string, { author: string; body: string; at: number }[]>;
  directMessages: { author: string; body: string; at: number }[];
}

const KEY = 'aivrr-state-v1';
const seedNotifications: AppNotification[] = [
  { id: 'n1', read: false, createdAt: Date.now(),
    title_en: 'Welcome to AIVRR', title_ar: 'أهلاً بك في AIVRR',
    body_en: 'Local demo notification. Real push arrives after APNs + server setup.',
    body_ar: 'إشعار محلي تجريبي. الإشعارات الحقيقية تصل بعد إعداد APNs والخادم.' },
];
const seedTeams: Team[] = [
  { id: 'seed-team-1', name: 'SEED — Night Archive', description: 'Seed team for layout testing; real teams live on the server.', members: ['seed'], points: 0, leader: 'seed' },
];

const defaults: Persisted = {
  lang: 'ar', username: '', bio: '', onboarded: false,
  solved: [], points: 0, hintsUsed: {}, notes: {}, theories: [], comments: [],
  teams: seedTeams, joinedTeams: [], boardCards: [], boardLinks: [],
  notifications: seedNotifications, reports: [],
  settings: { sound: true, motion: true, push: true },
  seasonStartISO: new Date().toISOString(), savedCases: [], teamMessages: {}, directMessages: [],
};

interface Store extends Persisted {
  t: Strings; serverConfigured: boolean;
  nav: NavState; go: (route: Route, params?: Record<string, string>) => void; back: () => void;
  update: (patch: Partial<Persisted>) => void;
  addPoints: (n: number) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Persisted>(defaults);
  const [stack, setStack] = useState<NavState[]>([{ route: 'splash', params: {} }]);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((raw) => {
      if (raw) { try { setState({ ...defaults, ...JSON.parse(raw) }); } catch { /* keep defaults */ } }
    }).catch(() => undefined);
  }, []);

  const update = (patch: Partial<Persisted>) => {
    setState((prev) => {
      const next = { ...prev, ...patch };
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => undefined);
      return next;
    });
  };

  const value = useMemo<Store>(() => ({
    ...state,
    t: strings[state.lang],
    serverConfigured: isServerConfigured(),
    nav: stack[stack.length - 1],
    go: (route, params = {}) => setStack((s) => [...s, { route, params }]),
    back: () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)),
    update,
    addPoints: (n) => update({ points: state.points + n }),
  }), [state, stack]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext<Store | null>(Ctx);
  if (!s) throw new Error('useStore outside StoreProvider');
  return s;
}
