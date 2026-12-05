import { useState } from 'react';
import PageLink from '../navigation/PageLink';
import { skillNames, type DashboardRange, type LearnerDashboard, type LearnerSkill } from '../../lib/learner/study-overview';
import { activityScale, goalHitDays, skillTheme } from '../../lib/learner/profile-metrics';
import '../learner/learner-study.css';
import './profile-panels.css';

// Hoạt động theo ngày: cột chồng (bài hoàn thành + Flashcard), vạch mục tiêu, tooltip khi rê chuột.
const numbers = new Intl.NumberFormat('vi-VN');
const skills = Object.keys(skillNames) as LearnerSkill[];
const ranges: readonly DashboardRange[] = [7, 30];
const displayDate = (date: string) => date.slice(8) + '/' + date.slice(5, 7);

type ActivityPanelProps = {
  data: LearnerDashboard;
  days: DashboardRange;
  onDaysChange: (days: DashboardRange) => void;
  goalSessions: number | null | undefined;
};

export default function ActivityPanel({ data, days, onDaysChange, goalSessions }: ActivityPanelProps) {
  const [picked, setPicked] = useState(-1);
  const list = data.days;
  const last = list.length - 1;
  const goal = typeof goalSessions === 'number' && goalSessions > 0 ? goalSessions : null;
  const hasData = list.length > 0 && (data.practice > 0 || data.flashcards > 0);
  const selected = last < 0 ? 0 : picked < 0 || picked > last ? last : picked;
  const day = list[selected];
  const scale = activityScale(list, goal);
  const pct = (value: number) => `${value / scale.top * 100}%`;
  const wide = list.length > 7;
  const pad = wide ? 1.5 : 5;
  const labelIndices = last < 0 ? [] : [...new Set([0, Math.round(last / 3), Math.round(last * 2 / 3), last])];
  const hit = goalHitDays(list, goal);
  const greatest = Math.max(1, ...skills.map(skill => data.skills[skill] ?? 0));
  const totalPractice = list.reduce((sum, d) => sum + d.practice, 0);
  const totalFlash = list.reduce((sum, d) => sum + d.flashcards, 0);

  return <section className="learner-study-panel pf-activity" aria-labelledby="pf-activity-title">
    <header>
      <div>
        <h2 id="pf-activity-title">Hoạt động theo ngày</h2>
        {last >= 0 && <p className="learner-study-muted"><time dateTime={list[0].date}>{displayDate(list[0].date)}</time> – <time dateTime={list[last].date}>{displayDate(list[last].date)}</time> · Giờ Việt Nam</p>}
      </div>
      <div className="learner-study-segments" role="group" aria-label="Khoảng thời gian">
        {ranges.map(range => <button key={range} type="button" aria-pressed={range === days}
          onClick={() => { setPicked(-1); onDaysChange(range); }}>{range} ngày</button>)}
      </div>
    </header>
    {hasData ? <>
      <div className="pf-legend">
        <span><i className="pf-swatch" data-s="practice" aria-hidden="true" />Bài hoàn thành <strong style={{ color: 'var(--attempt-text-2257b8, #2257b8)' }}>{numbers.format(totalPractice)}</strong></span>
        <span><i className="pf-swatch" data-s="flashcards" aria-hidden="true" />Phiên Flashcard <strong style={{ color: 'var(--attempt-text-2e6a48, #2e6a48)' }}>{numbers.format(totalFlash)}</strong></span>
        {goal !== null && <span><i className="pf-dash" aria-hidden="true" />Mục tiêu {numbers.format(goal)} phiên/ngày · đạt <strong style={{ color: '#c2570c' }}>{hit}/{list.length}</strong> ngày</span>}
      </div>
      <div className="pf-chart" aria-hidden="true">
        <div className="pf-yaxis">{scale.ticks.map(tick => <span key={tick}>{numbers.format(tick)}</span>)}</div>
        <div className="pf-plot">
          <div className="pf-bars">
            {list.map((entry, index) => {
              const edge = (index + 0.5) / list.length;
              const pos = edge < 0.15 ? 'start' : edge > 0.85 ? 'end' : 'mid';
              const total = entry.practice + entry.flashcards;
              return <div key={entry.date} className="pf-bar">
                <div className="pf-tip" role="tooltip" data-pos={pos}>
                  <div style={{ fontWeight: 700 }}>{displayDate(entry.date)}</div>
                  <div>Bài hoàn thành: <b>{numbers.format(entry.practice)}</b></div>
                  <div>Phiên Flashcard: <b>{numbers.format(entry.flashcards)}</b></div>
                  <div>Tổng: <b>{numbers.format(total)}</b>{goal !== null && <> / mục tiêu {numbers.format(goal)}</>}</div>
                </div>
                <div className="pf-bar-stack" style={{ padding: `0 ${pad}px` }}>
                  {entry.flashcards > 0 && <div className="pf-bar-flash" style={{ height: pct(entry.flashcards) }} />}
                  {entry.practice > 0 && <div className="pf-bar-prac" style={{ height: pct(entry.practice) }} />}
                </div>
              </div>;
            })}
          </div>
          {goal !== null && <div className="pf-goal" style={{ bottom: pct(goal) }} />}
          {labelIndices.map(index => <span key={index} className="pf-xlabel" style={{ left: `${(index + 0.5) / list.length * 100}%` }}>{displayDate(list[index].date)}</span>)}
        </div>
      </div>
      <div className="pf-selected-day">
        <label>Ngày <select aria-label="Ngày xem số liệu" className="learner-study-control" value={selected}
          onChange={event => setPicked(Number(event.currentTarget.value))}>
          {list.map(({ date }, index) => <option key={date} value={index}>{displayDate(date)}</option>)}
        </select></label>
        <div aria-live="polite" style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 16px' }}>
          <span>Bài hoàn thành <strong>{numbers.format(day.practice)}</strong></span>
          <span>Phiên Flashcard <strong>{numbers.format(day.flashcards)}</strong></span>
        </div>
      </div>
      <details className="pf-details">
        <summary>Xem số liệu theo ngày</summary>
        <table>
          <thead><tr><th scope="col">Ngày</th><th scope="col">Bài hoàn thành</th><th scope="col">Phiên Flashcard</th></tr></thead>
          <tbody>{list.map(entry => <tr key={entry.date}><th scope="row"><time dateTime={entry.date}>{displayDate(entry.date)}</time></th>
            <td>{numbers.format(entry.practice)}</td><td>{numbers.format(entry.flashcards)}</td></tr>)}</tbody>
        </table>
      </details>
    </> : <p className="learner-study-empty" style={{ marginTop: 16 }}>Chưa có hoạt động trong khoảng thời gian này.</p>}
    <div className="pf-skills">
      <h3>Luyện tập theo kỹ năng</h3>
      <p className="learner-study-muted">Số lượt hoàn thành trong từng kỹ năng.</p>
      <div className="pf-skill-grid">
        {skills.map(skill => {
          const count = data.skills[skill] ?? 0;
          return <div key={skill}>
            <div className="pf-skill-row"><span style={{ fontWeight: 600 }}>{skillNames[skill]}</span><strong style={{ color: skillTheme[skill].fg }}>{numbers.format(count)}</strong></div>
            <div className="pf-skill-track" aria-hidden="true"><span style={{ width: `${count / greatest * 100}%`, background: skillTheme[skill].fg }} /></div>
          </div>;
        })}
      </div>
      <PageLink className="learner-study-link" page="PracticeHub">Chọn bài luyện <span aria-hidden="true">→</span></PageLink>
    </div>
  </section>;
}
