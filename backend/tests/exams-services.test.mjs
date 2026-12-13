import assert from 'node:assert/strict';
import { examTest } from './fixtures/test-database.mjs';

examTest('1. Categories: list and findOrCreate with trim & duplicate handling (QB-03)', async (prisma, ADMIN_ID) => {
  const { findOrCreateCategory, listCategories } = await import('../dist/modules/exams/categories.service.js');
  const cat1 = await findOrCreateCategory('  IELTS Trend Test  ', ADMIN_ID);
  assert.ok(cat1.id);
  assert.equal(cat1.name, 'IELTS Trend Test');

  // Calling again with different casing and whitespace should return the same category
  const cat2 = await findOrCreateCategory('ielts trend test', ADMIN_ID);
  assert.equal(cat2.id, cat1.id);

  const allCats = await listCategories();
  assert.ok(allCats.length >= 5);
  const found = allCats.find((c) => c.name === 'IELTS Trend Test');
  assert.ok(found);
});

examTest('2. Exam Sets: create, duplicate name, lock, audit (QB-01, QB-02)', async (prisma, ADMIN_ID) => {
  const { createExamSet, deleteExamSet } = await import('../dist/modules/exams/exam-sets.service.js');
  const testSetName = `Test Set Automated ${Date.now()}`;

  const set = await createExamSet(
    {
      name: `  ${testSetName}  `,
      description: 'Mô tả bộ đề kiểm thử',
      newCategoryName: 'IELTS Trend Test',
    },
    ADMIN_ID
  );

  assert.ok(set.id);
  assert.equal(set.name, testSetName);
  assert.equal(set.status, 'DRAFT');
  assert.equal(set.publishedAt, null);
  assert.equal(set.tests.length, 0);

  // Duplicate name (case-insensitive) should throw 409 EXAM_SET_NAME_EXISTS
  await assert.rejects(
    async () => {
      await createExamSet(
        {
          name: testSetName.toLowerCase(),
          categoryId: set.category.id,
        },
        ADMIN_ID
      );
    },
    (err) => {
      assert.equal(err.status, 409);
      assert.equal(err.code, 'EXAM_SET_NAME_EXISTS');
      return true;
    }
  );

  // Clean up
  await deleteExamSet(set.id, ADMIN_ID);
});

