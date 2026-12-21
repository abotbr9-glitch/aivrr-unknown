/** Pure, unit-testable logic shared by screens. */
export function normalizeAnswer(input: string): string {
  return input.trim().toUpperCase().replace(/\s+/g, ' ');
}

export function levelForPoints(points: number): { en: string; ar: string; next: number | null } {
  const levels = [
    { min: 0, en: 'Beginner', ar: 'مبتدئ' },
    { min: 300, en: 'Analyst', ar: 'محلل' },
    { min: 800, en: 'Investigator', ar: 'محقق' },
    { min: 1600, en: 'Professional Investigator', ar: 'محقق محترف' },
    { min: 3000, en: 'Evidence Expert', ar: 'خبير الأدلة' },
    { min: 5000, en: 'Master of Investigation', ar: 'سيد التحقيق' },
  ];
  let current = levels[0];
  let next: number | null = null;
  for (let i = 0; i < levels.length; i++) {
    if (points >= levels[i].min) {
      current = levels[i];
      next = i + 1 < levels.length ? levels[i + 1].min : null;
    }
  }
  return { en: current.en, ar: current.ar, next };
}

/** Demo/local unlock: day N unlocks N-1 days after the local start date.
 *  Production unlocks are decided by the server clock (unlock-evidence Edge Function + RLS). */
export function isDayUnlockedLocal(day: number, startISO: string, now: Date = new Date()): boolean {
  const start = new Date(startISO).getTime();
  if (Number.isNaN(start)) return day <= 1;
  return now.getTime() >= start + (day - 1) * 24 * 60 * 60 * 1000;
}

export function msUntilNextUnlock(startISO: string, now: Date = new Date()): number {
  const start = new Date(startISO).getTime();
  if (Number.isNaN(start)) return 0;
  const elapsedDays = Math.floor((now.getTime() - start) / 86400000);
  return Math.max(0, start + (elapsedDays + 1) * 86400000 - now.getTime());
}

export function formatCountdown(ms: number, lang: 'ar' | 'en'): string {
  const totalSec = Math.floor(ms / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (lang === 'ar') return `${d} يوم ${h} ساعة ${m} دقيقة ${s} ثانية`;
  return `${d}d ${h}h ${m}m ${s}s`;
}

export function validEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
