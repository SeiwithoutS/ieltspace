import React, { useRef, useState } from "react";
import { highlightColors } from "../appearance";
import type { PassageHighlight, ReadingTool } from "../types";
import type { LrSection } from "../../../lib/attempts/lr-exam";
import {
  addHighlight,
  splitByHighlights,
} from "../../../lib/attempts/highlights";

export const colorOf = (id: string) =>
  highlightColors.find((c) => c.id === id) ?? highlightColors[0];

interface Props {
  section: LrSection;
  fontSize: number;
  dark: boolean;
  tool: ReadingTool;
  color: string;
  highlights: PassageHighlight[];
  setHighlights: (next: PassageHighlight[]) => void;
  openNote: (id: string) => void;
}

/** Vị trí ký tự của một điểm trong khối chữ của đoạn văn. */
function offsetIn(root: HTMLElement, node: Node, offset: number) {
  const range = document.createRange();
  range.selectNodeContents(root);
  range.setEnd(node, offset);
  return range.toString().length;
}

export default function ReadingPassage(props: Props) {
  const { section, highlights, setHighlights, dark } = props;
  const [popup, setPopup] = useState<{ id: string; top: number } | null>(null);
  // Đoạn đang quét khi dùng con trỏ: hiện nút Highlight thay vì tô ngay.
  const [pending, setPending] = useState<
    (PassageHighlight & { top: number }) | null
  >(null);
  const blocks = useRef<(HTMLDivElement | null)[]>([]);

  function add(next: PassageHighlight) {
    setHighlights(addHighlight(highlights, next));
    window.getSelection()?.removeAllRanges();
    setPending(null);
  }

  function select(para: number) {
    const root = blocks.current[para];
    const selection = window.getSelection();
    if (!root || !selection || selection.isCollapsed || !selection.rangeCount) {
      setPending(null);
      return;
    }
    const range = selection.getRangeAt(0);
    if (!root.contains(range.startContainer)) return;
    const start = offsetIn(root, range.startContainer, range.startOffset);
    // Quét lấn sang đoạn khác thì chỉ lấy phần trong đoạn bắt đầu.
    const end = root.contains(range.endContainer)
      ? offsetIn(root, range.endContainer, range.endOffset)
      : (root.textContent?.length ?? 0);
    if (!root.textContent?.slice(start, end).trim()) return;
    const next = {
      id: `${Date.now().toString(36)}-${para}-${start}`,
      section: section.orderNo,
      para,
      start,
      end,
      color: props.color,
      note: "",
    };
    setPopup(null);
    if (props.tool === "highlight") add(next);
    else {
      const box = range.getBoundingClientRect();
      setPending({
        ...next,
        top: box.bottom - root.getBoundingClientRect().top,
      });
    }
  }

  const update = (id: string, patch: Partial<PassageHighlight>) =>
    setHighlights(
      highlights.map((h) => (h.id === id ? { ...h, ...patch } : h)),
    );
  const menuButton =
    "flex h-10 cursor-pointer items-center gap-2.5 rounded-[10px] border-0 bg-transparent px-2.5 font-semibold [font-family:inherit]";

  return (
    <div className="px-1 py-3">
      <div className="lr-overline">Passage {section.orderNo}</div>
      <h2 className="mb-4 mt-1.5 text-2xl leading-[1.3] tracking-[-0.015em] [font-family:'IBM_Plex_Serif',Georgia,serif]">
        {section.title}
      </h2>
      {section.images.map((image) => (
        <figure key={image.url} className="mx-0 mb-4 mt-0">
          <img
            src={image.url}
            alt={image.caption || `Hình minh họa ${section.title}`}
            className="max-w-full rounded-xl"
          />
          {image.caption && (
            <figcaption className="text-[13px] text-[var(--lr-muted)]">
              {image.caption}
            </figcaption>
          )}
        </figure>
      ))}
      <div
        className="flex flex-col gap-3.5 leading-[1.75]"
        style={{
          fontSize: props.fontSize,
          cursor: props.tool === "highlight" ? "crosshair" : "text",
        }}
      >
        {section.paragraphs.map((paragraph, para) => {
          const mine = highlights.filter(
            (h) => h.section === section.orderNo && h.para === para,
          );
          const open = popup && mine.find((h) => h.id === popup.id);
          return (
            <div key={para} className="flex items-start gap-3.5">
              {paragraph.label && (
                <span
                  aria-hidden="true"
                  className="-mt-0.5 flex h-[30px] w-[30px] flex-none items-center justify-center rounded-full bg-[var(--lr-soft)] text-sm font-bold leading-none"
                >
                  {paragraph.label}
                </span>
              )}
              <div className="relative min-w-0 flex-1">
                <div
                  ref={(node) => {
                    blocks.current[para] = node;
                  }}
                  className="whitespace-pre-line"
                  onMouseUp={() => select(para)}
                  onKeyUp={() => select(para)}
                >
                  {splitByHighlights(paragraph.text, mine).map((piece, i) => {
                    const h = piece.highlight;
                    if (!h)
                      return (
                        <React.Fragment key={i}>{piece.text}</React.Fragment>
                      );
                    const color = colorOf(h.color);
                    return (
                      <mark
                        key={i}
                        data-highlight={h.id}
                        tabIndex={0}
                        role="button"
                        aria-haspopup="true"
                        aria-label={`Đoạn đã tô: ${piece.text}${h.note ? ", có ghi chú" : ""}`}
                        className="cursor-pointer rounded-[3px] px-0.5 text-inherit"
                        style={{
                          background: dark ? color.dark : color.fill,
                          borderBottom: "2px solid " + color.dot,
                        }}
                        onClick={(e) => {
                          if (!window.getSelection()?.isCollapsed) return;
                          const el = e.currentTarget;
                          setPopup(
                            popup?.id === h.id
                              ? null
                              : {
                                  id: h.id,
                                  top: el.offsetTop + el.offsetHeight,
                                },
                          );
                        }}
                        onKeyDown={(e) => {
                          if (e.key !== "Enter") return;
                          const el = e.currentTarget;
                          setPopup(
                            popup?.id === h.id
                              ? null
                              : {
                                  id: h.id,
                                  top: el.offsetTop + el.offsetHeight,
                                },
                          );
                        }}
                      >
                        {piece.text}
                      </mark>
                    );
                  })}
                </div>
                {pending?.para === para && (
                  <button
                    type="button"
                    className="lr-card absolute left-0 z-20 h-10 cursor-pointer px-4 text-sm font-semibold text-[var(--lr-ink)] [font-family:inherit]"
                    style={{ top: pending.top + 8 }}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      const { top: _top, ...highlight } = pending;
                      add(highlight);
                    }}
                  >
                    Highlight
                  </button>
                )}
                {popup && open && (
                  <div
                    role="dialog"
                    aria-label="Tùy chọn highlight"
                    className="lr-card absolute left-0 z-20 box-border flex w-[236px] flex-col gap-0.5 p-2 text-sm font-medium leading-normal"
                    style={{ top: popup.top + 8, borderRadius: 14 }}
                    onKeyDown={(e) => e.key === "Escape" && setPopup(null)}
                  >
                    <button
                      type="button"
                      className={menuButton + " text-[var(--lr-ink)]"}
                      onClick={() => {
                        setPopup(null);
                        props.openNote(open.id);
                      }}
                    >
                      Ghi chú
                    </button>
                    <div className="px-2.5 pb-2 pt-1.5">
                      <div className="mb-1.5 font-semibold">Đổi màu</div>
                      <div className="flex gap-1.5">
                        {highlightColors.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            aria-label={c.name}
                            aria-pressed={c.id === open.color}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-transparent p-0"
                            style={{
                              border:
                                c.id === open.color
                                  ? "2px solid var(--lr-link)"
                                  : "1.5px solid transparent",
                            }}
                            onClick={() => update(open.id, { color: c.id })}
                          >
                            <span
                              className="box-border h-5 w-5 rounded-full"
                              style={{
                                background: dark ? c.dark : c.fill,
                                border: "2px solid " + c.dot,
                              }}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={menuButton + " text-[#c0412a]"}
                      onClick={() => {
                        setHighlights(
                          highlights.filter((h) => h.id !== open.id),
                        );
                        setPopup(null);
                      }}
                    >
                      Xóa
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
