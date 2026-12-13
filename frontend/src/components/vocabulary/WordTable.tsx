import { useEffect, useState } from "react";
import type { Word } from "../../data/vocabulary";
import { useVocabularyImagePreview } from "../../lib/vocabulary/vocabulary-media";
import { WordAudioButtons } from "./WordAudioButtons";
import { Button, Chip, DataCard, DataTable, EmptyState, Icon } from "../shared/ui";

// Ảnh đại diện nhỏ của từ: dùng lại cơ chế gia hạn URL ảnh của WordImage, không có nút tải ảnh.
function WordThumb({ entry }: { entry: Word }) {
  const { source, renew } = useVocabularyImagePreview(entry.image, entry.imagePreview);
  const [broken, setBroken] = useState(false);
  useEffect(() => { setBroken(false); }, [source]);
  if (source && !broken) {
    return <img className="vocab-thumb" src={source} alt="" loading="lazy" onError={() => { setBroken(true); void renew(); }} />;
  }
  return <span className="vocab-thumb vocab-thumb--empty" aria-hidden="true">{entry.word.slice(0, 1) || "+"}</span>;
}

// Danh sách từ của bộ từ theo định dạng bảng của trang Bộ đề: ảnh nhỏ, từ vựng + nghĩa, CEFR, trạng thái ảnh và audio.
// `editable` bật ô chọn, nút Chỉnh sửa và nút xóa nhanh; ở chế độ chỉ xem hàng chỉ có nút Xem.
export function WordTable({ words, editable, audioPlayback, chosen, busy, emptyText, onToggle, onOpen, onDelete }: {
  words: Word[];
  editable: boolean;
  // Chế độ chỉ xem: cột Audio có thêm nút nghe thử US/UK.
  audioPlayback?: boolean;
  chosen: ReadonlySet<string>;
  busy: boolean;
  emptyText: string;
  onToggle: (id: string, checked: boolean) => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <DataCard label="Danh sách từ vựng">
      <DataTable label="Bảng danh sách từ vựng" className="vocab-table">
        <thead>
          <tr>
            {editable && <th scope="col" className="ui-th vocab-col-check"><span className="sr-only">Chọn</span></th>}
            <th scope="col" className="ui-th vocab-col-thumb"><span className="sr-only">Ảnh đại diện</span></th>
            <th scope="col" className="ui-th">Từ vựng</th>
            <th scope="col" className="ui-th">CEFR</th>
            <th scope="col" className="ui-th">Ảnh</th>
            <th scope="col" className="ui-th vocab-col-center">Audio</th>
            <th scope="col" className="ui-th"><span className="sr-only">Thao tác</span></th>
          </tr>
        </thead>
        <tbody>
          {words.map(word => {
            const name = word.word || "từ mới";
            return (
              <tr key={word.id}>
                {editable && (
                  <td className="ui-td">
                    <input type="checkbox" className="vocab-check" aria-label={`Chọn ${name}`} disabled={busy}
                      checked={chosen.has(word.id)} onChange={event => onToggle(word.id, event.target.checked)} />
                  </td>
                )}
                <td className="ui-td"><WordThumb entry={word} /></td>
                <td className="ui-td">
                  <strong lang={word.word ? "en" : undefined} className={word.word ? "vocab-word-title" : "vocab-word-title vocab-word-title--empty"}>{word.word || "Từ mới"}</strong>
                  <div className="vocab-word-sub">{word.meaning}</div>
                </td>
                <td className="ui-td">
                  {word.tag && <Chip tone="form-A" size="sm"><span className="sr-only">Cấp độ CEFR </span>{word.tag}</Chip>}
                </td>
                <td className="ui-td"><Chip tone={word.image ? "published" : "draft"}>{word.image ? "Đã có ảnh" : "Chưa có ảnh"}</Chip></td>
                <td className="ui-td vocab-col-center">
                  {audioPlayback && word.audio
                    ? <WordAudioButtons entry={word} />
                    : <Chip tone={word.audio ? "published" : "draft"}>{word.audio ? "Đã có audio" : "Chưa có audio"}</Chip>}
                </td>
                <td className="ui-td ui-td--right ui-td--nowrap">
                  <span className="ui-rowactions">
                    <Button className="press ui-btn--h34" disabled={editable && busy} aria-haspopup="dialog" aria-label={`${editable ? "Chỉnh sửa" : "Xem"} ${name}`} onClick={() => onOpen(word.id)}>
                      {editable ? "Chỉnh sửa" : "Xem"}
                    </Button>
                    {editable && (
                      <Button icon size="sm" variant="danger" className="press" disabled={busy}
                        aria-label={`Xóa ${name}`} title="Xóa từ" onClick={() => onDelete(word.id)}>
                        <Icon name="trash" size={15} />
                      </Button>
                    )}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </DataTable>
      {!words.length && <EmptyState inline>{emptyText}</EmptyState>}
    </DataCard>
  );
}
