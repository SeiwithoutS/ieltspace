import { useEffect, useRef, useState } from 'react';
import { apiFetch } from '../shared/api';
import type { GoalValues } from '../auth/study-goals';

export const skillNames = { LISTENING: 'Listening', READING: 'Reading', WRITING: 'Writing', SPEAKING: 'Speaking' } as const;
export type LearnerSkill = keyof typeof skillNames;
export type ResultKind = 'all' | 'band' | 'practice';
export const resultGroups = { LR: ['LISTENING', 'READING'], WS: ['WRITING', 'SPEAKING'] } as const;
export type ResultGroup = keyof typeof resultGroups;
export type DashboardRange = 7 | 30;
export type LatestBands = Partial<Record<LearnerSkill, { band: number; date: string }>>;
export type BandAverage = { average: number; count: number; latest: number; previous: number | null };
export type LearnerDashboard = {
  practice: number;
  flashcards: number;
  reviewedWords: number;
  days: { date: string; practice: number; flashcards: number }[];
  skills: Partial<Record<LearnerSkill, number>>;
  latestBands?: LatestBands;
  bandAverages?: Partial<Record<LearnerSkill, BandAverage>>;
};

export type LearnerActivityCalendar = {
  startDate: string;
  endDate: string;
  years: number[];
  days: LearnerDashboard['days'];
};

export type LearningProgress = {
  today: string;
  nextDayAt: string;
  goal: GoalValues | null;
  todaySessions: number;
  todayGoalSessions: number;
  currentStreak: number;
  longestStreak: number;
  checkedInToday: boolean;
  checkInDays: { date: string; checkedIn: boolean }[];
  flashcards: { sessions: number; reviewedWords: number; forgottenWords: number };
};

export type StudyResult = {
  id: string;
  title: string;
  completedAt: string;
  skill: LearnerSkill;
  form: 'ACADEMIC' | 'GENERAL' | null;
  scope: 'FULL_EXAM' | 'FULL_SKILL' | 'SECTION' | 'QUESTION_GROUP';
  band: number | null;
  /** Writing/Speaking: band lấy từ điểm Giáo viên đã công bố hoặc từ chấm AI (chỉ để tham khảo). */
  bandSource?: 'TEACHER' | 'AI' | null;
  accuracy: number | null;
  correct: number | null;
  total: number | null;
  // Chỉ có ở bài Writing/Speaking; API cũ chưa trả thì coi như không có (undefined hoặc null).
  contentStatus?: 'AVAILABLE' | 'HELD' | 'EXPIRED' | 'DELETED' | null;
  contentExpiresAt?: string | null;
  grading?: {
    id?: string | null;
    status: 'WAITING_ASSIGNMENT' | 'ASSIGNED' | 'COMPLETED' | 'CANCELLED' | null;
    cancelReason?: string | null;
    assignmentDeadlineAt?: string | null;
  } | null;
  published?: boolean;
  recordingCount?: number;
  attemptMode?: 'REAL' | 'PRACTICE' | null;
  sections?: number[] | null;
};

export function getStudyDashboard(days: DashboardRange) {
  return apiFetch<LearnerDashboard>(`/learner/dashboard?days=${days}`);
}

export function getStudyActivityCalendar(year?: number) {
  return apiFetch<LearnerActivityCalendar>(year === undefined ? '/learner/activity-calendar' : `/learner/activity-calendar?year=${year}`);
}

type ResultFilters = { kind: ResultKind | 'recent'; skill?: LearnerSkill; group?: ResultGroup; limit: number };

export function getStudyResults(filters: ResultFilters & { before?: string }) {
  const params = new URLSearchParams({ kind: filters.kind, limit: String(filters.limit) });
  if (filters.skill) params.set('skill', filters.skill);
  if (filters.group) params.set('group', filters.group);
  if (filters.before) params.set('before', filters.before);
  return apiFetch<{ items: StudyResult[]; nextCursor: string | null }>(`/learner/results?${params}`);
}

