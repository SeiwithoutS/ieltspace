import { useState } from 'react';
import type { useLearningProgress } from '../../lib/learner/study-overview';

type CheckInCardProps = { progress: ReturnType<typeof useLearningProgress> };

const weekday = new Intl.DateTimeFormat('vi-VN', { weekday: 'short', timeZone: 'UTC' });
const shortDay = new Intl.DateTimeFormat('vi-VN', { day: 'numeric', month: 'numeric', timeZone: 'UTC' });
const muted = 'text-[var(--attempt-text-706473,#706473)]';
const blue = 'text-[var(--attempt-text-2963cc,#2963CC)]';

function Flame({ size }: { size: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 21a6 6 0 0 0 6-6c0-3.5-2.2-5.1-3.4-8.4-.8 1.7-1.7 2.7-2.8 3.4C11.5 7.3 10.4 5.1 9 3c0 5-3 7.4-3 12a6 6 0 0 0 6 6Z" />
  </svg>;
}

// Thẻ điểm danh gọn cho cột trái trang Hồ sơ. Độc lập với StudyProgress để không đổi Trang chủ.
export default function CheckInCard({ progress }: CheckInCardProps) {
  const { data, error, retry, checkIn } = progress;
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');

  async function submit() {
    if (busy || data?.checkedInToday) return;
    setBusy(true);
    setFailure('');
    try { await checkIn(); }
    catch (cause) { setFailure(cause instanceof Error ? cause.message : 'Chưa điểm danh được. Vui lòng thử lại.'); }
    finally { setBusy(false); }
  }

  return <section aria-labelledby="checkin-title" className="box-border flex min-w-0 flex-col gap-3 rounded-2xl border-[1.5px] border-solid border-[var(--attempt-line-d6d4d0,#D6D4D0)] bg-[var(--attempt-bg-ffffff,#FFFFFF)] p-4">
    {error && <>
      <h2 id="checkin-title" className={`m-0 flex items-center gap-1.5 text-[15px] font-bold ${blue}`}><Flame size={18} />Chuỗi điểm danh</h2>
      <p role="alert" className="m-0 text-sm">{error} <button type="button" onClick={retry} className="cursor-pointer border-0 bg-transparent p-0 font-semibold text-[#2963cc] underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2963cc]">Thử lại</button></p>
    </>}
    {!data && !error && <>
      <h2 id="checkin-title" className={`m-0 flex items-center gap-1.5 text-[15px] font-bold ${blue}`}><Flame size={18} />Chuỗi điểm danh</h2>
      <p role="status" className={`m-0 text-sm ${muted}`}>Đang tải điểm danh…</p>
    </>}
    {data && <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="checkin-title" className={`m-0 flex items-center gap-1.5 text-[15px] font-bold ${blue}`}><Flame size={18} />{data.currentStreak ? `Chuỗi ${data.currentStreak} ngày` : 'Chuỗi'}</h2>
          <div className={`mt-0.5 text-[13px] ${muted}`}>Kỷ lục: {data.longestStreak} ngày</div>
        </div>
        {data.checkedInToday
          ? <span role="status" className="inline-flex min-h-[34px] items-center rounded-full bg-[var(--attempt-bg-dcede2,#DCEDE2)] px-3.5 text-[13px] font-semibold text-[var(--attempt-text-2e6a48,#2E6A48)]">Đã điểm danh hôm nay</span>
          : <button type="button" disabled={busy} onClick={() => void submit()}
            className="min-h-[34px] cursor-pointer rounded-full border-[1.5px] border-solid border-[#2963cc] bg-transparent px-3.5 text-[13px] font-semibold text-[var(--attempt-text-2963cc,#2963CC)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2963cc] disabled:cursor-not-allowed disabled:opacity-60">
            {busy ? 'Đang điểm danh…' : 'Điểm danh'}
          </button>}
      </div>
      {failure && <p role="alert" className="m-0 text-sm text-[var(--attempt-text-c0412a,#C0412A)]">{failure}</p>}
      <ul aria-label="Điểm danh tuần này" className={`m-0 grid list-none grid-cols-7 gap-1 p-0 text-center text-xs ${muted}`}>
        {data.checkInDays.map(day => {
          const date = new Date(`${day.date}T00:00:00Z`);
          const today = day.date === data.today;
          const label = `${shortDay.format(date)}: ${day.checkedIn ? 'Đã điểm danh' : day.date > data.today ? 'Chưa đến ngày' : 'Chưa điểm danh'}`;
          return <li key={day.date} aria-label={label} title={label} aria-current={today ? 'date' : undefined} className="grid justify-items-center gap-1">
            <span className={`box-border grid h-[26px] w-[26px] place-items-center rounded-full border ${day.checkedIn
              ? 'border-solid border-[#2963cc] bg-[#2963cc] text-white'
              : 'border-dashed border-[var(--attempt-line-d6d4d0,#D6D4D0)]'}`}>
              {day.checkedIn && <Flame size={14} />}
            </span>
            <time dateTime={day.date} className={today ? 'font-bold text-[var(--attempt-text-352637,#352637)]' : ''}>{weekday.format(date)}</time>
          </li>;
        })}
      </ul>
    </>}
  </section>;
}
