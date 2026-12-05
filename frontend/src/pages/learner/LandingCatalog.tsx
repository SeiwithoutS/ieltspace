import { useEffect, useState, type ReactNode } from "react";
import type { PageName } from "../../app/pages";
import PageLink from "../../components/navigation/PageLink";
import { navigate } from "../../lib/auth/auth";
import {
  coverStyle, fmtCount, formLabel, getCatalogSets, getPracticeItems, latestTests, skillPage,
} from "../../lib/exams/exam-catalog";
import { skillNames } from "../../lib/learner/study-overview";
import { canTakeTest } from "../../lib/shared/device";
import { styleOf } from "../../lib/shared/styles";
import { getPersonalVocabulary, getRecentVocabulary, updatePersonalVocabulary } from "../../lib/vocabulary/vocabulary-library";
import "./landing-cards.css";

const examCardStyle = "flex: 1 0 240px; scroll-snap-align: start; min-width: 0; display: flex; flex-direction: column; gap: 12px; padding: 12px 12px 16px; border: 1.5px solid #D6D4D0; border-radius: 22px; background: #FFFFFF; color: #352637; text-decoration: none; box-shadow: 0 1px 2px rgba(53, 38, 55, 0.04), 0 6px 16px rgba(53, 38, 55, 0.07)";
const wordCardStyle = "flex: 1 0 240px; scroll-snap-align: start; display: flex; flex-direction: column; gap: 6px; padding: 18px; border: 1.5px solid #D6D4D0; border-radius: 22px; background: #FFFFFF; box-shadow: 0 1px 2px rgba(53, 38, 55, 0.04), 0 6px 16px rgba(53, 38, 55, 0.07)";
const coverFrameStyle = "aspect-ratio: 3 / 2; max-width: 100%; border-radius: 12px; overflow: hidden";
const titleStyle = "font-size: 18px; font-weight: 600; line-height: 1.35; letter-spacing: -0.01em; padding: 4px 8px 0";
const muted = "font-size: 14px; color: #706473";
const rowStyle = "display: flex; overflow-x: auto; scroll-snap-type: x proximity; padding: 4px 4px 12px; margin: -4px";
const setColors = ["#BFD8F7", "#F7C4B6", "#C5CEF5", "#C5DECE"];
const practice = {
  READING: {
    id: "reading", page: "PracticeReading", load: () => getPracticeItems("READING"),
    description: "Mỗi đề là trọn kỹ năng Reading: chọn Practice từng Passage hoặc Real Test 60 phút.",
    colors: ["#C5DECE", "#BFD8F7", "#F7C4B6", "#C5CEF5"],
  },
  LISTENING: {
    id: "listening", page: "PracticeListening", load: () => getPracticeItems("LISTENING"),
    description: "Mỗi đề là trọn kỹ năng Listening: chọn Practice từng Section hoặc Real Test, audio phát một lần.",
    colors: ["#BFD8F7", "#C5CEF5", "#C5DECE", "#F7C4B6"],
  },
} as const;

