import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import AvatarContent from '../account/AvatarContent';
import { cropGeometry, cropToFile } from '../../lib/learner/avatar-crop';
import { deleteAvatar, getAvatarOptions, saveAvatar } from '../../lib/auth/profile-api';

type AvatarEditorProps = { account: { avatar?: string | null; initials: string; name: string } };

const BOX = 240;
const line = 'border-[var(--attempt-line-d6d4d0,#D6D4D0)]';
const ink = 'text-[var(--attempt-text-352637,#352637)]';
const muted = 'text-[var(--attempt-text-706473,#706473)]';
const pill = `inline-flex min-h-9 items-center justify-center rounded-full border-[1.5px] border-solid px-4 text-sm font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-50`;
const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2963cc]';
const focusable = 'button:not([disabled]),input:not([disabled]),[href],[tabindex]:not([tabindex="-1"])';

type Picked = { file: File; url: string };

export default function AvatarEditor({ account }: AvatarEditorProps) {
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [maxBytes, setMaxBytes] = useState<number>();
  const [picked, setPicked] = useState<Picked | null>(null);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(100);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ id: number; px: number; py: number; ox: number; oy: number } | null>(null);

  const maxMiB = maxBytes ? Math.round((maxBytes / (1024 * 1024)) * 10) / 10 : undefined;

  const clear = useCallback(() => {
    setPicked(null);
    setNatural(null);
    setZoom(100);
    setOffset({ x: 0, y: 0 });
    drag.current = null;
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    setError('');
    clear();
    triggerRef.current?.focus();
  }, [clear]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    void getAvatarOptions().then(options => { if (active) setMaxBytes(options.maxBytes); }).catch(() => {});
    dialogRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { active = false; document.body.style.overflow = previous; };
  }, [open]);

  useEffect(() => () => { if (picked) URL.revokeObjectURL(picked.url); }, [picked]);

  function geometry(nextZoom: number, x: number, y: number) {
    if (!natural) return null;
    return cropGeometry({ naturalWidth: natural.w, naturalHeight: natural.h, box: BOX, zoom: nextZoom / 100, offsetX: x, offsetY: y });
  }

  function choose(file: File | undefined) {
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type) || file.size === 0) {
      setError('Chọn ảnh JPG hoặc PNG.');
      return;
    }
    if (maxBytes && file.size > maxBytes) {
      setError(`Ảnh vượt quá ${maxMiB} MB. Hãy chọn ảnh nhẹ hơn.`);
      return;
    }
    setError('');
    clear();
    setPicked({ file, url: URL.createObjectURL(file) });
  }

  function onDown(event: PointerEvent<HTMLDivElement>) {
    drag.current = { id: event.pointerId, px: event.clientX, py: event.clientY, ox: offset.x, oy: offset.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function onMove(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    const g = geometry(zoom, start.ox + event.clientX - start.px, start.oy + event.clientY - start.py);
    if (g) setOffset({ x: g.clampedX, y: g.clampedY });
  }
  function onUp(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id === event.pointerId) drag.current = null;
  }
  function onZoom(value: number) {
    setZoom(value);
    const g = geometry(value, offset.x, offset.y);
    if (g) setOffset({ x: g.clampedX, y: g.clampedY });
  }

  async function save() {
    if (busy || !picked || !natural || !imgRef.current || !maxBytes) {
      if (!maxBytes) setError('Chưa tải được giới hạn dung lượng. Vui lòng thử lại sau giây lát.');
      return;
    }
    const g = geometry(zoom, offset.x, offset.y);
    if (!g) return;
    setBusy(true);
    setError('');
    try {
      const type = picked.file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const file = await cropToFile(imgRef.current, g, { type, maxBytes, name: type === 'image/png' ? 'avatar.png' : 'avatar.jpg' });
      await saveAvatar(file);
      close();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chưa lưu được ảnh đại diện.');
    } finally { setBusy(false); }
  }

  async function remove() {
    if (busy) return;
    setBusy(true);
    setError('');
    try { await deleteAvatar(); close(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Chưa gỡ được ảnh đại diện.'); }
    finally { setBusy(false); }
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') { event.stopPropagation(); if (!busy) close(); return; }
    if (event.key !== 'Tab') return;
    const items = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(focusable) ?? []);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const current = document.activeElement;
    if (event.shiftKey && (current === first || current === dialogRef.current)) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && current === last) { event.preventDefault(); first.focus(); }
  }

  function onFrameKey(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 30 : 10;
    const delta = event.key === 'ArrowLeft' ? [-step, 0] : event.key === 'ArrowRight' ? [step, 0]
      : event.key === 'ArrowUp' ? [0, -step] : event.key === 'ArrowDown' ? [0, step] : null;
    if (!delta || busy) return;
    event.preventDefault();
    const next = geometry(zoom, offset.x + delta[0], offset.y + delta[1]);
    if (next) setOffset({ x: next.clampedX, y: next.clampedY });
  }

  const g = geometry(zoom, offset.x, offset.y);
  const scale = natural ? (BOX / Math.min(natural.w, natural.h)) * (zoom / 100) : 1;
  const filePicker = (label: string, className: string) => <label className={`relative ${className} focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#2963cc]`}>
    {label}
    <input className="sr-only" type="file" accept="image/png,image/jpeg" disabled={busy} onChange={event => {
      const file = event.currentTarget.files?.[0];
      event.currentTarget.value = '';
      choose(file);
    }} />
  </label>;

  return <div className="relative w-full max-w-[296px]">
    <div role="img" aria-label={`Ảnh đại diện ${account.name}`}
      className={`box-border grid aspect-square w-full place-items-center overflow-hidden rounded-full border-[1.5px] border-solid ${line} bg-[var(--attempt-bg-e8e4fa,#E8E4FA)] font-serif text-[clamp(48px,28vw,96px)] font-bold tracking-tight text-[var(--attempt-text-5543b0,#5543B0)] sm:text-[96px]`}>
      <AvatarContent avatar={account.avatar} initials={account.initials} />
    </div>
    <button ref={triggerRef} type="button" aria-label="Đổi ảnh đại diện" aria-haspopup="dialog" onClick={() => setOpen(true)}
      className={`absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-full border-0 bg-[rgba(53,38,55,0.5)] p-0 text-[15px] font-semibold text-white opacity-0 transition-opacity hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 [@media(hover:none)]:bg-[rgba(53,38,55,0.38)] ${focusRing}`}>
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" />
      </svg>
      Đổi ảnh
    </button>
    {open && createPortal(
      <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-auto bg-[rgba(53,38,55,0.4)] p-4 backdrop-blur-sm"
        onMouseDown={event => { if (event.target === event.currentTarget && !busy) close(); }}>
        <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} onKeyDown={onKeyDown}
          className={`box-border flex max-h-full w-[420px] max-w-full flex-col gap-4 overflow-y-auto rounded-[20px] border-[1.5px] border-solid ${line} bg-[var(--attempt-bg-ffffff,#FFFFFF)] p-5 shadow-[0_1px_2px_rgba(53,38,55,0.04),0_8px_24px_rgba(53,38,55,0.12)] sm:p-6 ${ink} outline-none`}>
          <h2 id={titleId} className="m-0 font-serif text-xl font-semibold">Ảnh đại diện</h2>
          {!picked && <label className={`relative flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-[1.5px] border-dashed border-[#B5ADB7] bg-[var(--attempt-bg-fcfbf7,#FCFBF7)] px-4 py-9 text-center font-semibold focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#2963cc]`}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#2963CC" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16" /></svg>
            Chọn ảnh từ máy
            <span className={`text-[13px] font-normal ${muted}`}>JPG hoặc PNG{maxMiB ? `, tối đa ${maxMiB} MB` : ''}</span>
            <input className="sr-only" type="file" accept="image/png,image/jpeg" disabled={busy} onChange={event => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = '';
              choose(file);
            }} />
          </label>}
          {error && <div role="alert" className="rounded-xl bg-[var(--attempt-bg-fbdcd3,#FBDCD3)] px-3.5 py-2.5 text-sm text-[var(--attempt-text-c0412a,#C0412A)]">{error}</div>}
          {picked && <div className="flex flex-col items-center gap-3.5">
            <div onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
              tabIndex={0} role="group" aria-label="Khung cắt ảnh, dùng phím mũi tên để dịch chuyển ảnh" onKeyDown={onFrameKey}
              className={`relative h-[240px] w-[240px] max-w-full cursor-grab touch-none select-none overflow-hidden rounded-full border-[1.5px] border-solid ${line} bg-[var(--attempt-bg-f3f0ea,#F3F0EA)] active:cursor-grabbing ${focusRing}`}>
              <img ref={imgRef} src={picked.url} alt="" draggable={false}
                onLoad={event => setNatural({ w: event.currentTarget.naturalWidth, h: event.currentTarget.naturalHeight })}
                onError={() => { clear(); setError('Không mở được ảnh. Hãy chọn tệp JPG hoặc PNG khác.'); }}
                className="pointer-events-none absolute left-1/2 top-1/2 max-w-none"
                style={natural ? {
                  width: natural.w * scale, height: natural.h * scale,
                  transform: `translate(calc(-50% + ${g?.clampedX ?? 0}px), calc(-50% + ${g?.clampedY ?? 0}px))`,
                } : { visibility: 'hidden' }} />
            </div>
            <div className={`text-[13px] ${muted}`}>Kéo ảnh hoặc dùng phím mũi tên để căn chỉnh vị trí</div>
            <label className="flex w-full items-center gap-2.5 text-[13px] font-semibold">Thu phóng
              <input type="range" min={100} max={300} step={1} value={zoom} aria-label="Thu phóng ảnh" disabled={busy}
                onChange={event => onZoom(Number(event.currentTarget.value))} className="min-w-0 flex-1 accent-[#2963cc]" />
              <span className={`w-10 text-right tabular-nums font-normal ${muted}`}>{zoom}%</span>
            </label>
            {filePicker('Chọn ảnh khác', `inline-flex min-h-9 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-solid ${line} px-3.5 text-[13px] font-semibold`)}
          </div>}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {account.avatar && !picked
              ? <button type="button" disabled={busy} onClick={() => void remove()} className={`${pill} border-[#F1B3A3] bg-transparent text-[var(--attempt-text-c0412a,#C0412A)] ${focusRing}`}>{busy ? 'Đang gỡ…' : 'Gỡ ảnh'}</button>
              : <span />}
            <div className="flex gap-2.5">
              <button type="button" disabled={busy} onClick={close} className={`${pill} min-h-[38px] border-[#F1B3A3] bg-transparent text-[var(--attempt-text-c0412a,#C0412A)] ${focusRing}`}>Hủy</button>
              {picked && <button type="button" disabled={busy || !natural} onClick={() => void save()}
                className={`${pill} min-h-[38px] border-[var(--attempt-bg-352637,#352637)] bg-[var(--attempt-bg-352637,#352637)] text-[var(--attempt-bg-ffffff,#fff)] ${focusRing}`}>{busy ? 'Đang lưu…' : 'Lưu'}</button>}
            </div>
          </div>
        </div>
      </div>, document.body)}
  </div>;
}
