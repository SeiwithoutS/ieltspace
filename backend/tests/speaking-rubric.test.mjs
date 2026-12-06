import assert from 'node:assert/strict';
import test from 'node:test';

Object.assign(process.env, {
  NODE_ENV: 'test', FRONTEND_ORIGIN: 'http://localhost:3000', AUTH_EMAIL_REDIRECT_URL: 'http://localhost:3000/login',
  SUPABASE_URL: 'https://example.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'test-key',
  DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
});
const { createSampleSpeakingRubric } = await import('../dist/modules/attempts/speaking-rubric.service.js');
const { createGeminiSpeakingRubricReviewer, speakingRubricCodes } = await import('../dist/integrations/ai/speaking-rubric.js');
const { createAttemptsRouter } = await import('../dist/modules/attempts/attempts.routes.js');
const { env } = await import('../dist/config.js');

const body = { kind: 'qs', questions: ['Question?'] };
const recordings = [1, 2, 3].map(part => ({ partIndex: part - 1, questionId: `p${part}q0`, size: 4, durationMs: 30_000, revision: 2, status: 'UPLOADED' }));
const grade = (clips, missingCriterionPart = false) => Object.fromEntries(speakingRubricCodes.map((code, index) => [code, {
  score: [6, 7, 6, 6][index], comment: 'Nhận xét có dẫn chứng từ bản ghi mẫu.', evidence: clips
    .filter(clip => !missingCriterionPart || code !== 'PRONUNCIATION' || clip.part !== 3)
    .map(clip => ({ questionId: clip.questionId, windowId: 1, note: 'Nghe cụm từ trong câu trả lời.' })),
}]));

function fixture({ rows = recordings, sections = [1, 2, 3], parts = [body, { kind: 'cue', cue: { text: 'Describe a place.' } }, body],
  silentPart, shortPart, missingCriterionPart = false, invalidRange = false, revisionChanges = false } = {}) {
  const requested = [];
  const reads = [];
  let changed = false;
  const assess = createSampleSpeakingRubric({
    attempts: {
      async getAttempt() { return { examSkillId: 'version-one', skill: 'SPEAKING', mode: 'PRACTICE', status: 'COMPLETED',
        contentStatus: 'HELD', contentExpiresAt: null, sections,
        recordings: changed ? rows.map(row => ({ ...row, revision: 3 })) : rows }; },
      async getSpeakingContent(id, owner) {
        assert.equal(id, 'version-one');
        assert.deepEqual(owner, { userId: 'owner', id: 'sample' });
        return { parts };
      },
    },
    async prepare(_user, _id, questionId, revision) {
      assert.equal(revision, 2);
      const part = Number(questionId[1]);
      reads.push(part);
      const phrase = 'a quiet coastal city with friendly neighbours and';
      const windows = Array.from({ length: shortPart === part ? 1 : 7 }, (_, index) => ({ id: index + 1, type: 'SPEECH',
        startMs: index * 3000, endMs: (index + 1) * 3000, text: phrase }));
      return { saved: { part, examSkillId: 'version-one', revision, prompt: 'Prompt' }, audio: Buffer.from(questionId),
        mimeType: 'audio/webm', durationMs: 30_000, recheck: async () => {},
        transcript: silentPart === part ? '' : phrase, windows: silentPart === part ? [] : windows };
    },
    reviewer: { model: 'test-model', async review(parts, allowScores, clips) {
      requested.push({ parts, allowScores, clips: clips.map(clip => clip.part) });
      changed = revisionChanges;
      const output = grade(clips, missingCriterionPart);
      if (invalidRange) output.PRONUNCIATION.evidence[0].windowId = 999;
      return { output, usage: { inputTokens: null, outputTokens: null, totalTokens: null } };
    } },
  });
  return { analyze: part => assess('owner', 'sample', part), requested, reads };
}

test('đủ ba Part chấm một bộ tiêu chí và làm tròn 6, 7, 6, 6 thành 6,5', async () => {
  const { analyze, requested } = fixture();
  const result = await analyze();
  assert.equal(result.status, 'COMPLETED');
  assert.deepEqual(result.criteria.map(item => item.score), [6, 7, 6, 6]);
  assert.equal(result.overallBand, 6.5);
  assert.equal(result.sectionBand, null);
  assert.deepEqual(requested, [{ parts: [1, 2, 3], allowScores: true, clips: [1, 2, 3] }]);
  assert.deepEqual(result.criteria[1].evidence.map(({ part, questionId, revision, startMs, endMs, quote }) =>
    [part, questionId, revision, startMs, endMs, quote]), [1, 2, 3].map(part =>
    [part, `p${part}q0`, 2, 0, 3000, 'a quiet coastal city with friendly neighbours and']));
});

