/**
 * Dựng đề Listening/Reading cho Người học.
 * Chỉ chép các trường được liệt kê ở đây. Không trả đáp án, giải thích, bằng chứng, transcript,
 * và không chép nguyên `config` (config.hans của Matching Headings chính là đáp án).
 */
export type LrExamRows = {
  id: string;
  form: string | null;
  durationMinutes: number;
  examTitle: string;
  setName: string;
  sections: Array<{
    order_no: number;
    title: string;
    content: unknown;
    audio_path: string | null;
    groups: Array<{
      question_type: string;
      title: string | null;
      instruction: string | null;
      question_from: number | null;
      question_to: number | null;
      image_path: string | null;
      config: unknown;
      content: unknown;
      questions: Array<{
        number_from: number | null;
        number_to: number | null;
        content: unknown;
        options: Array<{ label: string; content: string }>;
      }>;
    }>;
  }>;
};

const record = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const strings = (value: unknown): string[] => list(value).map(text);
const positiveInt = (value: unknown): number | null => (Number.isInteger(value) && (value as number) > 0 ? (value as number) : null);

export function toLearnerLrExam(skill: 'LISTENING' | 'READING', rows: LrExamRows, assetUrl: (path: string) => string | null) {
  const url = (path: unknown) => (text(path) ? assetUrl(text(path)) : null);
  return {
    examSkillId: rows.id,
    skill,
    form: rows.form,
    title: rows.examTitle,
    setName: rows.setName,
    durationMinutes: rows.durationMinutes,
    sections: rows.sections.map((section) => {
      const content = record(section.content);
      return {
        orderNo: section.order_no,
        title: section.title,
        // Listening: paragraphs là transcript, không được gửi khi đang làm bài.
        paragraphs:
          skill === 'READING'
            ? list(content.paragraphs).map((p) => ({ label: text(record(p).label), text: text(record(p).text) }))
            : [],
        images: list(content.images).flatMap((img) => {
          const imageUrl = url(record(img).path);
          return imageUrl ? [{ url: imageUrl, caption: text(record(img).caption) }] : [];
        }),
        audioUrl: skill === 'LISTENING' ? url(section.audio_path) : null,
        groups: section.groups.map((group) => {
          const config = record(group.config);
          const body = record(group.content);
          return {
            type: group.question_type,
            title: group.title ?? (text(body.title) || null),
            instruction: group.instruction ?? '',
            from: group.question_from,
            to: group.question_to,
            imageUrl: url(group.image_path),
            options: strings(config.opts),
            pick: positiveInt(config.pick),
            wordLimit: positiveInt(config.limit),
            body: text(body.body),
            rows: list(body.rows).map(strings),
            headerCells: list(config.hd).map((row) => list(row).map(Boolean)),
            prompt: text(body.q),
            questions: group.questions.flatMap((q) =>
              q.number_from === null
                ? []
                : [
                    {
                      from: q.number_from,
                      to: q.number_to ?? q.number_from,
                      text: text(record(q.content).text),
                      options: q.options.map((o) => ({ label: o.label, text: o.content })),
                    },
                  ],
            ),
          };
        }),
      };
    }),
  };
}
