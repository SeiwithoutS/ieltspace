import { apiFetch } from "../../lib/shared/api";
import { SetForm, VocabularySetCover, statusLabels, statusTone } from "./SetDirectory";
import { Button, Chip, ConfirmDialog, Dialog, DialogBody, DialogFoot, DialogHead, EditableCover, FilterBar, Icon, PageHeader, SearchField, TextField, useToast } from "../../components/shared/ui";
import { useEffect, useRef, useState } from "react";
import type { VocabularySet, Word } from "../../data/vocabulary";
import { importWords } from "../../lib/vocabulary/vocabulary-import";
import { WordCard } from "../../components/vocabulary/WordCard";
import { WordTable } from "../../components/vocabulary/WordTable";
import { WordEditDialog } from "../../components/vocabulary/WordEditDialog";
import { getVocabularyDraft, saveVocabularyDraft, updateVocabularySet, type DatabaseVocabularySet } from "../../lib/vocabulary/vocabulary-api";
import { findVocabularyMedia } from "../../lib/vocabulary/vocabulary-media";
import { registerNavigationGuard } from "../../lib/shared/navigation-guard";

const mediaFields = ["image", "audio"] as const;
type ImportPhase = "reading" | "saving" | "lookup" | "saving-media";
type Mode = "view" | "edit";

async function lookupMedia(entry: Word, field: typeof mediaFields[number]): Promise<Partial<Word>> {
  try {
    return await findVocabularyMedia(entry.word, field);
  } catch {
    return { mediaMessage: "Chưa tra được media. Kiểm tra đăng nhập, backend và cấu hình API key." };
  }
}

