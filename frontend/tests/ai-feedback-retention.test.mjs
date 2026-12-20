import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { fetchJob } from '../src/lib/grading/ai-feedback-api.ts';
import { registerHooks } from 'node:module';
import { writing, speaking } from '../../backend/tests/fixtures/ai-feedback.mjs';

const css = registerHooks({
  load(url, context, next) {
    return url.endsWith('.css') ? { format: 'module', shortCircuit: true, source: '' } : next(url, context);
  },
});
const { default: AiFeedbackBody } = await import('../src/components/grading/AiFeedbackJob.tsx');
css.deregister();

function expire({ result, ...job }) {
  const { overallBand, groups, summary } = result;
  return { ...job, status: 'EXPIRED', retainedFeedback: { overallBand, groups, summary, nextSteps: ['Use specific examples.'] },
    retainedScores: { overallBand, groups: groups.map(({ sectionNumber, band, criteria }) => ({
      sectionNumber, band, criteria: criteria.map(({ code, score }) => ({ code, score })),
    })) } };
}

for (const fixture of [writing, speaking]) {
  test(`Đọc lại ${fixture.mode} hết hạn giữ nhận xét và trích dẫn đúng phần`, async t => {
    const data = expire(structuredClone(fixture));
    t.mock.method(globalThis, 'fetch', async () => Response.json(data));
    if (fixture === speaking) data.retainedFeedback.groups[0].questionComments = [{ questionId: 'p1q0', comment: 'Clear answer.' }];
    const read = () => fetchJob(data.skillAttemptId, data.mode);
    const original = globalThis.location;
    t.after(() => { globalThis.location = original; });
    for (const group of data.retainedFeedback.groups) {
      globalThis.location = { hash: `#result?aiTask=${group.sectionNumber}` };
      const job = await read();
      const html = renderToStaticMarkup(createElement(AiFeedbackBody, {
        attempt: data.skillAttemptId, writing: fixture === writing, hasContent: false, feedback: { main: { job } },
      }));
      for (const text of [fixture.result.summary, group.criteria[1].comment, group.criteria[1].evidence[0].quote,
        'Use specific examples.', `${group.criteria[1].score}/9`]) assert.ok(html.includes(text), text);
      if (fixture === speaking) assert.match(html, /Clear answer/);
      assert.doesNotMatch(html, /<audio|Bản chép lời gốc|Phiên âm lại bản ghi|không còn hiển thị/);
    }
    const evidence = data.retainedFeedback.groups[0].criteria[1].evidence[0];
    if (fixture === writing) evidence.sectionNumber = 2;
    else evidence.questionId = 'p3q0';
    await assert.rejects(read(), { code: 'INVALID_FEEDBACK_RESPONSE' });
    delete data.retainedFeedback;
    assert.deepEqual((await read()).retainedScores, data.retainedScores);
    data.transcripts = [{ text: 'Full transcript' }];
    await assert.rejects(read(), { code: 'INVALID_FEEDBACK_RESPONSE' });
  });
}
