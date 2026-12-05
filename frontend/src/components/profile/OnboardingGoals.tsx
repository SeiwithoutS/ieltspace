import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { saveStudyGoal } from '../../lib/auth/study-goals';
import { notifyLearningProgressChanged, useLearningProgress } from '../../lib/learner/study-overview';
import { formatBand } from '../../lib/learner/profile-metrics';

const ink = 'var(--attempt-text-352637, #352637)';
const muted = 'var(--attempt-text-706473, #706473)';
const line = 'var(--attempt-line-d6d4d0, #D6D4D0)';
const surface = 'var(--attempt-bg-ffffff, #FFFFFF)';
const danger = 'var(--attempt-text-c0412a, #C0412A)';
const accent = '#2963CC';
const focusable = 'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

const stepBtn: CSSProperties = {
  boxSizing: 'border-box', width: 44, height: 44, border: `1.5px solid ${line}`, borderRadius: 999, background: surface,
  color: ink, fontFamily: 'inherit', fontSize: 22, fontWeight: 600, lineHeight: 1, cursor: 'pointer',
};
const bigNumber: CSSProperties = { minWidth: 72, textAlign: 'center', fontSize: 40, lineHeight: 1.1, fontWeight: 700, fontFamily: "var(--font-serif, 'IBM Plex Serif', Georgia, serif)" };

const clampBand = (value: number) => Math.min(9, Math.max(0, Math.round(value * 2) / 2));
const clampSessions = (value: number) => Math.min(10, Math.max(1, Math.round(value)));
const storageKey = (userId: string) => `ielts-onboarding-goals:${userId}`;

function readSkipped(userId: string) {
  try { return window.localStorage.getItem(storageKey(userId)) === 'done'; } catch { return false; }
}
function markDone(userId: string) {
  try { window.localStorage.setItem(storageKey(userId), 'done'); } catch { /* storage unavailable */ }
}

function Stepper(props: { label: string; hint: string; value: string; minusLabel: string; plusLabel: string; canMinus: boolean; canPlus: boolean; onMinus: () => void; onPlus: () => void }) {
  return <div style={{ border: `1.5px solid ${line}`, borderRadius: 16, padding: '14px 16px', background: surface }}>
    <div style={{ fontWeight: 700 }}>{props.label}</div>
    <div style={{ color: muted, fontSize: 13, marginTop: 2 }}>{props.hint}</div>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, marginTop: 10 }}>
      <button type="button" style={{ ...stepBtn, opacity: props.canMinus ? 1 : 0.5 }} aria-label={props.minusLabel} disabled={!props.canMinus} onClick={props.onMinus}>−</button>
      <div style={bigNumber} aria-live="polite">{props.value}</div>
      <button type="button" style={{ ...stepBtn, opacity: props.canPlus ? 1 : 0.5 }} aria-label={props.plusLabel} disabled={!props.canPlus} onClick={props.onPlus}>+</button>
    </div>
  </div>;
}

/** Hỏi band mục tiêu và số phiên học mỗi ngày một lần cho tài khoản chưa có mục tiêu. */
export default function OnboardingGoals({ userId }: { userId: string }) {
  const progress = useLearningProgress(userId);
  const [dismissed, setDismissed] = useState(() => !userId || readSkipped(userId));
  const [band, setBand] = useState(6.5);
  const [sessions, setSessions] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const dialogRef = useRef<HTMLDivElement>(null);

  const open = !dismissed && progress.data !== null && progress.data.goal === null;

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    const opener = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    return () => { document.body.style.overflow = previous; opener?.focus?.(); };
  }, [open]);

  if (!open) return null;

  function finish() {
    markDone(userId);
    setDismissed(true);
  }

  async function save() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await saveStudyGoal({ overall: band, dailySessions: sessions, listening: null, reading: null, writing: null, speaking: null });
      finish();
      notifyLearningProgressChanged();
    } catch (cause) {
      setError(cause instanceof Error && cause.message ? cause.message : 'Chưa lưu được mục tiêu. Hãy thử lại.');
    } finally { setBusy(false); }
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') { event.stopPropagation(); if (!busy) finish(); return; }
    if (event.key !== 'Tab') return;
    const items = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(focusable) ?? []);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const current = document.activeElement;
    if (event.shiftKey && (current === first || current === dialogRef.current)) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && current === last) { event.preventDefault(); first.focus(); }
  }

  return <div style={{ position: 'fixed', inset: 0, zIndex: 60, display: 'grid', placeItems: 'center', padding: 16, background: 'rgba(53, 38, 55, .45)' }}>
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="onboarding-title" aria-describedby="onboarding-desc" tabIndex={-1} onKeyDown={onKeyDown}
      style={{ boxSizing: 'border-box', width: 460, maxWidth: '100%', maxHeight: '100%', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16, padding: 24, borderRadius: 20, border: `1.5px solid ${line}`, background: 'var(--attempt-bg-fcfbf7, #FCFBF7)', color: ink, outline: 'none' }}>
      <div>
        <h2 id="onboarding-title" style={{ margin: 0, fontSize: 24, lineHeight: 1.3, fontFamily: "var(--font-serif, 'IBM Plex Serif', Georgia, serif)" }}>Chào mừng bạn đến với IELTSpace</h2>
        <p id="onboarding-desc" style={{ margin: '6px 0 0', color: muted }}>Đặt mục tiêu để theo dõi tiến độ. Bạn có thể đổi lại bất cứ lúc nào ở trang Hồ sơ và tiến độ.</p>
      </div>
      <Stepper label="Band mục tiêu" hint="Điểm tổng bạn muốn đạt" value={formatBand(band)} minusLabel="Giảm band mục tiêu 0,5" plusLabel="Tăng band mục tiêu 0,5"
        canMinus={band > 0} canPlus={band < 9} onMinus={() => setBand(value => clampBand(value - 0.5))} onPlus={() => setBand(value => clampBand(value + 0.5))} />
      <Stepper label="Số phiên học mỗi ngày" hint="Một phiên là một bài hoàn thành hoặc một lượt flashcard" value={String(sessions)} minusLabel="Giảm số phiên mỗi ngày" plusLabel="Tăng số phiên mỗi ngày"
        canMinus={sessions > 1} canPlus={sessions < 10} onMinus={() => setSessions(value => clampSessions(value - 1))} onPlus={() => setSessions(value => clampSessions(value + 1))} />
      {error && <p role="alert" style={{ margin: 0, color: danger, fontSize: 14 }}>{error}</p>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-end' }}>
        <button type="button" disabled={busy} onClick={finish}
          style={{ minHeight: 40, padding: '0 18px', borderRadius: 999, border: `1.5px solid ${line}`, background: 'transparent', color: ink, fontFamily: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>Để sau</button>
        <button type="button" disabled={busy} onClick={() => void save()}
          style={{ minHeight: 40, padding: '0 20px', borderRadius: 999, border: `1.5px solid ${accent}`, background: accent, color: '#fff', fontFamily: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer', opacity: busy ? 0.7 : 1 }}>{busy ? 'Đang lưu…' : 'Lưu mục tiêu'}</button>
      </div>
    </div>
  </div>;
}
