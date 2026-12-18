import { Prisma } from '@prisma/client';

// Giữ số điểm khi xóa nội dung, kể cả bài lẻ và bản chép lời của lần chấm cũ.
export const retainedBandOnExpiry = Prisma.sql`COALESCE((
  SELECT jsonb_build_object('at', j.updated_at, 'overallBand', result->'overallBand',
    'groups', COALESCE((SELECT jsonb_agg(jsonb_build_object(
      'sectionNumber', g->'sectionNumber', 'band', g->'band',
      'criteria', COALESCE((SELECT jsonb_agg(jsonb_build_object('code', c->'code', 'score', c->'score'))
        FROM jsonb_array_elements(g->'criteria') c), '[]'::jsonb)))
      FROM jsonb_array_elements(result->'groups') g), '[]'::jsonb))
  FROM (VALUES
    (1, CASE WHEN j.status IN ('COMPLETED','INSUFFICIENT_EVIDENCE') THEN j.details->'result' END),
    (2, j.previous_transcript->'result')
  ) AS candidates(priority, result)
  WHERE jsonb_typeof(result->'overallBand')='number'
    OR jsonb_path_exists(result, '$.groups[*].band ? (@.type() == "number")')
    OR jsonb_path_exists(result, '$.groups[*].criteria[*].score ? (@.type() == "number")')
  ORDER BY priority LIMIT 1
), j.retained_band)`;

export function expireFeedbackFields(now: Date) {
  return Prisma.sql`status='EXPIRED', retained_band=${retainedBandOnExpiry},
    details='{}'::jsonb, previous_transcript=NULL, transcript_rows=NULL, updated_at=${now}::timestamptz,
    revision=j.revision+1, lease_until=NULL`;
}
