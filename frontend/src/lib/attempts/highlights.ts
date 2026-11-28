import type { PassageHighlight } from "../../components/attempts/types";

/** Thêm một đoạn tô; đoạn cũ chồng lên bị thay, giữ lại ghi chú của chúng. */
export function addHighlight(
  list: PassageHighlight[],
  next: PassageHighlight,
): PassageHighlight[] {
  const overlaps = (h: PassageHighlight) =>
    h.section === next.section &&
    h.para === next.para &&
    h.start < next.end &&
    next.start < h.end;
  const replaced = list.filter(overlaps);
  const merged = {
    ...next,
    start: Math.min(next.start, ...replaced.map((h) => h.start)),
    end: Math.max(next.end, ...replaced.map((h) => h.end)),
    note: [next.note, ...replaced.map((h) => h.note)]
      .filter(Boolean)
      .join("\n"),
  };
  return [...list.filter((h) => !overlaps(h)), merged].sort(
    (a, b) => a.section - b.section || a.para - b.para || a.start - b.start,
  );
}

/** Cắt một đoạn văn thành các khúc thường và khúc đã tô. */
export function splitByHighlights(text: string, list: PassageHighlight[]) {
  const pieces: { text: string; highlight?: PassageHighlight }[] = [];
  let at = 0;
  for (const h of [...list].sort((a, b) => a.start - b.start)) {
    const start = Math.max(at, h.start);
    const end = Math.min(text.length, h.end);
    if (end <= start) continue;
    if (start > at) pieces.push({ text: text.slice(at, start) });
    pieces.push({ text: text.slice(start, end), highlight: h });
    at = end;
  }
  if (at < text.length) pieces.push({ text: text.slice(at) });
  return pieces;
}
