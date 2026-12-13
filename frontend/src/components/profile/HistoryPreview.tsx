import { useMemo, useState } from 'react';
import PageLink from '../navigation/PageLink';
import { ConfirmDialog, Icon } from '../shared/ui';
import { errorStatus, requestGrading } from '../../lib/attempts/skill-attempts-api';
import { AI_BAND_LABEL } from '../../lib/grading/band-summary';
import { gradingStatusName } from '../../lib/grading/grading';
import { skillNames, useStudyResults, type LearnerSkill, type StudyResult } from '../../lib/learner/study-overview';
import { describeWsRow, wsSectionsLabel, type WsAction, type WsRowView } from '../../lib/learner/ws-history';
import { formatBand, skillChipLabel, skillTheme } from '../../lib/learner/profile-metrics';
import '../learner/learner-study.css';
import './profile-panels.css';

// Lịch sử luyện tập rút gọn: 4 bài gần nhất, "Xem thêm" mở trang PracticeHistory.
const dateTime = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh',
});
const percent = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
const filters: readonly { id: LearnerSkill | ''; label: string }[] = [
  { id: '', label: 'Tất cả' },
  ...(Object.keys(skillNames) as LearnerSkill[]).map(id => ({ id, label: skillNames[id] })),
];

type Tone = 'green' | 'blue' | 'butter' | 'neutral';
type Row = StudyResult & { view: WsRowView | null };
type Notice = { tone: 'ok' | 'error'; text: string };

function scopeLabel(row: StudyResult): string {
  if (row.scope === 'FULL_EXAM' || row.scope === 'FULL_SKILL') return 'Full Test';
  if (row.skill === 'WRITING' || row.skill === 'SPEAKING') {
    const label = wsSectionsLabel(row.skill === 'WRITING' ? 'Writing' : 'Speaking', row.sections);
    if (label) return label === 'Cả kỹ năng' ? 'Full Test' : label;
  }
  return row.scope === 'SECTION' ? 'Practice' : 'Theo nhóm câu';
}

function wsTone(view: WsRowView): Tone {
  if (view.outcome === 'published') return 'green';
  if (view.outcome === 'saved') return 'blue';
  if (view.outcome === 'expired') return 'neutral';
  return 'butter';
}

function resultCell(row: Row): { text: string; tone: Tone; sub: string | null } {
  if (row.view) {
    const aiOnly = row.bandSource === 'AI' && row.band !== null && row.view.outcome !== 'published';
    const text = row.view.outcome === 'published' && row.band !== null ? `Đã có kết quả · ${formatBand(row.band)}`
      : aiOnly ? `${row.view.status} · ${formatBand(row.band!)}` : row.view.status;
    return { text, tone: wsTone(row.view), sub: aiOnly ? AI_BAND_LABEL : null };
  }
  const count = row.correct !== null && row.total !== null ? `${row.correct}/${row.total} câu` : null;
  if (row.band !== null) return { text: `Band ${formatBand(row.band)}`, tone: 'green', sub: count };
  if (row.accuracy !== null) return { text: `${percent.format(row.accuracy)}% đúng`, tone: 'blue', sub: count };
  return { text: 'Chưa có điểm', tone: 'neutral', sub: count };
}

