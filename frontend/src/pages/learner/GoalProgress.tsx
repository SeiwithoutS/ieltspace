import { useState } from 'react';
import type { GoalValues } from '../../lib/auth/study-goals';
import { skillNames, type DashboardRange, type LatestBands, type LearnerSkill, type LearningProgress } from '../../lib/learner/study-overview';
import PageLink from '../../components/navigation/PageLink';

const bands = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const numbers = new Intl.NumberFormat('vi-VN');
const skills = Object.keys(skillNames) as LearnerSkill[];
const goalLabels = {
  LISTENING: { field: 'listening', short: 'Nghe' }, READING: { field: 'reading', short: 'Đọc' },
  WRITING: { field: 'writing', short: 'Viết' }, SPEAKING: { field: 'speaking', short: 'Nói' },
} as const;
const axis = [9, 6, 3, 0];

function formatDate(day: string) {
  const [year, month, date] = day.split('-');
  return date + '/' + month + '/' + year;
}

function buildBands(latest: LatestBands, goal: GoalValues | null | undefined) {
  const rows = skills.map(skill => ({
    name: skillNames[skill],
    short: goalLabels[skill].short,
    actual: latest[skill]?.band ?? null,
    date: latest[skill]?.date,
    goal: goal?.[goalLabels[skill].field] ?? null,
  }));
  const values = rows.flatMap(row => row.actual === null ? [] : [row.actual]);
  const overall = values.length === skills.length
    ? Math.round(values.reduce((sum, value) => sum + value, 0) / skills.length * 2) / 2
    : null;
  return [{ name: 'Overall', short: 'Overall', actual: overall, date: undefined, goal: goal?.overall ?? null }, ...rows];
}

type BandRow = ReturnType<typeof buildBands>[number];

function BandChart({ rows }: { rows: BandRow[] }) {
  return <div className="goal-chart" aria-hidden="true">
    <div className="goal-chart-body">
      <div className="goal-chart-scale">{axis.map(tick => <span key={tick}>{tick}</span>)}</div>
      <div className="goal-chart-columns">
        <div className="goal-chart-grid" />
        {rows.map(row => <div className="goal-chart-group" key={row.name}>
          <div className="goal-chart-pair">
            {[row.actual, row.goal].map((value, index) =>
              <div className="goal-chart-slot" key={index}>
                {value !== null && <div className="goal-chart-bar" data-goal={index === 1 || undefined}
                  data-zero={value === 0 || undefined} style={{ height: value / 9 * 100 + '%' }}>
                  <span>{bands.format(value)}</span>
                </div>}
              </div>
            )}
          </div>
          <span className="goal-chart-name"><span>{row.name}</span><b>{row.short}</b></span>
        </div>)}
      </div>
    </div>
  </div>;
}

function BandTable({ rows }: { rows: BandRow[] }) {
  return <table className="goal-band-table">
    <caption className="sr-only">Band gần nhất và mục tiêu theo kỹ năng</caption>
    <thead><tr>
      <th scope="col">Kỹ năng</th><th scope="col">Band gần nhất</th>
      <th scope="col">Mục tiêu</th><th scope="col">Chênh lệch</th>
    </tr></thead>
    <tbody>{rows.map(row => {
      const gap = row.actual !== null && row.goal !== null ? row.actual - row.goal : null;
      return <tr key={row.name}>
        <th scope="row">{row.name}</th>
        <td>{row.actual === null ? '—' : bands.format(row.actual)}
          {row.date && <time dateTime={row.date}>{formatDate(row.date)}</time>}
        </td>
        <td>{row.goal === null ? '—' : bands.format(row.goal)}</td>
        <td data-status={gap !== null && gap >= 0 ? 'met' : undefined}>
          {gap === null ? '—' : gap === 0 ? 'Đã đạt' : (gap > 0 ? '+' : '−') + bands.format(Math.abs(gap))}
        </td>
      </tr>;
    })}</tbody>
  </table>;
}

