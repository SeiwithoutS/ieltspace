import type { StudyResult } from './study-overview';

/** Ánh xạ một dòng lịch sử Writing/Speaking sang trạng thái hiển thị, nút chính và các mục menu ba chấm. */
export type WsOutcome = 'saved' | 'waiting' | 'assigned' | 'published' | 'cancelled' | 'expired';
export type WsActionKind = 'grade' | 'regrade' | 'view' | 'open' | 'download-audio' | 'download-docx';
export type WsAction = { kind: WsActionKind; label: string; disabledReason?: string };
export type WsRowView = { outcome: WsOutcome; status: string; retention: string; primary?: WsAction; menu: WsAction[] };

const actionLabels: Record<WsActionKind, string> = {
  grade: 'Gửi yêu cầu chấm',
  regrade: 'Gửi lại yêu cầu',
  view: 'Xem kết quả',
  open: 'Xem bài và kết quả',
  'download-audio': 'Tải ghi âm',
  'download-docx': 'Tải .docx',
};
export const EXPIRED_REASON = 'Nội dung đã hết hạn lưu.';
export const NO_RECORDING_REASON = 'Bài này chưa có bản ghi nào.';

const shortDate = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });

const action = (kind: WsActionKind, disabledReason?: string): WsAction => ({ kind, label: actionLabels[kind], disabledReason });

function retentionText(item: Pick<StudyResult, 'contentStatus' | 'contentExpiresAt'>): string {
  if (item.contentStatus === 'EXPIRED' || item.contentStatus === 'DELETED') return 'Nội dung đã hết hạn';
  if (item.contentStatus === 'HELD') return 'Tạm giữ';
  if (item.contentStatus === 'AVAILABLE' && item.contentExpiresAt) {
    const date = new Date(item.contentExpiresAt);
    if (!Number.isNaN(date.getTime())) return `Giữ đến ${shortDate.format(date)}`;
  }
  return '—';
}

function mediaMenu(skill: StudyResult['skill'], expired: boolean, recordingCount: number | undefined): WsAction[] {
  // Nghe lại bản ghi và xem bài viết nằm trong trang kết quả (ResultWS), nên menu chỉ mở trang đó và tải về.
  if (skill === 'SPEAKING') {
    const reason = expired ? EXPIRED_REASON : recordingCount === 0 ? NO_RECORDING_REASON : undefined;
    return [action('open'), action('download-audio', reason)];
  }
  return [action('open'), action('download-docx', expired ? EXPIRED_REASON : undefined)];
}

export function wsSectionsLabel(skill: 'Writing' | 'Speaking', sections?: number[] | null) {
  if (!sections?.length) return null;
  if (sections.length === (skill === 'Writing' ? 2 : 3)) return 'Cả kỹ năng';
  return `${skill === 'Writing' ? 'Task' : 'Part'} ${sections.join(', ')}`;
}

export function describeWsRow(item: Pick<StudyResult, 'skill' | 'band' | 'bandSource' | 'contentStatus' | 'contentExpiresAt' | 'grading' | 'published' | 'recordingCount'>): WsRowView {
  const content = item.contentStatus ?? null;
  const expired = content === 'EXPIRED' || content === 'DELETED';
  const grading = item.grading?.status ?? null;
  const known = item.contentStatus !== undefined || item.grading !== undefined;
  const bandText = item.band === null ? '' : ` · ${item.band.toFixed(1)}`;
  const menu = mediaMenu(item.skill, expired, item.recordingCount);
  const retention = retentionText(item);
  const view = action('view');

  if (item.skill === 'WRITING' && item.bandSource === 'AI' && item.band !== null && !grading && !item.published) {
    return { outcome: 'published', status: 'Đã có kết quả', retention, primary: view, menu };
  }
  if (!known) {
    // API cũ chưa trả trạng thái: giữ cách suy ra theo band như trước.
    return item.band === null
      ? { outcome: 'saved', status: 'Chưa có điểm', retention, menu }
      : { outcome: 'published', status: `Đã có kết quả${bandText}`, retention, primary: view, menu };
  }
  if (grading === 'COMPLETED' && item.published) {
    return { outcome: 'published', status: `Đã có kết quả${bandText}`, retention, primary: view, menu };
  }
  // Điểm và nhận xét đã công bố vẫn xem được khi nội dung bài hết hạn.
  if (expired) {
    return item.published
      ? { outcome: 'published', status: `Đã có kết quả${bandText}`, retention, primary: view, menu }
      : { outcome: 'expired', status: 'Nội dung đã hết hạn', retention, menu };
  }
  if (grading === 'WAITING_ASSIGNMENT') return { outcome: 'waiting', status: 'Chờ phân công', retention, menu };
  if (grading === 'ASSIGNED' || grading === 'COMPLETED') return { outcome: 'assigned', status: 'Đang chấm', retention, menu };
  if (grading === 'CANCELLED') return { outcome: 'cancelled', status: 'Đã hủy', retention, primary: action('regrade'), menu };
  if (content === 'HELD') return { outcome: 'waiting', status: 'Tạm giữ', retention, menu };
  return { outcome: 'saved', status: 'Đã lưu · chưa gửi chấm', retention, primary: action('grade'), menu };
}