examTest('3. Test lifecycle: addTest, slots, createSkill, publish conditions (QB-04, QB-07, QB-08, QB-09)', async (prisma, ADMIN_ID) => {
  const { createExamSet, publishExamSet, hideExamSet, deleteExamSet } = await import('../dist/modules/exams/exam-sets.service.js');
  const { addTest, deleteTest } = await import('../dist/modules/exams/exam-tests.service.js');
  const { createSkill, publishSkill, hideSkill, showSkill } = await import('../dist/modules/exams/exam-skills.service.js');
  // Đăng Reading cần thang band: DB trống thì tự tạo, DB đã có thì giữ nguyên.
  await prisma.$executeRaw`
    insert into public.band_scales(name, skill, form, version, conversion_rules)
    select 'Test scale', 'READING', 'ACADEMIC', 1, '[]'::jsonb
    where not exists (
      select 1 from public.band_scales where skill = 'READING' and form = 'ACADEMIC'
    )`;
  const setName = `Set Full Flow ${Date.now()}`;
  const set = await createExamSet(
    {
      name: setName,
      description: 'Flow test',
      newCategoryName: 'Flow Category',
    },
    ADMIN_ID
  );

  {
    // Cannot publish empty set (QB-04)
    await assert.rejects(
      async () => {
        await publishExamSet(set.id, ADMIN_ID);
      },
      (err) => {
        assert.equal(err.status, 409);
        assert.equal(err.code, 'EXAM_SET_EMPTY');
        return true;
      }
    );

    // Add Test 1
    const setAfterTest1 = await addTest(set.id, 'Test 1', ADMIN_ID);
    assert.equal(setAfterTest1.tests.length, 1);
    const test1 = setAfterTest1.tests[0];
    assert.equal(test1.title, 'Test 1');
    assert.equal(test1.orderNo, 1);

    // Set has tests but no PUBLISHED skills -> cannot publish (QB-04)
    await assert.rejects(
      async () => {
        await publishExamSet(set.id, ADMIN_ID);
      },
      (err) => {
        assert.equal(err.status, 409);
        assert.equal(err.code, 'EXAM_SET_NO_PUBLISHED_SKILL');
        return true;
      }
    );

    // Create Skill Reading Academic (QB-09)
    const setAfterSkill = await createSkill(test1.id, 'READING', 'ACADEMIC', ADMIN_ID);
    const t1Updated = setAfterSkill.tests.find((t) => t.id === test1.id);
    const raSlot = t1Updated?.slots.READING_ACADEMIC;
    assert.ok(raSlot?.draftId);
    assert.equal(raSlot.draftVersion, 1);
    assert.equal(raSlot.liveStatus, null);

    // Trying to create Reading Academic again -> 409 SLOT_EXISTS
    await assert.rejects(
      async () => {
        await createSkill(test1.id, 'READING', 'ACADEMIC', ADMIN_ID);
      },
      (err) => {
        assert.equal(err.status, 409);
        assert.equal(err.code, 'SLOT_EXISTS');
        return true;
      }
    );

    // Trying to publish incomplete skill -> 422 SKILL_NOT_READY (QB-12)
    await assert.rejects(
      async () => {
        await publishSkill(raSlot.draftId, ADMIN_ID);
      },
      (err) => {
        assert.equal(err.status, 422);
        assert.equal(err.code, 'SKILL_NOT_READY');
        assert.ok(Array.isArray(err.details));
        return true;
      }
    );

    for (const [index, count] of [13, 13, 14].entries()) {
      const start = index * 13 + 1;
      await prisma.exam_sections.create({ data: {
        exam_skill_id: raSlot.draftId, title: 'Passage ' + (index + 1), section_type: 'PASSAGE', order_no: index + 1,
        content: { paragraphs: [{ label: 'A', text: 'The river flows through the city.' }] },
        groups: { create: {
          question_type: 'SHORT_ANSWER', order_no: 1, question_from: start, question_to: start + count - 1,
          questions: { create: Array.from({ length: count }, (_, i) => ({
            question_type: 'SHORT_ANSWER', order_no: i + 1, number_from: start + i, number_to: start + i,
            content: { text: 'What flows through the city?' },
            answer: { create: { accepted_answers: ['river'], matching_rule: { kind: 'TEXT' } } },
          })) },
        } },
      } });
    }

    // Publish skill (QB-11)
    const setAfterPublishSkill = await publishSkill(raSlot.draftId, ADMIN_ID);
    const t1Pub = setAfterPublishSkill.tests.find((t) => t.id === test1.id);
    const raSlotPub = t1Pub?.slots.READING_ACADEMIC;
    assert.equal(raSlotPub?.liveStatus, 'PUBLISHED');
    assert.equal(raSlotPub?.draftId, null);

    // Now publish the exam set (QB-04)
    const pubSet = await publishExamSet(set.id, ADMIN_ID);
    assert.equal(pubSet.status, 'PUBLISHED');
    assert.ok(pubSet.publishedAt);

    // Hide skill (QB-10)
    const setAfterHideSkill = await hideSkill(raSlotPub.liveId, ADMIN_ID);
    const t1HiddenSkill = setAfterHideSkill.tests.find((t) => t.id === test1.id);
    assert.equal(t1HiddenSkill?.slots.READING_ACADEMIC?.liveStatus, 'HIDDEN');

    // Show skill again (QB-10)
    const setAfterShowSkill = await showSkill(raSlotPub.liveId, ADMIN_ID);
    const t1ShownSkill = setAfterShowSkill.tests.find((t) => t.id === test1.id);
    assert.equal(t1ShownSkill?.slots.READING_ACADEMIC?.liveStatus, 'PUBLISHED');

    // Test has a published skill -> cannot delete test (QB-08)
    await assert.rejects(
      async () => {
        await deleteTest(test1.id, ADMIN_ID);
      },
      (err) => {
        assert.equal(err.status, 409);
        assert.equal(err.code, 'EXAM_NOT_DELETABLE');
        return true;
      }
    );

    // Set has been published and has tests -> cannot delete set (QB-06)
    await assert.rejects(
      async () => {
        await deleteExamSet(set.id, ADMIN_ID);
      },
      (err) => {
        assert.equal(err.status, 409);
        assert.equal(err.code, 'EXAM_SET_NOT_DELETABLE');
        return true;
      }
    );

    // Hide set (QB-05)
    const setHidden = await hideExamSet(set.id, ADMIN_ID);
    assert.equal(setHidden.status, 'HIDDEN');
  }
});

