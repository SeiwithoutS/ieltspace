import type { LearnerSkill } from './study-overview';

// Hàm thuần cho trang Hồ sơ và tiến độ. Không dùng DOM hay React.

const decimal1 = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const allSkills: LearnerSkill[] = ['LISTENING', 'READING', 'WRITING', 'SPEAKING'];

export const formatBand = (value: number): string => decimal1.format(value);

// Làm tròn về bội số 0,5 gần nhất (quy tắc band IELTS).
export function roundHalf(x: number): number {
  return Math.round(x * 2) / 2;
}

// Overall = trung bình 4 kỹ năng rồi làm tròn 0,5; thiếu bất kỳ kỹ năng nào thì null.
export function overallBand(averages: Partial<Record<LearnerSkill, number>>): number | null {
  const values: number[] = [];
  for (const skill of allSkills) {
    const v = averages[skill];
    if (typeof v !== 'number' || !Number.isFinite(v)) return null;
    values.push(v);
  }
  return roundHalf(values.reduce((a, b) => a + b, 0) / values.length);
}

// Chênh lệch giữa hai bài Thi thật gần nhất; ẩn (null) khi thiếu hoặc bằng nhau.
export function bandDelta(latest: number, previous: number | null | undefined): { text: string; tone: 'up' | 'down' } | null {
  if (previous === null || previous === undefined || previous === latest) return null;
  const diff = latest - previous;
  const text = `${diff > 0 ? '+' : '−'}${decimal1.format(Math.abs(diff))}`;
  return { text, tone: diff > 0 ? 'up' : 'down' };
}

export function bandStatus(value: number, goal: number | null | undefined): { met: boolean; missing: number; percent: number; text: string } {
  if (goal === null || goal === undefined || goal <= 0) return { met: false, missing: 0, percent: 0, text: 'Chưa đặt mục tiêu' };
  // So sánh trên giá trị đã làm tròn 1 chữ số, đúng với số hiển thị.
  const shown = Math.round(value * 10) / 10;
  const target = Math.round(goal * 10) / 10;
  if (shown >= target) return { met: true, missing: 0, percent: 100, text: 'Đã đạt mục tiêu' };
  const missing = Math.round((target - shown) * 10) / 10;
  const percent = Math.min(99, Math.round((shown / target) * 100));
  return { met: false, missing, percent, text: `Còn thiếu ${decimal1.format(missing)} band` };
}

type ActivityDay = { practice: number; flashcards: number };

// Thang trục tung: max gồm cả mục tiêu; 4 khoảng đều nhau, step nguyên >= 1.
export function activityScale(days: ActivityDay[], goalSessions?: number | null): { step: number; top: number; ticks: number[] } {
  let max = typeof goalSessions === 'number' && goalSessions > 0 ? goalSessions : 0;
  for (const d of days) max = Math.max(max, d.practice + d.flashcards);
  const step = Math.max(1, Math.ceil(max / 4));
  return { step, top: step * 4, ticks: [step * 4, step * 3, step * 2, step, 0] };
}

export function goalHitDays(days: ActivityDay[], goalSessions: number | null | undefined): number {
  if (typeof goalSessions !== 'number' || goalSessions <= 0) return 0;
  return days.filter((d) => d.practice + d.flashcards >= goalSessions).length;
}

export const skillTheme: Record<LearnerSkill, { bg: string; fg: string }> = {
  LISTENING: { bg: '#E8E4FA', fg: '#5543B0' },
  READING: { bg: '#FCE3EE', fg: '#9B2C5A' },
  WRITING: { bg: '#FFE5D6', fg: '#A04A1C' },
  SPEAKING: { bg: '#DFF1F4', fg: '#1F6A78' },
};

export function skillChipLabel(skill: LearnerSkill, form: 'ACADEMIC' | 'GENERAL' | null | undefined): string {
  const name = skill.charAt(0) + skill.slice(1).toLowerCase();
  if ((skill === 'READING' || skill === 'WRITING') && form) return `${name} ${form === 'ACADEMIC' ? 'Academic' : 'GT'}`;
  return name;
}

export type CropInput = { naturalWidth: number; naturalHeight: number; box: number; zoom: number; offsetX: number; offsetY: number };
export type CropGeometry = { sx: number; sy: number; sSize: number; maxOffsetX: number; maxOffsetY: number; clampedX: number; clampedY: number };

/*
 * Ảnh hiển thị kiểu cover trong khung vuông `box`, rồi phóng thêm `zoom`:
 *   scale = box / min(w, h) * zoom           (px hiển thị trên 1 px gốc)
 *   hiển thị rộng = w * scale, cao = h * scale
 *   maxOffset = (kích thước hiển thị - box) / 2   -> offset kẹp trong [-max, +max]
 *   sSize = box / scale                      (cạnh vùng nguồn hình vuông)
 *   tâm nguồn = kích thước gốc / 2 - offset / scale
 *   sx = tâm nguồn X - sSize / 2, sy tương tự
 */
export function cropGeometry(input: CropInput): CropGeometry {
  const { naturalWidth: w, naturalHeight: h, box } = input;
  const zoom = Math.min(3, Math.max(1, input.zoom));
  const scale = (box / Math.min(w, h)) * zoom;
  const sSize = box / scale;
  const maxOffsetX = Math.max(0, (w * scale - box) / 2);
  const maxOffsetY = Math.max(0, (h * scale - box) / 2);
  const clampedX = Math.min(maxOffsetX, Math.max(-maxOffsetX, input.offsetX));
  const clampedY = Math.min(maxOffsetY, Math.max(-maxOffsetY, input.offsetY));
  const sx = w / 2 - clampedX / scale - sSize / 2;
  const sy = h / 2 - clampedY / scale - sSize / 2;
  return { sx, sy, sSize, maxOffsetX, maxOffsetY, clampedX, clampedY };
}
