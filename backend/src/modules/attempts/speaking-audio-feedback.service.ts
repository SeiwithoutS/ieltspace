import { z } from 'zod';
import type { AudioEvidenceWindow, SpeakingAudioReviewer } from '../../integrations/ai/speaking-audio-feedback.js';
import { invalidSpeakingFeedback } from '../../integrations/ai/speaking-feedback.js';
import type { TranscriptionProvider, TranscriptionResult } from '../../integrations/ai/transcription.js';
import type { RecordingStorage } from '../../integrations/storage/recording-storage.js';
import { HttpError } from '../../utils/http.js';
import type { createAttemptsService } from './attempts.service.js';
import { audioMime, matchesSavedSpeakingRecording, readSavedSpeakingAudio, signSavedSpeakingAudio, staleRecording } from './speaking-transcript.service.js';

const maxAudioBytes = 8 * 1024 * 1024;
const maxAudioMs = 180_000;
const formats = new Map([['audio/webm', 'audio/webm'], ['audio/ogg', 'audio/ogg'],
  ['audio/wav', 'audio/wav'], ['audio/mpeg', 'audio/mp3'], ['audio/mp4', 'audio/m4a']]);
const criterion = z.object({ comment: z.string().trim().min(1).max(1500), evidence: z.array(z.object({
  windowId: z.number().int().positive(), note: z.string().trim().min(1).max(500),
}).strict()).min(1).max(2) }).strict().nullable();
const providerOutput = z.object({ pronunciation: criterion, fluency: criterion }).strict();

export function buildAudioEvidenceWindows(words: TranscriptionResult['words'], durationMs: number) {
  const aligned = (words ?? []).flatMap(word => {
    if (typeof word?.word !== 'string' || !/\p{L}/u.test(word.word) || !Number.isFinite(word.start) || !Number.isFinite(word.end)) return [];
    const startMs = Math.round(word.start * 1000);
    const endMs = Math.min(durationMs, Math.round(word.end * 1000));
    if (startMs < 0 || startMs >= endMs || word.end * 1000 > durationMs + 250) return [];
    return [{ startMs, endMs, text: word.word.trim() }];
  }).sort((a, b) => a.startMs - b.startMs);
  if (aligned.length < 3) return [];

  const windows: AudioEvidenceWindow[] = [];
  const add = (item: Omit<AudioEvidenceWindow, 'id'>) => windows.push({ id: windows.length + 1, ...item });
  const [first, ...rest] = aligned;
  let phrase = { ...first, words: 1 };
  let previous = first;
  const addPhrase = () => add({ type: 'SPEECH', startMs: phrase.startMs, endMs: phrase.endMs, text: phrase.text });
  for (const word of rest) {
    const gapMs = word.startMs - phrase.endMs;
    if (gapMs >= 650 || phrase.words >= 8 || word.endMs - phrase.startMs > 4_000) {
      addPhrase();
      if (gapMs >= 650) add({ type: 'PAUSE', startMs: Math.max(0, phrase.endMs - 500), endMs: Math.min(durationMs, word.startMs + 500),
        gapMs, text: `${previous.text} … ${word.text}` });
      phrase = { ...word, words: 1 };
    } else {
      phrase.text += ` ${word.text}`;
      phrase.endMs = Math.max(phrase.endMs, word.endMs);
      phrase.words++;
    }
    previous = word;
  }
  addPhrase();
  return windows;
}

type AudioReaderOptions = {
  attempts: Pick<ReturnType<typeof createAttemptsService>, 'getSavedSpeakingRecording'>;
  storage: Pick<RecordingStorage, 'createDownloadUrl'>;
  transcriber: TranscriptionProvider;
  fetchAudio?: typeof fetch;
  clock?: () => Date;
  /** Lời phiên âm kèm mốc thời gian đã có từ bước trước của cùng lần chạy; có thì không phiên âm lại. */
  speechFor?: (questionId: string, revision: number | null) => TranscriptionResult | undefined;
};