export function useStudyResults({ kind, skill, group, limit }: ResultFilters) {
  const [items, setItems] = useState<StudyResult[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [request, setRequest] = useState<{ before?: string }>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    void getStudyResults({ kind, skill, group, limit, before: request.before }).then(result => {
      if (!active) return;
      setItems(current => request.before ? [...current, ...result.items] : result.items);
      setNext(result.nextCursor);
    }).catch(() => { if (active) setError('Chưa tải được lịch sử kết quả.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [request, kind, skill, group, limit]);

  return { items, loading, error, next,
    retry: () => setRequest(current => ({ ...current })),
    reload: () => setRequest({}),
    loadMore: () => { if (next && !loading) setRequest({ before: next }); },
  };
}

const progressChangedEvent = 'ielts:learner-progress-changed';

let pendingProgress: { userId: string; request: Promise<LearningProgress> } | undefined;

function readProgress(userId: string) {
  if (pendingProgress?.userId === userId) return pendingProgress.request;
  const request = apiFetch<LearningProgress>('/learner/progress').finally(() => {
    if (pendingProgress?.request === request) pendingProgress = undefined;
  });
  pendingProgress = { userId, request };
  return request;
}

export function notifyLearningProgressChanged() {
  pendingProgress = undefined;
  window.dispatchEvent(new Event(progressChangedEvent));
}

export function useLearningProgress(userId: string) {
  const [state, setState] = useState<{ userId: string; data: LearningProgress | null; error: string }>({ userId, data: null, error: '' });
  const [revision, setRevision] = useState(0);
  const readVersion = useRef(0);
  const scheduleNext = useRef<(data: LearningProgress) => void>();
  const instanceId = useRef(Math.random());

  useEffect(() => {
    function onChanged(event: Event) {
      if ((event as CustomEvent<number>).detail !== instanceId.current) setRevision(value => value + 1);
    }
    window.addEventListener(progressChangedEvent, onChanged);
    return () => window.removeEventListener(progressChangedEvent, onChanged);
  }, []);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    let pending = false;
    let timer: number | undefined;
    async function load() {
      if (pending) return;
      pending = true;
      const version = ++readVersion.current;
      try {
        const data = await readProgress(userId);
        if (!active || version !== readVersion.current) return;
        setState({ userId, data, error: '' });
        schedule(data);
      } catch {
        if (active && version === readVersion.current) setState({ userId, data: null, error: 'Chưa tải được tiến độ học.' });
      } finally { pending = false; }
    }
    function schedule(data: LearningProgress) {
      window.clearTimeout(timer);
      // Use the server's remaining Vietnam calendar day rather than the device's time zone.
      const delay = Date.parse(data.nextDayAt) - Date.now();
      timer = window.setTimeout(load, Math.min(86_400_000, Math.max(30_000, delay + 1000)));
    }
    scheduleNext.current = schedule;
    function onVisible() { if (document.visibilityState === 'visible') void load(); }
    void load();
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      active = false;
      scheduleNext.current = undefined;
      window.clearTimeout(timer);
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [userId, revision]);

  async function checkIn() {
    const data = await apiFetch<LearningProgress>('/learner/check-in', { method: 'POST', json: { ownerId: userId } });
    readVersion.current++;
    if (pendingProgress?.userId === userId) pendingProgress = undefined;
    setState({ userId, data, error: '' });
    scheduleNext.current?.(data);
    window.dispatchEvent(new CustomEvent(progressChangedEvent, { detail: instanceId.current }));
  }

  function updateGoal(goal: GoalValues) {
    readVersion.current++;
    setState(current => current.userId === userId && current.data ? {
      userId, data: { ...current.data, goal, todayGoalSessions: goal.dailySessions }, error: '',
    } : current);
    notifyLearningProgressChanged();
  }

  const visible = userId && state.userId === userId ? state : { data: null, error: '' };
  return { data: visible.data, error: visible.error, checkIn, updateGoal, reload: () => setRevision(value => value + 1),
    retry: () => { setState({ userId, data: null, error: '' }); setRevision(value => value + 1); } };
}
