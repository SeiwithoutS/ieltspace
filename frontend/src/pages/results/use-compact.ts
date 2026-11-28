import { useSyncExternalStore } from "react";

const compactQuery = "(max-width: 767px)";

/** Dưới 768px (DESIGN.md mục 11) hiển thị danh sách thẻ thay cho bảng; chỉ render một dạng tại một thời điểm. */
export function useCompact(): boolean {
  return useSyncExternalStore(
    (notify) => {
      const media = window.matchMedia(compactQuery);
      media.addEventListener("change", notify);
      return () => media.removeEventListener("change", notify);
    },
    () => window.matchMedia(compactQuery).matches,
    () => false,
  );
}
