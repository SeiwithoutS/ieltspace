import { z } from 'zod';
import type { TranscriptionProvider, TranscriptionResult } from '../../integrations/ai/transcription.js';
import type { RecordingStorage } from '../../integrations/storage/recording-storage.js';
import { HttpError } from '../../utils/http.js';
import { RECORDING_MAX_BYTES } from './attempts.schemas.js';
import type { createAttemptsService } from './attempts.service.js';

const revision = z.number().int().positive().max(Number.MAX_SAFE_INTEGER).nullable();
export const savedRecordingRevisionInput = z.object({ revision }).strict();
type Input = z.infer<typeof savedRecordingRevisionInput>;
type Attempts = Pick<ReturnType<typeof createAttemptsService>, 'getSavedSpeakingRecording'>;
export type SavedSpeakingRecording = Awaited<ReturnType<Attempts['getSavedSpeakingRecording']>>;
const supportedExtensions = new Set(['webm', 'ogg', 'm4a', 'mp3', 'wav']);
export const staleRecording = () => new HttpError(409, 'RECORDING_REVISION_CHANGED', 'Bản ghi đã thay đổi. Hãy tải lại thông tin bài.');
const storageUnavailable = () => new HttpError(503, 'STORAGE_UNAVAILABLE', 'Chưa đọc được bản ghi đã lưu. Vui lòng thử lại.');
const sizeMismatch = () => new HttpError(422, 'RECORDING_SIZE_MISMATCH', 'Dung lượng audio trong kho không khớp với bản ghi.');
const mimeAliases = new Map([['audio/x-wav', 'audio/wav'], ['audio/wave', 'audio/wav'],
  ['audio/x-m4a', 'audio/mp4'], ['audio/mp3', 'audio/mpeg']]);

export function audioMime(value: string) {
  const base = value.split(';')[0].trim().toLowerCase();
  return mimeAliases.get(base) ?? base;
}

export async function readSavedSpeakingAudio(fetchAudio: typeof fetch, url: string, size: number, mime: string) {
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  try {
    const response = await fetchAudio(url, { signal: AbortSignal.timeout(15_000), redirect: 'error' });
    if (response.status === 404) throw new HttpError(404, 'RECORDING_NOT_FOUND', 'Audio của bản ghi không còn trong kho.');
    if (!response.ok || !response.body) throw storageUnavailable();
    reader = response.body.getReader();
    const type = audioMime(response.headers.get('content-type') ?? '');
    // Private Storage may serve a download as application/octet-stream.
    if (type && !['application/octet-stream', audioMime(mime)].includes(type)) {
      throw new HttpError(422, 'RECORDING_FORMAT_INVALID', 'Định dạng audio trong kho khác bản ghi đã lưu.');
    }
    const audio = Buffer.alloc(size);
    let offset = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (offset + value.byteLength > size) throw sizeMismatch();
      audio.set(value, offset);
      offset += value.byteLength;
    }
    if (offset !== size) throw sizeMismatch();
    return audio;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw storageUnavailable();
  } finally {
    void reader?.cancel().catch(() => undefined);
  }
}

export function matchesSavedSpeakingRecording(left: SavedSpeakingRecording, right: SavedSpeakingRecording) {
  return left.recording.id === right.recording.id && left.recording.audioPath === right.recording.audioPath &&
    left.recording.size === right.recording.size && left.recording.mimeType === right.recording.mimeType &&
    left.recording.sectionId === right.recording.sectionId && left.examSkillId === right.examSkillId;
}

export function signSavedSpeakingAudio(saved: SavedSpeakingRecording, storage: Pick<RecordingStorage, 'createDownloadUrl'>, now: Date) {
  const ttl = saved.contentExpiresAt ? Math.min(60, Math.floor((saved.contentExpiresAt.getTime() - now.getTime()) / 1000)) : 60;
  if (ttl < 1) throw new HttpError(410, 'CONTENT_EXPIRED', 'Nội dung đã hết hạn lưu.');
  return storage.createDownloadUrl(saved.recording.audioPath, ttl).catch(error => {
    if (error instanceof HttpError && error.status === 410) throw error;
    throw storageUnavailable();
  });
}

