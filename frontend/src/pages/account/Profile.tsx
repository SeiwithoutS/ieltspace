import { useEffect, useState } from "react";
import { useAccount } from "../../lib/auth/account";
import { getStudyDashboard, useLearningProgress, type DashboardRange, type LearnerDashboard } from "../../lib/learner/study-overview";
import LearnerHeader from "../../components/navigation/LearnerHeader";
import Support from "../../components/reports/Support";
import AccountSidebar from "../../components/profile/AccountSidebar";
import GoalCards from "../../components/profile/GoalCards";
import SkillAverages from "../../components/profile/SkillAverages";
import HistoryPreview from "../../components/profile/HistoryPreview";
import ActivityPanel from "../../components/profile/ActivityPanel";
import "../../components/learner/learner-study.css";

export default function Profile({ reportId, focusSupport }: { reportId?: string; focusSupport?: boolean }) {
  const account = useAccount();
  return <div className="min-h-screen bg-[var(--attempt-bg-fcfbf7,#FCFBF7)] font-sans text-[15px] leading-relaxed text-[var(--attempt-text-352637,#352637)]">
    <LearnerHeader />
    <ProfileBody key={account.id} account={account} reportId={reportId} focusSupport={focusSupport} />
  </div>;
}

function ProfileBody({ account, reportId, focusSupport }: { account: ReturnType<typeof useAccount>; reportId?: string; focusSupport?: boolean }) {
  const progress = useLearningProgress(account.id);
  const [days, setDays] = useState<DashboardRange>(7);
  const [loaded, setLoaded] = useState<{ range: DashboardRange; data: LearnerDashboard } | null>(null);
  const [failedRange, setFailedRange] = useState<DashboardRange | null>(null);
  const [retry, setRetry] = useState(0);
  // Giữ dữ liệu của lần tải trước khi đổi 7/30 ngày để biểu đồ không bị gỡ khỏi trang.
  const dashboard = loaded?.data ?? null;
  const goal = progress.data?.goal;

  useEffect(() => {
    let active = true;
    void getStudyDashboard(days).then(result => {
      if (active) {
        setLoaded({ range: days, data: result });
        setFailedRange(null);
      }
    }).catch(() => { if (active) setFailedRange(days); });
    return () => { active = false; };
  }, [days, retry]);

  // Liên kết "Sửa mục tiêu" (?goals=1) đưa focus vào tiêu đề khối mục tiêu.
  useEffect(() => {
    if (new URLSearchParams(location.hash.split("?")[1]).get("goals") !== "1") return;
    document.getElementById("learner-goals-title")?.focus();
  }, []);

  const failed = failedRange === days;
  const refreshing = !failed && loaded?.range !== days;
  const retryButton = <button type="button" className="learner-study-button" onClick={() => { setFailedRange(null); setRetry(value => value + 1); }}>Thử lại</button>;
  return <main className="mx-auto box-border flex w-full max-w-[1280px] flex-wrap items-start gap-x-8 gap-y-5 px-4 pb-14 pt-8 sm:px-6">
    <AccountSidebar account={account} progress={progress} />
    <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
      <GoalCards progress={progress}>
        <SkillAverages bandAverages={dashboard?.bandAverages} goalOverall={goal?.overall} loading={!dashboard && !failed} failed={!dashboard && failed} />
      </GoalCards>
      <HistoryPreview />
      {dashboard
        ? <>
          {failed && <div className="learner-study-panel pf-load-state" role="alert">
            <p>Chưa tải được tiến độ học tập.</p>
            {retryButton}
          </div>}
          <div aria-busy={refreshing}>
            <ActivityPanel data={dashboard} days={days} onDaysChange={setDays} goalSessions={goal?.dailySessions} />
          </div>
        </>
        : failed
          ? <div className="learner-study-panel pf-load-state" role="alert">
            <p>Chưa tải được tiến độ học tập.</p>
            {retryButton}
          </div>
          : <p className="learner-study-panel pf-load-state" role="status">Đang tải tiến độ học tập…</p>}
      <Support reportId={reportId} focusOnOpen={focusSupport} />
    </div>
  </main>;
}
