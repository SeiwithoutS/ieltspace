import type { ReactNode } from "react";
import { resultMuted } from "./result-ui";

/** Đầu trang kết quả: đường dẫn, tiêu đề, dòng phụ và cụm nút ở bên phải. */
export default function ResultHeader({ breadcrumb, title, subtitle, actions }: {
  breadcrumb: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <>
      <div className={"[font-size:13px] " + resultMuted}>{breadcrumb}</div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 break-words">
          <h1 className="m-0 [font-size:28px] [line-height:1.25] attempt-sans [letter-spacing:-0.015em]">{title}</h1>
          {subtitle && <div className={"mt-1 " + resultMuted}>{subtitle}</div>}
        </div>
        {actions && <div className="flex flex-wrap [gap:10px]">{actions}</div>}
      </div>
    </>
  );
}
