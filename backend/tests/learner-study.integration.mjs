import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

const pgModule = process.env.SAMPLE_TEST_PGLITE_MODULE;

test('Study goals, Flashcard sessions and check-ins persist with independent progress and streaks', { skip: !pgModule }, async t => {
  Object.assign(process.env, {
    NODE_ENV: 'test', FRONTEND_ORIGIN: 'http://localhost:3000', AUTH_EMAIL_REDIRECT_URL: 'http://localhost:3000/login',
    SUPABASE_URL: 'https://example.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'test-key',
    DATABASE_URL: 'postgresql://unused:unused@localhost:1/unused',
  });
  const { PGlite } = await import(pathToFileURL(resolve(pgModule)).href);
  const { Prisma } = await import('@prisma/client');
  const { requireAuth, requireRole } = await import('../dist/middleware/auth.js');
  const { createLearnerStudyRouter } = await import('../dist/modules/learner/study.routes.js');
  const { summarizeCheckInDays } = await import('../dist/modules/learner/study-overview.js');
  const db = new PGlite();
  try {
    const baseline = await readFile(new URL('../../docs/csdl/01_tao_cau_truc_moi.sql', import.meta.url), 'utf8');
    const tables = ['study_goals', 'vocabulary_set_items', 'flashcard_sessions', 'flashcard_session_items', 'system_settings', 'learning_activities'];
    const definitions = tables.map(name => baseline.match(new RegExp(`create table public\\.${name} \\([\\s\\S]*?\\r?\\n\\);`, 'i'))?.[0]);
    assert.ok(definitions.every(Boolean));
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated;
      CREATE TABLE public.users (id uuid primary key, role text default 'LEARNER', status text default 'ACTIVE');
      CREATE TABLE public.vocabularies (id uuid primary key);
      CREATE TABLE public.vocabulary_sets (id uuid primary key, name text);
      CREATE TABLE public.exam_sets (id uuid primary key, name text);
      CREATE TABLE public.exams (id uuid primary key, exam_set_id uuid, title text);
      CREATE TABLE public.exam_skills (id uuid primary key, exam_id uuid, skill text, form text);
      CREATE TABLE public.attempts (id uuid primary key, user_id uuid, exam_id uuid, attempt_type text, status text, completed_at timestamptz, selected_scope jsonb);
      CREATE TABLE public.skill_attempts (id uuid primary key, attempt_id uuid, exam_skill_id uuid, status text, completed_at timestamptz,
        section_id uuid, question_group_id uuid, band_score numeric, accuracy numeric, correct_count int, total_questions int,
        content_status text DEFAULT 'AVAILABLE', content_expires_at timestamptz, mode text);
      CREATE TABLE public.grading_requests (id uuid primary key, skill_attempt_id uuid, status text,
        cancel_reason text, assignment_deadline timestamptz, requested_at timestamptz);
      CREATE TABLE public.grading_reviews (grading_request_id uuid, status text, published_at timestamptz,
        id uuid default gen_random_uuid(), overall_score numeric);
      CREATE TABLE public.grading_scores (grading_review_id uuid, section_id uuid);
      CREATE TABLE public.exam_sections (id uuid primary key, exam_skill_id uuid, order_no int);
      CREATE TABLE public.submission_contents (skill_attempt_id uuid, recording_status text);
      CREATE TABLE public.ai_feedback_jobs (id uuid primary key default gen_random_uuid(), skill_attempt_id uuid, exam_skill_id uuid, mode text, status text,
        details jsonb default '{}'::jsonb, retained_band jsonb, updated_at timestamptz default now());
      ${definitions.join('\n')}`);
    await db.exec(await readFile(new URL('../../docs/csdl/14_learner_study_history.sql', import.meta.url), 'utf8'));
    const activityMigration = await readFile(new URL('../../docs/csdl/15_learner_activity.sql', import.meta.url), 'utf8');
    await db.exec(activityMigration);
    await db.exec(await readFile(new URL('../../docs/csdl/16_learner_checkins.sql', import.meta.url), 'utf8'));
    function client(engine) {
      const execute = (template, ...values) => {
        const query = Array.isArray(template) ? Prisma.sql(template, ...values) : template;
        return engine.query(query.text, query.values);
      };
      return {
        $queryRaw: async (...args) => (await execute(...args)).rows,
        $executeRaw: async (...args) => (await execute(...args)).affectedRows,
      };
    }
    const router = createLearnerStudyRouter({ ...client(db), $transaction: fn => db.transaction(tx => fn(client(tx))) });
    assert.ok(router.stack.some(layer => layer.handle === requireAuth));
    const invoke = (handler, options) => new Promise((resolve, reject) => {
      const res = { code: 200, status(code) { this.code = code; return this; }, json(body) { resolve({ code: this.code, body }); } };
      handler(options, res, reject);
    });
    await assert.rejects(invoke(requireAuth, { headers: {} }), { code: 'UNAUTHENTICATED' });
    await assert.rejects(invoke(requireRole('LEARNER'), { appUser: { role: 'TEACHER' } }), { code: 'FORBIDDEN' });
    const learner = randomUUID();
    const other = randomUUID();
    const word1 = randomUUID();
    const word2 = randomUUID();
    await db.query('INSERT INTO public.users(id) VALUES ($1),($2)', [learner, other]);
    await db.query('INSERT INTO public.vocabularies(id) VALUES ($1),($2)', [word1, word2]);

    const call = (path, method = 'get', body = {}, owner = learner, query = {}) => {
      const route = router.stack.find(layer => layer.route?.path === path && layer.route.methods[method]).route;
      return invoke(route.stack.at(-1).handle, { body, query, appUser: { id: owner } });
    };
    const goal = { overall: 7.5, listening: 8, reading: 0, writing: null, speaking: 6.5, dailySessions: 2 };
    assert.equal((await call('/goals')).body.current, null);
    await assert.rejects(call('/goals', 'post', { ...goal, overall: 7.2 }), { code: 'INVALID_GOAL' });
    const first = (await call('/goals', 'post', goal)).body.current;
    assert.equal(first.reading, 0);
    assert.equal(first.id, (await call('/goals', 'post', goal)).body.current.id);
    const second = (await call('/goals', 'post', { ...goal, dailySessions: 3 })).body.current;
    assert.ok(second.effectiveFrom >= first.effectiveFrom);
    assert.deepEqual((await call('/goals')).body.history.map(row => row.id), [second.id, first.id]);
    assert.equal((await call('/goals', 'get', {}, other)).body.current, null);
    const edit = async (editedField, changes) => (await call('/goals', 'post', { ...goal, editedField, ...changes })).body.current;
    const fromA = await edit('overall', { overall: 8 });
    assert.equal(fromA.dailySessions, 3);
    const fromB = await edit('dailySessions', { dailySessions: 4 });
    assert.equal(fromB.overall, 8);
    assert.equal((await edit('dailySessions', { dailySessions: 4 })).id, fromB.id);
    await call('/goals', 'post', { ...goal, dailySessions: 3 });

    const result = { id: randomUUID(), ownerId: learner, title: 'Ôn từ', finishedAt: Date.now() - 60_000, elapsedSeconds: 26, reason: 'stopped',
      source: { type: 'REVIEW' }, cardIds: [word1, word2], reviews: [{ wordId: word1, remembered: false }] };
    await assert.rejects(call('/flashcards', 'post', result, other), { code: 'SESSION_OWNER_MISMATCH' });
    await assert.rejects(call('/flashcards', 'post', { ...result, cardIds: [word1, word1] }), { code: 'INVALID_FLASHCARD_SESSION' });
    await assert.rejects(call('/flashcards', 'post', { ...result, cardIds: [word1, randomUUID()] }), { code: 'UNKNOWN_FLASHCARD' });
    const [created, duplicate] = await Promise.all([call('/flashcards', 'post', result), call('/flashcards', 'post', result)]);
    assert.deepEqual([created.code, duplicate.code].sort(), [200, 201]);
    assert.equal((await call('/flashcards', 'get', {}, other)).body.stats.sessions, 0);
    await assert.rejects(call('/flashcards', 'post', { ...result, ownerId: other }, other), { code: 'SESSION_CONFLICT' });
    assert.deepEqual((await call('/flashcards')).body.stats, { sessions: 1, reviewedWords: 1, forgottenIds: [word1] });
    assert.deepEqual((await db.query('SELECT is_qualified FROM public.flashcard_sessions')).rows, [{ is_qualified: false }]);
    const newer = { ...result, id: randomUUID(), finishedAt: result.finishedAt + 30_000, reason: 'completed',
      reviews: [{ wordId: word1, remembered: true }, { wordId: word2, remembered: false }] };
    assert.equal((await call('/flashcards', 'post', newer)).code, 201);
    const history = (await call('/flashcards')).body;
    assert.deepEqual(history.stats, { sessions: 2, reviewedWords: 2, forgottenIds: [word2] });
    assert.deepEqual(history.items.map(row => row.id), [newer.id, result.id]);
    assert.equal(history.items[0].elapsedSeconds, 26);
    assert.deepEqual((await call('/flashcards', 'get', {}, learner, { before: newer.id })).body.items.map(row => row.id), [result.id]);
    assert.deepEqual((await db.query('SELECT is_qualified FROM public.flashcard_sessions WHERE id=$1', [newer.id])).rows, [{ is_qualified: true }]);
    assert.deepEqual((await db.query('SELECT flashcard_session_id FROM public.learning_activities')).rows, [{ flashcard_session_id: newer.id }]);

    const thresholdWords = Array.from({ length: 11 }, () => randomUUID());
    await db.query('INSERT INTO public.vocabularies(id) SELECT unnest($1::uuid[])', [thresholdWords]);
    const tenReviews = { ...result, id: randomUUID(), cardIds: thresholdWords, finishedAt: Date.now() - 5000,
      reviews: thresholdWords.slice(0, 10).map(wordId => ({ wordId, remembered: true })) };
    assert.equal((await call('/flashcards', 'post', tenReviews)).code, 201);
    assert.equal((await call('/flashcards', 'post', tenReviews)).code, 200);
    assert.equal((await db.query('SELECT count(*)::int AS n FROM public.learning_activities')).rows[0].n, 2);

    const atMidnight = ['2025-12-31T16:59:59.999Z', '2025-12-31T17:00:00Z'];
    const historicalIds = [randomUUID(), randomUUID()];
    for (const [index, completedAt] of atMidnight.entries()) {
      await db.query(`INSERT INTO public.flashcard_sessions
        (id,user_id,source_type,total_cards,minimum_cards,reviewed_count,status,is_qualified,started_at,completed_at)
        VALUES ($1,$2,'REVIEW',1,1,1,'COMPLETED',true,$3,$3)`, [historicalIds[index], learner, completedAt]);
    }
    await db.exec(activityMigration);
    await db.exec(activityMigration);
    assert.deepEqual((await db.query(`SELECT activity_date::text AS day FROM public.learning_activities
      WHERE flashcard_session_id=ANY($1::uuid[]) ORDER BY day`, [historicalIds])).rows, [{ day: '2025-12-31' }, { day: '2026-01-01' }]);
    assert.equal((await db.query('SELECT count(*)::int AS n FROM public.learning_activities')).rows[0].n, 4);
    await db.query(`INSERT INTO public.learner_checkins (user_id,checked_in_at) VALUES ($1,$2),($1,$3)`, [learner, ...atMidnight]);
    assert.deepEqual((await db.query('SELECT checkin_date::text AS day FROM public.learner_checkins ORDER BY day')).rows,
      [{ day: '2025-12-31' }, { day: '2026-01-01' }]);
    const priorWeek = ['2026-01-01', '2026-01-02', '2026-01-02', '2026-01-03'];
    const sunday = summarizeCheckInDays('2026-01-04', [...priorWeek, '2026-01-07']);
    assert.equal(sunday.currentStreak, 3);
    assert.equal(sunday.checkedInToday, false);
    assert.deepEqual(sunday.checkInDays.map(day => day.checkedIn), [false, false, false, true, true, true, false]);
    const missed = summarizeCheckInDays('2026-01-05', priorWeek);
    assert.equal(missed.longestStreak, 3);
    assert.equal(missed.currentStreak, 0);
    assert.equal(missed.checkInDays[0].date, '2026-01-05');

    const examSet = randomUUID();
    const exam = randomUUID();
    const listening = randomUUID();
    const reading = randomUUID();
    const writing = randomUUID();
    await db.query(`INSERT INTO public.exam_sets VALUES ($1,'Bộ đề thử')`, [examSet]);
    await db.query(`INSERT INTO public.exams VALUES ($1,$2,'Test 1')`, [exam, examSet]);
    await db.query(`INSERT INTO public.exam_skills VALUES ($1,$2,'LISTENING',null),($3,$2,'WRITING','ACADEMIC')`, [listening, exam, writing]);
    const saveScore = async (owner, skillId, scope, status, band, accuracy) => {
      const attempt = randomUUID();
      const score = randomUUID();
      await db.query(`INSERT INTO public.attempts VALUES ($1,$2,$3,$4,$5,now())`, [attempt, owner, exam, scope, status]);
      const real = scope === 'FULL_SKILL' || scope === 'FULL_EXAM';
      await db.query(`INSERT INTO public.skill_attempts (id,attempt_id,exam_skill_id,status,completed_at,band_score,accuracy,mode,total_questions)
        VALUES ($1,$2,$3,'COMPLETED',now(),$4,$5,$6,$7)`, [score, attempt, skillId, band, accuracy,
        real ? 'REAL' : 'PRACTICE', real && [listening, reading].includes(skillId) ? 40 : null]);
      return score;
    };
    const bandId = await saveScore(learner, listening, 'FULL_SKILL', 'COMPLETED', 0, 20);
    const practiceId = await saveScore(learner, listening, 'SECTION', 'COMPLETED', 8, 75);
    const writingId = await saveScore(learner, writing, 'FULL_SKILL', 'COMPLETED', 7.5, null);
    await saveScore(learner, listening, 'FULL_SKILL', 'IN_PROGRESS', 9, null);
    await saveScore(other, listening, 'FULL_SKILL', 'COMPLETED', 8, null);
    const results = (await call('/results', 'get', {}, learner)).body.items;
    // Lịch sử ở Hồ sơ (không lọc nhóm) có cả bài Writing chưa công bố điểm.
    assert.deepEqual(new Set(results.map(item => item.id)), new Set([bandId, practiceId, writingId]));
    assert.equal(results.find(item => item.id === writingId).band, null);
    const lr = (await call('/results', 'get', {}, learner, { group: 'LR' })).body.items;
    assert.deepEqual(new Set(lr.map(item => item.id)), new Set([bandId, practiceId]));
    const ws = (await call('/results', 'get', {}, learner, { group: 'WS' })).body.items;
    assert.deepEqual(ws.map(item => [item.id, item.band, item.accuracy]), [[writingId, null, null]]);
    assert.equal((await call('/results', 'get', {}, other, { group: 'WS' })).body.items.length, 0);
    assert.equal((await call('/results', 'get', {}, learner, { group: 'WS', kind: 'band' })).body.items.length, 0);
    assert.equal((await call('/results', 'get', {}, learner, { group: 'WS', before: bandId })).body.items.length, 0);
    assert.deepEqual(results.find(item => item.id === bandId), {
      id: bandId, title: 'Bộ đề thử · Test 1', completedAt: results.find(item => item.id === bandId).completedAt,
      skill: 'LISTENING', form: null, scope: 'FULL_SKILL', band: 0, accuracy: null, correct: null, total: 40,
    });
    assert.equal(results.find(item => item.id === practiceId).band, null);
    const request = randomUUID();
    await db.query(`INSERT INTO public.grading_requests VALUES ($1,$2,'COMPLETED')`, [request, writingId]);
    await db.query(`INSERT INTO public.grading_reviews VALUES ($1,'PUBLISHED',now())`, [request]);
    const writingResults = (await call('/results', 'get', {}, learner, { kind: 'band', skill: 'WRITING' })).body.items;
    assert.deepEqual(writingResults.map(row => row.band), [7.5]);
    assert.equal((await call('/results', 'get', {}, learner, { kind: 'practice' })).body.items[0].accuracy, 75);
    const paged = (await call('/results', 'get', {}, learner, { limit: '1' })).body;
    assert.equal(paged.nextCursor, paged.items[0].id);
    assert.notEqual((await call('/results', 'get', {}, learner, { before: paged.nextCursor, limit: '1' })).body.items[0].id, paged.nextCursor);
    const progress = (await call('/progress')).body;
    assert.equal(progress.goal.overall, 7.5);
    assert.equal(progress.goal.dailySessions, 3);
    assert.equal(progress.flashcards.sessions, 5);
    assert.equal(progress.flashcards.reviewedWords, 12);
    assert.equal(progress.flashcards.forgottenWords, 1);
    assert.ok(progress.todaySessions >= 3 && progress.todaySessions <= 5);
    assert.equal(progress.todayGoalSessions, 2);
    assert.equal(progress.currentStreak, 0);
    assert.equal(progress.longestStreak, 2);
    assert.equal(progress.checkedInToday, false);
    await assert.rejects(call('/check-in', 'post', { ownerId: learner }, other), { code: 'CHECK_IN_OWNER_MISMATCH' });
    const checkins = await Promise.all([call('/check-in', 'post', { ownerId: learner }), call('/check-in', 'post', { ownerId: learner })]);
    for (const { body } of checkins) {
      assert.equal(body.checkedInToday, true);
      assert.equal(body.currentStreak, 1);
      assert.equal(body.todaySessions, progress.todaySessions);
      assert.equal(body.todayGoalSessions, progress.todayGoalSessions);
      assert.deepEqual(body.checkInDays.find(day => day.date === body.today), { date: body.today, checkedIn: true });
    }
    assert.equal((await db.query('SELECT count(*)::int AS n FROM public.learner_checkins WHERE user_id=$1 AND checkin_date=$2',
      [learner, checkins[0].body.today])).rows[0].n, 1);
    const otherProgress = (await call('/progress', 'get', {}, other)).body;
    assert.equal(otherProgress.todaySessions, 1);
    assert.equal(otherProgress.checkedInToday, false);

    await assert.rejects(call('/dashboard', 'get', {}, learner, { days: '99' }), { code: 'INVALID_DASHBOARD_RANGE' });
    await db.query(`INSERT INTO public.attempts VALUES ($1,$2,$3,'FULL_SKILL','COMPLETED',now() - interval '9 days')`,
      [randomUUID(), learner, exam]);
    await db.query(`INSERT INTO public.attempts VALUES ($1,$2,$3,'FULL_SKILL','COMPLETED',now() + interval '1 hour')`,
      [randomUUID(), learner, exam]);
    const weekly = (await call('/dashboard')).body;
    assert.deepEqual([weekly.practice, weekly.flashcards, weekly.reviewedWords], [3, 3, 12]);
    assert.deepEqual(weekly.skills, { LISTENING: 2, WRITING: 1 });
    assert.deepEqual(weekly.latestBands, {
      LISTENING: { band: 0, date: progress.today }, WRITING: { band: 7.5, date: progress.today },
    });
    assert.equal(weekly.days.length, 7);
    assert.equal(weekly.days.at(-1).date, progress.today);
    assert.equal(weekly.days.reduce((sum, day) => sum + day.practice, 0), 3);
    assert.equal(weekly.days.reduce((sum, day) => sum + day.flashcards, 0), 3);
    const monthly = (await call('/dashboard', 'get', {}, learner, { days: '30' })).body;
    assert.equal(monthly.days.length, 30);
    assert.equal(monthly.practice, 4);
    const otherDashboard = (await call('/dashboard', 'get', {}, other)).body;
    assert.deepEqual([otherDashboard.practice, otherDashboard.flashcards, otherDashboard.reviewedWords], [1, 0, 0]);
    assert.deepEqual(otherDashboard.latestBands, { LISTENING: { band: 8, date: progress.today } });

    const calendar = (await call('/activity-calendar')).body;
    assert.equal(calendar.endDate, progress.today);
    assert.equal(Date.parse(calendar.endDate) - Date.parse(calendar.startDate), 364 * 86_400_000);
    assert.equal(calendar.days.reduce((total, day) => total + day.practice, 0), 4);
    const recentDays = calendar.days.filter(day => day.date >= weekly.days[0].date);
    assert.equal(recentDays.reduce((total, day) => total + day.flashcards, 0), 2);
    const otherCalendar = (await call('/activity-calendar', 'get', {}, other)).body;
    assert.deepEqual(otherCalendar.days.map(day => [day.practice, day.flashcards]), [[1, 0]]);
    assert.equal(otherCalendar.years.length, 1);

    const previousYear = (await call('/activity-calendar', 'get', {}, learner, { year: '2025' })).body;
    assert.equal(previousYear.startDate, '2025-01-01');
    assert.equal(previousYear.endDate, '2025-12-31');
    assert.deepEqual(previousYear.days, [{ date: '2025-12-31', practice: 0, flashcards: 1 }]);
    const nextYear = (await call('/activity-calendar', 'get', {}, learner, { year: '2026' })).body;
    assert.deepEqual(nextYear.days.find(day => day.date === '2026-01-01'), { date: '2026-01-01', practice: 0, flashcards: 1 });
    assert.ok(calendar.years.includes(2025));
    assert.equal((await call('/activity-calendar', 'get', {}, learner, { year: '2024' })).body.days.length, 0);
    await assert.rejects(call('/activity-calendar', 'get', {}, learner, { year: '2199' }), { code: 'INVALID_ACTIVITY_YEAR' });
    await assert.rejects(call('/activity-calendar', 'get', {}, learner, { year: '2025.5' }), { code: 'INVALID_ACTIVITY_YEAR' });

    const speaking = randomUUID();
    await db.query(`INSERT INTO public.exam_skills VALUES
      ($1,$2,'READING','ACADEMIC'),($3,$2,'SPEAKING',null)`, [reading, exam, speaking]);
    const olderReading = await saveScore(learner, reading, 'FULL_SKILL', 'COMPLETED', 8, null);
    await db.query(`UPDATE public.skill_attempts SET completed_at=now() - interval '10 days' WHERE id=$1`, [olderReading]);
    const draftSpeaking = await saveScore(learner, speaking, 'FULL_SKILL', 'COMPLETED', 8, null);
    const draftRequest = randomUUID();
    await db.query(`INSERT INTO public.grading_requests VALUES ($1,$2,'ASSIGNED')`, [draftRequest, draftSpeaking]);
    await db.query(`INSERT INTO public.grading_reviews VALUES ($1,'DRAFT',null)`, [draftRequest]);
    await db.query(`UPDATE public.skill_attempts SET completed_at=now() - interval '10 days' WHERE id=$1`, [writingId]);
    const higherListening = await saveScore(learner, listening, 'FULL_SKILL', 'COMPLETED', 9, null);
    await db.query(`UPDATE public.skill_attempts SET completed_at=now() - interval '1 hour' WHERE id=$1`, [higherListening]);
    await saveScore(learner, listening, 'FULL_SKILL', 'COMPLETED', 6, null);
    const recentDashboard = (await call('/dashboard')).body;
    const longerDashboard = (await call('/dashboard', 'get', {}, learner, { days: '30' })).body;
    const bandWeek = recentDashboard.latestBands;
    const bandMonth = longerDashboard.latestBands;
    assert.equal(bandWeek.LISTENING.band, 6, 'Latest band takes precedence over the highest band');
    assert.equal(bandWeek.WRITING.date, progress.today, 'Date of publication determines the range for Writing');
    assert.equal(bandWeek.READING, undefined);
    assert.equal(bandMonth.READING.band, 8);
    assert.equal(bandMonth.SPEAKING, undefined, 'Unpublished grades never reach the dashboard');
    assert.deepEqual(recentDashboard.bandAverages, {
      LISTENING: { average: 5, count: 3, latest: 6, previous: 0 },
      READING: { average: 8, count: 1, latest: 8, previous: null },
      WRITING: { average: 7.5, count: 1, latest: 7.5, previous: null },
    });
    assert.deepEqual(longerDashboard.bandAverages, recentDashboard.bandAverages);

    const partialWriting = await saveScore(learner, writing, 'FULL_SKILL', 'COMPLETED', 8.5, null);
    await db.query(`UPDATE public.skill_attempts SET mode='PRACTICE' WHERE id=$1`, [partialWriting]);
    const partialReview = randomUUID();
    await db.query(`INSERT INTO public.grading_requests VALUES ($1,$2,'COMPLETED')`, [partialReview, partialWriting]);
    await db.query(`INSERT INTO public.grading_reviews VALUES ($1,'PUBLISHED',now())`, [partialReview]);
    const progressBefore = (await call('/progress')).body;

    const fullExamId = randomUUID();
    await db.query(`INSERT INTO public.attempts VALUES ($1,$2,$3,'FULL_EXAM','COMPLETED',now())`,
      [fullExamId, learner, exam]);
    await db.query(`INSERT INTO public.skill_attempts(id,attempt_id,exam_skill_id,status,completed_at,mode)
      VALUES ($1,$2,$3,'COMPLETED',now(),'REAL'),($4,$2,$5,'COMPLETED',now(),'REAL')`,
      [randomUUID(), fullExamId, listening, randomUUID(), reading]);
    const progressAfter = (await call('/progress')).body;
    assert.equal(progressAfter.todayGoalSessions, progressBefore.todayGoalSessions + 1);
    const dashboardAfterPractice = (await call('/dashboard')).body;
    // Practice vẫn có trong lịch sử nhưng không thay đổi band Thi thật.
    assert.deepEqual(dashboardAfterPractice.latestBands.WRITING, recentDashboard.latestBands.WRITING);
    assert.deepEqual(dashboardAfterPractice.bandAverages.WRITING, recentDashboard.bandAverages.WRITING);
    assert.ok((await call('/results', 'get', {}, learner, { kind: 'band', skill: 'WRITING' })).body.items
      .some(row => row.id === partialWriting && row.band === 8.5));

    await t.test('Trung bình chỉ lấy Thi thật đủ kỹ năng trong một đề, tách biệt với hoạt động và lịch sử', async () => {
      const user = randomUUID();
      await db.query('INSERT INTO public.users(id) VALUES ($1)', [user]);
      const score = async (skill, band, mode, sections, total = null, scope = 'FULL_SKILL') => {
        const id = await saveScore(user, skill, scope, 'COMPLETED', band, null);
        await db.query('UPDATE public.skill_attempts SET mode=$2,total_questions=$3 WHERE id=$1', [id, mode, total]);
        if (sections) {
          await db.query('UPDATE public.attempts SET selected_scope=$2::jsonb WHERE id=(SELECT attempt_id FROM public.skill_attempts WHERE id=$1)',
            [id, JSON.stringify({ wsSections: sections })]);
          const request = randomUUID();
          await db.query("INSERT INTO public.grading_requests VALUES ($1,$2,'COMPLETED')", [request, id]);
          await db.query("INSERT INTO public.grading_reviews VALUES ($1,'PUBLISHED',now())", [request]);
        }
      };
      const dash = async days => (await call('/dashboard', 'get', {}, user, { days: String(days) })).body;
      await score(listening, 9, 'REAL', null, 39);
      await score(reading, 9, 'PRACTICE', null, 40);
      await score(reading, 9, null, null, 40);
      await score(writing, 9, 'REAL', [2]);
      await score(speaking, 9, 'REAL', [1, 3]);
      await score(speaking, 8, 'PRACTICE', [1, 2, 3]);
      assert.deepEqual((await dash(7)).bandAverages, {});
      await score(listening, 5, 'REAL', null, 40, 'FULL_EXAM');
      await score(reading, 7, 'REAL', null, 40);
      await score(speaking, 6, 'REAL', [1, 2, 3]);
      await score(writing, 6, 'REAL', [1, 2]);
      await score(writing, 7, 'REAL', [1, 2]);
      await score(writing, 5, 'PRACTICE', [1, 2]);
      const week = await dash(7);
      assert.equal(week.skills.WRITING, 4);
      assert.deepEqual(week.bandAverages, {
        LISTENING: { average: 5, count: 1, latest: 5, previous: null },
        READING: { average: 7, count: 1, latest: 7, previous: null },
        SPEAKING: { average: 6, count: 1, latest: 6, previous: null },
        WRITING: { average: 6.5, count: 2, latest: 7, previous: 6 },
      });
      assert.equal(week.latestBands.WRITING.band, 7);
      assert.deepEqual((await dash(30)).bandAverages, week.bandAverages);
    });

    await t.test('Band W/S lấy điểm AI khi chưa có điểm Giáo viên và Giáo viên công bố thì thay hẳn', async () => {
      const single = randomUUID();
      await db.query('INSERT INTO public.users(id) VALUES ($1)', [single]);
      const partId = await saveScore(single, writing, 'SECTION', 'COMPLETED', null, null);
      await db.query(`INSERT INTO public.ai_feedback_jobs(skill_attempt_id,exam_skill_id,mode,status,retained_band)
        VALUES ($1,$2,'WRITING_TEXT','EXPIRED',$3::jsonb)`, [partId, writing, JSON.stringify({ overallBand: null, groups: [{ sectionNumber: 2, band: 7 }] })]);
      const item = (await call('/results', 'get', {}, single, { group: 'WS', kind: 'all' })).body.items[0];
      assert.deepEqual([item.band, item.bandSource], [7, 'AI']);
      assert.deepEqual((await call('/dashboard', 'get', {}, single)).body.bandAverages, {});

      await db.query("UPDATE public.attempts SET attempt_type='FULL_SKILL', selected_scope=$2::jsonb WHERE user_id=$1",
        [single, JSON.stringify({ wsSections: [2] })]);
      await db.query("UPDATE public.skill_attempts SET mode='PRACTICE' WHERE id=$1", [partId]);
      for (const status of ['EXPIRED', 'COMPLETED']) {
        if (status === 'COMPLETED') {
          await db.query("UPDATE public.ai_feedback_jobs SET status='COMPLETED', details=jsonb_build_object('result',retained_band), retained_band=null WHERE skill_attempt_id=$1", [partId]);
        }
        for (const query of [{ kind: 'all', group: 'WS' }, { kind: 'all' }]) {
          const row = (await call('/results', 'get', {}, single, query)).body.items[0];
          assert.deepEqual([row.band, row.bandSource, row.sections], [7, 'AI', [2]]);
        }
        assert.deepEqual((await call('/dashboard', 'get', {}, single)).body.bandAverages, {});
        assert.deepEqual((await call('/results', 'get', {}, single, { kind: 'band' })).body.items, []);
      }
      for (const wsSections of [[1], [1, 2]]) {
        await db.query('UPDATE public.attempts SET selected_scope=$2::jsonb WHERE user_id=$1', [single, JSON.stringify({ wsSections })]);
        const row = (await call('/results', 'get', {}, single, { group: 'WS', kind: 'all' })).body.items[0];
        assert.deepEqual([row.band, row.bandSource], [null, null]);
      }

      const aiLearner = randomUUID();
      await db.query('INSERT INTO public.users(id) VALUES ($1)', [aiLearner]);
      const attemptId = await saveScore(aiLearner, writing, 'FULL_SKILL', 'COMPLETED', null, null);
      await db.query(`UPDATE public.skill_attempts SET mode='PRACTICE' WHERE id=$1`, [attemptId]);
      const aiJob = (status, band) => db.query(`INSERT INTO public.ai_feedback_jobs(skill_attempt_id,exam_skill_id,mode,status,details)
        VALUES ($1,$2,'WRITING_TEXT',$3,$4::jsonb)`, [attemptId, writing, status, JSON.stringify({ result: { overallBand: band } })]);
      const rows = async () => (await call('/results', 'get', {}, aiLearner, { group: 'WS' })).body.items;
      await aiJob('PROCESSING', 9);
      assert.deepEqual([(await rows())[0].band, (await rows())[0].bandSource], [null, null]);
      assert.deepEqual((await call('/dashboard', 'get', {}, aiLearner)).body.bandAverages, {});
      await aiJob('COMPLETED', 6.5);
      assert.deepEqual([(await rows())[0].band, (await rows())[0].bandSource], [6.5, 'AI']);
      assert.deepEqual((await call('/dashboard', 'get', {}, aiLearner)).body.bandAverages, {});
      await db.query("UPDATE public.skill_attempts SET mode='REAL' WHERE id=$1", [attemptId]);
      const dashboard = (await call('/dashboard', 'get', {}, aiLearner)).body;
      assert.equal(dashboard.latestBands.WRITING.band, 6.5);
      assert.equal(dashboard.bandAverages.WRITING.average, 6.5);
      assert.equal(dashboard.bandAverages.WRITING.count, 1);
      // Hết hạn nội dung: job đã xóa kết quả nhưng giữ band, nên band vẫn hiện và vẫn tính trung bình.
      await db.query(`UPDATE public.ai_feedback_jobs SET status='EXPIRED', details='{}'::jsonb, retained_band=$2::jsonb WHERE skill_attempt_id=$1 AND status='COMPLETED'`,
        [attemptId, JSON.stringify({ at: new Date().toISOString(), overallBand: 6.5, groups: [] })]);
      assert.deepEqual([(await rows())[0].band, (await rows())[0].bandSource], [6.5, 'AI']);
      const expiredDashboard = (await call('/dashboard', 'get', {}, aiLearner)).body;
      assert.equal(expiredDashboard.latestBands.WRITING.band, 6.5);
      assert.equal(expiredDashboard.bandAverages.WRITING.average, 6.5);
      const request = randomUUID();
      await db.query(`UPDATE public.skill_attempts SET band_score=7 WHERE id=$1`, [attemptId]);
      await db.query(`INSERT INTO public.grading_requests VALUES ($1,$2,'COMPLETED')`, [request, attemptId]);
      await db.query(`INSERT INTO public.grading_reviews VALUES ($1,'PUBLISHED',now())`, [request]);
      assert.deepEqual([(await rows())[0].band, (await rows())[0].bandSource], [7, 'TEACHER']);
      const replaced = (await call('/dashboard', 'get', {}, aiLearner)).body;
      assert.equal(replaced.bandAverages.WRITING.count, 1, 'Mỗi bài một band: điểm Giáo viên thay hẳn điểm AI');
      assert.equal(replaced.bandAverages.WRITING.average, 7);
    });

    await t.test('Flashcard only saves and counts words in the selected set', async () => {
      const setLearner = randomUUID(), selectedSet = randomUUID(), otherSet = randomUUID();
      const outsideWord = randomUUID();
      await db.query('INSERT INTO public.users(id) VALUES ($1)', [setLearner]);
      await db.query('INSERT INTO public.vocabularies(id) VALUES ($1)', [outsideWord]);
      await db.query("INSERT INTO public.vocabulary_sets(id,name) VALUES ($1,'Bộ đã chọn'),($2,'Bộ khác')", [selectedSet, otherSet]);
      await db.query(`INSERT INTO public.vocabulary_set_items(set_id,vocabulary_id,order_no)
        VALUES ($1,$2,1),($1,$3,2),($4,$5,1)`, [selectedSet, word1, word2, otherSet, outsideWord]);

      const selected = { ...result, id: randomUUID(), ownerId: setLearner, finishedAt: Date.now(), reason: 'completed',
        source: { type: 'SET', setId: selectedSet }, cardIds: [word1, word2],
        reviews: [{ wordId: word1, remembered: true }, { wordId: word2, remembered: true }] };
      const mixed = { ...selected, cardIds: [word1, outsideWord],
        reviews: [{ wordId: word1, remembered: true }, { wordId: outsideWord, remembered: true }] };
      const unreviewed = { ...mixed, id: randomUUID(), reason: 'stopped', reviews: [mixed.reviews[0]] };
      for (const invalid of [mixed, unreviewed]) {
        await assert.rejects(call('/flashcards', 'post', invalid, setLearner), { statusCode: 400, code: 'UNKNOWN_FLASHCARD' });
      }
      const [counts] = (await db.query(`SELECT
        (SELECT count(*)::int FROM public.flashcard_sessions WHERE user_id=$1) AS sessions,
        (SELECT count(*)::int FROM public.flashcard_session_items WHERE session_id IN ($2,$3)) AS items,
        (SELECT count(*)::int FROM public.learning_activities WHERE user_id=$1) AS activities`,
      [setLearner, mixed.id, unreviewed.id])).rows;
      assert.deepEqual(counts, { sessions: 0, items: 0, activities: 0 });
      assert.equal((await call('/progress', 'get', {}, setLearner)).body.todaySessions, 0);
      assert.equal((await call('/dashboard', 'get', {}, setLearner)).body.flashcards, 0);

      // A corrected retry with the same ID can still save exactly one session and count once.
      assert.equal((await call('/flashcards', 'post', selected, setLearner)).code, 201);
      assert.equal((await call('/flashcards', 'post', selected, setLearner)).code, 200);
      const setProgress = (await call('/progress', 'get', {}, setLearner)).body;
      assert.equal(setProgress.todaySessions, 1);
      assert.deepEqual(setProgress.flashcards, { sessions: 1, reviewedWords: 2, forgottenWords: 0 });
      assert.equal((await call('/dashboard', 'get', {}, setLearner)).body.flashcards, 1);
      const setHistory = (await call('/flashcards', 'get', {}, setLearner)).body;
      assert.deepEqual(setHistory.items.map(item => item.id), [selected.id]);
      assert.deepEqual(setHistory.items[0].reviews, selected.reviews);
    });
  } finally {
    await db.close();
  }
});
