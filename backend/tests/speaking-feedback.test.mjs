import assert from 'node:assert/strict';
import test from 'node:test';

Object.assign(process.env, {
  NODE_ENV: 'test', FRONTEND_ORIGIN: 'http://localhost:3000', AUTH_EMAIL_REDIRECT_URL: 'http://localhost:3000/login',
  SUPABASE_URL: 'https://example.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'test-key',
  DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
});
const { createGeminiSpeakingReviewer } = await import('../dist/integrations/ai/speaking-feedback.js');
const { assessSpeakingTranscript } = await import('../dist/modules/attempts/speaking-feedback.service.js');

test('Điểm bản chép lời phụ thuộc vào mã tiêu chí, kể cả khi đổi thứ tự', async () => {
  const { hasTranscriptScores, isTranscriptScore } = await import('../dist/modules/grading/ai-feedback-contract.js');
  const grammar = { code: 'GRAMMATICAL_RANGE_ACCURACY', score: 0 };
  const lexical = { code: 'LEXICAL_RESOURCE', score: 7 };
  const audio = { code: 'PRONUNCIATION', score: 8 };
  assert.equal(hasTranscriptScores([grammar, lexical]), true);
  assert.equal(hasTranscriptScores([lexical, audio, { ...grammar, score: null }]), false);
  assert.equal(hasTranscriptScores([audio, lexical, lexical]), false);
  assert.deepEqual([audio, lexical, grammar].filter(item => isTranscriptScore(item.code)), [lexical, grammar]);
});

const input = { part: 1, allowScores: false, answers: [
  { questionId: 'p1q0', prompt: 'Where is your hometown?', transcript: 'My hometown is a quiet coastal city.' },
] };

for (const part of [1, 3]) test(`Part ${part}: nhận xét đúng từng bản ghi và chỉ một cặp điểm cho cả Part`, async () => {
  const ids = [0, 1, 10].map(n => `p${part}q${n}`);
  const answers = ids.map((questionId, index) => ({ questionId, prompt: 'Which book do you like?',
    transcript: `I like book number ${index}. It has a very interesting story about a small mountain village.` }));
  const prepared = { answers, base: { scope: { sections: [part] }, warnings: [] }, async recheck() {} };
  let calls = 0;
  const comments = Object.fromEntries(ids.slice().reverse().map(id => [id, 'Nhận xét cho ' + id]));
  const reviewer = createGeminiSpeakingReviewer({ apiKey: 'test-key', request: async (_url, init) => {
    calls++;
    const body = JSON.parse(init.body);
    const { parts } = body.contents[0];
    assert.deepEqual(Object.keys(parts[0]), ['text']);
    const payload = JSON.parse(parts[0].text);
    assert.equal(payload.allowScores, true);
    assert.deepEqual(payload.answers.map(answer => answer.questionId), ids);
    assert.deepEqual(body.generationConfig.responseJsonSchema.properties.questionComments.required, ids);
    const coherence = { comment: 'Ý rõ ràng.', evidence: [ids[2] + ':2'] };
    const output = { questionComments: comments, coherence, lexical: { ...coherence, score: 7 },
      grammar: { ...coherence, score: 6, evidence: [ids[0] + ':1', ids[1] + ':1'] } };
    return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(output) }] } }] });
  } });
  const { status, group } = await assessSpeakingTranscript(prepared, reviewer);
  assert.equal(calls, 1);
  assert.equal(status, 'COMPLETED');
  assert.deepEqual(group.questionComments, ids.map(questionId => ({ questionId, comment: 'Nhận xét cho ' + questionId })));
  assert.deepEqual(group.criteria.map(c => c.score), [null, 7, 6, null]);
  assert.equal(group.band, null);
  assert.equal(group.criteria[1].evidence[0].questionId, ids[2]);
  assert.equal(group.criteria[2].evidence[1].quote, 'I like book number 1.');
  delete comments[ids[1]];
  await assert.rejects(assessSpeakingTranscript(prepared, reviewer), { code: 'INVALID_FEEDBACK_RESPONSE' });
});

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
