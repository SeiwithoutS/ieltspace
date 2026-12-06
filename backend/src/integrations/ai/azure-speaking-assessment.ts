import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as speech from 'microsoft-cognitiveservices-speech-sdk';
import { z } from 'zod';
import { env } from '../../config.js';
import { HttpError } from '../../utils/http.js';

const pcmBytesPerSecond = 32_000;
const maxClipSeconds = 180;
const ffmpeg: string | null = createRequire(import.meta.url)('ffmpeg-static');
const score = z.number().finite().min(0).max(100);
const recognized = z.object({ accuracyScore: score, fluencyScore: score });
type Segment = { pronunciation: number; fluency: number; startMs: number; endMs: number };
const providerUnavailable = () => new HttpError(503, 'FEEDBACK_PROVIDER_UNAVAILABLE', 'Azure Speech F0 chưa sẵn sàng.');
const invalidResponse = () => new HttpError(502, 'INVALID_FEEDBACK_RESPONSE', 'Azure chưa trả điểm phát âm và độ trôi chảy hợp lệ.');

export function assertAzureSpeakingReady() {
  if (!env.AZURE_SPEECH_FREE_TIER_CONFIRMED || !env.AZURE_SPEECH_KEY ||
      !/^[a-z][a-z0-9]{1,39}$/.test(env.AZURE_SPEECH_REGION ?? '') || !ffmpeg || !existsSync(ffmpeg)) {
    throw providerUnavailable();
  }
}

export function decodeSpeakingPcm(audio: Buffer, signal: AbortSignal): Promise<Buffer> {
  signal.throwIfAborted();
  if (!ffmpeg || !existsSync(ffmpeg)) throw providerUnavailable();
  const executable = ffmpeg;
  return new Promise((resolve, reject) => {
    const child = spawn(executable, ['-nostdin', '-loglevel', 'error', '-protocol_whitelist', 'pipe', '-i', 'pipe:0',
      '-map', '0:a:0', '-t', String(maxClipSeconds + 1), '-ac', '1', '-ar', '16000', '-f', 's16le', 'pipe:1'],
    { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'], signal: AbortSignal.any([signal, AbortSignal.timeout(15_000)]) });
    const chunks: Buffer[] = [];
    let bytes = 0;
    child.stdout.on('data', (chunk: Buffer) => {
      bytes += chunk.length;
      if (bytes > maxClipSeconds * pcmBytesPerSecond) child.kill();
      else chunks.push(chunk);
    });
    child.stdin.on('error', (error: NodeJS.ErrnoException) => {
      if (error.code !== 'EPIPE') reject(error);
    });
    child.once('error', reject);
    child.once('close', code => {
      if (code !== 0 || bytes < 2 || bytes > maxClipSeconds * pcmBytesPerSecond) {
        reject(new HttpError(422, 'AUDIO_UNUSABLE', 'Bản ghi không đọc được hoặc dài hơn 3 phút.'));
      } else resolve(Buffer.concat(chunks, bytes));
    });
    child.stdin.end(audio);
  });
}

export function summarizeAzureSegments(segments: Segment[]): Segment | null {
  if (!segments.length) return null;
  if (segments.length === 1) return segments[0];
  const duration = (segment: Segment) => segment.endMs - segment.startMs;
  const seconds = segments.reduce((total, segment) => total + duration(segment), 0);
  const weighted = (key: 'pronunciation' | 'fluency') => Math.round(10 * segments.reduce(
    (total, segment) => total + segment[key] * duration(segment), 0) / seconds) / 10;
  const evidence = segments.reduce((longest, segment) => duration(segment) > duration(longest) ? segment : longest);
  return { ...evidence, pronunciation: weighted('pronunciation'), fluency: weighted('fluency') };
}

export async function assessAzureSpeaking(audio: Buffer, assertLive: () => Promise<void>, signal: AbortSignal) {
  assertAzureSpeakingReady();
  const pcm = await decodeSpeakingPcm(audio, signal);
  await assertLive();
  signal.throwIfAborted();
  const config = speech.SpeechConfig.fromSubscription(env.AZURE_SPEECH_KEY!, env.AZURE_SPEECH_REGION!);
  config.speechRecognitionLanguage = 'en-US';
  config.outputFormat = speech.OutputFormat.Detailed;
  const stream = speech.AudioInputStream.createPushStream(speech.AudioStreamFormat.getWaveFormatPCM(16_000, 16, 1));
  const recognizer = new speech.SpeechRecognizer(config, speech.AudioConfig.fromStreamInput(stream));
  const assessment = new speech.PronunciationAssessmentConfig('', speech.PronunciationAssessmentGradingSystem.HundredMark,
    speech.PronunciationAssessmentGranularity.FullText, false);
  assessment.applyTo(recognizer);
  const segments: Segment[] = [];
  const clipMs = Math.floor(pcm.length * 1000 / pcmBytesPerSecond);
  try {
    return await new Promise<Segment | null>((resolve, reject) => {
      const abort = () => reject(signal.reason);
      const done = (callback: () => void) => { signal.removeEventListener('abort', abort); callback(); };
      const fail = (error: unknown) => done(() => reject(error));
      signal.addEventListener('abort', abort, { once: true });
      recognizer.recognized = (_, { result }) => {
        if (result.reason !== speech.ResultReason.RecognizedSpeech) return;
        try {
          const { accuracyScore, fluencyScore } = recognized.parse(speech.PronunciationAssessmentResult.fromResult(result));
          const startMs = Math.max(0, Math.floor(result.offset / 10_000));
          const endMs = Math.min(clipMs, Math.ceil((result.offset + result.duration) / 10_000));
          if (startMs < endMs) segments.push({ pronunciation: accuracyScore, fluency: fluencyScore, startMs, endMs });
        } catch { fail(invalidResponse()); }
      };
      recognizer.canceled = (_, event) => {
        if (event.reason !== speech.CancellationReason.Error) return;
        const code = event.errorCode;
        fail(code === speech.CancellationErrorCode.TooManyRequests
          ? new HttpError(429, 'AZURE_RATE_LIMITED', 'Azure Speech đã chạm hạn mức.')
          : code === speech.CancellationErrorCode.AuthenticationFailure || code === speech.CancellationErrorCode.Forbidden
            ? providerUnavailable() : new HttpError(503, 'AZURE_UNAVAILABLE', 'Azure Speech chưa chấm được bản ghi.'));
      };
      recognizer.sessionStopped = () => done(() => resolve(summarizeAzureSegments(segments)));
      recognizer.startContinuousRecognitionAsync(() => {
        if (signal.aborted) { fail(signal.reason); return; }
        stream.write(Uint8Array.from(pcm).buffer);
        stream.close();
      }, () => fail(new HttpError(503, 'AZURE_UNAVAILABLE', 'Azure Speech chưa mở được phiên chấm.')));
    });
  } finally {
    stream.close();
    recognizer.close();
  }
}
