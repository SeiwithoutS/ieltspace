import { useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { saveStudyGoal, type GoalValues } from '../../lib/auth/study-goals';
import { formatBand } from '../../lib/learner/profile-metrics';
import type { useLearningProgress } from '../../lib/learner/study-overview';
import '../learner/learner-study.css';

type Progress = ReturnType<typeof useLearningProgress>;
type Field = 'overall' | 'dailySessions';

const ink = 'var(--study-text, #352637)';
const line = 'var(--study-line, #D6D4D0)';
const surface = 'var(--study-surface, #FFFFFF)';
const danger = 'var(--attempt-text-c0412a, #C0412A)';
const serif = "var(--font-serif, 'IBM Plex Serif', Georgia, serif)";

const pill: CSSProperties = {
  boxSizing: 'border-box', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
  minHeight: 34, padding: '0 14px', borderRadius: 999, fontFamily: 'inherit', fontSize: 13, fontWeight: 600,
  whiteSpace: 'nowrap', cursor: 'pointer',
};
const stepBtn: CSSProperties = {
  boxSizing: 'border-box', width: 40, height: 40, border: `1.5px solid ${line}`, borderRadius: 999, background: surface,
  color: ink, fontFamily: 'inherit', fontSize: 20, fontWeight: 600, lineHeight: 1, cursor: 'pointer',
};
const bigNumber: CSSProperties = { fontSize: 40, lineHeight: 1.1, fontWeight: 700, fontFamily: serif };

const clampBand = (value: number) => Math.min(9, Math.max(0, Math.round(value * 2) / 2));
const clampSessions = (value: number) => Math.min(10, Math.max(1, Math.round(value)));

type CardProps = {
  title: string;
  editLabel: string;
  display: string;
  hasValue: boolean;
  editing: boolean;
  busy: boolean;
  draftText: string;
  minusLabel: string;
  plusLabel: string;
  canMinus: boolean;
  canPlus: boolean;
  onEdit: () => void;
  onMinus: () => void;
  onPlus: () => void;
  onSave: () => void;
  onCancel: () => void;
  editRef: RefObject<HTMLButtonElement>;
};

function GoalCard(props: CardProps) {
  const { title, editing, busy } = props;
  return <div style={{ flex: '1 1 260px', minWidth: 0, boxSizing: 'border-box', padding: '16px 18px', border: `1.5px solid ${line}`, borderRadius: 16, background: 'var(--study-paper, #FCFBF7)' }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
      <span style={{ fontSize: 14, fontWeight: 600 }}>{title}</span>
      {!editing && <button type="button" ref={props.editRef} onClick={props.onEdit} disabled={busy} aria-label={props.editLabel}
        style={{ ...pill, minHeight: 32, padding: '0 12px', border: `1.5px solid ${line}`, background: surface, color: ink }}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>
        {props.hasValue ? 'Chỉnh sửa' : 'Đặt mục tiêu'}
      </button>}
    </div>
    {!editing && <div style={{ ...bigNumber, marginTop: 6, color: props.hasValue ? ink : 'var(--study-muted, #706473)' }}>{props.display}</div>}
    {editing && <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
        <button type="button" onClick={props.onMinus} disabled={busy || !props.canMinus} aria-label={props.minusLabel} style={stepBtn}>−</button>
        <span aria-live="polite" style={{ minWidth: 64, textAlign: 'center', fontSize: 36, lineHeight: 1.1, fontWeight: 700, fontFamily: serif }}>{props.draftText}</span>
        <button type="button" onClick={props.onPlus} disabled={busy || !props.canPlus} aria-label={props.plusLabel} style={stepBtn}>+</button>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
        <button type="button" onClick={props.onSave} disabled={busy}
          style={{ ...pill, minHeight: 34, border: `1.5px solid ${ink}`, background: ink, color: surface }}>{busy ? 'Đang lưu…' : 'Lưu'}</button>
        <button type="button" onClick={props.onCancel} disabled={busy}
          style={{ ...pill, border: '1.5px solid #F1B3A3', background: surface, color: danger }}>Hủy</button>
      </div>
    </>}
  </div>;
}

export default function GoalCards({ progress, children }: { progress: Progress; children?: ReactNode }) {
  // Giá trị vừa lưu giữ tại chỗ để giao diện không nhấp nháy khi hook tải lại dữ liệu.
  const [local, setLocal] = useState<GoalValues | null | undefined>(undefined);
  const [editing, setEditing] = useState<Field | null>(null);
  const [draft, setDraft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const bandEditRef = useRef<HTMLButtonElement>(null);
  const sessionsEditRef = useRef<HTMLButtonElement>(null);

  const goal = local !== undefined ? local : progress.data?.goal ?? null;
  const loading = local === undefined && !progress.data && !progress.error;
  const overall = goal?.overall ?? null;
  const sessions = goal?.dailySessions ?? null;

  function startEdit(field: Field) {
    setError('');
    setMessage('');
    setDraft(field === 'overall' ? overall ?? 6 : sessions ?? 1);
    setEditing(field);
  }

  // Sau khi đóng chế độ sửa, nút "Chỉnh sửa" của ô đó được dựng lại rồi mới nhận focus.
  function closeEditor(field: Field) {
    setEditing(null);
    const target = field === 'overall' ? bandEditRef : sessionsEditRef;
    window.setTimeout(() => target.current?.focus(), 0);
  }

  function cancel() {
    setError('');
    if (editing) closeEditor(editing);
  }

  async function save() {
    if (!editing || busy) return;
    setError('');
    setMessage('');
    setBusy(true);
    try {
      const values: GoalValues = {
        overall: editing === 'overall' ? draft : overall,
        dailySessions: editing === 'dailySessions' ? draft : sessions ?? 1,
        listening: null, reading: null, writing: null, speaking: null,
      };
      const data = await saveStudyGoal(values);
      setLocal(data.current ?? values);
      closeEditor(editing);
      setMessage('Đã lưu mục tiêu học tập.');
      progress.reload();
    } catch (cause) {
      setError(cause instanceof Error && cause.message ? cause.message : 'Chưa lưu được mục tiêu.');
    } finally { setBusy(false); }
  }

  const bandEditing = editing === 'overall';
  const sessEditing = editing === 'dailySessions';

  return <section className="learner-study-panel learner-goals" aria-labelledby="learner-goals-title" aria-busy={loading || busy}>
    <h2 id="learner-goals-title" tabIndex={-1}>Mục tiêu học tập</h2>
    <p className="learner-study-muted">Điểm trung bình theo kỹ năng được theo dõi tự động, bạn chỉ cần đặt band mục tiêu tổng và số phiên học mỗi ngày.</p>
    {loading && <p role="status" className="learner-study-muted">Đang tải mục tiêu…</p>}
    {progress.error && local === undefined && <div role="alert" className="learner-goal-error">{progress.error}{' '}
      <button type="button" className="learner-study-button" onClick={progress.retry}>Thử lại</button>
    </div>}
    {!loading && !(progress.error && local === undefined) && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 18 }}>
      <GoalCard title="Band mục tiêu tổng" editLabel="Chỉnh sửa band mục tiêu tổng" hasValue={overall !== null}
        display={overall !== null ? formatBand(overall) : 'Chưa đặt'} editing={bandEditing} busy={busy}
        draftText={formatBand(draft)} minusLabel="Giảm 0,5" plusLabel="Tăng 0,5" canMinus={draft > 0} canPlus={draft < 9}
        onEdit={() => startEdit('overall')} onMinus={() => setDraft(value => clampBand(value - 0.5))}
        onPlus={() => setDraft(value => clampBand(value + 0.5))} onSave={() => void save()} onCancel={cancel} editRef={bandEditRef} />
      <GoalCard title="Số phiên học mỗi ngày" editLabel="Chỉnh sửa số phiên học mỗi ngày" hasValue={sessions !== null}
        display={sessions !== null ? String(sessions) : 'Chưa đặt'} editing={sessEditing} busy={busy}
        draftText={String(draft)} minusLabel="Giảm 1 phiên" plusLabel="Tăng 1 phiên" canMinus={draft > 1} canPlus={draft < 10}
        onEdit={() => startEdit('dailySessions')} onMinus={() => setDraft(value => clampSessions(value - 1))}
        onPlus={() => setDraft(value => clampSessions(value + 1))} onSave={() => void save()} onCancel={cancel} editRef={sessionsEditRef} />
    </div>}
    {message && <p role="status" className="learner-goal-success">{message}</p>}
    {error && <div role="alert" className="learner-goal-error">{error}{' '}
      <button type="button" className="learner-study-button" onClick={() => void save()} disabled={busy}>Thử lại</button>
    </div>}
    {children}
  </section>;
}
