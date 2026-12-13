import type { ReactNode } from "react";
import { AI_BAND_LABEL, type BandView } from "../../lib/grading/band-summary";
import { resultCard, resultMuted, resultTones } from "./result-ui";

const mono = "font-['IBM_Plex_Mono',ui-monospace,monospace]";
const sources = {
  TEACHER: { label: "Giáo viên", tone: resultTones.mint, bar: "var(--attempt-bg-2e6a48)" },
  AI: { label: AI_BAND_LABEL, tone: resultTones.butter, bar: "var(--attempt-text-7a5a0e)" },
} as const;

/**
 * Khối điểm nổi bật ở đầu trang kết quả Writing/Speaking: một band duy nhất kèm nguồn điểm
 * (Giáo viên đã công bố, hoặc AI khi chưa có) và band của từng tiêu chí.
 */
export default function BandAchievement({ view, caption, footer, empty }: {
  view: BandView | null;
  caption: string;
  footer?: ReactNode;
  empty: string;
}) {
  const source = view ? sources[view.source] : null;
  return (
    <section aria-label="Band của bài" className={resultCard + " flex flex-wrap overflow-hidden"}>
      <div
        className={"flex min-w-[260px] flex-col justify-center gap-2 [padding:28px] " +
          (source ? source.tone : "[background:var(--attempt-bg-f3f0ea)] " + resultMuted)}
      >
        <span className="[font-size:13px] font-semibold">{source ? source.label : "Chưa có điểm"}</span>
        <div className={mono + " [font-size:72px] font-bold [line-height:1] [letter-spacing:-0.03em] tabular-nums"}>
          {view?.band != null ? view.band.toFixed(1) : "—"}
        </div>
        <span className="[font-size:14px] font-semibold">{view?.partialLabel ?? caption}</span>
        {view?.partialLabel && <div className="[font-size:13px]">Không tính vào band trung bình</div>}
        {footer && <div className="[font-size:13px]">{footer}</div>}
      </div>
      <div className="flex min-w-[280px] flex-[1_1_420px] flex-col gap-3 [padding:22px_24px]">
        <div className="[font-size:18px] font-semibold">Band theo tiêu chí</div>
        {view && view.criteria.length > 0 ? (
          <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
            {view.criteria.map((item) => (
              <div key={item.key} className="flex min-w-0 flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="[font-size:14px]">{item.name}</span>
                  <span className={mono + " [font-size:20px] font-bold tabular-nums"}>
                    {item.score === null ? "—" : item.score.toFixed(1)}
                  </span>
                </div>
                <div className="h-2 overflow-hidden [border-radius:4px] [background:var(--attempt-bg-f3f0ea)]">
                  <div
                    className="h-full"
                    style={{ width: `${Math.min(100, ((item.score ?? 0) / 9) * 100)}%`, background: source?.bar }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className={"m-0 [font-size:14px] " + resultMuted}>{empty}</p>
        )}
      </div>
    </section>
  );
}
