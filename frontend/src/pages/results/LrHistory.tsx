import { useState } from "react";
import PageLink from "../../components/navigation/PageLink";
import {
  resultGroups,
  skillNames,
  useStudyResults,
  type LearnerSkill,
  type ResultKind,
  type StudyResult,
} from "../../lib/learner/study-overview";
import { useCompact } from "./use-compact";
import "./my-ws.css";

// Danh sách lịch sử Listening/Reading, dùng lại khung bảng và thẻ của tab Writing/Speaking.
const dateTime = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Ho_Chi_Minh",
});
const percent = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });
const scopes: Record<StudyResult["scope"], string> = {
  FULL_EXAM: "Toàn bài",
  FULL_SKILL: "Full Test",
  SECTION: "Practice",
  QUESTION_GROUP: "Theo nhóm câu",
};

export default function LrHistory({
  sample,
}: {
  sample?: readonly StudyResult[];
}) {
  const [kind, setKind] = useState<ResultKind>("all");
  const [skill, setSkill] = useState<LearnerSkill | "">("");
  return (
    <div className="ws-history">
      <header className="learner-study-results-header ws-history-header">
        <div>
          <h2>Bài Listening và Reading của tôi</h2>
          <p className="learner-study-muted">
            Bài đã hoàn thành, kết quả và đáp án từng câu.
          </p>
        </div>
        <PageLink page="PracticeListening" className="learner-study-button">
          Luyện Listening, Reading
        </PageLink>
      </header>
      <section
        className="learner-study-panel ws-history-table"
        aria-labelledby="lr-history-title"
      >
        <header className="learner-study-results-header">
          <h2 id="lr-history-title">Bài đã hoàn thành</h2>
          <div className="learner-study-filters">
            <label>
              Kỹ năng
              <select
                className="learner-study-control"
                value={skill}
                onChange={(e) =>
                  setSkill(e.currentTarget.value as LearnerSkill | "")
                }
              >
                <option value="">Tất cả kỹ năng</option>
                {resultGroups.LR.map((id) => (
                  <option key={id} value={id}>
                    {skillNames[id]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Loại kết quả
              <select
                className="learner-study-control"
                value={kind}
                onChange={(e) => setKind(e.currentTarget.value as ResultKind)}
              >
                <option value="all">Tất cả kết quả</option>
                <option value="band">Có điểm band</option>
                <option value="practice">Có tỷ lệ đúng</option>
              </select>
            </label>
          </div>
        </header>
        {/* key: đổi bộ lọc thì tải lại từ đầu. */}
        <Rows
          key={`${kind}:${skill}`}
          kind={kind}
          skill={skill || undefined}
          sample={sample}
        />
      </section>
    </div>
  );
}

function Rows({
  kind,
  skill,
  sample,
}: {
  kind: ResultKind;
  skill?: LearnerSkill;
  sample?: readonly StudyResult[];
}) {
  const compact = useCompact();
  const result = useStudyResults(
    { kind, skill, group: "LR", limit: 15 },
    Boolean(sample),
  );
  const rows =
    sample?.filter(
      (item) =>
        (!skill || item.skill === skill) &&
        (kind === "all" ||
          (kind === "band" ? item.band !== null : item.accuracy !== null)),
    ) ?? result.items;

  const skillChip = (row: StudyResult) => (
    <>
      <span className="ws-chip" data-skill={row.skill}>
        {skillNames[row.skill]}
      </span>
      {row.form && (
        <span className="learner-study-muted ws-chip-note">
          {" "}
          {row.form === "GENERAL" ? "General" : "Academic"}
        </span>
      )}
    </>
  );
  const score = (row: StudyResult) => {
    const main =
      row.band !== null
        ? `Band ${row.band.toFixed(1)}`
        : row.accuracy !== null
          ? `${percent.format(row.accuracy)}% đúng`
          : null;
    const count =
      row.correct !== null && row.total !== null
        ? `${row.correct}/${row.total} câu`
        : null;
    return (
      <>
        {main && (
          <span
            className="ws-chip"
            data-outcome={row.band !== null ? "published" : "saved"}
          >
            {main}
          </span>
        )}
        {count && (
          <span className="learner-study-muted ws-chip-note"> {count}</span>
        )}
        {!main && !count && (
          <span className="learner-study-muted">Chưa có điểm</span>
        )}
      </>
    );
  };
  // Dữ liệu mẫu không có lượt trên máy chủ: mở màn kết quả mẫu theo canvas.
  const action = (row: StudyResult) => (
    <div className="ws-row-actions">
      <PageLink
        page="ResultLR"
        query={
          sample
            ? "skill=" + row.skill.toLowerCase()
            : "attempt=" + encodeURIComponent(row.id)
        }
        className="learner-study-button learner-study-primary"
        aria-label={`Xem đáp án bài ${row.title}`}
      >
        Xem đáp án
      </PageLink>
    </div>
  );
  const time = (row: StudyResult) => (
    <time dateTime={row.completedAt}>
      Hoàn thành {dateTime.format(new Date(row.completedAt))}
    </time>
  );

  return (
    <div aria-busy={result.loading}>
      {rows.length > 0 &&
        (compact ? (
          <ul
            className="ws-card-list"
            aria-label="Danh sách lịch sử Listening và Reading"
          >
            {rows.map((row) => (
              <li key={row.id} className="ws-card">
                <div className="ws-card-head">
                  <strong>{row.title}</strong>
                  {time(row)}
                </div>
                <div className="ws-card-chips">
                  {skillChip(row)}
                  {score(row)}
                </div>
                <p className="ws-card-retention">
                  <span>Phạm vi</span>
                  {scopes[row.scope]}
                </p>
                {action(row)}
              </li>
            ))}
          </ul>
        ) : (
          <>
            <p className="ws-scroll-hint">Vuốt ngang để xem đầy đủ bảng.</p>
            <div
              className="ws-table-scroll"
              tabIndex={0}
              role="region"
              aria-label="Bảng lịch sử Listening và Reading"
            >
              <table>
                <thead>
                  <tr>
                    <th scope="col">Bài</th>
                    <th scope="col" className="ws-col-center">
                      Kỹ năng
                    </th>
                    <th scope="col" className="ws-col-center">
                      Phạm vi
                    </th>
                    <th scope="col" className="ws-col-center">
                      Kết quả
                    </th>
                    <th scope="col">
                      <span className="ws-sr-only">Thao tác</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <th scope="row">
                        <strong>{row.title}</strong>
                        {time(row)}
                      </th>
                      <td className="ws-col-center">{skillChip(row)}</td>
                      <td className="ws-col-center">{scopes[row.scope]}</td>
                      <td className="ws-col-center">{score(row)}</td>
                      <td>{action(row)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ))}
      {result.loading && (
        <p className="learner-study-empty ws-table-state" role="status">
          Đang tải kết quả…
        </p>
      )}
      {result.error && (
        <div className="learner-study-empty ws-table-state" role="alert">
          {result.error}{" "}
          <button
            type="button"
            className="learner-study-button"
            onClick={result.retry}
          >
            Thử lại
          </button>
        </div>
      )}
      {!rows.length && !result.loading && !result.error && (
        <p className="learner-study-empty ws-table-state">
          {kind === "all"
            ? "Chưa có bài Listening hoặc Reading đã lưu."
            : "Chưa có kết quả phù hợp với bộ lọc."}
        </p>
      )}
      {result.next && !result.error && (
        <button
          type="button"
          className="learner-study-button ws-table-more"
          onClick={result.loadMore}
          disabled={result.loading}
        >
          Xem thêm
        </button>
      )}
    </div>
  );
}
