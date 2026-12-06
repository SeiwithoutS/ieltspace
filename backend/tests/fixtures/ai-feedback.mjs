// Synthetic review examples. These do not represent scores from an AI service.
const skillAttemptId = '11111111-1111-4111-8111-111111111111';
const jobId = '22222222-2222-4222-8222-222222222222';
const updatedAt = '2026-12-06T03:00:00.000Z';
const versions = { rubricRuleId: '33333333-3333-4333-8333-333333333333', rubricVersion: 1,
  promptVersion: 'fixture-v1', provider: 'fixture', model: 'fixture' };
const common = { schemaVersion: 1, skillAttemptId, jobId, updatedAt };

const writingGroup = (sectionNumber, quote, taskCode, scores, band) => ({
  sectionNumber, band,
  criteria: [taskCode, 'COHERENCE_COHESION', 'LEXICAL_RESOURCE', 'GRAMMATICAL_RANGE_ACCURACY']
    .map((code, index) => ({ code, score: scores[index], reason: null, comment: 'Nhận xét minh họa.',
      evidence: [{ kind: 'WRITING_QUOTE', sectionNumber, quote }] })),
});
export const writing = {
  ...common, mode: 'WRITING_TEXT', scope: { kind: 'FULL_SKILL', sections: [1, 2] }, status: 'COMPLETED',
  result: { overallBand: 6.5, versions, summary: 'Bài mẫu có đủ hai Task.', nextSteps: ['Dẫn số liệu khi so sánh.'], groups: [
    writingGroup(1, 'The figure rose in June.', 'TASK_ACHIEVEMENT', [6, 6, 6, 7], 6.5),
    writingGroup(2, 'A bus lane would cut travel times.', 'TASK_RESPONSE', [7, 7, 6, 7], 7),
  ] },
};

const transcriptQuote = { kind: 'TRANSCRIPT_QUOTE', questionId: 'p1q0', quote: 'I enjoy walking by the river in the evening.' };
export const speaking = {
  ...common, mode: 'SPEAKING_TRANSCRIPT', scope: { kind: 'SECTION', sections: [1] }, status: 'COMPLETED',
  result: { overallBand: null, versions, summary: 'Có thể nhận xét từ vựng và ngữ pháp từ phần đã chép.', nextSteps: [], groups: [
    { sectionNumber: 1, band: null, criteria: ['FLUENCY_COHERENCE', 'LEXICAL_RESOURCE', 'GRAMMATICAL_RANGE_ACCURACY', 'PRONUNCIATION']
      .map((code, index) => ({ code, score: [null, 7, 6, null][index], reason: index === 0 || index === 3 ? 'AUDIO_REQUIRED' : null,
        comment: 'Nhận xét minh họa.', evidence: index === 3 ? [] : [transcriptQuote] })) },
  ] },
};

export const speakingAudio = {
  ...common, mode: 'SPEAKING_AUDIO', scope: { kind: 'FULL_SKILL', sections: [1, 2, 3] }, status: 'COMPLETED',
  result: { overallBand: 6.5, versions, summary: 'Bản ghi mẫu có đủ ba Part.', nextSteps: [], groups: [
    { sectionNumber: null, band: null, criteria: speaking.result.groups[0].criteria.map(({ code }, index) => ({
      code, score: [6, 7, 6, 6][index], reason: null, comment: 'Nhận xét minh họa.',
      evidence: [{ kind: 'AUDIO_RANGE', questionId: `p${[2, 1, 3, 2][index]}q0`, startMs: 1200, endMs: 2700 }],
    })) },
  ] },
};

const { result: _, status: _status, ...speakingJob } = speaking;
export const jobStates = [
  { ...speakingJob, status: 'QUEUED' },
  { ...speakingJob, status: 'PROCESSING' },
  { ...speakingJob, status: 'RETRY_SCHEDULED', reason: 'QUOTA_LIMIT', retryAt: '2026-12-06T03:10:00.000Z' },
  { ...speakingJob, status: 'FAILED', reason: 'TEMPORARY_UNAVAILABLE', retryable: true },
  { ...speakingJob, status: 'INSUFFICIENT_EVIDENCE', result: null },
  { ...speakingJob, status: 'EXPIRED' },
  { schemaVersion: 1, skillAttemptId, mode: speakingJob.mode, scope: speakingJob.scope, status: 'NOT_REQUESTED', jobId: null },
];
