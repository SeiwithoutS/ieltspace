import type { ReactNode } from "react";

// Đầu trang quản lý: [back] / tiêu đề serif 28px + mô tả / nút hành động bên phải.
// `lead` (ví dụ ảnh bìa) và `meta` (nhãn, dòng phụ dưới tiêu đề) dùng cho trang chi tiết.
export default function PageHeader({
  title,
  titleAside,
  description,
  back,
  actions,
  lead,
  meta,
  className,
}: {
  title: ReactNode;
  // Nút đứng cạnh tiêu đề (ví dụ bút sửa tên), nằm ngoài h1 để không làm dài tên truy cập của tiêu đề.
  titleAside?: ReactNode;
  description?: ReactNode;
  back?: ReactNode;
  actions?: ReactNode;
  lead?: ReactNode;
  meta?: ReactNode;
  className?: string;
}) {
  const detail = lead !== undefined;
  return (
    <>
      {back}
      <div
        className={[
          "ui-pageheader",
          detail ? "ui-pageheader--detail" : "",
          className ?? "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {lead}
        <div className="ui-pageheader__main">
          {titleAside ? (
            <div className="ui-pageheader__titlerow">
              <h1 className="ui-pageheader__title">{title}</h1>
              {titleAside}
            </div>
          ) : (
            <h1 className="ui-pageheader__title">{title}</h1>
          )}
          {description ? (
            <div className="ui-pageheader__desc">{description}</div>
          ) : null}
          {meta}
        </div>
        {actions ? (
          <div className="ui-pageheader__actions">{actions}</div>
        ) : null}
      </div>
    </>
  );
}
