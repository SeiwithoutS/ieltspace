import { Prisma } from '@prisma/client';

// Cùng phép chiếu cho lượt đã quá hạn nhưng chưa dọn và lượt đã dọn.
// Chỉ lưu trích dẫn văn bản, không sao chép toàn bộ kết quả hay mốc nghe.
const feedback = Prisma.sql`jsonb_build_object(
  'summary', result->'summary', 'nextSteps', result->'nextSteps', 'overallBand', result->'overallBand',
  'groups', (SELECT jsonb_agg(jsonb_build_object(
    'sectionNumber', g->'sectionNumber', 'band', g->'band',
    'criteria', (SELECT jsonb_agg(jsonb_build_object(
      'code', c->'code', 'score', c->'score', 'reason', c->'reason', 'comment', c->'comment',
      'evidence', COALESCE((SELECT jsonb_agg(jsonb_build_object('kind', e->'kind', 'quote', e->'quote') ||
        CASE WHEN e->>'kind'='WRITING_QUOTE' THEN jsonb_build_object('sectionNumber', e->'sectionNumber')
          ELSE jsonb_build_object('questionId', e->'questionId') END)
        FROM jsonb_array_elements(c->'evidence') e WHERE e->>'kind' IN ('WRITING_QUOTE','TRANSCRIPT_QUOTE')), '[]'::jsonb)))
      FROM jsonb_array_elements(g->'criteria') c))
    || CASE WHEN g ? 'questionComments' THEN jsonb_build_object('questionComments',
      (SELECT jsonb_agg(jsonb_build_object('questionId', q->'questionId', 'comment', q->'comment'))
        FROM jsonb_array_elements(g->'questionComments') q)) ELSE '{}'::jsonb END)
    FROM jsonb_array_elements(result->'groups') g))`;

export const retainedBandOnExpiry = Prisma.sql`COALESCE((
  SELECT jsonb_build_object('at', j.updated_at)
    || CASE WHEN has_score THEN jsonb_build_object('overallBand', result->'overallBand',
      'groups', COALESCE((SELECT jsonb_agg(jsonb_build_object(
      'sectionNumber', g->'sectionNumber', 'band', g->'band',
      'criteria', COALESCE((SELECT jsonb_agg(jsonb_build_object('code', c->'code', 'score', c->'score'))
        FROM jsonb_array_elements(g->'criteria') c), '[]'::jsonb)))
      FROM jsonb_array_elements(result->'groups') g), '[]'::jsonb)) ELSE '{}'::jsonb END
    || CASE WHEN has_feedback THEN jsonb_build_object('feedback', ${feedback}) ELSE '{}'::jsonb END
  FROM (VALUES
    (1, CASE WHEN j.status IN ('COMPLETED','INSUFFICIENT_EVIDENCE') THEN j.details->'result' END),
    (2, j.previous_transcript->'result')
  ) AS candidates(priority, result)
  CROSS JOIN LATERAL (SELECT
    (jsonb_typeof(result->'overallBand')='number'
      OR jsonb_path_exists(result, '$.groups[*].band ? (@.type() == "number")')
      OR jsonb_path_exists(result, '$.groups[*].criteria[*].score ? (@.type() == "number")')) AS has_score,
    (jsonb_typeof(result->'summary')='string' AND jsonb_typeof(result->'nextSteps')='array'
      AND jsonb_array_length(result->'groups')>0) AS has_feedback
  ) flags
  WHERE has_score OR has_feedback
  ORDER BY has_score DESC NULLS LAST, priority LIMIT 1
), j.retained_band)`;

export function expireFeedbackFields(now: Date, keep: Prisma.Sql) {
  return Prisma.sql`status='EXPIRED', retained_band=CASE WHEN ${keep} THEN ${retainedBandOnExpiry}
      WHEN j.retained_band ? 'groups' THEN j.retained_band - 'feedback' END,
    details='{}'::jsonb, previous_transcript=NULL, transcript_rows=NULL, updated_at=${now}::timestamptz,
    revision=j.revision+1, lease_until=NULL`;
}
