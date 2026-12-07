import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';

const pgModule = process.env.SAMPLE_TEST_PGLITE_MODULE;

test('Gemini provider on isolated PostgreSQL', { skip: !pgModule }, async t => {
  Object.assign(process.env, {
    NODE_ENV: 'test', FRONTEND_ORIGIN: 'http://localhost:3000', AUTH_EMAIL_REDIRECT_URL: 'http://localhost:3000/login',
    SUPABASE_URL: 'https://example.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'test-key',
    DATABASE_URL: 'postgresql://unused:unused@localhost:1/unused', GEMINI_FEEDBACK_FREE_TIER_CONFIRMED: 'true',
    GEMINI_FEEDBACK_PROJECT_KEYS: '', GEMINI_API_KEY: ' fixture-first , fixture-first, , fixture-second, fixture-third ',
    GEMINI_FEEDBACK_MAX_REQUESTS: '0', GEMINI_FEEDBACK_MAX_TOKENS: '0', GEMINI_FEEDBACK_MAX_AUDIO_SECONDS: '0',
  });
  const { PGlite } = await import(pathToFileURL(resolve(pgModule)).href);
  const { Prisma } = await import('@prisma/client');
  const { createGeminiFeedbackPilot, geminiFeedbackPilot } = await import('../dist/integrations/ai/gemini-feedback-pilot.js');
  const { prisma } = await import('../dist/lib/prisma.js');
  const { createGeminiSpeakingReviewer } = await import('../dist/integrations/ai/speaking-feedback.js');
  const pg = new PGlite();
  t.after(() => pg.close());
  await pg.exec('CREATE ROLE anon; CREATE ROLE authenticated;');
  await pg.exec(await readFile(new URL('../../docs/csdl/32_ai_feedback_gemini_budget.sql', import.meta.url), 'utf8'));
  const db = { $queryRaw: async (parts, ...values) => {
    const query = Prisma.sql(parts, ...values);
    return (await pg.query(query.text, query.values)).rows;
  } };
  const create = (keys, options = {}) => createGeminiFeedbackPilot({ db, keys, fallbackModels: [], ...options });
  const primary = { project: 'sample-project', secret: 'fixture-primary' };
  const backup = { project: primary.project, secret: 'fixture-backup' };
  const alternate = { project: 'alternate-project', secret: 'fixture-alternate' };
  const limited = () => Response.json({ error: { details: [
    { retryDelay: '90s' }, { violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] },
  ] } }, { status: 429, headers: { 'Retry-After': '60' } });
  const ok = () => new Response('ok');

  await t.test('daily 429 skips the same project/model across restart and tries another project', async () => {
    let now = new Date('2026-03-08T07:55:00Z');
    const clock = () => now;
    const calls = [];
    const model = 'quota-project-model';
    await create([primary, backup, alternate], { clock }).request(model, async (_model, key) => {
      calls.push(key);
      return key === primary.secret ? limited() : ok();
    });
    assert.deepEqual(calls, [primary.secret, alternate.secret]);
    await assert.rejects(create([backup], { clock }).request(model, () => assert.fail('Project is in cooldown')),
      { code: 'FEEDBACK_QUOTA_EXHAUSTED' });
    const [{ retry_at: until }] = (await pg.query('SELECT retry_at FROM public.ai_feedback_gemini_cooldowns WHERE model=$1', [model])).rows;
    assert.equal(until.toISOString(), '2026-03-08T08:00:00.000Z');
    await create([backup], { clock }).request('independent-model', ok);
    now = until;
    await create([backup], { clock }).request(model, ok);
  });

  await t.test('CSV deduplicates keys, rotates on key errors and 429, and ignores the retired app cap', async t => {
    const original = prisma.$queryRaw;
    prisma.$queryRaw = db.$queryRaw;
    t.after(() => { prisma.$queryRaw = original; });
    const calls = [];
    const send = async (model, key) => {
      calls.push([model, key]);
      if (key === 'fixture-first') return new Response(null, { status: 401 });
      return key === 'fixture-second' ? limited() : ok();
    };
    const model = 'csv-model';
    assert.equal((await geminiFeedbackPilot.request(model, send)).model, model);
    assert.equal((await geminiFeedbackPilot.request(model, send)).model, model);
    assert.deepEqual(calls, ['fixture-first', 'fixture-second', 'fixture-third', 'fixture-third'].map(key => [model, key]));
    const [{ project }] = (await pg.query('SELECT project FROM public.ai_feedback_gemini_cooldowns WHERE model=$1', [model])).rows;
    assert.match(project, /^key:[0-9a-f]{64}$/);
  });

  await t.test('fallback skips unavailable models and records the successful model', async () => {
    const pilot = create([primary], { fallbackModels: ['missing', 'overloaded', 'last-model'] });
    const calls = [];
    const output = { lexical: {}, grammar: {}, coherence: {} };
    const reviewer = createGeminiSpeakingReviewer({ model: 'limited', pilot, request: async url => {
      const model = new URL(url).pathname.split('/').at(-1).split(':')[0];
      assert.match(String(url), /:generateContent$/);
      calls.push(model);
      if (model === 'limited') return limited();
      if (model === 'missing') return new Response(null, { status: 404 });
      if (model === 'overloaded') return new Response(null, { status: 503 });
      return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(output) }] } }] });
    } });
    assert.deepEqual(await reviewer.review({ part: 1, allowScores: false, answers: [] }), output);
    assert.deepEqual(calls, ['limited', 'missing', 'overloaded', 'last-model']);
    assert.equal(reviewer.model, 'last-model');
  });

  await t.test('all models exhausted, permanent request errors and transient errors retain distinct outcomes', async () => {
    const pilot = create([primary], { fallbackModels: ['quota-other'] });
    await assert.rejects(pilot.request('quota-main', limited), { code: 'FEEDBACK_QUOTA_EXHAUSTED' });
    await assert.rejects(pilot.request('quota-main', () => assert.fail('Models are in cooldown')), { code: 'FEEDBACK_QUOTA_EXHAUSTED' });
    await assert.rejects(create([primary]).request('billing', () => new Response(null, { status: 402 })),
      { code: 'FEEDBACK_QUOTA_EXHAUSTED' });
    for (const [http, code] of [[400, 'FEEDBACK_PROVIDER_FAILED'], [403, 'FEEDBACK_PROVIDER_UNAVAILABLE'], [503, 'FEEDBACK_UNAVAILABLE']]) {
      await assert.rejects(create([primary]).request('sample-model', () => new Response(null, { status: http })), { code });
    }
    await assert.rejects(create([primary]).request('private-model', () =>
      Response.json({ error: { message: `Raw ${primary.secret}`, details: [{ reason: 'API_KEY_EXPIRED' }] } }, { status: 403 })),
      error => error.code === 'FEEDBACK_PROVIDER_UNAVAILABLE' && !JSON.stringify(error).includes(primary.secret));
  });

  await t.test('503 tries a second key and a slow backup leaves time for another model', async () => {
    const pilot = create([primary, backup, alternate], { fallbackModels: ['slow-fallback', 'healthy-fallback'] });
    const calls = [];
    const result = await pilot.request('overloaded-primary', async (model, key) => {
      calls.push([model, key]);
      if (model === 'overloaded-primary') return new Response(null, { status: 503 });
      if (model === 'slow-fallback') throw new DOMException('Provider attempt timed out', 'TimeoutError');
      return ok();
    });
    assert.equal(result.model, 'healthy-fallback');
    assert.deepEqual(calls, [['overloaded-primary', primary.secret], ['overloaded-primary', backup.secret],
      ['slow-fallback', primary.secret], ['healthy-fallback', primary.secret]]);

    const controller = new AbortController();
    const stopped = new DOMException('Request deadline reached', 'TimeoutError');
    let attempts = 0;
    await assert.rejects(pilot.request('overloaded-primary', async () => {
      attempts++;
      controller.abort(stopped);
      throw stopped;
    }, controller.signal), error => error === stopped);
    assert.equal(attempts, 1);
  });
});
