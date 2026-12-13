import { useEffect, useRef, useState } from 'react';
import { compareRecordingIds } from '../attempts/recording-files';
import { ApiError } from '../shared/api';
import { useGradingBalance } from './grading';
import { fetchJob, mainMode, pollDelay, type Job, type Mode, type TranscriptSource } from './ai-feedback-api';

export function describeError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 403) return 'Hãy đăng nhập bằng tài khoản đã làm bài.';
    if (error.status === 404) return 'Không tìm thấy bài luyện của tài khoản này.';
    if (error.status === 410) return 'Bài mẫu đã hết hạn lưu.';
    if (error.code === 'FEEDBACK_PROVIDER_UNAVAILABLE') return 'Dịch vụ chấm AI chưa sẵn sàng.';
    if (error.status === 0 || error.status === 409 || error.code === 'INVALID_FEEDBACK_RESPONSE') {
      return error.message;
    }
  }
  return 'Chưa đọc được trạng thái chấm AI. Hãy kiểm tra kết nối rồi thử lại.';
}

function gradingUnavailable(error: unknown) {
  return error instanceof ApiError && (error.status === 0 || error.status === 429 || error.status >= 500);
}

type Balance = ReturnType<typeof useGradingBalance>;

/** Đọc, theo dõi và gửi một job chấm AI. `archived` chỉ đọc một lần (kết quả cũ của các chế độ đã ngừng). */
export function useAiFeedbackJob({ attempt, mode, balance, enabled = true, hasContent = false, restoration, setRestoration, setArchiveRows }: {
  attempt: string; mode: Mode; balance: Balance; enabled?: boolean; hasContent?: boolean;
  restoration?: Job; setRestoration?: (job: Job | undefined) => void;
  setArchiveRows?: (rows: TranscriptSource[] | undefined) => void;
}) {
  const [job, setJob] = useState<Job>();
  const [restoreError, setRestoreError] = useState('');
  const [reading, setReading] = useState(enabled);
  const [sending, setSending] = useState(false);
  const [readError, setReadError] = useState('');
  const [sendError, setSendError] = useState('');
  const [showFailure, setShowFailure] = useState(false);
  const [check, setCheck] = useState(0);
  const [visible, setVisible] = useState(!document.hidden);
  const submitting = useRef(false);
  const shownFailedJob = useRef<string | null>(null);
  const archived = mode === 'SPEAKING_AUDIO' || mode === 'SPEAKING_AZURE';
  const exhausted = !!balance.credits && balance.credits.free.count + balance.credits.bonus.count === 0;

  useEffect(() => {
    const syncVisibility = () => setVisible(!document.hidden);
    const restore = (event: PageTransitionEvent) => { if (event.persisted) setCheck(value => value + 1); };
    document.addEventListener('visibilitychange', syncVisibility);
    window.addEventListener('pageshow', restore);
    return () => {
      document.removeEventListener('visibilitychange', syncVisibility);
      window.removeEventListener('pageshow', restore);
    };
  }, []);

  useEffect(() => {
    if (!enabled || !visible || sending) return;
    let current = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let retries = 0;
    let restorationReadFailures = 0;
    async function read() {
      if (document.hidden) return;
      try {
        const next = await fetchJob(attempt, mode);
        if (!current) return;
        retries = 0;
        setJob(next);
        const savedArchiveRows = 'transcripts' in next ? next.transcripts : undefined;
        setArchiveRows?.(savedArchiveRows?.length ? savedArchiveRows : 'previousTranscript' in next ? next.previousTranscript?.transcripts : undefined);
        setReadError('');
        if (!archived && next.status === 'FAILED' && !(next.mode === 'WRITING_TEXT' && next.reason === 'BUDGET_EXHAUSTED') &&
          !(next.mode === 'SPEAKING_TRANSCRIPT' && next.retryable) &&
          shownFailedJob.current !== `${next.jobId}:${next.updatedAt}`) {
          shownFailedJob.current = `${next.jobId}:${next.updatedAt}`;
          setShowFailure(true);
        } else if (next.status !== 'FAILED' && next.status !== 'NOT_REQUESTED') {
          setShowFailure(false);
        }
        if (next.status !== 'NOT_REQUESTED') setSendError('');
        let delay = archived ? undefined : pollDelay(next);
        const hasTranscript = 'transcripts' in next && next.transcripts?.some(row => row.text);
        if (mode === 'SPEAKING_TRANSCRIPT' && (!hasContent || next.status === 'EXPIRED' || hasTranscript)) {
          setRestoration?.(undefined);
          setRestoreError('');
        } else if (mode === 'SPEAKING_TRANSCRIPT' && delay === undefined) {
          try {
            const saved = await fetchJob(attempt, 'SPEAKING_RETRANSCRIPTION');
            if (!current) return;
            restorationReadFailures = 0;
            if (saved.status !== 'NOT_REQUESTED') setRestoreError('');
            setRestoration?.(saved);
            delay = pollDelay(saved);
          } catch (error) {
            if (!current) return;
            if (error instanceof ApiError && (error.status === 404 || error.status === 410)) setRestoration?.(undefined);
            else if (restorationReadFailures++ < 3) delay = 3000;
            else setRestoreError('Chưa kiểm tra được bản chép lời phiên âm lại.');
          }
        }
        if (delay !== undefined) timer = setTimeout(() => void read(), delay);
      } catch (error) {
        if (!current) return;
        if (!archived && error instanceof ApiError && (error.status === 0 || (error.status >= 500 && error.code !== 'INVALID_FEEDBACK_RESPONSE')) && retries < 3) {
          setReadError('Mất kết nối khi đọc trạng thái. Hệ thống sẽ tự kiểm tra lại.');
          const delay = 2000 * 2 ** retries;
          retries++;
          timer = setTimeout(() => void read(), delay);
          return;
        }
        setJob(undefined);
        setArchiveRows?.(undefined);
        setRestoration?.(undefined);
        setReadError(describeError(error));
        if (!archived && gradingUnavailable(error)) setShowFailure(true);
      } finally {
        if (current) setReading(false);
      }
    }
    void read();
    return () => { current = false; clearTimeout(timer); };
  }, [attempt, mode, archived, enabled, hasContent, check, sending, visible, setRestoration, setArchiveRows]);

  function readAgain() {
    balance.reload();
    setSendError('');
    setRestoreError('');
    setReading(true);
    setCheck(value => value + 1);
  }

  const canRestore = restoration?.status === 'NOT_REQUESTED';
  const canSend = !restoration && !archived && hasContent && job?.status === 'NOT_REQUESTED' && !exhausted;
  const retryFailedAt = hasContent && !archived && job?.status === 'FAILED' && job.retryable ? job.updatedAt : undefined;

  /** Gửi yêu cầu mới hoặc chấm lại đúng yêu cầu lỗi đã dùng lượt. */
  async function submit() {
    if (!job || (!canSend && !canRestore && !retryFailedAt) || submitting.current || reading || readError) return;
    submitting.current = true;
    setSending(true);
    setSendError('');
    setRestoreError('');
    try {
      if (canRestore) setRestoration?.(await fetchJob(attempt, 'SPEAKING_RETRANSCRIPTION', true));
      else setJob(await fetchJob(attempt, mode, true, retryFailedAt));
    } catch (error) {
      if (canRestore) setRestoreError(describeError(error));
      else {
        setSendError(describeError(error));
        if (gradingUnavailable(error)) setShowFailure(true);
      }
    } finally {
      if (!canRestore) balance.reload();
      submitting.current = false;
      setSending(false);
    }
  }

  return { job, reading, sending, readError, sendError, restoreError, showFailure, setShowFailure, exhausted, archived,
    canRestore, canSend, retryFailedAt, readAgain, submit };
}

