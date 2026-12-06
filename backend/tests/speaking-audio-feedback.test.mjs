import assert from 'node:assert/strict';
import test from 'node:test';

Object.assign(process.env, {
  NODE_ENV: 'test', FRONTEND_ORIGIN: 'http://localhost:3000', AUTH_EMAIL_REDIRECT_URL: 'http://localhost:3000/login',
  SUPABASE_URL: 'https://example.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'test-key',
  DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
});
const { buildAudioEvidenceWindows, createSampleSpeakingAudioFeedback } = await import('../dist/modules/attempts/speaking-audio-feedback.service.js');
const { createGeminiSpeakingAudioReviewer } = await import('../dist/integrations/ai/speaking-audio-feedback.js');
const { HttpError } = await import('../dist/utils/http.js');
const { createAttemptsRouter } = await import('../dist/modules/attempts/attempts.routes.js');
const { env } = await import('../dist/config.js');

const words = [
  { word: 'My', start: .25, end: .45 }, { word: 'hometown', start: .45, end: .95 }, { word: 'is', start: .96, end: 1.1 },
  { word: 'a', start: 2.4, end: 2.5 }, { word: 'coastal', start: 2.5, end: 2.9 }, { word: 'city.', start: 2.9, end: 3.3 },
];
const bytes = Buffer.from('synthetic audio fixture');
const speaking = { text: 'My hometown is a coastal city.', words, durationSec: 4.2, paragraphs: [] };
const feedback = { pronunciation: { comment: 'Âm nghe rõ.', evidence: [{ windowId: 1, note: 'Nghe cụm từ đầu.' }] },
  fluency: { comment: 'Có đoạn ngắt ở giữa câu.', evidence: [{ windowId: 2, note: 'Nghe cuối và đầu hai cụm.' }] } };

function fixture({ mimeType = 'audio/mp4;codecs=mp4a.40.2', transcribed = speaking, response = feedback, expireDuringReview = false } = {}) {
  const seen = { read: [], requests: [], paths: [] };
  let expired = false;
  const service = createSampleSpeakingAudioFeedback({
    attempts: { async getSavedSpeakingRecording(user, id, questionId, revision) {
      seen.read.push([user, id, questionId, revision]);
      if (expired) throw new HttpError(410, 'CONTENT_EXPIRED', 'Expired');
      if (revision !== 2) throw new HttpError(409, 'RECORDING_REVISION_CHANGED', 'Stale');
      return { part: 1, revision, examSkillId: 'version-1', prompt: 'Where is your hometown?', contentExpiresAt: null,
        recording: { id: 'recording-2', audioPath: 'saved/p1q0-2.m4a', size: bytes.length, durationMs: 5000, mimeType, sectionId: 'part-one' } };
    } },
    storage: { async createDownloadUrl(path) { seen.paths.push(path); return 'https://sample.test/exact-audio'; } },
    fetchAudio: async () => new Response(bytes, { headers: { 'content-type': mimeType } }),
    transcriber: { async transcribe(buffer, name, _signal, options) {
      seen.requests.push('Groq');
      assert.deepEqual(buffer, bytes);
      assert.equal(name, 'speaking.m4a');
      assert.deepEqual(options, { wordTimestamps: true });
      return transcribed;
    } },
    reviewer: { model: 'sample-model', async review(input) {
      seen.requests.push('Gemini');
      assert.deepEqual(input.audio, bytes);
      assert.equal(input.mimeType, 'audio/m4a');
      assert.equal(input.transcript, transcribed.text);
      expired = expireDuringReview;
      return { output: response, usage: { inputTokens: 50, outputTokens: 30, totalTokens: 80 } };
    } },
  });
  return { service, seen };
}

