import type { PassageHighlight } from "../types";
import type { LrSection } from "../../../lib/attempts/lr-exam";
import { colorOf } from "./ReadingPassage";

interface Props {
  sections: LrSection[];
  highlights: PassageHighlight[];
  dark: boolean;
  active: string | null;
  pick: (highlight: PassageHighlight) => void;
  change: (next: PassageHighlight[]) => void;
  close: () => void;
}

export default function HighlightPanel({
  sections,
  highlights,
  dark,
  active,
  pick,
  change,
  close,
}: Props) {
  const textOf = (h: PassageHighlight) =>
    sections
      .find((s) => s.orderNo === h.section)
      ?.paragraphs[h.para]?.text.slice(h.start, h.end) ?? "";
  return (
    <aside
      aria-label="Cột Highlight"
      className="box-border flex w-[340px] flex-[0_0_340px] flex-col overflow-y-auto border-0 border-l-[1.5px] border-solid border-[var(--lr-line)] bg-[var(--lr-bg)]"
    >
      <div className="flex items-center justify-between px-5 pb-3 pt-4">
        <span className="box-border inline-flex h-8 items-center gap-2 rounded-full border-[1.5px] border-solid border-[var(--lr-ink)] px-3.5 text-sm font-semibold">
          Highlight {highlights.length}
        </span>
        <button
          type="button"
          aria-label="Đóng cột Highlight"
          onClick={close}
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-xl text-[var(--lr-muted)]"
        >
          ×
        </button>
      </div>
      {highlights.length ? (
        <div className="flex flex-col gap-3 px-5 pb-6 pt-1">
          {highlights.map((h) => {
            const color = colorOf(h.color);
            return (
              <div
                key={h.id}
                className="relative box-border flex-none overflow-hidden rounded-[14px] bg-[var(--lr-card)] pb-2 pl-5 pr-3.5 pt-3.5"
                style={{
                  border:
                    active === h.id
                      ? "2px solid var(--lr-link)"
                      : "1.5px solid var(--lr-line)",
                }}
              >
                <span
                  className="absolute bottom-0 left-0 top-0 w-[5px]"
                  style={{ background: color.dot }}
                />
                <button
                  type="button"
                  aria-pressed={active === h.id}
                  aria-label="Đi tới đoạn đã tô trong bài đọc"
                  onClick={() => pick(h)}
                  className="block w-full cursor-pointer border-0 bg-transparent p-0 text-left text-inherit [font:inherit]"
                >
                  <span
                    className="line-clamp-2 rounded-[3px] px-0.5 text-sm leading-normal"
                    style={{ background: dark ? color.dark : color.fill }}
                  >
                    {textOf(h)}
                  </span>
                  <span className="mt-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--lr-muted)]">
                    Passage {h.section}
                  </span>
                </button>
                <textarea
                  id={"note-" + h.id}
                  aria-label="Ghi chú cho đoạn đã tô"
                  placeholder="Thêm ghi chú…"
                  rows={2}
                  value={h.note}
                  onChange={(e) =>
                    change(
                      highlights.map((x) =>
                        x.id === h.id ? { ...x, note: e.target.value } : x,
                      ),
                    )
                  }
                  className="mt-2 box-border block w-full resize-none rounded-[10px] border-[1.5px] border-solid border-[var(--lr-line)] bg-[var(--lr-soft)] px-2.5 py-2 text-[13px] leading-normal text-[var(--lr-ink)] [font-family:inherit]"
                />
                <div className="mt-1.5 flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      change(highlights.filter((x) => x.id !== h.id))
                    }
                    className="h-9 cursor-pointer rounded-[10px] border-0 bg-transparent px-2.5 text-[13px] font-semibold text-[#c0412a] [font-family:inherit]"
                  >
                    Xóa
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 pb-10 pt-6 text-center">
          <div className="text-lg font-semibold">Chưa có highlight</div>
          <div className="text-sm text-[var(--lr-muted)]">
            Các đoạn bạn tô sẽ hiện ở đây để xem lại, thêm ghi chú hoặc xóa.
          </div>
          <div className="lr-card box-border flex w-full flex-col gap-3 p-4 text-left text-sm">
            <span>1. Quét đoạn muốn đánh dấu trong bài đọc.</span>
            <span>
              2. Chọn <b>Highlight</b> trên thanh vừa hiện ra.
            </span>
          </div>
          <div className="text-[13px] text-[var(--lr-muted)]">
            Muốn tô liên tục? Bật công cụ <b>Highlight</b> trên thanh trên trước
            khi quét.
          </div>
        </div>
      )}
    </aside>
  );
}
