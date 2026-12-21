import seasonJson from '../../content/the-last-signal/season.json';
import type { ChapterItem, DayItem } from '../types';

/**
 * Bundled season content. Contains NO puzzle solutions and NO final solution —
 * only SHA-256 answer hashes for offline demo checking. Production content and
 * answers live on the server; locked evidence is never shipped unlocked.
 * All 60 days are written; the sealed final solution text is server-only
 * (hash in supabase/seed-private/final-seal.json) and never shipped here.
 */
export const season = seasonJson as unknown as {
  id: string; title_en: string; title_ar: string; duration_days: number;
  written_days: number; outline_days: number;
  synopsis_en: string; synopsis_ar: string;
  characters: { id: string; name_en: string; name_ar: string; role_en: string; role_ar: string }[];
  chapters: ChapterItem[]; days: DayItem[];
};

/** Seed/demo catalogue entries shown before the server catalogue exists.
 *  Clearly demo data: participant counts are NOT real users. */
export const seedCases = [
  {
    id: 'the-last-signal', status: 'active' as const, difficulty: 3, durationDays: 60,
    title_en: 'THE LAST SIGNAL', title_ar: 'الإشارة الأخيرة',
    desc_en: season.synopsis_en, desc_ar: season.synopsis_ar, demoParticipants: 0,
  },
  {
    id: 'seed-upcoming', status: 'upcoming' as const, difficulty: 2, durationDays: 30,
    title_en: 'SEED: The Glass Observatory', title_ar: 'بذرة: المرصد الزجاجي',
    desc_en: 'Seed catalogue entry for layout testing. Not a real announced case.',
    desc_ar: 'قيد بذرة لاختبار التخطيط. ليست قضية حقيقية معلنة.', demoParticipants: 0,
  },
  {
    id: 'seed-completed', status: 'completed' as const, difficulty: 1, durationDays: 14,
    title_en: 'SEED: The Ninth Key', title_ar: 'بذرة: المفتاح التاسع',
    desc_en: 'Seed catalogue entry for layout testing. Not a real completed case.',
    desc_ar: 'قيد بذرة لاختبار التخطيط. ليست قضية مكتملة حقيقية.', demoParticipants: 0,
  },
];
