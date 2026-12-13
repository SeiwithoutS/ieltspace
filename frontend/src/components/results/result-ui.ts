// Token dùng chung cho các trang kết quả (ResultLR, ResultWS). Giá trị lấy từ ResultLR trên canvas.
export const resultCard =
  "box-border [border:1.5px_solid_var(--attempt-line-d6d4d0)] [border-radius:22px] [background:var(--attempt-bg-ffffff)] [box-shadow:0_1px_2px_rgba(53,_38,_55,_0.04),_0_6px_16px_rgba(53,_38,_55,_0.07)]";
export const resultButton =
  "inline-flex items-center justify-center gap-2 [height:42px] [padding:0_20px] rounded-full box-border font-semibold [font-size:14px] no-underline whitespace-nowrap";
export const resultOutline =
  " [border:1.5px_solid_var(--attempt-line-d6d4d0)] [background:var(--attempt-bg-ffffff)] [color:var(--attempt-text-352637)]";
export const resultDark =
  " [border:1.5px_solid_var(--attempt-line-352637)] [background:var(--attempt-bg-352637)] [color:var(--attempt-text-on-352637)]";
export const resultMuted = "[color:var(--attempt-text-706473)]";
export const resultRowLine = "[border-top:1px_solid_var(--attempt-line-e6e4e0)]";
/** Khung đối chiếu cuộn riêng trên màn rộng, xếp chồng trên màn hẹp. */
export const resultPane = resultCard + " flex min-w-0 flex-col overflow-hidden lg:h-[70vh]";
export const resultPaneTitle = "flex-none [padding:18px_24px_14px] [font-size:18px] font-semibold";

/** Nền và chữ theo bảng màu chip kỹ năng của DESIGN, tự đổi theo chế độ tối. */
export const resultTones = {
  sky: "[background:var(--attempt-bg-dde8fc)] [color:var(--attempt-text-2a55b8)]",
  mint: "[background:var(--attempt-bg-dcede2)] [color:var(--attempt-text-2e6a48)]",
  butter: "[background:var(--attempt-bg-fbedbf)] [color:var(--attempt-text-7a5a0e)]",
  lavender: "[background:var(--attempt-bg-e8e4fa)] [color:var(--attempt-text-5543b0)]",
  danger: "[background:var(--attempt-bg-fbdcd3)] [color:var(--attempt-text-9d301e)]",
} as const;
export type ResultTone = keyof typeof resultTones;
