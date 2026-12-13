import { useMemo, useState } from "react";
import { navigate } from "../../lib/auth/auth";
import { useAttemptFinalizer } from "../../lib/attempts/use-attempt-finalizer";
import AttemptDoneSummary from "./AttemptDoneSummary";
import DesktopOnly from "./DesktopOnly";
import WritingTextPopup from "./WritingTextPopup";

/**
 * Khối trạng thái lưu bài của trang kết quả Writing/Speaking khi bài chưa chốt trên máy chủ:
 * "Đang lưu bài… x/y", "Chưa lưu đủ, đang thử lại" (có nút thử lại), báo lỗi bị từ chối và nghe lại/xem lại bản trên máy.
 * Chốt xong gọi `onSaved(mã lượt)` để trang chuyển sang kết quả đầy đủ.
 */
function Body({ onSaved }: { onSaved: (serverId: string) => void }) {
  const query = useMemo(() => new URLSearchParams(location.hash.split("?")[1]), []);
  const finalizer = useAttemptFinalizer(query, onSaved);
  const [viewText, setViewText] = useState(false);
  const canViewText = finalizer.writingMode && !finalizer.sample && Object.keys(finalizer.localTexts).length > 0;
  return (
    <div className="attempt-sans [color:var(--attempt-text-352637)] [background:var(--attempt-bg-faf9f5)] [font-size:15px] [line-height:1.6] [min-height:100vh] flex items-start justify-center [padding:48px_16px]">
      {finalizer.missing ? (
        <div role="status" className="[padding:40px_32px] text-center [color:var(--attempt-text-706473)]">
          {"Không tìm thấy bài làm cần xác nhận. "}
          <button type="button" className="underline" onClick={() => navigate("StudentLanding")}>Về trang chủ</button>
        </div>
      ) : (
        <AttemptDoneSummary
          skill={finalizer.writingMode ? "Writing" : "Speaking"}
          elapsedSeconds={finalizer.elapsed}
          answered={finalizer.answered}
          upload={finalizer.upload}
          onRetryUpload={finalizer.retry}
          expiresAt={null}
          recordings={finalizer.recordings}
          tasks={finalizer.tasks}
          onViewText={canViewText ? () => setViewText(true) : undefined}
          loadAudio={finalizer.loadAudio}
          grading={{ state: "idle" }}
          onSendGrading={() => undefined}
          canGrade={false}
          notices={finalizer.notices}
          onHome={() => navigate("StudentLanding")}
          onHistory={() => navigate("PracticeHistory?tab=ws")}
        />
      )}
      {viewText && <WritingTextPopup title="Bài Writing vừa hoàn thành" texts={finalizer.localTexts} onClose={() => setViewText(false)} />}
    </div>
  );
}

export default function AttemptFinalizing({ onSaved }: { onSaved: (serverId: string) => void }) {
  return <DesktopOnly><Body onSaved={onSaved} /></DesktopOnly>;
}
