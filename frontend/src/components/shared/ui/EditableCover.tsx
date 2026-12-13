import type { MouseEvent, ReactNode } from "react";
import Icon from "./Icon";

// Ảnh bìa có nút máy ảnh ở góc trên phải để đổi ảnh (đầu trang chi tiết bộ đề, bộ từ).
// `children` là ảnh bìa; `popover` (tùy chọn) là hộp chọn ảnh mở ngay dưới ảnh, như trang Thông tin bộ đề.
export default function EditableCover({
  children,
  onClick,
  disabled,
  label = "Đổi ảnh bìa",
  expanded,
  hasDialog,
  hideButton,
  popover,
}: {
  children: ReactNode;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  label?: string;
  // Có khi nút mở popover: báo aria-expanded.
  expanded?: boolean;
  // Có khi nút mở hộp thoại: báo aria-haspopup="dialog".
  hasDialog?: boolean;
  // Ẩn nút khi không được phép sửa (chế độ chỉ xem).
  hideButton?: boolean;
  popover?: ReactNode;
}) {
  return (
    <div className="ui-editcover">
      {children}
      {hideButton ? null : (
        <button
          type="button"
          className="press ui-editcover__cam"
          disabled={disabled}
          aria-haspopup={hasDialog ? "dialog" : undefined}
          aria-expanded={expanded}
          aria-label={label}
          title={label}
          onClick={onClick}
        >
          <Icon name="camera" size={17} />
        </button>
      )}
      {popover}
    </div>
  );
}