test('mốc Groq nằm trong clip và loại bỏ đoạn nghỉ đầu/cuối; khoảng ngắt ước tính có lời nói hai phía', () => {
  const windows = buildAudioEvidenceWindows([...words, { word: 'outside', start: 4, end: 5 }], 4200);
  assert.deepEqual(windows, [
    { id: 1, type: 'SPEECH', startMs: 250, endMs: 1100, text: 'My hometown is' },
    { id: 2, type: 'PAUSE', startMs: 600, endMs: 2900, gapMs: 1300, text: 'is … a' },
    { id: 3, type: 'SPEECH', startMs: 2400, endMs: 3300, text: 'a coastal city.' },
  ]);
  assert.deepEqual(buildAudioEvidenceWindows([], 4200), []);
});

test('nhận xét dùng đúng câu và đường dẫn đã lưu, không tính band', async () => {
  const { service, seen } = fixture();
  const result = await service.review('owner', 'sample', 'p1q0', 2);
  assert.equal(result.durationMs, 4200);
  assert.equal(result.overallBand, null);
  assert.equal(result.status, 'COMPLETED');
  assert.deepEqual(result.fluency.evidence[0], { kind: 'AUDIO_RANGE', questionId: 'p1q0', startMs: 600, endMs: 2900,
    estimatedPauseMs: 1300, note: 'Nghe cuối và đầu hai cụm.' });
  assert.deepEqual(seen.requests, ['Groq', 'Gemini']);
  assert.deepEqual(seen.paths, ['saved/p1q0-2.m4a']);
});

test('im lặng bỏ qua Gemini, bỏ kết quả hết hạn, chặn ID mốc sai và trường điểm của AI', async () => {
  const silent = fixture({ transcribed: { ...speaking, text: '', words: [] } });
  const result = await silent.service.review('owner', 'sample', 'p1q0', 2);
  assert.equal(result.status, 'INSUFFICIENT_EVIDENCE');
  assert.equal(result.model, null);
  assert.deepEqual(silent.seen.requests, ['Groq']);
  await assert.rejects(fixture({ expireDuringReview: true }).service.review('owner', 'sample', 'p1q0', 2), { statusCode: 410 });
  for (const response of [{ ...feedback, overallBand: 7 },
    { ...feedback, pronunciation: feedback.fluency },
    { ...feedback, fluency: { comment: 'Có ngắt.', evidence: [{ windowId: 99, note: 'Mốc sai' }] } }]) {
    await assert.rejects(fixture({ response }).service.review('owner', 'sample', 'p1q0', 2), { code: 'INVALID_FEEDBACK_RESPONSE' });
  }
});

test('Gemini nhận audio và ngữ cảnh có mốc, chỉ trả sử dụng token và kết quả JSON', async () => {
  const reviewer = createGeminiSpeakingAudioReviewer({ apiKey: 'fixture-key', request: async (_url, { body }) => {
    const [media, context] = JSON.parse(body).contents[0].parts;
    assert.deepEqual(media.inlineData, { mimeType: 'audio/webm', data: bytes.toString('base64') });
    assert.deepEqual(JSON.parse(context.text), { prompt: 'Prompt', transcript: 'Sample', windows: [] });
    return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(feedback) }] } }],
      usageMetadata: { promptTokenCount: 50, candidatesTokenCount: 30, totalTokenCount: 80 } });
  } });
  assert.deepEqual(await reviewer.review({ audio: bytes, mimeType: 'audio/webm', prompt: 'Prompt', transcript: 'Sample', windows: [] }),
    { output: feedback, usage: { inputTokens: 50, outputTokens: 30, totalTokens: 80 } });
});

test('tuyến nhận xét audio và nghe bằng mốc chỉ được gắn ngoài production với lượt mẫu', () => {
  const deps = { sampleTranscript: { attemptId: '22222222-2222-4222-8222-222222222222', provider: {} } };
  const routes = value => createAttemptsRouter(value).stack.filter(layer => layer.route?.path.includes('sample-audio-feedback'));
  const previous = env.NODE_ENV;
  try {
    assert.equal(routes().length, 0);
    assert.equal(routes(deps).length, 2);
    env.NODE_ENV = 'production';
    assert.equal(routes(deps).length, 0);
  } finally {
    env.NODE_ENV = previous;
  }
});
