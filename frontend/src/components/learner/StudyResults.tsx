import PageLink from '../navigation/PageLink';
import { useStudyResults, skillNames, type StudyResult } from '../../lib/learner/study-overview';
import { describeWsRow } from '../../lib/learner/ws-history';
import './learner-study.css';

const shortDate = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });
const accuracyFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
const scopes: Record<StudyResult['scope'], string> = {
  FULL_EXAM: 'Toàn bài', FULL_SKILL: 'Toàn kỹ năng', SECTION: 'Theo phần', QUESTION_GROUP: 'Theo nhóm câu',
};

/** Khối "Bài làm gần đây" ở trang chủ Người học; danh sách đầy đủ ở trang Lịch sử luyện tập. */
export default function StudyResults() {
  const { items, loading, error, retry } = useStudyResults({ kind: 'recent', limit: 4 });

  return <section id="gan-day" aria-label="Bài làm gần đây" className="mx-auto max-w-[1200px] px-6 pt-9">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="m-0 text-xl font-bold">Bài làm gần đây</h2>
      <PageLink page="PracticeHistory" className="text-sm font-semibold">Xem lịch sử luyện tập</PageLink>
    </div>
    <div className="learner-study-result-list" aria-busy={loading}>
      {!!items.length && <ul className="learner-study-recent">
        {items.map(item => {
          const score = item.band !== null ? `Band ${item.band.toFixed(1)}` : item.accuracy !== null
            ? `${accuracyFormat.format(item.accuracy)}% đúng` : 'Chưa có điểm';
          const writingOrSpeaking = item.skill === 'WRITING' || item.skill === 'SPEAKING';
          const published = writingOrSpeaking && describeWsRow(item).outcome === 'published';
          const page = writingOrSpeaking ? (published ? 'ResultWS' : 'StudentAttemptDone') : 'ResultLR';
          const query = new URLSearchParams({ attempt: item.id });
          if (page === 'StudentAttemptDone') query.set('skill', item.skill.toLowerCase());

          return <li key={item.id}>
            <PageLink page={page} query={query.toString()} className="learner-study-result h-full box-border text-inherit no-underline"
              aria-label={`${page === 'StudentAttemptDone' ? 'Mở bài đã lưu' : 'Xem kết quả'} · ${item.title}`}>
              <div className="learner-study-result-info">
                <div className="learner-study-result-tags">
                  <span className="learner-study-badge" data-skill={item.skill}>{skillNames[item.skill]}</span>
                  <span>{scopes[item.scope]}</span>
                  {item.form && <span>{item.form === 'GENERAL' ? 'General Training' : 'Academic'}</span>}
                </div>
                <strong className="learner-study-result-title">{item.title}</strong>
                <time dateTime={item.completedAt}>{shortDate.format(new Date(item.completedAt))}</time>
              </div>
              <div className="learner-study-result-score" data-pending={item.band === null && item.accuracy === null}>
                <strong>{score}</strong>
                {item.accuracy !== null && item.correct !== null && item.total !== null && <span>{item.correct}/{item.total} câu</span>}
              </div>
            </PageLink>
          </li>;
        })}
      </ul>}
      {loading && <p role="status" className="learner-study-empty">Đang tải kết quả…</p>}
      {error && <div role="alert" className="learner-study-empty">{error}{' '}
        <button type="button" className="learner-study-button" onClick={retry}>Thử lại</button>
      </div>}
      {!items.length && !loading && !error && <p className="learner-study-empty">Chưa có bài làm đã lưu.</p>}
    </div>
  </section>;
}
