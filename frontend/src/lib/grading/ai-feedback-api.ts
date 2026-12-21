import { ApiError, apiFetch } from '../shared/api';
import { criterionNames } from './band-summary';

export const modes = {
  WRITING_TEXT: 'Bài viết đã lưu',
  SPEAKING_TRANSCRIPT: 'Bản chép lời',
  SPEAKING_AUDIO: 'Bản ghi âm',
  SPEAKING_AZURE: 'Bản ghi âm',
  SPEAKING_RETRANSCRIPTION: 'Phiên âm lại',
} as const;

export const statuses = {
  NOT_REQUESTED: 'Chưa gửi chấm',
  QUEUED: 'Đang chờ xử lý',
  PROCESSING: 'Đang chấm AI',
  RETRY_SCHEDULED: 'Đã lên lịch thử lại',
  COMPLETED: 'Đã có kết quả',
  INSUFFICIENT_EVIDENCE: 'Chưa đủ dẫn chứng',
  FAILED: 'Chưa chấm được',
  EXPIRED: 'Đã hết hạn',
} as const;

export const criteria = criterionNames;

export const evidenceReasons = {
  MISSING_RESPONSE: 'Chưa có đủ câu trả lời.',
  MISSING_PROMPT: 'Phiên bản đề đã lưu thiếu câu hỏi của Task này.',
  MISSING_TASK_IMAGE: 'Thiếu hình của đề bài.',
  OFF_TOPIC: 'Bài chưa đáp ứng đúng trọng tâm đề.',
  INSUFFICIENT_CRITERION_EVIDENCE: 'Chưa đủ dẫn chứng để ước tính điểm.',
  TRANSCRIPT_INCOMPLETE: 'Bản chép lời chưa đầy đủ.',
  INSUFFICIENT_LANGUAGE_SAMPLE: 'Câu trả lời còn quá ngắn để ước tính điểm.',
  AUDIO_REQUIRED: 'Giáo viên đánh giá tiêu chí này khi nghe bản ghi.',
  AUDIO_UNUSABLE: 'Bản ghi trước đây chưa đủ dẫn chứng để ước tính điểm.',
} as const;

export const failureReasons = {
  QUOTA_LIMIT: 'Dịch vụ AI đã chạm hạn mức.',
  TEMPORARY_UNAVAILABLE: 'Dịch vụ AI đang tạm gián đoạn.',
  INPUT_UNAVAILABLE: 'Dữ liệu của bài chưa dùng được để chấm.',
  INVALID_PROVIDER_RESPONSE: 'Phản hồi AI chưa có định dạng hoặc dẫn chứng hợp lệ.',
  BUDGET_EXHAUSTED: 'Dịch vụ chấm AI đã hết hạn mức.',
  PROVIDER_UNAVAILABLE: 'Dịch vụ chấm AI chưa sẵn sàng.',
} as const;

export type Mode = keyof typeof modes;
export type Evidence =
  | { kind: 'WRITING_QUOTE'; sectionNumber: number; quote: string }
  | { kind: 'TRANSCRIPT_QUOTE'; questionId: string; quote: string }
  | { kind: 'AUDIO_RANGE'; questionId: string; revision?: number | null; startMs: number; endMs: number };
export type TranscriptSource = { questionId: string; source: 'GROQ_WHISPER' | null; status: 'FINAL' | 'UNAVAILABLE';
  text?: string; revision?: number | null };