function useCards<T>(load: () => Promise<T[]>) {
  const [data, setData] = useState<T[]>();
  const [error, setError] = useState(false);
  const [request, setRequest] = useState(0);
  useEffect(() => {
    let active = true;
    void load().then(items => { if (active) setData(items); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [load, request]);
  return { data: data ?? [], loading: !data && !error, error, retry: () => {
    setError(false);
    setRequest(value => value + 1);
  } };
}

function Chevron() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>;
}

function Section({ id, title, description, page, children }: {
  id: string; title: string; description: string; page: PageName; children: ReactNode;
}) {
  return <section id={id} aria-labelledby={`${id}-title`} style={styleOf("max-width: 1200px; margin: 0 auto; padding: 36px 24px")}>
    <div style={styleOf("display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 24px")}>
      <div>
        <h2 id={`${id}-title`} style={styleOf("margin: 0; font-size: 28px; line-height: 1.25; letter-spacing: -0.015em; font-family: 'IBM Plex Serif', Georgia, serif")}>{title}</h2>
        <p style={styleOf("margin: 4px 0 0; color: #706473")}>{description}</p>
      </div>
      <PageLink page={page} aria-label={`Xem thêm · ${title}`}
        style={styleOf("display: flex; align-items: center; gap: 6px; font-weight: 600; font-size: 15px; color: #352637; text-decoration: none")}>
        Xem thêm <Chevron />
      </PageLink>
    </div>
    {children}
  </section>;
}

function CardsState({ loading, error, retry, label, children, words }: {
  loading: boolean; error: boolean; retry: () => void; label: string; children: ReactNode[]; words?: boolean;
}) {
  if (loading) return <p role="status">Đang tải {label}…</p>;
  if (error) return <p role="alert">Chưa tải được {label}. <button type="button" onClick={retry}>Thử lại</button></p>;
  if (!children.length) return <p>Chưa có {label} công khai.</p>;
  return <div className={words ? "landing-word-cards" : "landing-exam-cards"}
    style={{ ...styleOf(rowStyle), gap: words ? 16 : "28px 20px" }}>{children}</div>;
}

export function LatestExamSets() {
  const sets = useCards(getCatalogSets);
  return <Section id="bo-de" title="Bộ đề mới nhất" page="FullTests"
    description="Mỗi bộ gồm nhiều đề đủ 4 kỹ năng, làm trọn đề hoặc từng kỹ năng.">
    <CardsState {...sets} label="bộ đề">
      {sets.data.slice(0, 4).map((set, index) => (
        <PageLink key={set.id} page="ExamDetail" query={new URLSearchParams({ id: set.id }).toString()}
          aria-label={`Xem bài test · ${set.name}`} className="landing-card-link" style={styleOf(examCardStyle)}>
          <div style={{ ...styleOf(coverFrameStyle), background: set.coverUrl
            ? coverStyle(set.coverUrl, index) : styleOf(`background: ${setColors[index]}`).background }} />
          <div className="break-words" style={styleOf(titleStyle)}>{set.name}</div>
          <div style={styleOf("display: flex; align-items: center; gap: 8px; padding: 0 8px; font-size: 14px; color: #706473")}>
            <span>{set.testCount} bài test</span>
            <span aria-hidden="true" style={styleOf("width: 4px; height: 4px; border-radius: 50%; background: #B3A9B5")} />
            <span>{fmtCount(set.attemptCount)} lượt làm bài</span>
          </div>
          {set.description && <div style={styleOf("font-size: 14px; line-height: 1.5; color: #706473; padding: 0 8px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden")}>
            {set.description}
          </div>}
          <span style={styleOf("margin-top: auto; padding: 4px 8px 0; display: flex; align-items: center; gap: 4px; font-weight: 600; font-size: 15px; color: #2963CC; text-decoration: none")}>
            Xem bài test <Chevron />
          </span>
        </PageLink>
      ))}
    </CardsState>
  </Section>;
}

export function LatestPractice({ skill, accent, onBlocked }: {
  skill: keyof typeof practice; accent: string; onBlocked: () => void;
}) {
  const group = practice[skill];
  const items = useCards(group.load);
  const tests = latestTests(items.data, 4);
  const page = skillPage(skill);

  return <Section id={group.id} title={`Luyện IELTS ${skillNames[skill]}`} page={group.page} description={group.description}>
    <CardsState {...items} label={`bài ${skillNames[skill]}`}>
      {tests.map((test, index) => {
        const title = `${test.setName} · ${test.examTitle} · ${skillNames[skill]}`;
        const meta = [formLabel(test.form), `${fmtCount(test.attemptCount)} lượt làm bài`].filter(Boolean).join(" · ");
        const query = new URLSearchParams({ examId: test.examId, skillId: test.examSkillId });
        return <PageLink key={test.examSkillId} page={page} query={query.toString()}
          aria-label={`Làm bài · ${title}${test.form ? ` · ${formLabel(test.form)}` : ""}`}
          className="landing-card-link" style={styleOf(examCardStyle)} onClick={event => {
            if (canTakeTest()) return;
            event.preventDefault();
            onBlocked();
          }}>
          <div className="relative" style={{ ...styleOf(coverFrameStyle), background: styleOf(`background: ${group.colors[index]}`).background }}>
            <span style={styleOf("position: absolute; top: 12px; right: 12px; padding: 4px 12px; border-radius: 999px; border: 1.5px solid #D6D4D0; background: #FFFFFF; color: #352637; font-size: 14px; font-weight: 600; line-height: 1.4; white-space: nowrap")}>
              {test.questionCount} câu
            </span>
          </div>
          <div className="break-words" style={styleOf(titleStyle)}>{title}</div>
          <div style={{ ...styleOf(muted), padding: "0 6px" }}>{meta}</div>
          <div style={styleOf("margin-top: auto; padding: 4px 8px 0; display: flex")}>
            <span style={styleOf("display: flex; align-items: center; gap: 8px; height: 44px; padding: 0 16px; border-radius: 12px; border: 1.5px solid #D6D4D0; background: #FFFFFF; color: #352637; font-weight: 600; text-decoration: none")}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2" aria-hidden="true">
                <circle cx="12" cy="12" r="9" /><path d="M10 8.5l5 3.5-5 3.5z" fill={accent} strokeLinejoin="round" />
              </svg>
              Làm bài
              <svg width="12" height="12" viewBox="0 0 24 24" fill="#706473" aria-hidden="true"><path d="M6 9l6 7 6-7z" /></svg>
            </span>
          </div>
        </PageLink>;
      })}
    </CardsState>
  </Section>;
}

export function LatestVocabulary({ guest = false }: { guest?: boolean }) {
  const words = useCards(getRecentVocabulary);
  const [favorites, setFavorites] = useState<Set<string>>();
  const [saving, setSaving] = useState<Set<string>>(new Set());
  const [personalError, setPersonalError] = useState("");
  const [personalRequest, setPersonalRequest] = useState(0);
  useEffect(() => {
    if (guest) return;
    let active = true;
    void getPersonalVocabulary().then(({ records }) => {
      if (active) setFavorites(new Set(records.filter(record => record.fav).map(record => record.id)));
    }).catch(() => { if (active) setPersonalError("Chưa tải được từ yêu thích."); });
    return () => { active = false; };
  }, [guest, personalRequest]);

  async function toggleFavorite(id: string) {
    if (!favorites || saving.has(id)) return;
    setSaving(current => new Set(current).add(id));
    setPersonalError("");
    try {
      const { fav } = await updatePersonalVocabulary(id, { fav: !favorites.has(id) });
      setFavorites(current => {
        const result = new Set(current);
        if (fav) result.add(id);
        else result.delete(id);
        return result;
      });
    } catch {
      setPersonalError("Chưa lưu được từ yêu thích. Hãy bấm lại để thử.");
    } finally {
      setSaving(current => {
        const result = new Set(current);
        result.delete(id);
        return result;
      });
    }
  }

  return <Section id="tu-vung" title="Từ vựng mới" page="Vocab" description="Từ học thuật theo chủ đề hay gặp trong đề thi gần đây.">
    <CardsState {...words} label="từ vựng" words>
      {words.data.map(({ setId, setTitle, word }) => {
        const favorite = favorites?.has(word.id) ?? false;
        return <article key={word.id} className="relative" style={styleOf(wordCardStyle)}>
          <div style={styleOf("display: flex; justify-content: space-between; align-items: center")}>
            <span className="min-w-0 break-words" style={styleOf("font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: #706473")}>
              {setTitle}
            </span>
            <button type="button" className="relative z-10 shrink-0" aria-label={`Lưu từ ${word.word}`}
              aria-pressed={favorite} aria-disabled={!guest && (!favorites || saving.has(word.id))}
              onClick={() => { if (guest) navigate("Login"); else void toggleFavorite(word.id); }}
              style={styleOf("width: 36px; height: 36px; border-radius: 10px; border: 1.5px solid #D6D4D0; background: #FFFFFF; color: #352637; display: flex; align-items: center; justify-content: center")}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill={favorite ? "currentColor" : "none"} stroke="currentColor"
                strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
              </svg>
            </button>
          </div>
          <div style={styleOf("font-size: 22px; font-weight: 700; margin-top: 6px; font-family: 'IBM Plex Serif', Georgia, serif; letter-spacing: -0.015em")}>
            <PageLink page="Vocab" query={new URLSearchParams({ set: setId }).toString()}
              aria-label={`Mở bộ từ ${setTitle} · ${word.word}`} className="landing-card-overlay break-words text-inherit no-underline">{word.word}</PageLink>
          </div>
          <div style={styleOf("font-size: 13px; color: #706473")}>
            {word.phonetic}{word.phonetic && word.pos ? " · " : ""}<i>{word.pos}</i>
          </div>
          <div style={styleOf("font-weight: 600")}>{word.meaning}</div>
          {word.example && <div style={styleOf("font-size: 13px; color: #706473; background: #F6F4EF; border-radius: 10px; padding: 10px 12px; margin-top: 8px")}>
            {word.example}
          </div>}
        </article>;
      })}
    </CardsState>
    {personalError && <p role="alert">{personalError} {!favorites && <button type="button" onClick={() => {
      setPersonalError("");
      setPersonalRequest(value => value + 1);
    }}>Thử lại</button>}</p>}
  </Section>;
}