function DailyGoal({ today, total, target }: { today: string; total: number; target: number | undefined }) {
  const remaining = target === undefined ? null : target - total;
  const status = remaining === null ? 'Chưa đặt mục tiêu lượt thi mỗi ngày'
    : remaining > 0 ? 'Còn ' + numbers.format(remaining) + ' lượt thi để đạt mục tiêu'
    : remaining < 0 ? 'Vượt mục tiêu ' + numbers.format(-remaining) + ' lượt' : 'Đã đạt mục tiêu hôm nay';
  return <div className="goal-daily">
    <h3>Bài thi đầy đủ hôm nay</h3>
    <p className="goal-daily-count">
      <strong>{numbers.format(total)}</strong>
      {target !== undefined && <span>/ {numbers.format(target)}</span>}
      <span>lượt</span>
    </p>
    {target !== undefined && <div className="goal-daily-track" role="progressbar"
      aria-label="Mục tiêu lượt thi hôm nay" aria-valuemin={0} aria-valuemax={target}
      aria-valuenow={Math.min(total, target)} aria-valuetext={numbers.format(total) + ' trên ' + numbers.format(target) + ' lượt'}>
      <span style={{ width: Math.min(total / target * 100, 100) + '%' }} />
    </div>}
    <p className="goal-daily-status" data-status={remaining !== null && remaining <= 0 ? 'met' : undefined}>{status}</p>
    <p className="goal-note"><time dateTime={today}>{formatDate(today)}</time> · Giờ Việt Nam</p>
  </div>;
}

export default function GoalProgress({ days, latest, progress }: {
  days: DashboardRange;
  latest: LatestBands;
  progress: { data: LearningProgress | null; error: string; retry: () => void };
}) {
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const { data, error, retry } = progress;
  const rows = buildBands(latest, data?.goal);
  const hasBands = rows.some(row => row.actual !== null);
  const hasTargets = rows.some(row => row.goal !== null);
  return <section className="learner-study-panel dashboard-goals" aria-labelledby="dashboard-goals-title">
    <header className="goal-panel-header">
      <div>
        <h2 id="dashboard-goals-title">Tiến độ so với mục tiêu học tập</h2>
        <p className="learner-study-muted">Band Thi thật gần nhất trong {days} ngày so với mục tiêu hiện tại.</p>
      </div>
      <PageLink page="Profile" query="goals=1" className="learner-study-button">
        {data && !data.goal ? 'Đặt mục tiêu' : 'Chỉnh mục tiêu'} <span aria-hidden="true">→</span>
      </PageLink>
    </header>
    <div className="goal-panel-body">
      <div className="goal-bands">
        {error ? <div className="learner-study-state" role="alert">
          <p>{error}</p>
          <button type="button" className="learner-study-button" onClick={retry}>Thử lại</button>
        </div> : !data ? <p className="learner-study-muted" role="status">Đang tải mục tiêu học tập…</p>
          : hasBands || hasTargets ? <>
            <div className="goal-band-toolbar">
              {view === 'chart' && <div className="goal-chart-legend" aria-hidden="true">
                <span><i />Band gần nhất</span>
                <span><i data-goal />Mục tiêu</span>
              </div>}
              <div className="learner-study-segments" role="group" aria-label="Cách xem band">
                <button type="button" aria-pressed={view === 'chart'} onClick={() => setView('chart')}>Biểu đồ</button>
                <button type="button" aria-pressed={view === 'table'} onClick={() => setView('table')}>Bảng</button>
              </div>
            </div>
            {view === 'chart' && <BandChart rows={rows} />}
            <div className={view === 'chart' ? 'sr-only' : undefined}><BandTable rows={rows} /></div>
            {!hasBands && <p className="goal-note">Chưa có band trong {days} ngày vừa qua.</p>}
            <p className="goal-note">Overall ước tính khi có đủ band của 4 kỹ năng.</p>
          </> : <p className="learner-study-empty">
            {data.goal ? 'Chưa có band hoặc mục tiêu band để so sánh.' : 'Đặt mục tiêu band để bắt đầu theo dõi tiến độ ở đây.'}
          </p>}
      </div>
      {data && <DailyGoal today={data.today} total={data.todayGoalSessions} target={data.goal?.dailySessions} />}
    </div>
  </section>;
}