examTest('QB-08: xóa đang chờ khóa phải kiểm tra lại Test vừa công khai', async (prisma, adminId) => {
  const { PrismaClient } = await import('@prisma/client');
  const { createExamSet, lockExamSetForSkill } = await import('../dist/modules/exams/exam-sets.service.js');
  const { addTest, deleteTest } = await import('../dist/modules/exams/exam-tests.service.js');
  const { createSkill } = await import('../dist/modules/exams/exam-skills.service.js');
  const set = await createExamSet({ name: 'Concurrent ' + adminId, newCategoryName: 'Race QA' }, adminId);
  const exam = (await addTest(set.id, undefined, adminId)).tests[0];
  const draft = (await createSkill(exam.id, 'SPEAKING', null, adminId)).tests[0].slots.SPEAKING.draftId;
  const publisher = new PrismaClient({ datasourceUrl: process.env.DATABASE_URL });
  let deletion;
  try {
    await publisher.$transaction(async tx => {
      await lockExamSetForSkill(tx, draft);
      await tx.exam_skills.update({ where: { id: draft }, data: { status: 'PUBLISHED', published_at: new Date() } });
      deletion = deleteTest(exam.id, adminId).then(() => null, error => error);
      for (let i = 0; i < 100; i++) {
        const [row] = await tx.$queryRaw`SELECT EXISTS (
          SELECT FROM pg_locks WHERE NOT granted AND pg_backend_pid() = ANY(pg_blocking_pids(pid))
        ) AS waiting`;
        if (row.waiting) return;
        await new Promise(resolve => setTimeout(resolve, 20));
      }
      assert.fail('Giao dịch xóa chưa đợi khóa của bộ đề');
    });
    const error = await deletion;
    assert.equal(error?.code, 'EXAM_NOT_DELETABLE');
    assert.equal(error.status, 409);
    assert.equal((await prisma.exam_skills.findUniqueOrThrow({ where: { id: draft } })).status, 'PUBLISHED');
    assert.equal(await prisma.audit_logs.count({ where: { entity_id: exam.id, action: 'EXAM_DELETE' } }), 0);
    const empty = (await addTest(set.id, undefined, adminId)).tests[1];
    const learnerId = crypto.randomUUID();
    await prisma.users.create({ data: { id: learnerId, role: 'LEARNER', status: 'ACTIVE', full_name: 'Learner QA' } });
    try {
      await prisma.attempts.create({ data: { exam_id: empty.id, user_id: learnerId, attempt_type: 'FULL_SKILL' } });
      await assert.rejects(deleteTest(empty.id, adminId), { code: 'EXAM_NOT_DELETABLE' });
      assert.equal(await prisma.attempts.count({ where: { exam_id: empty.id } }), 1);
    } finally {
      await prisma.attempts.deleteMany({ where: { user_id: learnerId } });
      await prisma.users.delete({ where: { id: learnerId } });
    }
    assert.equal((await deleteTest(empty.id, adminId)).tests.length, 1);
  } finally {
    await deletion;
    await publisher.$disconnect();
  }
});