test('chấm riêng Part chỉ trả band Part, không thay bằng band toàn bài', async () => {
  const { analyze, reads } = fixture({ sections: [2] });
  const result = await analyze(2);
  assert.equal(result.overallBand, null);
  assert.equal(result.sectionBand, 6.5);
  assert.deepEqual(reads, [2]);
  await assert.rejects(analyze(1), { code: 'PART_NOT_FOUND' });
});

test('không ra band khi thiếu Part, thiếu câu, im lặng, thiếu từ hoặc thiếu dẫn chứng của một tiêu chí', async () => {
  const cases = [
    [{ sections: [1, 2] }, 'PART_NOT_SELECTED', 3],
    [{ rows: recordings.slice(0, 2) }, 'MISSING_RECORDINGS', 3],
    [{ parts: [{ kind: 'qs', questions: ['One?', 'Two?'] }, { kind: 'cue', cue: { text: 'Prompt' } }, body] }, 'MISSING_RECORDINGS', 1],
    [{ silentPart: 3 }, 'UNUSABLE_AUDIO', 3],
    [{ shortPart: 2 }, 'SAMPLE_TOO_SHORT', 2],
  ];
  for (const [config, reason, part] of cases) {
    const { analyze, requested } = fixture(config);
    const result = await analyze();
    assert.equal(result.status, 'INSUFFICIENT_EVIDENCE');
    assert.equal(result.overallBand, null);
    assert.equal(result.coverage[part - 1].reason, reason);
    assert.ok(result.criteria.every(item => item.score === null));
    assert.ok(result.criteria.some(item => item.comment && item.evidence.length));
    assert.equal(requested[0].allowScores, false);
  }
  const weak = await fixture({ missingCriterionPart: true }).analyze();
  assert.equal(weak.overallBand, null);
  assert.deepEqual(weak.criteria.map(item => item.score), [6, 7, 6, null]);
  assert.equal(weak.criteria[3].reason, 'CRITERION_EVIDENCE');
});

test('không gọi Gemini cho bài trắng, chặn bản ghi chưa tải, mốc sai và revision đổi khi chấm', async () => {
  const missing = fixture({ rows: [] });
  assert.equal((await missing.analyze()).criteria.length, 4);
  assert.deepEqual(missing.requested, []);
  const pending = fixture({ rows: [...recordings.slice(0, 2), { ...recordings[2], status: 'PENDING' }] });
  await assert.rejects(pending.analyze(), { code: 'RECORDING_NOT_UPLOADED' });
  assert.deepEqual(pending.reads, []);
  await assert.rejects(fixture({ invalidRange: true }).analyze(), { code: 'INVALID_FEEDBACK_RESPONSE' });
  await assert.rejects(fixture({ revisionChanges: true }).analyze(), { code: 'RECORDING_REVISION_CHANGED' });
});

test('Gemini nhận các audio có nhãn riêng trong một yêu cầu và schema chỉ nhận điểm tiêu chí', async () => {
  const clips = [1, 2, 3].map(part => ({ part, questionId: `p${part}q0`, prompt: 'Prompt', transcript: 'English', windows: [],
    audio: Buffer.from(`clip${part}`), mimeType: 'audio/wav' }));
  const reviewer = createGeminiSpeakingRubricReviewer({ apiKey: 'fixture', request: async (_, { body }) => {
    const { contents, generationConfig } = JSON.parse(body);
    const [scope, ...parts] = contents[0].parts;
    assert.deepEqual(JSON.parse(scope.text), { requestedParts: [1, 2, 3], allowScores: true });
    assert.deepEqual(generationConfig.responseJsonSchema.required, speakingRubricCodes);
    clips.forEach((clip, index) => {
      assert.equal(JSON.parse(parts[index * 2].text).questionId, clip.questionId);
      assert.equal(parts[index * 2 + 1].inlineData.data, clip.audio.toString('base64'));
    });
    return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(grade(clips)) }] } }] });
  } });
  assert.deepEqual((await reviewer.review([1, 2, 3], true, clips)).output, grade(clips));
});

test('tuyến rubric chỉ được gắn cho lượt mẫu ngoài production', () => {
  const previous = env.NODE_ENV;
  const deps = { sampleTranscript: { attemptId: '22222222-2222-4222-8222-222222222222', provider: {} } };
  const route = target => target.stack.some(layer => layer.route?.path.endsWith('/sample-speaking-rubric'));
  try {
    assert.equal(route(createAttemptsRouter()), false);
    assert.equal(route(createAttemptsRouter(deps)), true);
    env.NODE_ENV = 'production';
    assert.equal(route(createAttemptsRouter(deps)), false);
  } finally { env.NODE_ENV = previous; }
});
