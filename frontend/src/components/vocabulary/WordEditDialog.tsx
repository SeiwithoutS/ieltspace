import type { Word } from "../../data/vocabulary";
import { Button, Dialog, DialogBody, DialogFoot, DialogHead } from "../shared/ui";
import { WordCard } from "./WordCard";
import { WordImage } from "./WordImage";
import { WordMediaEditor } from "./WordMediaEditor";

// Pop-up sửa một từ với đủ các trường của form cũ (từ, nghĩa, phiên âm, từ loại, CEFR, ví dụ, bản dịch, URL ảnh,
// tìm lại ảnh/audio, bỏ ảnh). Thay đổi áp ngay vào danh sách đang chỉnh sửa; lưu hay hủy do đầu trang quyết định.
// `readOnly` (chế độ chỉ xem) chỉ hiện thông tin của từ.
export function WordEditDialog({ entry, readOnly, busy, onClose, onChange, onWordEntered, onImageTransfer }: {
  entry: Word | null;
  readOnly: boolean;
  // Đang nhập tệp, lưu hay tra media: khóa ô nhập để thay đổi không bị ghi đè khi tác vụ xong.
  busy: boolean;
  onClose: () => void;
  onChange: (patch: Partial<Word>) => void;
  onWordEntered: (word: Word) => void;
  onImageTransfer: (active: boolean) => void;
}) {
  return (
    <Dialog open={!!entry} onClose={onClose} label={readOnly ? "Thông tin từ vựng" : "Sửa từ vựng"} width={660}>
      {entry && (
        <DialogBody className="vocab-word-dialog">
          <DialogHead
            title={readOnly ? "Thông tin từ vựng" : "Sửa từ vựng"}
            description={entry.word || "Từ mới"}
            onClose={onClose}
          />
          {readOnly ? (
            <WordCard entry={entry} />
          ) : (
            <fieldset className="m-0 grid min-w-0 gap-4 border-0 p-0" disabled={busy}>
              <WordImage entry={entry} onChange={onChange} onTransfer={onImageTransfer} />
              <WordMediaEditor plain entry={entry} onChange={onChange} onWordEntered={onWordEntered} onImageTransfer={onImageTransfer} />
            </fieldset>
          )}
          <DialogFoot>
            <Button variant="primary" className="press" onClick={onClose}>Xong</Button>
          </DialogFoot>
        </DialogBody>
      )}
    </Dialog>
  );
}