type Criterion = {
  code: keyof typeof criteria;
  score: number | null;
  reason: keyof typeof evidenceReasons | null;
  comment: string;
  evidence: Evidence[];
};
export type Result = {
  overallBand: number | null;
  summary: string;
  nextSteps: string[];
  groups: { sectionNumber: number | null; band: number | null; criteria: Criterion[];
    questionComments?: { questionId: string; comment: string }[] }[];
  speaking?: { transcriptModel: string; audioModel: string };
  azureAudio?: { clips: (Omit<Extract<Evidence, { kind: 'AUDIO_RANGE' }>, 'kind'> & { pronunciation: number; fluency: number })[] };
  versions?: { provider: string; model: string };
  writing?: { form: 'ACADEMIC' | 'GENERAL'; examVersion: number };
};
type Base = { mode: Mode; scope: { kind: 'SECTION' | 'FULL_SKILL'; sections: number[] } };
type SavedJob = Base & { jobId: string; updatedAt: string; transcripts?: TranscriptSource[];
  previousTranscript?: { result: Result; transcripts?: TranscriptSource[] } };
export type Job =
  | (Base & { status: 'NOT_REQUESTED'; jobId: null })
  | (SavedJob & { status: 'QUEUED' | 'PROCESSING' })
  | (SavedJob & { status: 'EXPIRED'; retainedFeedback?: Pick<Result, 'overallBand' | 'groups' | 'summary' | 'nextSteps'>; retainedScores?: { overallBand: number | null;
      groups: { sectionNumber: number | null; band: number | null; criteria: Pick<Criterion, 'code' | 'score'>[] }[] } })
  | (SavedJob & { status: 'RETRY_SCHEDULED'; reason: 'QUOTA_LIMIT' | 'TEMPORARY_UNAVAILABLE'; retryAt: string })
  | (SavedJob & { status: 'FAILED'; reason: keyof typeof failureReasons; retryable: boolean })
  | (SavedJob & { status: 'COMPLETED'; result: Result | null })
  | (SavedJob & { status: 'INSUFFICIENT_EVIDENCE'; result: Result | null });

const isUuid = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const key = <T extends object>(value: unknown, table: T): value is keyof T =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(table, value);
const band = (value: unknown) => value === null || (typeof value === 'number' && value >= 0 && value <= 9 && Number.isInteger(value * 2));
const question = (value: unknown) => typeof value === 'string' && /^p[1-3]q\d+$/.test(value);
const timestamp = (value: unknown) => typeof value === 'string' && Number.isFinite(Date.parse(value));

function validEvidence(value: unknown, sections: number[], mode: Mode, combined = false) {
  if (!object(value)) return false;
  if (value.kind === 'WRITING_QUOTE') return mode === 'WRITING_TEXT' && sections.some(section => section === value.sectionNumber)
    && typeof value.quote === 'string';
  if (mode === 'WRITING_TEXT' || !question(value.questionId) || !sections.includes(Number(String(value.questionId)[1]))) return false;
  if (value.kind === 'TRANSCRIPT_QUOTE') return typeof value.quote === 'string';
  return value.kind === 'AUDIO_RANGE' && (mode === 'SPEAKING_AUDIO' || (combined && mode === 'SPEAKING_TRANSCRIPT')) && typeof value.startMs === 'number' && typeof value.endMs === 'number'
    && (value.revision == null || (typeof value.revision === 'number' && Number.isSafeInteger(value.revision) && value.revision > 0))
    && Number.isSafeInteger(value.startMs) && Number.isSafeInteger(value.endMs) && value.startMs >= 0 && value.endMs > value.startMs;
}

