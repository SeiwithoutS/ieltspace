import assert from 'node:assert/strict';
import test from 'node:test';

Object.assign(process.env, {
  NODE_ENV: 'test', FRONTEND_ORIGIN: 'http://localhost:3000', AUTH_EMAIL_REDIRECT_URL: 'http://localhost:3000/login',
  SUPABASE_URL: 'https://example.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'test-key',
  DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
});
const { createGeminiSpeakingReviewer } = await import('../dist/integrations/ai/speaking-feedback.js');

const input = { part: 1, allowScores: false, answers: [
  { questionId: 'p1q0', prompt: 'Where is your hometown?', transcript: 'My hometown is a quiet coastal city.' },
] };

test('Gemini nhận JSON chỉ có câu hỏi và văn bản mẫu, tách khóa khỏi URL', async () => {
  const payload = { lexical: {}, grammar: {}, coherence: {} };
  const reviewer = createGeminiSpeakingReviewer({ apiKey: 'test-key', model: 'test-model', async request(url, init) {
    assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/models/test-model:generateContent');
    assert.equal(init.headers['x-goog-api-key'], 'test-key');
    const body = JSON.parse(init.body);
    assert.deepEqual(JSON.parse(body.contents[0].parts[0].text), input);
    assert.equal(body.generationConfig.responseMimeType, 'application/json');
    return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [
      { thought: true, text: 'internal thought' }, { text: JSON.stringify(payload) },
    ] } }] });
  } });
  assert.deepEqual(await reviewer.review(input), payload);
});

test('Gemini phân biệt hạn mức, cấu hình thiếu và đầu ra lỗi', async () => {
  const withResponse = response => createGeminiSpeakingReviewer({ apiKey: 'test-key', request: async () => response });
  await assert.rejects(createGeminiSpeakingReviewer({ apiKey: '', request: async () => assert.fail() }).review(input),
    { statusCode: 503, code: 'FEEDBACK_UNAVAILABLE' });
  await assert.rejects(withResponse(new Response('raw provider detail', { status: 429 })).review(input),
    { statusCode: 429, code: 'FEEDBACK_RATE_LIMITED', message: 'Gemini đã chạm hạn mức. Hãy thử lại sau.' });
  await assert.rejects(createGeminiSpeakingReviewer({ apiKey: 'test-key', async request() {
    throw new DOMException('Deadline reached', 'TimeoutError');
  } }).review(input), { statusCode: 503, code: 'FEEDBACK_TIMEOUT' });
  await assert.rejects(withResponse(Response.json({ candidates: [{ finishReason: 'MAX_TOKENS' }] })).review(input),
    { statusCode: 502, code: 'INVALID_FEEDBACK_RESPONSE' });
});
