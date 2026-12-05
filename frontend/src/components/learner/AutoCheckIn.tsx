import { useEffect, useRef } from 'react';
import { useLearningProgress } from '../../lib/learner/study-overview';

/** Tự điểm danh cho người học: lần đầu truy cập trong ngày (giờ Việt Nam) hoặc khi quay lại sau khi sang ngày mới. */
export default function AutoCheckIn({ userId }: { userId: string }) {
  const progress = useLearningProgress(userId);
  const tried = useRef('');
  const { data, checkIn } = progress;

  useEffect(() => {
    if (!data || data.checkedInToday || tried.current === data.nextDayAt) return;
    tried.current = data.nextDayAt;
    void checkIn().catch(() => { tried.current = ''; });
  }, [data, checkIn]);

  return null;
}
