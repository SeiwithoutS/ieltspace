import { useEffect, useRef, useState } from 'react';
import { Button, ConfirmDialog, Icon, SegmentedTabs } from '../shared/ui';
import { compareRecordingIds, recordingLabel } from '../../lib/attempts/recording-files';
import { ApiError } from '../../lib/shared/api';
import { navigate } from '../../lib/auth/auth';
import { useGradingBalance } from '../../lib/grading/grading';
import { criteria, evidenceReasons, failureReasons, fetchJob, loadEvidenceAudio, pollDelay, statuses,
  type Evidence, type Job, type Mode, type Result, type TranscriptSource } from '../../lib/grading/ai-feedback-api';

const panel = 'min-w-0 rounded-2xl border border-solid border-[var(--ui-line)] bg-[var(--ui-surface)] p-4 sm:p-5';
const hint = 'm-0 text-sm text-[var(--ui-muted)]';
const band = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const azureScore = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
const retryDate = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' });

function describeError(error: unknown) {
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

function jobDescription(job: Job, hasContent: boolean, exhausted: boolean) {
  switch (job.status) {
    case 'NOT_REQUESTED': return !hasContent ? 'Bài chưa có nội dung đã lưu để chấm.' : exhausted ? 'Bạn đã hết lượt chấm.'
      : job.mode === 'WRITING_TEXT' ? 'Dùng 1 lượt để chấm bài viết bằng AI.'
        : 'Dùng 1 lượt để phiên âm và chấm bản chép lời bằng AI.';
    case 'QUEUED': return 'Yêu cầu đã lưu và đang chờ xử lý.';
    case 'PROCESSING': return job.mode === 'SPEAKING_TRANSCRIPT'
      ? job.transcripts ? 'AI đang chấm bản chép lời.' : 'Đang phiên âm bản ghi.'
      : 'Hệ thống đang chấm bài đã lưu.';
    case 'RETRY_SCHEDULED': return `${failureReasons[job.reason]} Dự kiến thử lại lúc ${retryDate.format(new Date(job.retryAt))}.`;
    case 'FAILED': return job.mode === 'WRITING_TEXT' && job.retryable
      ? `${job.reason === 'BUDGET_EXHAUSTED' ? 'Lần chấm trước bị chặn bởi giới hạn cũ.' : failureReasons[job.reason]} Chấm lại dùng lượt đã gửi.`
      : failureReasons[job.reason];
    case 'EXPIRED': return 'Nội dung đã hết hạn lưu. Kết quả và dẫn chứng không còn hiển thị.';
    case 'INSUFFICIENT_EVIDENCE': return job.result ? 'Có nhận xét cho phần đủ dẫn chứng.' : 'Bài chưa có đủ dữ liệu để đưa ra nhận xét.';
    case 'COMPLETED': return 'Kết quả đã lưu trên máy chủ.';
  }
}

function timeLabel(ms: number) {
  return `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`;
}

type AudioRange = Extract<Evidence, { kind: 'AUDIO_RANGE' }>;
type Playback = { range: AudioRange; url?: string; error?: string };

function EvidenceItem({ evidence, playback, play }: {
  evidence: Evidence; playback?: Playback; play: (range: AudioRange) => void;
}) {
  const label = evidence.kind === 'WRITING_QUOTE' ? `Task ${evidence.sectionNumber}` : recordingLabel(evidence.questionId);
  return <li className="rounded-xl bg-[var(--ui-surface-soft)] px-3 py-2 text-sm">
    <span className="text-xs font-medium text-[var(--ui-muted)]">{label}</span>
    {evidence.kind === 'AUDIO_RANGE'
      ? <>
        <p className="m-0 tabular-nums">{timeLabel(evidence.startMs)}–{timeLabel(evidence.endMs)}</p>
        {evidence.revision === undefined ? <p className={hint}>Kết quả cũ thiếu thông tin lần thu.</p>
          : <Button size="sm" className="mt-1" disabled={!!playback && !playback.url && !playback.error}
              onClick={() => play(evidence)}>
              {playback && !playback.url && !playback.error ? 'Đang tải…' : 'Nghe đoạn dẫn chứng'}
            </Button>}
        {playback?.url && <audio controls preload="auto" className="mt-2 block h-9 max-w-full"
          aria-label={`Đoạn dẫn chứng ${label}`}
          src={playback.url}
          onLoadedMetadata={({ currentTarget }) => {
            const audio = currentTarget;
            const start = evidence.startMs / 1000;
            const playAudio = () => { void audio.play().catch(() => undefined); };
            if (Math.abs(audio.currentTime - start) < 0.01) playAudio();
            else {
              audio.addEventListener('seeked', playAudio, { once: true });
              audio.currentTime = start;
            }
          }}
          onPlay={({ currentTarget }) => {
            if (currentTarget.currentTime < evidence.startMs / 1000 || currentTarget.currentTime >= evidence.endMs / 1000) {
              currentTarget.currentTime = evidence.startMs / 1000;
            }
          }}
          onTimeUpdate={({ currentTarget }) => {
            const end = evidence.endMs / 1000;
            if (!currentTarget.paused && currentTarget.currentTime >= end) {
              currentTarget.pause();
              currentTarget.currentTime = end;
            }
          }} />}
        {playback?.error && <p role="alert" className="m-0 mt-1 text-sm text-[var(--ui-danger)]">{playback.error}</p>}
      </>
      : <blockquote className="m-0 break-words" lang="en">{evidence.quote}</blockquote>}
  </li>;
}

export function JobResult({ result, mode, attempt }: { result: Result; mode: Mode; attempt: string }) {
  const writing = mode === 'WRITING_TEXT';
  const part = writing ? 'Task' : 'Part';
  const [selected, setSelected] = useState(() => new URLSearchParams(location.hash.split('?')[1]).get('aiTask'));
  const current = result.groups.find(group => group.sectionNumber?.toString() === selected) ?? result.groups[0];
  const visibleGroups = writing ? [current] : result.groups;
  const [playback, setPlayback] = useState<Playback>();
  const playRequest = useRef(0);

  async function play(range: AudioRange) {
    if (range.revision === undefined) return;
    const request = ++playRequest.current;
    setPlayback({ range });
    try {
      const url = new URL(await loadEvidenceAudio(attempt, range.questionId, range.revision), location.href);
      if (request === playRequest.current) setPlayback({ range, url: url.href });
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Chưa nghe lại được đoạn này. Hãy thử lại.';
      if (request === playRequest.current) setPlayback({ range, error: message });
    }
  }

  function selectTask(value: string) {
    const [page, search] = location.hash.split('?');
    const query = new URLSearchParams(search);
    query.set('aiTask', value);
    history.replaceState(history.state, '', `${page}?${query}`);
    setSelected(value);
  }

  if (result.azureAudio) return <section className={panel} aria-label="Điểm bản ghi âm">
    <h2 className="m-0 text-base font-semibold">Bản ghi âm</h2>
    <p className={`${hint} mt-2`}>Điểm phát âm và độ trôi chảy theo thang 100. Các điểm này chưa được quy đổi sang band IELTS.</p>
    <div className="mt-3 grid gap-3">
      {result.azureAudio.clips.map(clip => {
        const evidence: AudioRange = { ...clip, kind: 'AUDIO_RANGE' };
        const active = playback?.range.questionId === clip.questionId ? playback : undefined;
        return <div key={clip.questionId} className="grid gap-2 rounded-xl border border-solid border-[var(--ui-line)] p-3">
          <h3 className="m-0 text-sm font-semibold">{recordingLabel(clip.questionId)}</h3>
          <dl className="m-0 grid grid-cols-[minmax(0,1fr)_auto] gap-2 text-sm">
            <dt>Độ chính xác phát âm</dt><dd className="m-0 font-semibold tabular-nums">{azureScore.format(clip.pronunciation)}/100</dd>
            <dt>Độ trôi chảy</dt><dd className="m-0 font-semibold tabular-nums">{azureScore.format(clip.fluency)}/100</dd>
          </dl>
          <ul className="m-0 list-none p-0">
            <EvidenceItem evidence={evidence} playback={active} play={range => void play(range)} />
          </ul>
        </div>;
      })}
    </div>
  </section>;

  return <>
    <section className={panel} aria-label="Tóm tắt kết quả">
      <h2 className="m-0 text-base font-semibold">Tóm tắt kết quả</h2>
      {result.writing && <p className={`${hint} mt-1`}>{result.writing.form === 'ACADEMIC' ? 'Academic' : 'General Training'} · Đề v{result.writing.examVersion}</p>}
      {result.overallBand !== null && <p className="m-0 mt-2 text-sm">Band toàn bài <strong className="ml-1 tabular-nums">{band.format(result.overallBand)}</strong></p>}
      <p className="m-0 mt-2 break-words text-sm leading-relaxed">
        {result.speaking ? 'AI nhận xét riêng bản chép lời và bản ghi âm.' : result.summary}
      </p>
    </section>
    {writing && result.groups.length > 1 && <SegmentedTabs label="Task Writing đã chấm"
      value={String(current.sectionNumber)} onChange={selectTask}
      options={result.groups.map(group => ({ value: String(group.sectionNumber), label: `Task ${group.sectionNumber}` }))} />}
    {visibleGroups.map(group => <section key={group.sectionNumber ?? 'full'} className={panel}>
      <h2 className="m-0 text-base font-semibold">{group.sectionNumber === null ? 'Tiêu chí toàn bài' : `${part} ${group.sectionNumber}`}</h2>
      {group.band !== null && <p className={`${hint} mt-1`}>Band phần này <strong className="tabular-nums">{band.format(group.band)}</strong></p>}
      {(result.speaking ? [
        { title: 'Bản chép lời', items: group.criteria.filter(item => item.code === 'LEXICAL_RESOURCE' || item.code === 'GRAMMATICAL_RANGE_ACCURACY') },
        { title: 'Bản ghi âm', items: group.criteria.filter(item => item.code === 'FLUENCY_COHERENCE' || item.code === 'PRONUNCIATION') },
      ] : [{ title: '', items: mode === 'SPEAKING_TRANSCRIPT'
        ? group.criteria.filter(item => item.code !== 'PRONUNCIATION') : group.criteria }]).map(({ title, items }) => <div key={title} className="mt-3">
        {title && <h3 className="m-0 mb-2 text-sm font-semibold">{title}</h3>}
        <dl className="m-0 overflow-hidden rounded-xl border border-solid border-[var(--ui-line)]">
          {items.map(item => {
            const coherenceOnly = mode === 'SPEAKING_TRANSCRIPT' && item.code === 'FLUENCY_COHERENCE';
            return <div key={item.code}
            className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-0 border-t border-solid border-[var(--ui-line-soft)] px-3 py-3 first:border-t-0">
            <dt className="text-sm font-semibold">{coherenceOnly ? 'Mạch ý' : criteria[item.code]}</dt>
            {!coherenceOnly && <dd className="m-0 text-right text-sm font-semibold tabular-nums">{item.score === null ? 'Chưa có điểm' : `${item.score}/9`}</dd>}
            <dd className="col-span-2 m-0 min-w-0 break-words text-sm leading-relaxed">
              {item.comment}
              {item.reason && !coherenceOnly && <p className={`${hint} mt-1`}>{evidenceReasons[item.reason]}</p>}
              {item.evidence.length > 0 && <ul className="m-0 mt-2 grid list-none gap-2 p-0" aria-label={`Dẫn chứng ${criteria[item.code].toLowerCase()}`}>
                {item.evidence.map((evidence, index) => <EvidenceItem key={index} evidence={evidence}
                  playback={playback?.range === evidence ? playback : undefined} play={range => void play(range)} />)}
              </ul>}
            </dd>
          </div>;
          })}
        </dl>
      </div>)}
    </section>)}
    {result.nextSteps.length > 0 && <section className={panel}>
      <h2 className="m-0 text-base font-semibold">Ưu tiên cải thiện</h2>
      <ul className="mb-0 mt-2 pl-5 text-sm">
        {result.nextSteps.map((step, index) => <li key={index} className="break-words">{step}</li>)}
      </ul>
    </section>}
  </>;
}

export function TranscriptPanel({ rows, legacy }: { rows: TranscriptSource[]; legacy?: boolean }) {
  const heading = 'Bản chép lời gốc';
  return <section className={panel} aria-label={heading}>
    <h2 className="m-0 text-base font-semibold">{heading}</h2>
    {rows.length ? <ul className="m-0 mt-3 grid list-none gap-3 p-0">
      {rows.map(row => <li key={row.questionId}>
        <h3 className="m-0 text-sm font-semibold">{recordingLabel(row.questionId)}</h3>
        {row.text ? <p lang="en" className="m-0 mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed">{row.text}</p>
          : <p className={`${hint} mt-1`}>{row.status === 'UNAVAILABLE' ? 'Chưa phiên âm được câu này.'
            : 'Lần chấm này chỉ lưu nguồn phiên âm.'}</p>}
      </li>)}
    </ul> : legacy && <p className={`${hint} mt-2`}>Lần chấm này chưa lưu toàn văn bản chép lời.</p>}
  </section>;
}

export default function AiFeedback({ attempt, writing, hasContent, onTeacherGrading }: {
  attempt: string; writing: boolean; hasContent: boolean; onTeacherGrading?: () => void;
}) {
  const balance = useGradingBalance(true);
  const [restoration, setRestoration] = useState<Job>();
  const [archiveRows, setArchiveRows] = useState<TranscriptSource[]>();
  return <div className="grid min-w-0 gap-3">
    {balance.credits && <p className={hint}>
      Còn {balance.credits.free.count} lượt tuần và {balance.credits.bonus.count} lượt bonus, dùng chung với chấm giáo viên.
    </p>}
    {writing ? <AiFeedbackJob attempt={attempt} mode="WRITING_TEXT" balance={balance} hasContent={hasContent} /> : <>
      <AiFeedbackJob attempt={attempt} mode="SPEAKING_TRANSCRIPT" balance={balance} hasContent={hasContent}
        onAudio={onTeacherGrading} restoration={restoration} setRestoration={setRestoration} archiveRows={archiveRows} />
      <AiFeedbackJob attempt={attempt} mode="SPEAKING_AZURE" balance={balance} />
      <AiFeedbackJob attempt={attempt} mode="SPEAKING_AUDIO" balance={balance} setArchiveRows={setArchiveRows} />
    </>}
  </div>;
}

function AiFeedbackJob({ attempt, mode, balance, hasContent = false, onAudio, restoration, setRestoration, archiveRows, setArchiveRows }: {
  attempt: string; mode: Mode; balance: ReturnType<typeof useGradingBalance>; hasContent?: boolean; onAudio?: () => void;
  restoration?: Job; setRestoration?: (job: Job | undefined) => void;
  archiveRows?: TranscriptSource[]; setArchiveRows?: (rows: TranscriptSource[] | undefined) => void;
}) {
  const [job, setJob] = useState<Job>();
  const [restoreError, setRestoreError] = useState('');
  const [reading, setReading] = useState(true);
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
    if (!visible || sending) return;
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
  }, [attempt, mode, archived, hasContent, check, sending, visible, setRestoration, setArchiveRows]);

  function readAgain() {
    balance.reload();
    setSendError('');
    setRestoreError('');
    setReading(true);
    setCheck(value => value + 1);
  }

  const canRestore = restoration?.status === 'NOT_REQUESTED';
  const canSend = !restoration && !archived && hasContent && job?.status === 'NOT_REQUESTED' && !exhausted;
  const retryFailedAt = hasContent && job?.mode === 'WRITING_TEXT' && job.status === 'FAILED' && job.retryable ? job.updatedAt : undefined;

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

  const writing = mode === 'WRITING_TEXT';
  const result = job && 'result' in job ? job.result : null;
  const transcripts = job && 'transcripts' in job ? job.transcripts : undefined;
  const previousTranscript = job && 'previousTranscript' in job ? job.previousTranscript : undefined;
  const restored = restoration && 'transcripts' in restoration ? restoration.transcripts : undefined;
  const scope = !job ? '' : job.scope.kind === 'FULL_SKILL' ? 'Toàn bài'
    : job.scope.sections.map(section => `${writing ? 'Task' : 'Part'} ${section}`).join(' · ');
  const buttonLabel = writing ? 'Gửi chấm AI' : 'Chấm bản chép lời';
  if (archived) {
    if (!job || (!result && !previousTranscript)) return null;
    return <details className={panel}>
      <summary className="cursor-pointer text-sm font-semibold">
        {mode === 'SPEAKING_AZURE' ? 'Điểm bản ghi âm trước đây'
          : result ? 'Kết quả chấm kết hợp trước đây' : 'Nhận xét bản chép lời trước đây'}
      </summary>
      <div className="mt-3 grid min-w-0 gap-3">
        {result && <JobResult result={result} mode={mode} attempt={attempt} />}
        {previousTranscript && <JobResult result={previousTranscript.result} mode="SPEAKING_TRANSCRIPT" attempt={attempt} />}
      </div>
    </details>;
  }
  const transcriptByQuestion = new Map<string, TranscriptSource>();
  for (const row of [...(archiveRows ?? []), ...(restored ?? []), ...(transcripts ?? [])]) {
    if (row.text || !transcriptByQuestion.get(row.questionId)?.text) transcriptByQuestion.set(row.questionId, row);
  }
  const transcriptRows = [...transcriptByQuestion.values()].sort((a, b) => compareRecordingIds(a.questionId, b.questionId));
  const showRefresh = !!(readError || sendError || restoreError || (job && (pollDelay(job) !== undefined || (job.status === 'FAILED' && !retryFailedAt))) ||
    (restoration && pollDelay(restoration) !== undefined));

  return <div className="grid min-w-0 gap-3">
    <section className={`${panel} grid gap-3`} aria-label="Trạng thái chấm AI">
      <div role="status">
        <h2 className="m-0 text-base font-semibold">{job ? `${scope} · ${restoration && job.status === 'NOT_REQUESTED' ? 'Đã có kết quả trước đây' : statuses[job.status]}`
          : reading ? 'Đang đọc trạng thái…' : 'Chưa mở được kết quả AI'}</h2>
        {restoration ? <p className={`${hint} mt-1`}>
          {restoration.status === 'NOT_REQUESTED' ? 'Phiên âm lại bản ghi đã lưu. Kết quả chấm cũ và số lượt giữ nguyên.'
            : restoration.status === 'FAILED' ? failureReasons[restoration.reason]
              : restoration.status === 'INSUFFICIENT_EVIDENCE' ? 'Chưa phiên âm được bản ghi đã lưu.'
                : restoration.status === 'COMPLETED' ? 'Đã lưu bản chép lời phiên âm lại.'
                  : restoration.status === 'EXPIRED' ? 'Bản ghi đã hết hạn lưu.' : 'Đang phiên âm lại bản ghi.'}
        </p> : job && <p className={`${hint} mt-1`}>{jobDescription(job, hasContent, exhausted)}</p>}
      </div>
      {(canRestore || job?.status === 'NOT_REQUESTED' || retryFailedAt || onAudio || showRefresh) && <div className="flex flex-wrap gap-2">
        {canRestore && <Button variant="primary" disabled={sending || reading || !!readError} onClick={() => void submit()}>
          {sending ? 'Đang gửi…' : 'Phiên âm lại bản ghi'}
        </Button>}
        {!restoration && (job?.status === 'NOT_REQUESTED' || retryFailedAt) && <Button variant="primary"
          disabled={sending || reading || !!readError || (!canSend && !retryFailedAt)} onClick={() => void submit()}>
          {sending ? 'Đang gửi…' : retryFailedAt ? 'Chấm lại bằng AI' : buttonLabel}
        </Button>}
        {onAudio && <Button onClick={onAudio}>Chấm bản ghi âm</Button>}
        {showRefresh && <Button disabled={sending || reading} onClick={readAgain}>
          {reading ? 'Đang kiểm tra…' : 'Kiểm tra lại'}
        </Button>}
      </div>}
      {(readError || sendError || restoreError) && <p role="alert" className="m-0 text-sm text-[var(--ui-danger)]">{readError || sendError || restoreError}</p>}
    </section>
    {!writing && hasContent && (transcriptRows.length > 0 || result) && <TranscriptPanel rows={transcriptRows} legacy={!!result} />}
    {job && result && <JobResult key={job.jobId} result={result} mode={job.mode} attempt={attempt} />}
    <ConfirmDialog open={showFailure} onClose={() => setShowFailure(false)}
      onConfirm={() => navigate('MyWS')} label="Chấm AI đang gặp sự cố" title="Chấm AI đang gặp sự cố"
      icon={<Icon name="sparkles" size={20} />} tone="warning" cancelLabel="Đóng" confirmLabel="Mở lịch sử bài làm">
      {job?.status === 'FAILED' && job.reason === 'QUOTA_LIMIT'
        ? 'Dịch vụ chấm AI đã chạm hạn mức. Vui lòng gửi bài cho giáo viên chấm.'
        : 'Bạn có thể mở lịch sử bài làm và gửi bài này cho giáo viên chấm.'}
    </ConfirmDialog>
  </div>;
}