function validResult(value: unknown, sections: number[], mode: Mode, retained = false) {
  if (!object(value) || !band(value.overallBand) || typeof value.summary !== 'string' ||
      !Array.isArray(value.nextSteps) || !value.nextSteps.every(item => typeof item === 'string') || !Array.isArray(value.groups)) return false;
  if (retained) {
    if (mode === 'SPEAKING_AZURE' || mode === 'SPEAKING_RETRANSCRIPTION' ||
        Object.keys(value).some(name => !['overallBand', 'groups', 'summary', 'nextSteps'].includes(name))) return false;
    if (mode === 'SPEAKING_AUDIO' && value.groups[0]?.sectionNumber != null) mode = 'SPEAKING_TRANSCRIPT';
  }
  if (mode === 'SPEAKING_AZURE') {
    const azure = value.azureAudio;
    const score = (number: unknown) => typeof number === 'number' && number >= 0 && number <= 100;
    return value.overallBand === null && !value.groups.length && object(azure) && Array.isArray(azure.clips) && !!azure.clips.length &&
      azure.clips.every(clip => object(clip) && validEvidence({ ...clip, kind: 'AUDIO_RANGE' }, sections, 'SPEAKING_AUDIO') &&
        score(clip.pronunciation) && score(clip.fluency));
  }
  if (value.speaking !== undefined && ((mode !== 'SPEAKING_AUDIO' && mode !== 'SPEAKING_TRANSCRIPT') || !object(value.speaking) ||
      typeof value.speaking.transcriptModel !== 'string' || typeof value.speaking.audioModel !== 'string')) return false;
  if (value.versions !== undefined && (!object(value.versions) || typeof value.versions.provider !== 'string' ||
      typeof value.versions.model !== 'string')) return false;
  if (value.writing !== undefined && (mode !== 'WRITING_TEXT' || !object(value.writing) ||
      (value.writing.form !== 'ACADEMIC' && value.writing.form !== 'GENERAL') ||
      typeof value.writing.examVersion !== 'number' || !Number.isInteger(value.writing.examVersion) || value.writing.examVersion < 1)) return false;
  const expected = mode === 'SPEAKING_AUDIO' && sections.length === 3 ? [null] : sections;
  return value.groups.length === expected.length && value.groups.every((group, index) =>
    object(group) && group.sectionNumber === expected[index] && band(group.band) && Array.isArray(group.criteria) &&
    (group.questionComments === undefined || (mode === 'SPEAKING_TRANSCRIPT' && Array.isArray(group.questionComments) &&
      group.questionComments.every(item => object(item) && question(item.questionId) &&
        Number(String(item.questionId)[1]) === group.sectionNumber && typeof item.comment === 'string'))) &&
    group.criteria.length === 4 && group.criteria.every(item =>
      object(item) && key(item.code, criteria) && band(item.score) && (item.reason === null || key(item.reason, evidenceReasons)) &&
      typeof item.comment === 'string' && Array.isArray(item.evidence) &&
      item.evidence.every(entry => (!retained || entry?.kind !== 'AUDIO_RANGE') && validEvidence(entry, expected[index] === null ? sections : [sections[index]], mode, value.speaking !== undefined))));
}