export default function HistoryPreview() {
  const [skill, setSkill] = useState<LearnerSkill | ''>('');
  const result = useStudyResults({ kind: 'all', skill: skill || undefined, limit: 4 });
  const [confirmRow, setConfirmRow] = useState<{ row: Row; action: WsAction }>();
  const [busyId, setBusyId] = useState('');
  const [notice, setNotice] = useState<Notice>();
  const rows = useMemo<Row[]>(() => (result.error ? [] : result.items).slice(0, 4).map(item => ({
    ...item,
    view: item.skill === 'WRITING' || item.skill === 'SPEAKING' ? describeWsRow(item) : null,
  })), [result.items, result.error]);

  // Gửi chấm dùng lại requestGrading và hộp xác nhận như MyWS.
  async function sendGrading(row: Row) {
    setConfirmRow(undefined);
    setNotice(undefined);
    setBusyId(row.id);
    try {
      const sent = await requestGrading(row.id, row.grading?.status === 'CANCELLED' ? row.grading.id ?? undefined : undefined);
      setNotice({ tone: 'ok', text: `${row.title} · ${gradingStatusName[sent.status]}.` });
    } catch (error) {
      const text = error instanceof Error && error.message ? error.message : 'Chưa gửi được yêu cầu chấm, hãy thử lại.';
      setNotice({ tone: 'error', text: errorStatus(error) === 410 ? 'Nội dung bài đã hết hạn lưu.' : text });
    } finally {
      setBusyId('');
      result.reload();
    }
  }

  function action(row: Row) {
    if (!row.view) {
      return <PageLink page="ResultLR" query={`attempt=${encodeURIComponent(row.id)}`}
        className="learner-study-button" aria-label={`Xem đáp án bài ${row.title}`}>Xem đáp án</PageLink>;
    }
    const primary = row.view.primary;
    if (!primary) return null;
    if (primary.kind === 'view') {
      return <PageLink page="ResultWS" query={`attempt=${encodeURIComponent(row.id)}`}
        className="learner-study-button" aria-label={`Xem kết quả bài ${row.title}`}>{primary.label}</PageLink>;
    }
    if (primary.kind === 'grade' || primary.kind === 'regrade') {
      return <button type="button" className="learner-study-button pf-btn-dark" disabled={!!busyId}
        aria-label={`${primary.label} cho bài ${row.title}`}
        onClick={() => setConfirmRow({ row, action: primary })}>{busyId === row.id ? 'Đang gửi…' : primary.label}</button>;
    }
    return null;
  }

  return <section className="learner-study-panel pf-history" aria-labelledby="pf-history-title" aria-busy={result.loading}>
    <header>
      <div>
        <h2 id="pf-history-title">Lịch sử luyện tập</h2>
        <p className="learner-study-muted">Bài đã hoàn thành và kết quả đã công bố.</p>
      </div>
      <div className="learner-study-segments" role="group" aria-label="Lọc theo kỹ năng" style={{ overflowX: 'auto' }}>
        {filters.map(({ id, label }) => <button key={id || 'all'} type="button" aria-pressed={skill === id}
          onClick={() => setSkill(id)}>{label}</button>)}
      </div>
    </header>
    {notice && <p className="pf-notice" data-tone={notice.tone} role={notice.tone === 'error' ? 'alert' : 'status'}>{notice.text}</p>}
    {rows.length > 0 && <div className="pf-scroll" role="region" aria-label="Bảng lịch sử luyện tập" tabIndex={0}
      style={result.loading ? { opacity: .6 } : undefined}>
      <table className="pf-table">
        <thead><tr>
          <th scope="col">Bài</th><th scope="col">Kỹ năng</th><th scope="col">Phạm vi</th><th scope="col">Kết quả / Trạng thái</th>
          <th scope="col"><span className="pf-sr">Thao tác</span></th>
        </tr></thead>
        <tbody>{rows.map(row => {
          const cell = resultCell(row);
          const theme = skillTheme[row.skill];
          return <tr key={row.id}>
            <th scope="row"><PageLink page={row.view ? 'ResultWS' : 'ResultLR'} query={`attempt=${encodeURIComponent(row.id)}`}
              style={{ color: 'inherit', textDecoration: 'none' }}><strong>{row.title}</strong></PageLink>
              <time dateTime={row.completedAt}>Hoàn thành {dateTime.format(new Date(row.completedAt))}</time></th>
            <td><span className="pf-chip" style={{ background: theme.bg, color: theme.fg }}>{skillChipLabel(row.skill, row.form)}</span></td>
            <td style={{ whiteSpace: 'nowrap' }}>{scopeLabel(row)}</td>
            <td><span className="pf-chip" data-tone={cell.tone}>{cell.text}</span>{cell.sub && <small>{cell.sub}</small>}</td>
            <td className="pf-action"><div className="pf-action-box">{action(row)}</div></td>
          </tr>;
        })}</tbody>
      </table>
    </div>}
    {result.loading && <p className="learner-study-empty pf-state" role="status">Đang tải kết quả…</p>}
    {result.error && <div className="learner-study-empty pf-state" role="alert">{result.error}{' '}
      <button type="button" className="learner-study-button" onClick={result.retry}>Thử lại</button></div>}
    {!rows.length && !result.loading && !result.error && <p className="learner-study-empty pf-state">Chưa có bài làm đã lưu.</p>}
    <div className="pf-foot">
      <PageLink page="PracticeHistory" className="learner-study-button">Xem thêm</PageLink>
    </div>
    <ConfirmDialog open={!!confirmRow} onClose={() => setConfirmRow(undefined)} label="Xác nhận gửi yêu cầu chấm"
      icon={<Icon name="send" size={20} />} title={confirmRow?.action.label ?? ''} confirmLabel="Gửi yêu cầu"
      onConfirm={() => confirmRow && void sendGrading(confirmRow.row)}>
      Bài “{confirmRow?.row.title}” sẽ được gửi cho Giáo viên chấm và dùng một lượt chấm, theo quy định lượt miễn phí hằng tuần
      (lượt miễn phí dùng chung Writing và Speaking, không cộng dồn; lượt bonus nếu có). Hệ thống kiểm tra lượt còn lại khi bạn gửi.
    </ConfirmDialog>
  </section>;
}
