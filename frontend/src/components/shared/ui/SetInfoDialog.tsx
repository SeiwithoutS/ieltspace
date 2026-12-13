import type { FormEvent, ReactNode } from "react";
import Button from "./Button";
import Dialog, { DialogBody, DialogFoot, DialogHead } from "./Dialog";
import TextField from "./TextField";

// Hộp thoại tạo/sửa thông tin một bộ (bộ từ, bộ đề): [cột ảnh bìa] + tên + phần riêng (children) + mô tả.
// Nơi dùng giữ state và logic lưu; hộp chỉ lo bố cục, nút Hủy/Lưu và câu báo lỗi chung.
export default function SetInfoDialog({
  label,
  title,
  description,
  onClose,
  onSubmit,
  saving,
  submitDisabled,
  submitLabel,
  error,
  cover,
  nameLabel,
  namePlaceholder,
  name,
  onNameChange,
  nameError,
  descriptionPlaceholder,
  descriptionValue,
  onDescriptionChange,
  children,
}: {
  label: string;
  title: string;
  description: string;
  onClose: () => void;
  onSubmit: () => void;
  saving?: boolean;
  submitDisabled?: boolean;
  submitLabel: ReactNode;
  error?: string;
  // Cột chọn ảnh bìa (thường là CoverPicker); bỏ trống khi ảnh bìa đổi ở nơi khác.
  cover?: ReactNode;
  nameLabel: string;
  namePlaceholder?: string;
  name: string;
  onNameChange: (value: string) => void;
  nameError?: string;
  descriptionPlaceholder?: string;
  descriptionValue: string;
  onDescriptionChange: (value: string) => void;
  // Ô riêng của từng loại bộ (URL ảnh bìa, danh mục...), nằm giữa tên và mô tả.
  children?: ReactNode;
}) {
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!saving) onSubmit();
  }
  const fields = (
    <>
      <TextField
        className="ui-control--lg"
        label={nameLabel}
        required
        showCount
        maxLength={80}
        error={nameError}
        data-autofocus
        placeholder={namePlaceholder}
        value={name}
        onChange={(e) => onNameChange(e.target.value)}
      />
      {children}
      <TextField
        as="textarea"
        rows={4}
        label="Mô tả (không bắt buộc)"
        placeholder={descriptionPlaceholder}
        value={descriptionValue}
        onChange={(e) => onDescriptionChange(e.target.value)}
      />
    </>
  );
  return (
    <Dialog open onClose={onClose} label={label} width={660}>
      <DialogBody as="form" onSubmit={submit}>
        <DialogHead title={title} description={description} onClose={onClose} />
        {cover ? (
          <div className="ui-split">
            {cover}
            <div className="ui-split__main">{fields}</div>
          </div>
        ) : (
          <div className="ui-split__main">{fields}</div>
        )}
        {error && (
          <p role="alert" className="ui-dlg__alert">
            {error}
          </p>
        )}
        <DialogFoot>
          <Button className="press" onClick={onClose}>
            Hủy
          </Button>
          <Button
            type="submit"
            variant="primary"
            className="press"
            disabled={saving || submitDisabled}
          >
            {submitLabel}
          </Button>
        </DialogFoot>
      </DialogBody>
    </Dialog>
  );
}