export function createSavedSpeakingAudioReader({ attempts, storage, transcriber, fetchAudio = fetch, clock = () => new Date(), speechFor }: AudioReaderOptions) {
  return async (userId: string, attemptId: string, questionId: string, revision: number | null) => {
    const readSaved = () => attempts.getSavedSpeakingRecording(userId, attemptId, questionId, revision);
    const saved = await readSaved();
    const { recording } = saved;
    const originalMime = recording.mimeType ?? '';
    const mimeType = formats.get(audioMime(originalMime));
    if (!mimeType) throw new HttpError(422, 'RECORDING_FORMAT_INVALID', 'Định dạng bản ghi mẫu chưa được hỗ trợ.');
    if (!Number.isSafeInteger(recording.durationMs) || recording.durationMs < 1) {
      throw new HttpError(422, 'AUDIO_DURATION_UNAVAILABLE', 'Bản ghi mẫu chưa có thông tin thời lượng.');
    }
    if (!Number.isSafeInteger(recording.size) || recording.size < 1 || recording.size > maxAudioBytes || recording.durationMs > maxAudioMs) {
      throw new HttpError(422, 'AUDIO_SAMPLE_LIMIT', 'Bản ghi thử nghiệm cần tối đa 3 phút và 8 MB.');
    }
    const recheck = async () => {
      if (!matchesSavedSpeakingRecording(saved, await readSaved())) throw staleRecording();
    };
    const url = await signSavedSpeakingAudio(saved, storage, clock());
    const audio = await readSavedSpeakingAudio(fetchAudio, url, recording.size, originalMime);
    await recheck();
    let speech: TranscriptionResult | undefined = speechFor?.(questionId, saved.revision ?? null);
    const transcriptionStart = performance.now();
    if (!speech) try {
      const extension = recording.audioPath.split('.').at(-1);
      speech = await transcriber.transcribe(audio, `speaking.${extension}`, AbortSignal.timeout(25_000), { wordTimestamps: true });
    } catch (error) {
      if (error instanceof HttpError && error.status === 410) throw error;
      if (error instanceof HttpError && error.status === 429) throw new HttpError(429, 'TRANSCRIPT_RATE_LIMITED', 'Groq đã chạm hạn mức. Hãy thử lại sau.');
      throw new HttpError(503, 'TRANSCRIPT_UNAVAILABLE', 'Chưa lấy được bản chép lời và mốc thời gian từ Groq.');
    }
    const transcriptionMs = Math.round(performance.now() - transcriptionStart);
    await recheck();
    const durationMs = Math.floor(speech.durationSec * 1000);
    if (!Number.isSafeInteger(durationMs) || durationMs < 1) {
      throw new HttpError(422, 'AUDIO_DURATION_UNAVAILABLE', 'Chưa xác định được thời lượng của bản ghi mẫu.');
    }
    if (durationMs > maxAudioMs) throw new HttpError(422, 'AUDIO_SAMPLE_LIMIT', 'Bản ghi thử nghiệm cần tối đa 3 phút và 8 MB.');
    const windows = buildAudioEvidenceWindows(speech.words, durationMs);
    const transcript = /\p{L}/u.test(speech.text) ? speech.text.trim() : '';
    return { saved, audio, mimeType, durationMs, windows, transcript, transcriptionMs, recheck };
  };
}

export function createSampleSpeakingAudioFeedback({ reviewer, ...input }: AudioReaderOptions & { reviewer: SpeakingAudioReviewer }) {
  const prepare = createSavedSpeakingAudioReader(input);
  return {
    prepare,

    async review(userId: string, attemptId: string, questionId: string, revision: number | null) {
      const startedAt = performance.now();
      const { saved, audio, mimeType, durationMs, windows, transcript, transcriptionMs, recheck } = await prepare(userId, attemptId, questionId, revision);
      const base = { schemaVersion: 1 as const, skillAttemptId: attemptId, examSkillId: saved.examSkillId, questionId, part: saved.part,
        revision, durationMs, transcript: transcript || null, transcriptSource: 'GROQ_WHISPER' as const, overallBand: null };
      const metrics = { transcriptionMs, reviewMs: 0, totalMs: Math.round(performance.now() - startedAt),
        requests: { groq: 1, gemini: 0 }, tokens: null };
      if (!transcript || !windows.length) return { ...base, status: 'INSUFFICIENT_EVIDENCE' as const, reason: 'AUDIO_UNUSABLE' as const,
        pronunciation: null, fluency: null, model: null, metrics };

      const reviewStart = performance.now();
      const { output, usage } = await reviewer.review({ audio, mimeType, durationMs, prompt: saved.prompt, transcript, windows });
      const reviewMs = Math.round(performance.now() - reviewStart);
      const parsed = providerOutput.safeParse(output);
      if (!parsed.success) throw invalidSpeakingFeedback();
      function evidence(item: z.infer<typeof criterion>, allowPause: boolean) {
        if (!item) return null;
        return { comment: item.comment, evidence: item.evidence.map(({ windowId, note }) => {
          const window = windows[windowId - 1];
          if (!window || (!allowPause && window.type !== 'SPEECH')) throw invalidSpeakingFeedback();
          const { startMs, endMs, gapMs } = window;
          return { kind: 'AUDIO_RANGE' as const, questionId, startMs, endMs, note, ...(gapMs === undefined ? {} : { estimatedPauseMs: gapMs }) };
        }) };
      }
      const pronunciation = evidence(parsed.data.pronunciation, false);
      const fluency = evidence(parsed.data.fluency, true);
      await recheck();
      const complete = pronunciation !== null && fluency !== null;
      return { ...base, status: complete ? 'COMPLETED' as const : 'INSUFFICIENT_EVIDENCE' as const,
        reason: complete ? null : 'INSUFFICIENT_AUDIBLE_EVIDENCE' as const, pronunciation, fluency, model: reviewer.model,
        metrics: { transcriptionMs, reviewMs, totalMs: Math.round(performance.now() - startedAt), requests: { groq: 1, gemini: 1 }, tokens: usage } };
    },
  };
}