function matchesJob(value: unknown, attempt: string): value is Job {
  if (!object(value) || value.schemaVersion !== 1 || value.skillAttemptId !== attempt || !key(value.mode, modes) ||
      !key(value.status, statuses) || !object(value.scope) || !Array.isArray(value.scope.sections)) return false;
  const sections = value.scope.sections;
  const max = value.mode === 'WRITING_TEXT' ? 2 : 3;
  if (!sections.length || sections.length > max || value.scope.kind !== (sections.length === max ? 'FULL_SKILL' : 'SECTION') ||
      !sections.every((section, index) => Number.isInteger(section) && section >= 1 && section <= max && (!index || section > sections[index - 1]))) return false;
  if (value.status === 'NOT_REQUESTED') return value.jobId === null;
  if (!isUuid(value.jobId) || !timestamp(value.updatedAt)) return false;
  if (value.status === 'EXPIRED') {
    if ('transcripts' in value || 'previousTranscript' in value || 'result' in value) return false;
    if (value.retainedFeedback !== undefined && !validResult(value.retainedFeedback, sections, value.mode, true)) return false;
    const scores = value.retainedScores;
    return scores === undefined || (object(scores) && band(scores.overallBand) && Array.isArray(scores.groups)
      && scores.groups.every(group => object(group) && (group.sectionNumber === null || sections.includes(group.sectionNumber))
        && band(group.band) && Array.isArray(group.criteria)
        && group.criteria.every(item => object(item) && key(item.code, criteria) && band(item.score))));
  }
  const validTranscripts = (rows: unknown) => rows === undefined || (value.mode !== 'WRITING_TEXT' && Array.isArray(rows) &&
    rows.every(row => object(row) && question(row.questionId) && sections.includes(Number(String(row.questionId)[1])) &&
      (row.source === 'GROQ_WHISPER' || row.source === null) &&
      (row.status === 'UNAVAILABLE' || (row.status === 'FINAL' && row.source === 'GROQ_WHISPER')) &&
      (row.text === undefined || ((value.mode === 'SPEAKING_TRANSCRIPT' || value.mode === 'SPEAKING_RETRANSCRIPTION') && row.status === 'FINAL' &&
        typeof row.text === 'string' && !!row.text.trim() && (row.revision === null ||
          (typeof row.revision === 'number' && Number.isSafeInteger(row.revision) && row.revision > 0))))));
  if (value.previousTranscript !== undefined && (value.mode !== 'SPEAKING_AUDIO' ||
      value.status === 'COMPLETED' || !object(value.previousTranscript) ||
      !validResult(value.previousTranscript.result, sections, 'SPEAKING_TRANSCRIPT') ||
      !validTranscripts(value.previousTranscript.transcripts))) return false;
  if (!validTranscripts(value.transcripts)) return false;
  if (value.status === 'COMPLETED' || value.status === 'INSUFFICIENT_EVIDENCE') {
    if (value.mode === 'SPEAKING_RETRANSCRIPTION') return value.result === null && Array.isArray(value.transcripts) &&
      value.transcripts.length > 0 && (value.status === 'COMPLETED') === value.transcripts.some(row => object(row) && !!row.text);
    return (value.status === 'INSUFFICIENT_EVIDENCE' && value.result === null) || validResult(value.result, sections, value.mode);
  }
  if (value.status === 'FAILED') return key(value.reason, failureReasons) && typeof value.retryable === 'boolean';
  if (value.status === 'RETRY_SCHEDULED') {
    return (value.reason === 'QUOTA_LIMIT' || value.reason === 'TEMPORARY_UNAVAILABLE') && timestamp(value.retryAt);
  }
  return true;
}

export async function loadEvidenceAudio(attempt: string, questionId: string, revision: number | null) {
  const path = `/learner/skill-attempts/${encodeURIComponent(attempt)}/recordings/${encodeURIComponent(questionId)}/ai-evidence?revision=${revision}`;
  const response = await apiFetch<{ questionId: string; revision: number | null; url: string }>(path);
  if (response?.questionId !== questionId || response.revision !== revision || typeof response.url !== 'string') {
    throw new ApiError(502, 'INVALID_FEEDBACK_RESPONSE', 'Bản ghi trả về không khớp với dẫn chứng.');
  }
  return response.url;
}

export async function fetchJob(attempt: string, mode: Mode, submit = false, retryFailedAt?: string) {
  const path = `/learner/skill-attempts/${encodeURIComponent(attempt)}/ai-feedback`;
  const value = submit ? await apiFetch<unknown>(path, { method: 'POST', json: { mode, retryFailedAt } })
    : await apiFetch<unknown>(`${path}?mode=${mode}`);
  if (!matchesJob(value, attempt) || value.mode !== mode) throw new ApiError(502, 'INVALID_FEEDBACK_RESPONSE', 'Phản hồi không khớp với lượt đang mở.');
  return value;
}

/** Speaking mới chỉ chấm bản chép lời. Các chế độ audio dùng để đọc lịch sử. */
export const mainMode = (writing: boolean): Mode => (writing ? 'WRITING_TEXT' : 'SPEAKING_TRANSCRIPT');

export function pollDelay(job: Job) {
  if (job.status === 'RETRY_SCHEDULED') return Math.min(60_000, Math.max(2_000, Date.parse(job.retryAt) - Date.now()));
  if (job.status === 'PROCESSING' || job.status === 'QUEUED') return 3_000;
}
