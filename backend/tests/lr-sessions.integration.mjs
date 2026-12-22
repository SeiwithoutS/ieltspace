import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';

const pgModule = process.env.SAMPLE_TEST_PGLITE_MODULE;

test('L/R sessions save, resume, resolve concurrent edits and count completion once', { skip: !pgModule }, async () => {
  const { PGlite } = await import(pathToFileURL(resolve(pgModule)).href);
  const { Prisma } = await import('@prisma/client');
  const { createLrSessions } = await import('../dist/modules/attempts/lr-sessions.service.js');
  const { readLrResult, submitLrAttempt } = await import('../dist/modules/attempts/lr-attempts.service.js');
  const { readInProgressAttempts } = await import('../dist/modules/learner/practice-progress.js');
  const {
    readLearnerDashboard, readLearnerActivityCalendar, readLearningProgress, readLearnerResults, historyQuery,
  } = await import('../dist/modules/learner/study-overview.js');
  const engine = new PGlite();
  try {
    const baseline = await readFile(new URL('../../docs/csdl/01_tao_cau_truc_moi.sql', import.meta.url), 'utf8');
    const tables = ['attempts', 'skill_attempts', 'attempt_answers', 'submission_contents'];
    const definitions = tables.map(name => baseline.match(new RegExp(`create table public\\.${name} \\([\\s\\S]*?\\r?\\n\\);`, 'i'))?.[0]);
    assert.ok(definitions.every(Boolean));
    await engine.exec(`
      CREATE TABLE public.users (id uuid PRIMARY KEY);
      CREATE TABLE public.exam_sets (id uuid PRIMARY KEY, name text);
      CREATE TABLE public.exams (id uuid PRIMARY KEY, exam_set_id uuid, title text);
      CREATE TABLE public.exam_skills (id uuid PRIMARY KEY, exam_id uuid, skill text, form text);
      CREATE TABLE public.exam_sections (id uuid PRIMARY KEY, exam_skill_id uuid, order_no int);
      CREATE TABLE public.question_groups (id uuid PRIMARY KEY);
      CREATE TABLE public.questions (id uuid PRIMARY KEY);
      CREATE TABLE public.band_scales (id uuid PRIMARY KEY);
      CREATE TABLE public.grading_rules (id uuid PRIMARY KEY);
      CREATE TABLE public.ai_feedback_jobs (skill_attempt_id uuid, exam_skill_id uuid, status text,
        mode text, details jsonb, retained_band jsonb, updated_at timestamptz);
      CREATE TABLE public.learning_activities (user_id uuid, activity_type text, activity_date date, completed_at timestamptz);
      CREATE TABLE public.flashcard_sessions (id uuid, user_id uuid, completed_at timestamptz);
      CREATE TABLE public.flashcard_session_items
        (session_id uuid, vocabulary_id uuid, self_rating text, reviewed_at timestamptz, is_reviewed boolean);
      CREATE TABLE public.learner_checkins (user_id uuid, checkin_date date);
      CREATE TABLE public.study_goals (id uuid, user_id uuid, effective_from timestamptz,
        overall_target numeric, listening_target numeric, reading_target numeric,
        writing_target numeric, speaking_target numeric, daily_session_target int);
      CREATE TABLE public.grading_requests (id uuid, skill_attempt_id uuid, status text,
        cancel_reason text, assignment_deadline timestamptz, requested_at timestamptz);
      CREATE TABLE public.grading_reviews (grading_request_id uuid, status text, published_at timestamptz,
        id uuid default gen_random_uuid(), overall_score numeric);
      CREATE TABLE public.grading_scores (grading_review_id uuid, section_id uuid);
      ${definitions.join('\n')}
    `);
    await engine.exec(await readFile(new URL('../../docs/csdl/26_speaking_attempts.sql', import.meta.url), 'utf8'));

    const learner = randomUUID();
    const other = randomUUID();
    const setId = randomUUID();
    const examId = randomUUID();
    const sectionRows = [
      [1, 1, 1, ['one']],
      [2, 6, 6, ['six']],
      [3, 14, 15, ['A', 'B']],
    ];
    const makeSkill = (skill, form) => ({
      id: randomUUID(), exam_id: examId, skill, form, status: 'PUBLISHED', band_scale_id: randomUUID(),
      exam: { title: 'Test 1', exam_set: { name: 'Fixture' } },
      sections: sectionRows.map(([order_no, number_from, number_to, accepted_answers]) => ({
        id: randomUUID(), order_no, title: 'Section ' + order_no, transcript: [],
        groups: [{
          question_type: number_from === number_to ? 'NOTE_COMP' : 'MCQ_MULTI',
          config: null,
          questions: [{ id: randomUUID(), number_from, number_to, options: [], answer: { accepted_answers } }],
        }],
      })),
    });
    const academic = makeSkill('READING', 'ACADEMIC');
    const general = makeSkill('READING', 'GENERAL');
    const listening = makeSkill('LISTENING', null);
    const skills = [academic, general, listening];
    await engine.query('INSERT INTO public.users VALUES ($1),($2)', [learner, other]);
    await engine.query("INSERT INTO public.exam_sets VALUES ($1,'Fixture')", [setId]);
    await engine.query("INSERT INTO public.exams VALUES ($1,$2,'Test 1')", [examId, setId]);
    const sampleBands = new Map([[academic.band_scale_id, 6.5], [general.band_scale_id, 5.5], [listening.band_scale_id, 4]]);
    for (const skill of skills) {
      await engine.query('INSERT INTO public.band_scales VALUES ($1)', [skill.band_scale_id]);
      await engine.query('INSERT INTO public.exam_skills VALUES ($1,$2,$3,$4)', [skill.id, examId, skill.skill, skill.form]);
      for (const section of skill.sections) {
        await engine.query('INSERT INTO public.exam_sections VALUES ($1,$2)', [section.id, skill.id]);
        await engine.query('INSERT INTO public.questions VALUES ($1)', [section.groups[0].questions[0].id]);
      }
    }

    function client(connection) {
      function execute(template, ...values) {
        const query = Array.isArray(template) ? Prisma.sql(template, ...values) : template;
        return connection.query(query.text, query.values);
      }
      return {
        $queryRaw: async (...args) => (await execute(...args)).rows,
        $executeRaw: async (...args) => (await execute(...args)).affectedRows,
        exam_skills: {
          findFirst({ where }) {
            return skills.find(skill => skill.id === where.id &&
              (typeof where.status === 'string' ? skill.status === where.status : where.status.in.includes(skill.status))) ?? null;
          },
        },
        band_scales: {
          findUnique: ({ where: { id } }) => ({ id, conversion_rules: { rows: [{ min: 1, max: 1, band: sampleBands.get(id) }] } }),
        },
      };
    }
    const db = { ...client(engine), $transaction: call => engine.transaction(tx => call(client(tx))) };
    const now = Date.now() - 2000;
    let fakeTime = new Date(now - 1000);
    const sessions = createLrSessions(db, () => fakeTime);
    const input = { clientAttemptId: randomUUID(), examSkillId: general.id, mode: 'PRACTICE', sections: [1, 3], limitMinutes: null };
    await assert.rejects(sessions.start(learner, { ...input, sections: [1, 4] }), { code: 'INVALID_SECTION' });
    await assert.rejects(sessions.start(learner, { ...input, limitMinutes: 10 }), { code: 'INVALID_TIME_LIMIT' });

    const [started, retry] = await Promise.all([sessions.start(learner, input), sessions.start(learner, input)]);
    const { id } = started.session;
    assert.deepEqual([started.created, retry.created].sort(), [false, true]);
    assert.equal(retry.session.id, id);
    assert.equal(started.session.deadlineAt, null);
    assert.deepEqual(started.session.sections, [1, 3]);
    assert.equal((await readLearnerDashboard(db, learner, 7)).practice, 0);
    await assert.rejects(sessions.read(other, id), { code: 'ATTEMPT_NOT_FOUND' });
    await assert.rejects(sessions.complete(other, id), { code: 'ATTEMPT_NOT_FOUND' });
    await assert.rejects(sessions.save(learner, id, { 6: { previous: '', value: 'six' } }), { code: 'INVALID_QUESTION' });

    await Promise.all([
      sessions.save(learner, id, { 1: { previous: '', value: 'one' }, 14: { previous: '', value: 'A' } }),
      sessions.save(learner, id, { 15: { previous: '', value: '  ' } }),
    ]);
    const draft = (await readInProgressAttempts(db, learner))[0];
    assert.equal(draft.skillAttemptId, id);
    assert.deepEqual({ form: draft.form, sections: draft.sections, answered: draft.answered, total: draft.total },
      { form: 'GENERAL', sections: [1, 3], answered: 2, total: 3 });
    assert.deepEqual(await readInProgressAttempts(db, other), []);
    const version = general.id;
    general.status = 'ARCHIVED';
    assert.equal((await sessions.read(learner, id)).examSkillId, version);
    assert.deepEqual((await sessions.read(learner, id)).answers, { 1: 'one', 14: 'A', 15: '  ' });
    assert.deepEqual((await sessions.save(learner, id, { 1: { previous: '', value: 'stale' } })).conflicts, [1]);
    assert.deepEqual((await sessions.save(learner, id, { 1: { previous: '', value: 'one' } })).conflicts, []);
    await sessions.save(learner, id, { 15: { previous: '  ', value: 'B' } });
    await sessions.save(learner, id, { 14: { previous: 'A', value: '' } });
    await assert.rejects(readLrResult(db, learner, id), { code: 'ATTEMPT_NOT_FOUND' });

    fakeTime = new Date(now);
    const done = await Promise.all([sessions.complete(learner, id), sessions.complete(learner, id)]);
    assert.ok(done.every(item => item.id === id && item.status === 'COMPLETED'));
    assert.equal((await sessions.save(learner, id, { 14: { previous: '', value: 'A' } })).status, 'COMPLETED');
    const result = await readLrResult(db, learner, id);
    assert.deepEqual({ correct: result.correct, total: result.total, band: result.band, sections: result.sections },
      { correct: 2, total: 3, band: null, sections: [1, 3] });
    assert.deepEqual(await submitLrAttempt(db, learner, input), { id });

    fakeTime = new Date(now - 31 * 60_000);
    const timed = (await sessions.start(learner, {
      ...input, clientAttemptId: randomUUID(), examSkillId: listening.id, mode: 'REAL', sections: [], limitMinutes: 1,
    })).session;
    assert.equal(timed.deadlineAt.getTime() - timed.startedAt.getTime(), 30 * 60_000);
    await assert.rejects(sessions.complete(learner, timed.id, true), { code: 'ATTEMPT_TIME_REMAINING' });
    await sessions.save(learner, timed.id, { 1: { previous: '', value: 'one' } });
    fakeTime = timed.deadlineAt;
    assert.deepEqual(await sessions.finalizeExpired(), { failed: 0 });
    assert.deepEqual(await sessions.finalizeExpired(), { failed: 0 });
    assert.equal((await sessions.save(learner, timed.id, { 6: { previous: '', value: 'six' } })).status, 'COMPLETED');
    const expired = await readLrResult(db, learner, timed.id);
    assert.equal(expired.completedAt.getTime(), timed.deadlineAt.getTime());
    assert.equal(expired.durationSeconds, 1800);
    assert.equal(expired.correct, 1);
    assert.equal(expired.band, 4);
    const same = await createLrSessions(db).complete(learner, timed.id);
    assert.equal(same.id, timed.id);
    assert.equal(same.status, 'COMPLETED');
    assert.ok(Number.isFinite(Date.parse(same.serverNow)));

    const current = await readLearningProgress(db, learner);
    const calendar = await readLearnerActivityCalendar(db, learner);
    const dashboard = await readLearnerDashboard(db, learner, 7);
    const history = await readLearnerResults(db, learner, historyQuery.parse({ group: 'LR' }));
    assert.deepEqual(new Set(history.items.map(item => item.id)), new Set([id, timed.id]));
    assert.equal(dashboard.practice, 2);
    assert.deepEqual(dashboard.skills, { READING: 1, LISTENING: 1 });
    assert.equal(calendar.days.reduce((sum, day) => sum + day.practice, 0), 2);
    assert.equal(current.todaySessions, calendar.days.find(day => day.date === current.today)?.practice ?? 0);
    const timedDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(expired.completedAt);
    assert.equal(current.todayGoalSessions, Number(timedDay === current.today));
    assert.equal((await readLearnerDashboard(db, other, 7)).practice, 0);
    assert.deepEqual(await readInProgressAttempts(db, learner), []);

    // Cùng số câu đúng, hai phiên bản Reading phải dùng đúng bảng quy đổi đã gắn.
    general.status = 'PUBLISHED';
    fakeTime = new Date(now);
    for (const skill of [academic, general]) {
      const { session } = await sessions.start(other, {
        ...input, clientAttemptId: randomUUID(), examSkillId: skill.id, mode: 'REAL', sections: [],
      });
      await sessions.save(other, session.id, { 1: { previous: '', value: 'One' } });
      await sessions.complete(other, session.id);
      const report = await readLrResult(db, other, session.id);
      assert.equal(report.correct, 1);
      assert.equal(report.total, 4);
      assert.equal(report.band, sampleBands.get(skill.band_scale_id));
      const saved = await engine.query('SELECT band_scale_id FROM public.skill_attempts WHERE id=$1', [session.id]);
      assert.equal(saved.rows[0].band_scale_id, skill.band_scale_id);
    }
  } finally {
    await engine.close();
  }
});
