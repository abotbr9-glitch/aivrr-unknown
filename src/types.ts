export type Lang = 'ar' | 'en';

export type Route =
  | 'splash' | 'onboarding' | 'login' | 'register' | 'resetPassword'
  | 'home' | 'discover' | 'caseDetail' | 'chapterDetail' | 'evidenceList'
  | 'documentViewer' | 'imageViewer' | 'audioPlayer' | 'videoPlayer'
  | 'puzzle' | 'hints' | 'board' | 'theories' | 'theoryDetail' | 'comments'
  | 'teams' | 'createTeam' | 'teamDetail' | 'teamChat' | 'directMessages'
  | 'profile' | 'achievements' | 'leaderboard' | 'store' | 'premium'
  | 'purchases' | 'notifications' | 'settings' | 'privacy' | 'support'
  | 'report' | 'caseEnd' | 'finalReveal' | 'emptyState' | 'errorState';

export interface EvidenceItem {
  id: string; type: string;
  title_en: string; title_ar: string; body_en: string; body_ar: string;
  asset?: string;
}
export interface PuzzleItem {
  id: string; question_en: string; question_ar: string;
  hints_en: string[]; hints_ar: string[]; points: number; answer_hash: string;
}
export interface DayItem {
  day: number; chapter: number; status: string;
  title_en: string; title_ar: string; event_en: string; event_ar: string;
  evidence: EvidenceItem[]; puzzle: PuzzleItem | null;
  planned_evidence?: string[];
}
export interface ChapterItem {
  id: number; day_from: number; day_to: number;
  title_en: string; title_ar: string; summary_en: string; summary_ar: string;
}
export interface Theory { id: string; title: string; body: string; author: string; votes: number; createdAt: number; spoiler: boolean }
export interface CommentItem { id: string; theoryId: string; author: string; body: string; createdAt: number }
export interface Team { id: string; name: string; description: string; members: string[]; points: number; leader: string }
export interface BoardCard { id: string; label: string; x: number; y: number; kind: 'evidence' | 'character' | 'note' }
export interface BoardLink { id: string; from: string; to: string }
export interface AppNotification { id: string; title_en: string; title_ar: string; body_en: string; body_ar: string; read: boolean; createdAt: number }
