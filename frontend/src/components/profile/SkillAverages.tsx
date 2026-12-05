import type { CSSProperties } from 'react';
import { bandDelta, bandStatus, formatBand, overallBand, skillTheme } from '../../lib/learner/profile-metrics';
import { skillNames, type BandAverage, type LearnerSkill } from '../../lib/learner/study-overview';

const skills: LearnerSkill[] = ['LISTENING', 'READING', 'WRITING', 'SPEAKING'];
const green = 'var(--study-green, #2E6A48)';
const red = 'var(--attempt-text-c0412a, #C0412A)';
const muted = 'var(--study-muted, #706473)';
const ink = 'var(--study-text, #352637)';

type Tile = {
  key: string;
  name: string;
  chipBg: string;
  chipFg: string;
  bar: string;
  value: number | null;
  delta: { text: string; tone: 'up' | 'down' } | null;
  previous: number | null;
};

type Props = {
  bandAverages: Partial<Record<LearnerSkill, BandAverage>> | undefined;
  goalOverall: number | null | undefined;
  loading?: boolean;
  failed?: boolean;
};

export default function SkillAverages({ bandAverages, goalOverall, loading = false, failed = false }: Props) {
  const averages: Partial<Record<LearnerSkill, number>> = {};
  for (const skill of skills) {
    const item = bandAverages?.[skill];
    if (item && Number.isFinite(item.average)) averages[skill] = item.average;
  }
  const overall = overallBand(averages);

  const tiles: Tile[] = [
    { key: 'OVERALL', name: 'Trung bình tổng', chipBg: ink, chipFg: 'var(--study-surface, #FFFFFF)', bar: ink, value: overall, delta: null, previous: null },
    ...skills.map((skill): Tile => {
      const item = bandAverages?.[skill];
      const theme = skillTheme[skill];
      return {
        key: skill, name: skillNames[skill], chipBg: theme.bg, chipFg: theme.fg, bar: theme.fg,
        value: item ? item.average : null,
        delta: item ? bandDelta(item.latest, item.previous) : null,
        previous: item?.previous ?? null,
      };
    }),
  ];

  const goalText = typeof goalOverall === 'number' && goalOverall > 0 ? ` So với band mục tiêu ${formatBand(goalOverall)}.` : '';
  const chipStyle = (tile: Tile): CSSProperties => ({
    alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', minHeight: 26, boxSizing: 'border-box', padding: '0 10px',
    borderRadius: 999, fontSize: 13, fontWeight: 600, background: tile.chipBg, color: tile.chipFg,
  });

  return <>
    <h3 style={{ margin: '24px 0 4px', fontSize: 15, fontWeight: 700 }}>Điểm trung bình theo kỹ năng</h3>
    <p className="learner-study-muted" style={{ margin: '0 0 12px', fontSize: 13 }}>
      Trung bình tổng là trung bình 4 kỹ năng, làm tròn đến 0,5 như IELTS, nên kỹ năng cao bù được kỹ năng thấp.{goalText}
    </p>
    <div aria-busy={loading} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
      {tiles.map(tile => {
        const hasValue = !loading && tile.value !== null;
        const status = hasValue ? bandStatus(tile.value as number, goalOverall) : null;
        const percent = status ? status.percent : 0;
        const statusText = loading ? 'Đang tải…' : status ? status.text : failed ? '—' : 'Chưa có bài thi thật';
        const met = status?.met === true;
        return <div key={tile.key} style={{ boxSizing: 'border-box', minWidth: 0, display: 'flex', flexDirection: 'column', padding: '14px 16px', border: '1.5px solid var(--study-line, #D6D4D0)', borderRadius: 16, background: 'var(--study-surface, #FFFFFF)' }}>
          <span style={chipStyle(tile)}>{tile.name}</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 8px', marginTop: 10 }}>
            <span style={{ fontSize: 32, lineHeight: 1.1, fontWeight: 700, fontFamily: "var(--font-serif, 'IBM Plex Serif', Georgia, serif)" }}>
              {hasValue ? formatBand(tile.value as number) : '—'}
            </span>
            {tile.delta && <span style={{ fontSize: 16, fontWeight: 700, color: tile.delta.tone === 'up' ? green : red }}>{tile.delta.text}</span>}
          </div>
          {tile.delta && tile.previous !== null && <div style={{ marginTop: 2, fontSize: 12, color: muted }}>so với lần thi trước ({formatBand(tile.previous)})</div>}
          <div aria-hidden="true" style={{ flex: 'none', height: 10 }} />
          <div role="progressbar" aria-label={`Tiến độ ${tile.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}
            aria-valuetext={statusText}
            style={{ flex: 'none', height: 8, marginTop: 'auto', overflow: 'hidden', borderRadius: 999, background: 'var(--study-hover, #F3F0EA)' }}>
            <span style={{ display: 'block', height: '100%', borderRadius: 999, width: `${percent}%`, background: tile.bar }} />
          </div>
          <div style={{ marginTop: 8, fontSize: 13, color: met ? green : muted, fontWeight: met ? 700 : 400 }}>{statusText}</div>
        </div>;
      })}
    </div>
  </>;
}
