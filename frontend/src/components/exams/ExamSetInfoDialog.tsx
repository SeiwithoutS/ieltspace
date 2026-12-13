import { useEffect, useState } from "react";
import { SetInfoDialog, TextField } from "../shared/ui";
import {
  errorInfo,
  listCategories,
  patchSet,
  type Category,
  type ExamSetAdmin,
} from "../../lib/exams/exam-admin";

// Hộp "Sửa thông tin bộ đề": tên, danh mục, mô tả. Ảnh bìa đổi riêng bằng nút máy ảnh ở đầu trang.
export default function ExamSetInfoDialog({
  set,
  onClose,
  onSaved,
}: {
  set: ExamSetAdmin;
  onClose: () => void;
  onSaved: (set: ExamSetAdmin) => void;
}) {
  const [name, setName] = useState(set.name);
  const [description, setDescription] = useState(set.description ?? "");
  const [categoryId, setCategoryId] = useState(set.category.id);
  const [categories, setCategories] = useState<Category[]>([set.category]);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    listCategories()
      .then((items) => {
        if (active && items.length) setCategories(items);
      })
      .catch(() => {
        if (active) setError("Chưa tải được danh sách danh mục.");
      });
    return () => {
      active = false;
    };
  }, []);

  async function submit() {
    const title = name.trim();
    if (!title) {
      setTried(true);
      return;
    }
    setSaving(true);
    setError("");
    try {
      // Gửi đủ các trường: backend đặt mô tả/ảnh bìa về rỗng nếu thiếu khóa trong yêu cầu.
      const saved = await patchSet(set.id, {
        name: title,
        description: description.trim() || null,
        categoryId,
        coverUrl: set.coverUrl,
      });
      onSaved(saved);
      onClose();
    } catch (failure) {
      setError(errorInfo(failure).message || "Chưa lưu được thông tin bộ đề.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SetInfoDialog
      label="Sửa thông tin bộ đề"
      title="Sửa thông tin bộ đề"
      description="Cập nhật tên, danh mục và mô tả. Đổi ảnh bìa bằng nút máy ảnh ở đầu trang."
      onClose={onClose}
      onSubmit={() => void submit()}
      saving={saving}
      submitLabel={saving ? "Đang lưu…" : "Lưu thay đổi"}
      error={error}
      nameLabel="Tên bộ đề"
      namePlaceholder="Ví dụ: IELTS CAM Inspired Vol 20"
      name={name}
      onNameChange={setName}
      nameError={tried && !name.trim() ? "Nhập tên bộ đề." : ""}
      descriptionPlaceholder="Giới thiệu ngắn hiện ở trang bộ đề của người học"
      descriptionValue={description}
      onDescriptionChange={setDescription}
    >
      <TextField
        as="select"
        className="ui-control--lg"
        label="Danh mục"
        value={categoryId}
        onChange={(e) => setCategoryId(e.target.value)}
      >
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </TextField>
    </SetInfoDialog>
  );
}
