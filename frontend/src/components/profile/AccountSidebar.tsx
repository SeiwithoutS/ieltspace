import { useState, type FormEvent } from 'react';
import type { Account } from '../../lib/auth/account';
import { logout } from '../../lib/auth/auth';
import { saveDisplayName } from '../../lib/auth/profile-api';
import type { useLearningProgress } from '../../lib/learner/study-overview';
import { PasswordSettings } from '../account/ProfileDetails';
import AvatarEditor from './AvatarEditor';
import CheckInCard from './CheckInCard';

type AccountSidebarProps = { account: Account; progress: ReturnType<typeof useLearningProgress> };

const line = 'border-[var(--attempt-line-d6d4d0,#D6D4D0)]';
const ring = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2963cc]';
const outline = `box-border inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full border-[1.5px] border-solid ${line} bg-[var(--attempt-bg-ffffff,#FFFFFF)] px-3.5 text-sm font-semibold text-[var(--attempt-text-352637,#352637)] disabled:cursor-not-allowed disabled:opacity-50 ${ring}`;
const danger = `box-border inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-solid border-[#F1B3A3] bg-[var(--attempt-bg-ffffff,#FFFFFF)] px-3.5 text-sm font-semibold text-[var(--attempt-text-c0412a,#C0412A)] disabled:cursor-not-allowed disabled:opacity-50 ${ring}`;
const solid = `box-border inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-solid border-[var(--attempt-bg-352637,#352637)] bg-[var(--attempt-bg-352637,#352637)] px-4 text-sm font-semibold text-[var(--attempt-bg-ffffff,#fff)] disabled:cursor-not-allowed disabled:opacity-50 ${ring}`;

export default function AccountSidebar({ account, progress }: AccountSidebarProps) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const displayName = String(new FormData(event.currentTarget).get('displayName') ?? '').trim();
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      await saveDisplayName(displayName);
      setEditing(false);
      setSaved(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chưa lưu được tên hiển thị.');
    } finally { setBusy(false); }
  }

  return <aside aria-label="Thông tin cá nhân" className="flex min-w-0 flex-col gap-4 basis-full md:min-w-60 md:basis-[296px] md:flex-[0_1_296px]">
    <AvatarEditor account={account} />
    {editing
      ? <form className="grid gap-3" onSubmit={event => void submit(event)}>
        <label className="grid gap-1.5 text-[13px] font-semibold">Tên hiển thị
          <input name="displayName" defaultValue={account.name} minLength={2} maxLength={100} required autoFocus disabled={busy}
            className="box-border min-h-11 w-full rounded-[10px] border-[1.5px] border-solid border-[#8E8392] bg-[var(--attempt-bg-ffffff,#FFFFFF)] px-3 py-2 text-[15px] font-normal text-[var(--attempt-text-352637,#352637)]" />
        </label>
        <div className="flex gap-2">
          <button type="submit" disabled={busy} className={solid}>{busy ? 'Đang lưu…' : 'Lưu'}</button>
          <button type="button" disabled={busy} className={danger} onClick={() => { setEditing(false); setError(''); }}>Hủy</button>
        </div>
      </form>
      : <div>
        <h1 className="m-0 break-words font-serif text-[28px] font-semibold leading-tight tracking-tight [overflow-wrap:anywhere]">{account.name}</h1>
        <div className="mt-0.5 text-[15px] text-[var(--attempt-text-706473,#706473)]">Người học</div>
      </div>}
    {error && <p role="alert" className="m-0 rounded-xl bg-[var(--attempt-bg-fbdcd3,#FBDCD3)] px-3.5 py-2.5 text-sm text-[var(--attempt-text-c0412a,#C0412A)]">{error}</p>}
    <div className="flex items-center gap-2.5 text-sm [overflow-wrap:anywhere]">
      <span className="inline-flex text-[var(--attempt-text-706473,#706473)]" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>
      </span>
      {account.email || 'Chưa có email'}
    </div>
    {!editing && <button type="button" className={outline} onClick={() => { setSaved(false); setEditing(true); }}>Chỉnh sửa hồ sơ</button>}
    {saved && <p role="status" className="m-0 rounded-xl bg-[var(--attempt-bg-dcede2,#DCEDE2)] px-3.5 py-2.5 text-sm text-[var(--attempt-text-24543d,#24543D)]">Đã lưu tên hiển thị.</p>}
    <PasswordSettings stacked />
    <CheckInCard progress={progress} />
    <button type="button" onClick={() => void logout()}
      className={`mt-2 inline-flex cursor-pointer items-center gap-2.5 self-start rounded-lg border-0 bg-transparent p-1 text-base font-semibold text-[var(--attempt-text-c0412a,#C0412A)] ${ring}`}>
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9" /></svg>
      Đăng xuất
    </button>
  </aside>;
}
