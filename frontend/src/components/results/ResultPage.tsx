import type { ReactNode } from "react";
import LearnerHeader from "../navigation/LearnerHeader";

/** Khung chung của trang kết quả: header người học và vùng nội dung cuộn. */
export default function ResultPage({ children, maxWidth = 1320 }: { children: ReactNode; maxWidth?: number }) {
  return (
    <div className="attempt-sans [color:var(--attempt-text-352637)] [background:var(--attempt-bg-fcfbf7)] [font-size:15px] [line-height:1.6] min-h-screen">
      <LearnerHeader />
      <main
        className="box-border [margin:0_auto] [padding:36px_24px_56px] flex flex-col gap-6"
        style={{ maxWidth }}
      >
        {children}
      </main>
    </div>
  );
}
