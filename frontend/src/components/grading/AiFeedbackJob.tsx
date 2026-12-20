import { useRef, useState } from 'react';
import { Button, ConfirmDialog, Icon, SegmentedTabs } from '../shared/ui';
import { recordingLabel } from '../../lib/attempts/recording-files';
import { ApiError } from '../../lib/shared/api';
import { failureReasons, criteria, evidenceReasons, loadEvidenceAudio, pollDelay, statuses,
  type Evidence, type Job, type Mode, type Result, type TranscriptSource } from '../../lib/grading/ai-feedback-api';
import { mergeTranscripts, type useAiFeedback } from '../../lib/grading/use-ai-feedback';

const panel = 'min-w-0 rounded-2xl border border-solid border-[var(--ui-line)] bg-[var(--ui-surface)] p-4 sm:p-5';
const hint = 'm-0 text-sm text-[var(--ui-muted)]';
const band = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const azureScore = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
const retryDate = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' });

function jobDescription(job: Job, hasContent: boolean, exhausted: boolean) {
  switch (job.status) {
    case 'NOT_REQUESTED': return !hasContent ? 'Bài chưa có nội dung đã lưu để chấm.' : exhausted ? 'Bạn đã hết lượt chấm.'
      : job.mode === 'WRITING_TEXT' ? 'Dùng 1 lượt để chấm bài viết bằng AI.'
        : 'Dùng 1 lượt để phiên âm và chấm từ vựng, ngữ pháp từ bản chép lời.';
    case 'QUEUED': return 'Yêu cầu đã lưu và đang chờ xử lý.';
    case 'PROCESSING': return job.mode === 'SPEAKING_TRANSCRIPT'
      ? job.transcripts ? 'AI đang chấm bản chép lời.' : 'Đang phiên âm bản ghi.'
      : 'Hệ thống đang chấm bài đã lưu.';
    case 'RETRY_SCHEDULED': return `${failureReasons[job.reason]} Dự kiến thử lại lúc ${retryDate.format(new Date(job.retryAt))}.`;
    case 'FAILED': return job.retryable
      ? `${job.reason === 'BUDGET_EXHAUSTED' ? 'Lần chấm trước bị chặn bởi giới hạn cũ.' : failureReasons[job.reason]} Chấm lại không trừ thêm lượt.`
      : failureReasons[job.reason];
    case 'EXPIRED': return 'Nội dung gốc đã hết hạn lưu.';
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

export function JobResult({ result, mode, attempt, showBand = true }: { result: Result; mode: Mode; attempt: string; showBand?: boolean }) {
  const writing = mode === 'WRITING_TEXT';
  // Job transcript có chỉ báo `speaking` là chấm gộp (cả bản ghi âm); không có thì chỉ chấm bản chép lời.
  const transcriptOnly = mode === 'SPEAKING_TRANSCRIPT' && !result.speaking &&
    !result.groups.some(group => group.criteria.some(item => item.code === 'PRONUNCIATION' && item.score !== null));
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
      {showBand && result.overallBand !== null && <p className="m-0 mt-2 text-sm">Band toàn bài <strong className="ml-1 tabular-nums">{band.format(result.overallBand)}</strong></p>}
      <p className="m-0 mt-2 break-words text-sm leading-relaxed">
        {result.speaking ? 'AI nhận xét riêng bản chép lời và bản ghi âm.' : result.summary}
      </p>
    </section>
    {writing && result.groups.length > 1 && <SegmentedTabs label="Task Writing đã chấm"
      value={String(current.sectionNumber)} onChange={selectTask}
      options={result.groups.map(group => ({ value: String(group.sectionNumber), label: `Task ${group.sectionNumber}` }))} />}
    {visibleGroups.map(group => <section key={group.sectionNumber ?? 'full'} className={panel}>
      <h2 className="m-0 text-base font-semibold">{group.sectionNumber === null ? 'Tiêu chí toàn bài' : `${part} ${group.sectionNumber}`}</h2>
      {group.questionComments?.length ? <>
        <dl className="m-0 mt-3 divide-y divide-solid divide-[var(--ui-line-soft)] text-sm">
          {group.questionComments.map(({ questionId, comment }) => <div key={questionId} className="py-3 first:pt-0">
            <dt className="font-semibold">{recordingLabel(questionId)}</dt>
            <dd className="m-0 mt-1 break-words leading-relaxed">{comment}</dd>
          </div>)}
        </dl>
        <h3 className="m-0 mt-2 text-sm font-semibold">Đánh giá chung Part {group.sectionNumber}</h3>
      </> : null}
      {group.band !== null && <p className={`${hint} mt-1`}>Band phần này <strong className="tabular-nums">{band.format(group.band)}</strong></p>}
      {(result.speaking ? [
        { title: 'Bản chép lời', items: group.criteria.filter(item => item.code === 'LEXICAL_RESOURCE' || item.code === 'GRAMMATICAL_RANGE_ACCURACY') },
        { title: 'Bản ghi âm', items: group.criteria.filter(item => item.code === 'FLUENCY_COHERENCE' || item.code === 'PRONUNCIATION') },
      ] : [{ title: '', items: transcriptOnly
        ? group.criteria.filter(item => item.code !== 'PRONUNCIATION') : group.criteria }]).map(({ title, items }) => <div key={title} className="mt-3">
        {title && <h3 className="m-0 mb-2 text-sm font-semibold">{title}</h3>}
        <dl className="m-0 overflow-hidden rounded-xl border border-solid border-[var(--ui-line)]">
          {items.map(item => {
            const coherenceOnly = transcriptOnly && item.code === 'FLUENCY_COHERENCE';
            return <div key={item.code}
            className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-0 border-t border-solid border-[var(--ui-line-soft)] px-3 py-3 first:border-t-0">
            <dt className="text-sm font-semibold">{coherenceOnly ? 'Mạch ý' : criteria[item.code]}</dt>
            {!coherenceOnly && <dd className="m-0 text-right text-sm font-semibold tabular-nums">{item.score === null ? 'Chưa có điểm' : `${item.score}/9`}</dd>}
            <dd className="col-span-2 m-0 min-w-0 break-words text-sm leading-relaxed">
              {item.comment}
              {item.reason && !coherenceOnly && <p className={`${hint} mt-1`}>{evidenceReasons[item.reason]}</p>}
              {item.evidence.length > 0 && <ul className="m-0 mt-2 grid list-none gap-2 p-0" aria-label={`Dẫn chứng ${coherenceOnly ? 'mạch ý' : criteria[item.code].toLowerCase()}`}>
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

type Feedback = ReturnType<typeof useAiFeedback>;

/**
 * Phần hiển thị của chấm AI (trạng thái, kết quả, kết quả cũ). Các nút hành động nằm ở trang chứa nó;
 * ở đây chỉ có nút phụ ngay trong nội dung: phiên âm lại bản chép lời cũ và kiểm tra lại khi lỗi.
 */
export default function AiFeedbackBody({ attempt, feedback, writing, hasContent, showBand = true, onTeacherGrading }: {
  attempt: string; feedback: Feedback; writing: boolean; hasContent: boolean; showBand?: boolean; onTeacherGrading?: () => void;
}) {
  const { main, restoration, archiveRows, legacyAudio, legacyAzure } = feedback;
  const { job, reading, sending, readError, sendError, restoreError, canRestore, retryFailedAt, exhausted } = main;
  const result = job?.status === 'EXPIRED' ? job.retainedFeedback : job && 'result' in job ? job.result : null;
  const scope = !job ? '' : job.scope.kind === 'FULL_SKILL' ? 'Toàn bài'
    : job.scope.sections.map(section => `${writing ? 'Task' : 'Part'} ${section}`).join(' · ');
  const showRefresh = !!(readError || sendError || restoreError || (job && (pollDelay(job) !== undefined || (job.status === 'FAILED' && !retryFailedAt))) ||
    (restoration && pollDelay(restoration) !== undefined));
  const error = readError || sendError || restoreError;
  const legacyResult = legacyAudio?.status === 'EXPIRED' ? legacyAudio.retainedFeedback : (legacyAudio && 'result' in legacyAudio ? legacyAudio.result : null);
  const legacyBefore = legacyAudio && 'previousTranscript' in legacyAudio ? legacyAudio.previousTranscript : undefined;
  const legacyAzureResult = legacyAzure && 'result' in legacyAzure ? legacyAzure.result : null;

  return <div className="grid min-w-0 gap-3">
    {(hasContent || result || !legacyResult) && <section className={`${panel} grid gap-3`} aria-label="Trạng thái chấm AI">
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
      {(canRestore || showRefresh) && <div className="flex flex-wrap gap-2">
        {canRestore && <Button variant="primary" disabled={sending || reading || !!readError} onClick={() => void main.submit()}>
          {sending ? 'Đang gửi…' : 'Phiên âm lại bản ghi'}
        </Button>}
        {showRefresh && <Button disabled={sending || reading} onClick={main.readAgain}>
          {reading ? 'Đang kiểm tra…' : 'Kiểm tra lại'}
        </Button>}
      </div>}
      {error && <p role="alert" className="m-0 text-sm text-[var(--ui-danger)]">{error}</p>}
    </section>}
    {job && result && <JobResult key={job.jobId} result={result} mode={job.mode} attempt={attempt} showBand={showBand} />}
    {(legacyResult || legacyBefore || legacyAzureResult) && <details className={panel}>
      <summary className="cursor-pointer text-sm font-semibold">Kết quả chấm AI trước đây</summary>
      <div className="mt-3 grid min-w-0 gap-3">
        {legacyResult && <JobResult result={legacyResult} mode="SPEAKING_AUDIO" attempt={attempt} />}
        {legacyBefore && <JobResult result={legacyBefore.result} mode="SPEAKING_TRANSCRIPT" attempt={attempt} />}
        {legacyAzureResult && <JobResult result={legacyAzureResult} mode="SPEAKING_AZURE" attempt={attempt} />}
      </div>
    </details>}
    <ConfirmDialog open={main.showFailure} onClose={() => main.setShowFailure(false)}
      onConfirm={onTeacherGrading ? () => { main.setShowFailure(false); onTeacherGrading(); } : undefined}
      info={!onTeacherGrading} label="Chấm AI đang gặp sự cố" title="Chấm AI đang gặp sự cố"
      icon={<Icon name="sparkles" size={20} />} tone="warning" cancelLabel="Đóng" confirmLabel="Gửi Giáo viên chấm">
      {job?.status === 'FAILED' && job.reason === 'QUOTA_LIMIT'
        ? 'Dịch vụ chấm AI đã chạm hạn mức. Bạn có thể gửi bài cho Giáo viên chấm.'
        : 'Bạn có thể thử lại sau hoặc gửi bài này cho Giáo viên chấm.'}
    </ConfirmDialog>
  </div>;
}

/** Bản chép lời đã gom từ mọi nguồn của bài (dùng ở khung "bài đã làm"). */
export function savedTranscripts(feedback: Feedback) {
  const { main, restoration, archiveRows } = feedback;
  return mergeTranscripts(archiveRows,
    restoration && 'transcripts' in restoration ? restoration.transcripts : undefined,
    main.job && 'transcripts' in main.job ? main.job.transcripts : undefined);
}