// Màn soạn một bộ từ. Mở ở chế độ Chỉ xem (tra cứu, lọc, xem thông tin); Chỉnh sửa mở khóa nhập từ tệp, thêm, sửa, xóa từ.
export function SetEditor({ set, onSetUpdate }: { set: VocabularySet; onSetUpdate: (set: VocabularySet) => void }) {
  const [editingInfo, setEditingInfo] = useState(false);
  // Thông báo tạm (đã lưu, đã xóa...) dùng Toast; tiến trình và lỗi vẫn ở `message` (hiện trên trang).
  const toast = useToast();
  const topic = set.id;
  const [words, setWords] = useState<Word[]>([]),
    [mode, setMode] = useState<Mode>("view"),
    [preview, setPreview] = useState(false),
    [search, setSearch] = useState(""),
    [filter, setFilter] = useState("all"),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const editing = mode === "edit" && !preview;
  const viewing = mode === "view" && !preview;
  const file = useRef<HTMLInputElement>(null);
  const savedWords = useRef<Word[]>([]);
  const importPhase = useRef<ImportPhase | null>(null);
  const pendingImages = useRef(0);
  function trackImageTransfer(active: boolean) {
    pendingImages.current += active ? 1 : -1;
  }
  const importJob = useRef<AbortController | null>(null);
  useEffect(() => () => importJob.current?.abort(), []);

  useEffect(() => {
    const unregister = registerNavigationGuard(() => {
      if (importPhase.current === "lookup") {
        return window.confirm("Danh sách từ đã lưu. Rời trang sẽ dừng phần tra ảnh và audio còn lại. Bạn muốn rời đi?");
      }
      if (busy || importPhase.current || pendingImages.current > 0) {
        window.alert("Đang xử lý bộ từ. Hãy đợi thao tác hoàn tất trước khi rời trang.");
        return false;
      }
      return words === savedWords.current || window.confirm("Bộ từ có thay đổi chưa lưu. Bạn muốn rời trang?");
    });
    function beforeUnload(event: BeforeUnloadEvent) {
      if (importPhase.current === "lookup") return;
      if (busy || importPhase.current || pendingImages.current > 0 || words !== savedWords.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => {
      unregister();
      window.removeEventListener("beforeunload", beforeUnload);
    };
  }, [busy, words]);

  async function fillMissingMedia(entry: Word) {
    if (!entry.word.trim()) return;
    await Promise.all(mediaFields.map(async field => {
      if (entry[field]) return;
      const patch = await lookupMedia(entry, field);
      setWords(items => items.map(item =>
        item.id === entry.id && item.word === entry.word && !item[field]
          ? { ...item, ...patch } : item));
    }));
  }

  async function upload(f?: File) {
    if (!f || busy || importPhase.current || revision === null) return;
    const job = new AbortController();
    const { signal } = job;
    importJob.current = job;
    importPhase.current = "reading";
    setBusy(true);
    setMessage("Đang đọc tệp từ vựng…");
    try {
      const next = await importWords(f);
      if (signal.aborted) return;
      if (words.length && !window.confirm(`Thay ${words.length} từ đang chỉnh sửa bằng ${next.length} từ trong tệp và lưu bản nháp?`)) {
        setMessage("");
        return;
      }
      setChosen([]);
      setWords(next);
      importPhase.current = "saving";
      setMessage(`Đang lưu ${next.length} từ vào bản nháp…`);
      const saved = await saveVocabularyDraft(topic, revision, next);
      if (signal.aborted) return;
      savedWords.current = next;
      setRevision(saved.revision);

      importPhase.current = "lookup";
      setMessage(`Đã lưu ${next.length} từ vào bản nháp. Đang tìm ảnh và audio…`);
      const queue = next.entries();
      const enriched = [...next];
      await Promise.all(Array.from({ length: Math.min(4, next.length) }, async () => {
        for (const [index, entry] of queue) {
          if (signal.aborted) break;
          const [image, audio] = await Promise.all(mediaFields.map(field => lookupMedia(entry, field)));
          enriched[index] = { ...entry, ...image, ...audio, mediaMessage: [image.mediaMessage, audio.mediaMessage].filter(Boolean).join(" ") };
        }
      }));
      if (signal.aborted) return;

      setWords(enriched);
      if (enriched.some(word => word.image || word.audio)) {
        importPhase.current = "saving-media";
        const result = await saveVocabularyDraft(topic, saved.revision, enriched);
        if (signal.aborted) return;
        setRevision(result.revision);
      }
      savedWords.current = enriched;
      setMessage("");
      toast.show(`Đã lưu bản nháp ${next.length} từ và hoàn tất tra ảnh, audio. Kiểm tra nội dung trước khi công bố.`, { ms: 6000 });
    } catch (e) {
      if (signal.aborted) return;
      const detail = e instanceof Error ? e.message : "Thao tác không thành công.";
      const context = importPhase.current === "saving-media"
        ? "Danh sách từ đã lưu. Chưa lưu được kết quả tra ảnh và audio."
        : importPhase.current === "saving" ? "Chưa lưu được danh sách vào bản nháp." : "Không đọc được tệp.";
      setMessage(`${context} ${detail}`);
    } finally {
      importPhase.current = null;
      importJob.current = null;
      setBusy(false);
      if (file.current) file.current.value = "";
    }
  }
  const [revision, setRevision] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true; setLoading(true); setLoadError(""); setRevision(null);
    getVocabularyDraft(topic).then(result => { if (active) { savedWords.current = result.words; setStatus(result.set.status); setWords(result.words); setRevision(result.revision); } })
      .catch(error => { if (active) setLoadError(error instanceof Error ? error.message : "Không tải được bản nháp."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [topic, reload]);
  const [status, setStatus] = useState<DatabaseVocabularySet["status"]>("DRAFT");
  // Trả true khi lưu (và công bố, nếu có) xong, để nút Lưu đưa trang về chế độ Chỉ xem.
  async function saveDraft(publish = false): Promise<boolean> {
    if (busy || revision === null) return false;
    if (pendingImages.current > 0) {
      setMessage("Đợi ảnh tải xong trước khi lưu bộ từ.");
      return false;
    }
    setBusy(true); setMessage("");
    try {
      if (words.some(word => !word.word.trim() || !word.meaning.trim())) throw new Error("Mỗi mục cần có từ và nghĩa tiếng Việt.");
      if (words.some(word => word.image.startsWith("data:"))) throw new Error("Hãy tải lại ảnh tạm hoặc chọn ảnh đã lưu trước khi lưu bộ từ.");
      const result = await saveVocabularyDraft(topic, revision, words);
      savedWords.current = words;
      setRevision(result.revision);
      if (publish) { await publication("publish", result.revision); return true; }
      toast.show(`Đã lưu ${result.wordCount} từ vào database, bản nháp ${result.revision}.`);
      return true;
    } catch (error) { setMessage(error instanceof Error ? error.message : "Không lưu được bản nháp."); return false; }
    finally { setBusy(false); }
  }
  async function saveAndView() {
    if (await saveDraft()) {
      setChosen([]);
      setMode("view");
    }
  }
  function startEdit() {
    setMessage("");
    setMode("edit");
  }
  // Hủy bỏ các thay đổi từ chưa lưu (thông tin bộ từ và trạng thái công bố đã lưu ngay khi đổi nên không hoàn lại).
  function cancelEdit() {
    if (busy || importPhase.current || pendingImages.current > 0) {
      setMessage("Đang xử lý bộ từ. Hãy đợi thao tác hoàn tất trước khi hủy.");
      return;
    }
    if (words !== savedWords.current && !confirmCancel) {
      setConfirmCancel(true);
      return;
    }
    setConfirmCancel(false);
    setWords(savedWords.current);
    setChosen([]);
    setEditId(null);
    setMessage("");
    setSearch("");
    setFilter("all");
    setMode("view");
  }
  async function publication(action: "publish" | "hide" | "show", version: number) {
    setBusy(true);
    try {
      const result = await apiFetch<{status: DatabaseVocabularySet["status"]; revision: number}>(`/admin/vocabulary/sets/${topic}/publication`, {method:"POST",json:{action,revision:version}});
      setStatus(result.status); setRevision(result.revision);
      setMessage("");
      toast.show(action === "hide" ? "Đã ẩn khỏi thư viện." : "Bộ từ đã hiển thị trong thư viện người học.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Chưa cập nhật được trạng thái."); }
    finally { setBusy(false); }
  }
  const [chosen, setChosen] = useState<string[]>([]);
  const [pendingDelete, setPendingDelete] = useState<string[] | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const wordListHeading = useRef<HTMLHeadingElement>(null);
  const [target, setTarget] = useState("both");
  async function refreshMedia() {
    const selectedWords = words.filter(word => chosen.includes(word.id) && word.word.trim());
    const queue = selectedWords.values();
    const fields: ("image" | "audio")[] = target === "both" ? ["image", "audio"] : target === "audio" ? ["audio"] : ["image"];
    let missing = 0;
    setBusy(true);
    setMessage("Đang tìm lại media…");
    try {
      await Promise.all(Array.from({ length: Math.min(4, selectedWords.length) }, async () => {
        for (const original of queue) {
          for (const field of fields) {
            try {
              const patch = await findVocabularyMedia(original.word, field);
              if (!patch[field]) missing++;
              setWords(current => current.map(item =>
                item.id === original.id && item.word === original.word && item[field] === original[field]
                  ? { ...item, ...patch } : item));
            } catch { missing++; }
          }
        }
      }));
      setMessage("");
      toast.show(`Đã tra ${selectedWords.length} từ. ${missing} lượt không tìm được URL; các URL cũ được giữ khi tra lỗi.`, { ms: 6000 });
    } finally { setBusy(false); }
  }
  const visible = words.filter(
    (w) =>
      (w.word + " " + w.meaning)
        .toLowerCase()
        .includes(search.trim().toLowerCase()) &&
      (filter === "all" ||
        (filter === "ready" && w.image && w.audio) ||
        (filter === "image" && !w.image) ||
        (filter === "audio" && !w.audio)),
  );
  const chosenIds = new Set(chosen);
  const deleteIds = new Set(pendingDelete ?? []);
  const hiddenDeleteCount = pendingDelete ? pendingDelete.filter(id => !visible.some(word => word.id === id)).length : 0;

  function removeWords() {
    if (busy || !pendingDelete?.length) return;
    const count = pendingDelete.length;
    setWords(current => current.filter(word => !deleteIds.has(word.id)));
    setChosen(ids => ids.filter(id => !deleteIds.has(id)));
    setPendingDelete(null);
    setMessage("");
    toast.show(`Đã xóa ${count} từ khỏi danh sách đang chỉnh sửa. Bấm Lưu để lưu thay đổi.`, { ms: 6000 });
    requestAnimationFrame(() => wordListHeading.current?.focus({ preventScroll: true }));
  }

  if (loading) return <p className="vocab-panel vocab-empty" role="status">Đang tải bản nháp…</p>;
  if (loadError) return (
    <div className="vocab-feedback flex flex-wrap items-center justify-between gap-3" role="alert">
      {loadError} <button type="button" className="ui-btn" onClick={() => setReload(value => value + 1)}>Thử lại</button>
    </div>
  );
  const visibilityLabel = status === "HIDDEN" ? "Hiện lại bộ từ" : "Ẩn bộ từ";
  const editEntry = editId ? words.find(word => word.id === editId) ?? null : null;
  const shownCount = preview ? words.length : visible.length;
  return (
    <>
      {editingInfo && <SetForm initial={set} close={() => setEditingInfo(false)} onSave={async updated => {
        if (revision === null) throw new Error("Chưa tải được bản nháp.");
        const result = await updateVocabularySet({ ...updated, status: "DRAFT", revision });
        setRevision(result.revision); onSetUpdate(updated);
      }} />}
      <ConfirmDialog
        open={!!pendingDelete}
        onClose={() => setPendingDelete(null)}
        onConfirm={removeWords}
        label="Xóa từ đã chọn"
        width={440}
        tone="danger"
        icon={<Icon name="trash" size={20} />}
        title={pendingDelete?.length === 1 ? `Xóa từ “${words.find(word => word.id === pendingDelete[0])?.word || "mới"}”?` : `Xóa ${pendingDelete?.length ?? 0} từ đã chọn?`}
        cancelVariant="danger"
        confirmVariant="danger-solid"
        confirmClassName="ui-btn--on-solid"
        confirmLabel={<><Icon name="trash" />Xóa từ</>}
      >
        {hiddenDeleteCount > 0 && <p>Trong số này có {hiddenDeleteCount} từ nằm ngoài bộ lọc hiện tại.</p>}
        <p>Các từ sẽ được bỏ khỏi danh sách đang chỉnh sửa. Bấm Lưu để lưu thay đổi.</p>
      </ConfirmDialog>
      <Dialog open={confirmCancel} onClose={() => setConfirmCancel(false)} label="Hủy chỉnh sửa" width={440}>
        <DialogBody>
          <DialogHead title="Bỏ các thay đổi chưa lưu?" description="Danh sách từ sẽ quay về bản đã lưu gần nhất nếu bạn không lưu. Thông tin bộ từ và trạng thái công bố đã lưu ngay khi đổi nên không bị hoàn lại." onClose={() => setConfirmCancel(false)} />
          <DialogFoot>
            <Button className="press" onClick={() => setConfirmCancel(false)}>Tiếp tục sửa</Button>
            <Button variant="danger" className="press" onClick={cancelEdit}>Không lưu</Button>
            <Button variant="primary" className="press" disabled={busy} onClick={() => { setConfirmCancel(false); void saveAndView(); }}>Lưu</Button>
          </DialogFoot>
        </DialogBody>
      </Dialog>
      <WordEditDialog
        entry={editEntry}
        readOnly={!editing}
        busy={busy}
        onClose={() => setEditId(null)}
        onChange={patch => editId && setWords(items => items.map(item => item.id === editId ? { ...item, ...patch } : item))}
        onWordEntered={fillMissingMedia}
        onImageTransfer={trackImageTransfer}
      />
      <PageHeader
        className="vocab-detail-header"
        title={set.title}
        titleAside={!preview ? (
          <Button icon className="press" disabled={busy} aria-haspopup="dialog"
            aria-label="Sửa tên bộ từ" title="Sửa tên bộ từ" onClick={() => setEditingInfo(true)}>
            <Icon name="pencil" size={15} />
          </Button>
        ) : undefined}
        lead={
          <EditableCover hideButton={preview} disabled={busy} hasDialog onClick={() => setEditingInfo(true)}>
            <VocabularySetCover set={set} size="lg" />
          </EditableCover>
        }
        meta={
          <>
            <div className="vocab-detail-meta">
              <Chip tone={statusTone[status]}>{statusLabels[status]}</Chip>
              <Chip tone="neutral" className={editing ? "vocab-mode vocab-mode--edit" : "vocab-mode"}>{editing ? "Đang chỉnh sửa" : "Chỉ xem"}</Chip>
            </div>
            <div className="vocab-detail-sub">{words.length} từ{set.description ? ` · ${set.description}` : ""}</div>
          </>
        }
        actions={
          editing ? (
            <>
              <Button variant="danger" className="press" disabled={busy} onClick={cancelEdit}>Hủy</Button>
              <Button variant="primary" className="press" disabled={busy} onClick={() => void saveAndView()}>Lưu</Button>
            </>
          ) : (
            <>
              <Button className="press" onClick={() => setPreview(!preview)}>
                {preview ? "Thoát xem trước" : "Xem trước"}
              </Button>
              {viewing && status !== "DRAFT" && (
                <Button className="press" disabled={busy || revision === null}
                  onClick={() => revision !== null && publication(status === "HIDDEN" ? "show" : "hide", revision)}>
                  <Icon name={status === "HIDDEN" ? "eye" : "eye-off"} />
                  {visibilityLabel}
                </Button>
              )}
              {viewing && (
                <>
                  <Button className="press" disabled={busy} onClick={startEdit}>
                    <Icon name="pencil" />
                    Chỉnh sửa
                  </Button>
                  <Button variant="primary" className="press" disabled={busy || !words.length} onClick={() => void saveDraft(true)}>
                    Công bố
                  </Button>
                </>
              )}
            </>
          )
        }
      />
      {viewing && (
        <div className="vocab-banner" role="status">
          <Icon name="lock" size={17} />
          <span><b>Chế độ chỉ xem.</b> Bạn vẫn tra cứu, lọc và xem thông tin bộ từ, từng từ. Nhập từ, thêm từ và xóa từ cần bấm <b>Chỉnh sửa</b>.</span>
        </div>
      )}
      {message && <p role="status" className="vocab-feedback">{message}</p>}
      {toast.node}
      <section
        className="min-w-0 grid gap-4"
        aria-labelledby="vocab-word-list-title"
        onDragOver={editing ? (e) => e.preventDefault() : undefined}
        onDrop={editing ? (e) => {
          e.preventDefault();
          if (!busy) void upload(e.dataTransfer.files[0]);
        } : undefined}
      >
      <div className="vocab-section-heading">
        <h2 id="vocab-word-list-title" ref={wordListHeading} tabIndex={-1}>{preview ? "Xem trước danh sách từ" : "Danh sách từ vựng"}</h2>
        <small>{shownCount} từ</small>
      </div>
      {!preview && (
        <>
          <div className="vocab-statchips" role="group" aria-label="Thống kê">
            <Chip tone="neutral">Đủ ảnh và audio <b>{words.filter(word => word.image && word.audio).length}</b></Chip>
            <Chip tone="neutral">Thiếu ảnh <b>{words.filter(word => !word.image).length}</b></Chip>
            <Chip tone="neutral">Thiếu audio <b>{words.filter(word => !word.audio).length}</b></Chip>
          </div>
          <div className="vocab-toolrow">
            <FilterBar
              label="Tìm và lọc từ"
              count={`${visible.length} từ`}
              filtered={Boolean(search || filter !== "all")}
              onClear={() => { setSearch(""); setFilter("all"); }}
            >
              <SearchField label="Tìm mục từ" placeholder="Tìm từ hoặc nghĩa…" value={search} onChange={setSearch} />
              <TextField as="select" label="Lọc trạng thái media" hideLabel value={filter} onChange={event => setFilter(event.target.value)}>
                <option value="all">Mọi trạng thái</option>
                <option value="ready">Đủ ảnh và audio</option>
                <option value="image">Thiếu ảnh</option>
                <option value="audio">Thiếu audio</option>
              </TextField>
            </FilterBar>
            <div className="vocab-actions">
              {editing && (
                <>
                  <input ref={file} type="file" hidden accept=".xlsx,.csv" onChange={(e) => void upload(e.target.files?.[0])} />
                  <Button className="press" disabled={busy} onClick={() => file.current?.click()}
                    title="Excel (.xlsx) hoặc CSV, tối đa 5 MB, 500 từ. Hệ thống lưu bản nháp rồi tra ảnh và audio.">
                    <Icon name="upload" />
                    Nhập từ tệp
                  </Button>
                </>
              )}
              <Button as="a" className="press" download href={`${import.meta.env.BASE_URL}templates/mau-tu-vung.xlsx`}>
                <Icon name="download" />
                Tải Excel mẫu
              </Button>
              {editing && (
                <Button className="press" disabled={busy} onClick={() => {
                  setSearch("");
                  setFilter("all");
                  const entry: Word = { id: crypto.randomUUID(), word: "", meaning: "", pos: "", phonetic: "", example: "", translation: "", image: "", audio: "" };
                  setWords(items => [entry, ...items]);
                  setEditId(entry.id);
                }}>
                  <Icon name="plus" />
                  Thêm từ vựng
                </Button>
              )}
            </div>
          </div>
          {editing && (
            <div className="vocab-panel">
              <fieldset className="vocab-edit-toolbar vocab-bulk-toolbar" aria-label="Thao tác với các từ đã chọn" disabled={busy}>
                <label className="vocab-select-word">
                  <input type="checkbox" checked={words.length > 0 && words.every(word => chosenIds.has(word.id))}
                    onChange={event => setChosen(event.target.checked ? words.map(word => word.id) : [])} />
                  Chọn tất cả ({words.length})
                </label>
                {chosen.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <TextField as="select" label="Media cần tìm lại" hideLabel value={target} onChange={event => setTarget(event.target.value)}>
                      <option value="both">Ảnh và audio</option>
                      <option value="image">Chỉ ảnh</option>
                      <option value="audio">Chỉ audio</option>
                    </TextField>
                    <Button onClick={refreshMedia}>Tìm lại URL ({chosen.length} từ)</Button>
                    <Button variant="danger" onClick={() => setPendingDelete(chosen)}>
                      Xóa từ đã chọn ({chosen.length})
                    </Button>
                  </div>
                )}
              </fieldset>
            </div>
          )}
        </>
      )}
      {preview ? (
        <>
          {words.map(w => <WordCard key={w.id} entry={w} />)}
          {!words.length && <p className="vocab-panel vocab-empty">Bộ từ này chưa có từ nào.</p>}
        </>
      ) : (
        <WordTable
          words={visible}
          editable={editing}
          audioPlayback={viewing}
          chosen={chosenIds}
          busy={busy}
          emptyText={words.length ? "Không có mục từ phù hợp." : "Bộ từ này chưa có từ nào."}
          onToggle={(id, checked) => setChosen(ids => checked ? [...ids, id] : ids.filter(item => item !== id))}
          onOpen={setEditId}
          onDelete={id => setPendingDelete([id])}
        />
      )}
      </section>
    </>
  );
}