type SavedTranscriptResult = { source: 'GROQ_WHISPER'; status: 'FINAL' | 'UNAVAILABLE'; text: string | null };

export function createSavedSpeakingTranscriber({ attempts, storage, provider, fetchAudio = fetch, clock = () => new Date(), onSpeech }: {
  attempts: Attempts;
  storage: Pick<RecordingStorage, 'createDownloadUrl'>;
  provider: TranscriptionProvider;
  fetchAudio?: typeof fetch;
  clock?: () => Date;
  /** Có thì xin luôn mốc thời gian từng từ và trao kết quả để bước chấm âm thanh không phải phiên âm lại. */
  onSpeech?: (questionId: string, revision: number | null, speech: TranscriptionResult) => void;
}) {
  const running = new Map<string, Promise<SavedTranscriptResult>>();

  return async (userId: string, attemptId: string, questionId: string, input: Input) => {
    const readSaved = () => attempts.getSavedSpeakingRecording(userId, attemptId, questionId, input.revision);
    const saved = await readSaved();
    const { recording } = saved;
    const context = { skillAttemptId: attemptId, examSkillId: saved.examSkillId, questionId, part: saved.part,
      revision: saved.revision, prompt: saved.prompt, language: 'en-US' as const };
    const extension = recording.audioPath.split('.').at(-1) ?? '';
    const mime = recording.mimeType;
    if (!mime || !supportedExtensions.has(extension)) {
      throw new HttpError(422, 'RECORDING_FORMAT_INVALID', 'Định dạng ghi âm chưa hỗ trợ phiên âm dự phòng.');
    }
    if (!Number.isSafeInteger(recording.size) || recording.size < 1 || recording.size > RECORDING_MAX_BYTES) {
      throw new HttpError(422, 'RECORDING_SIZE_INVALID', 'Dung lượng audio ngoài phạm vi phiên âm dự phòng.');
    }
    async function transcribe(contentType: string): Promise<SavedTranscriptResult> {
      const url = await signSavedSpeakingAudio(saved, storage, clock());
      const audio = await readSavedSpeakingAudio(fetchAudio, url, recording.size, contentType);
      if (!matchesSavedSpeakingRecording(saved, await readSaved())) throw staleRecording();
      let text: string;
      try {
        const speech = await provider.transcribe(audio, `speaking.${extension}`, AbortSignal.timeout(25_000),
          onSpeech ? { wordTimestamps: true } : undefined);
        text = speech.text.trim();
        onSpeech?.(questionId, saved.revision ?? null, speech);
      } catch (error) {
        if (error instanceof HttpError && error.status === 410) throw error;
        if (error instanceof HttpError && error.status === 429) throw new HttpError(429, 'TRANSCRIPT_RATE_LIMITED', 'Groq đã chạm hạn mức. Hãy thử lại sau.');
        if (error instanceof HttpError && error.status === 503) throw new HttpError(503, 'TRANSCRIPT_UNAVAILABLE', 'Dịch vụ phiên âm dự phòng chưa sẵn sàng.');
        throw new HttpError(502, 'TRANSCRIPT_PROVIDER_FAILED', 'Chưa phiên âm được bản ghi bằng Groq Whisper.');
      }
      const usable = /\p{L}/u.test(text);
      return { source: 'GROQ_WHISPER', status: usable ? 'FINAL' : 'UNAVAILABLE', text: usable ? text : null };
    }

    const key = JSON.stringify([recording.id, recording.audioPath, recording.size, mime]);
    let pending = running.get(key);
    if (!pending) {
      pending = transcribe(mime).finally(() => running.delete(key));
      running.set(key, pending);
    }
    const result = await pending;
    if (!matchesSavedSpeakingRecording(saved, await readSaved())) throw staleRecording();
    return { ...context, ...result };
  };
}