/** Gom bản chép lời đã lưu từ mọi nguồn (job hiện tại, phiên âm lại, kết quả cũ), mới nhất thắng, sắp theo câu. */
export function mergeTranscripts(...sources: (TranscriptSource[] | undefined)[]) {
  const byQuestion = new Map<string, TranscriptSource>();
  for (const row of sources.flatMap(source => source ?? [])) {
    if (row.text || !byQuestion.get(row.questionId)?.text) byQuestion.set(row.questionId, row);
  }
  return [...byQuestion.values()].sort((a, b) => compareRecordingIds(a.questionId, b.questionId));
}

/**
 * Trạng thái chấm AI của một bài: job chính (Writing hoặc bản chép lời Speaking), kết quả cũ của chế độ đã ngừng,
 * và bản chép lời phiên âm lại (kết quả cũ chưa lưu toàn văn).
 */
export function useAiFeedback(attempt: string, writing: boolean, hasContent: boolean, enabled = true) {
  const balance = useGradingBalance(true);
  const [restoration, setRestoration] = useState<Job>();
  const [archiveRows, setArchiveRows] = useState<TranscriptSource[]>();
  const main = useAiFeedbackJob({ attempt, mode: mainMode(writing), balance, enabled, hasContent, restoration, setRestoration });
  // Kết quả cũ của hai chế độ đã ngừng: chỉ đọc khi là Speaking.
  const legacyAudio = useAiFeedbackJob({ attempt, mode: 'SPEAKING_AUDIO', balance, enabled: enabled && !writing, setArchiveRows });
  const legacyAzure = useAiFeedbackJob({ attempt, mode: 'SPEAKING_AZURE', balance, enabled: enabled && !writing });
  return { balance, main, restoration, archiveRows, legacyAudio: legacyAudio.job, legacyAzure: legacyAzure.job };
}
