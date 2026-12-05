import { useEffect, useState } from "react";
import PageLink from "../../components/navigation/PageLink";
import { fmtCount, formLabel, getPracticeItems, latestTests, type PracticeItem, type PracticeSkill } from "../../lib/exams/exam-catalog";
import { styleOf } from "../../lib/shared/styles";

const sections = {
  READING: {
    id: "reading",
    name: "Reading",
    page: "PracticeReading",
    description: "Mỗi đề là trọn kỹ năng Reading: chọn Practice từng Passage hoặc Real Test 60 phút.",
    colors: ["#C5DECE", "#BFD8F7", "#F7C4B6", "#C5CEF5"],
  },
  LISTENING: {
    id: "listening",
    name: "Listening",
    page: "PracticeListening",
    description: "Mỗi đề là trọn kỹ năng Listening: chọn Practice từng Section hoặc Real Test, audio phát một lần.",
    colors: ["#BFD8F7", "#C5CEF5", "#C5DECE", "#F7C4B6"],
  },
} as const;

const cardStyle = "flex: 1 0 240px; max-width: max(240px, calc((100% - 60px) / 4 - 26px)); scroll-snap-align: start; min-width: 0; display: flex; flex-direction: column; gap: 12px; padding: 12px 12px 16px; border: 1.5px solid #D6D4D0; border-radius: 22px; background: #FFFFFF; box-shadow: 0 1px 2px rgba(53, 38, 55, 0.04), 0 6px 16px rgba(53, 38, 55, 0.07)";
const mutedStyle = "margin: 0; font-size: 14px; color: #706473";

export function useGuestPractice(skill: PracticeSkill) {
  const [items, setItems] = useState<PracticeItem[] | null>();
  const [request, setRequest] = useState(0);

  useEffect(() => {
    let active = true;
    void getPracticeItems(skill)
      .then(items => { if (active) setItems(items); })
      .catch(() => { if (active) setItems(null); });
    return () => { active = false; };
  }, [skill, request]);

  return { items, retry: () => { setItems(undefined); setRequest(value => value + 1); } };
}

export default function GuestPracticeSection({ skill, accent, catalog }: {
  skill: keyof typeof sections; accent: string; catalog: ReturnType<typeof useGuestPractice>;
}) {
  const { id, name, page, description, colors } = sections[skill];
  const { items, retry } = catalog;
  const tests = items ? latestTests(items, colors.length) : items;

  return <section id={id} style={styleOf("max-width: 1200px; margin: 0 auto; padding: 36px 24px")}>
    <div style={styleOf("display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 24px")}>
      <div>
        <h2 style={styleOf("margin: 0; font-size: 28px; line-height: 1.25; letter-spacing: -0.015em; font-family: 'IBM Plex Serif', Georgia, serif")}>
          Luyện IELTS {name}
        </h2>
        <p style={styleOf("margin: 4px 0 0; color: #706473")}>{description}</p>
      </div>
      <PageLink page={page} style={styleOf("display: flex; align-items: center; gap: 6px; font-weight: 600; font-size: 15px; color: #352637; text-decoration: none")}>
        Xem thêm <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
      </PageLink>
    </div>
    {tests === undefined ? <p role="status" style={styleOf(mutedStyle)}>Đang tải bài {name}…</p>
      : tests === null ? <p role="alert" style={styleOf(mutedStyle)}>
        Chưa tải được bài {name}. <button type="button" onClick={retry}>Thử lại</button>
      </p> : tests.length === 0 ? <p style={styleOf(mutedStyle)}>Chưa có bài {name} công khai.</p>
      : <div style={styleOf("display: flex; gap: 28px 20px; overflow-x: auto; scroll-snap-type: x proximity; padding: 4px 4px 12px; margin: -4px")}>
        {tests.map((test, index) => <div key={test.examSkillId} style={styleOf(cardStyle)}>
          <div style={styleOf("position: relative; aspect-ratio: 3 / 2; max-width: 100%; border-radius: 12px; overflow: hidden; background: " + colors[index])}>
            <span style={styleOf("position: absolute; top: 12px; right: 12px; padding: 4px 12px; border-radius: 999px; border: 1.5px solid #D6D4D0; background: #FFFFFF; color: #352637; font-size: 14px; font-weight: 600; line-height: 1.4; white-space: nowrap")}>
              {test.questionCount} câu
            </span>
          </div>
          <div style={styleOf("font-size: 18px; font-weight: 600; line-height: 1.35; letter-spacing: -0.01em; padding: 4px 8px 0; overflow-wrap: anywhere")}>
            {test.setName} · {test.examTitle} · {name}
          </div>
          <div style={styleOf("font-size: 14px; color: #706473; padding: 0 6px")}>
            {[formLabel(test.form), `${fmtCount(test.attemptCount)} lượt làm bài`].filter(Boolean).join(" · ")}
          </div>
          <div style={styleOf("margin-top: auto; padding: 4px 8px 0; display: flex")}>
            <PageLink page="Login" style={styleOf("display: flex; align-items: center; gap: 8px; height: 44px; padding: 0 16px; border-radius: 12px; border: 1.5px solid #D6D4D0; background: #FFFFFF; color: #352637; font-weight: 600; text-decoration: none")}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2" aria-hidden="true">
                <circle cx="12" cy="12" r="9" /><path d="M10 8.5l5 3.5-5 3.5z" fill={accent} strokeLinejoin="round" />
              </svg>
              Làm bài
              <svg width="12" height="12" viewBox="0 0 24 24" fill="#706473" aria-hidden="true"><path d="M6 9l6 7 6-7z" /></svg>
            </PageLink>
          </div>
        </div>)}
      </div>}
  </section>;
}
