import { useState, type FormEvent, type ReactNode } from 'react';
import { changePassword } from '../../lib/auth/auth';
import { getPasswordOptions, sendPasswordSetupEmail } from '../../lib/auth/profile-api';

const border = 'border-[var(--attempt-line-d6d4d0,#D6D4D0)]';
const row = `flex flex-wrap items-center justify-between gap-3 py-3 border-0 border-t border-solid ${border}`;
const muted = 'text-[var(--attempt-text-706473,#706473)]';
const action = `min-h-9 px-4 rounded-full border border-solid ${border} bg-transparent text-inherit text-sm font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed`;
const staffAction = `inline-flex min-h-11 items-center gap-2 rounded-full border border-solid ${border} bg-[var(--attempt-bg-ffffff)] px-5 text-sm font-semibold text-inherit cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed`;
const input = `min-h-10 w-full max-w-sm box-border px-3 rounded-lg border border-solid ${border} bg-transparent text-inherit text-sm`;

type Feedback = { text: string; error?: boolean };

function Status({ value }: { value: Feedback | null }) {
  if (!value) return null;
  return <p role={value.error ? 'alert' : 'status'} className="m-0 text-sm">{value.text}</p>;
}

export function PasswordSettings({ staffActions, stacked = false }: { staffActions?: ReactNode; stacked?: boolean }) {
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<Awaited<ReturnType<typeof getPasswordOptions>>>();
  const [busy, setBusy] = useState<'change' | 'email' | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  async function showForm() {
    setOpen(true);
    setOptions(undefined);
    setFeedback(null);
    try {
      setOptions(await getPasswordOptions());
    } catch (error) {
      setFeedback({ text: error instanceof Error ? error.message : 'Chưa tải được phương thức đăng nhập.', error: true });
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const currentPassword = String(data.get('currentPassword') ?? '');
    const newPassword = String(data.get('newPassword') ?? '');
    if (newPassword !== data.get('confirmation')) {
      setFeedback({ text: 'Mật khẩu nhập lại chưa khớp.', error: true });
      return;
    }
    setBusy('change');
    setFeedback(null);
    try {
      const code = String(data.get('authenticatorCode') ?? '') || undefined;
      await changePassword(currentPassword, newPassword, code);
    } catch (error) {
      setFeedback({ text: error instanceof Error ? error.message : 'Chưa đổi được mật khẩu.', error: true });
    } finally { setBusy(null); }
  }

  async function sendSetup() {
    if (busy) return;
    setBusy('email');
    setFeedback(null);
    try {
      const { message } = await sendPasswordSetupEmail();
      setFeedback({ text: message });
    } catch (error) {
      setFeedback({ text: error instanceof Error ? error.message : 'Chưa gửi được liên kết.', error: true });
    } finally { setBusy(null); }
  }

  const staffLayout = stacked || !!staffActions;
  const toggle = <button type="button" className={staffLayout ? staffAction : action}
    aria-expanded={open} disabled={!!busy} onClick={() => open ? setOpen(false) : void showForm()}>
    {staffLayout && <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>}
    {open ? 'Đóng' : 'Đổi mật khẩu'}
  </button>;

  return <div className={staffLayout ? 'grid gap-3' : row}>
    {staffLayout
      ? <div className="flex flex-wrap items-start gap-2.5">{toggle}{staffActions}</div>
      : <><span className={muted}>Mật khẩu</span>{toggle}</>}
    {open && <div className="w-full grid gap-3">
      {options?.google && <div className="grid gap-2 justify-items-start">
        <p className="m-0 text-sm">Bạn có thể tiếp tục dùng Google. Nếu chưa có mật khẩu IELTSpace, hãy thiết lập qua email đã xác minh.</p>
        {options.canSendSetupEmail
          ? <button type="button" className={action} disabled={!!busy} onClick={() => void sendSetup()}>{busy === 'email' ? 'Đang gửi…' : 'Gửi email thiết lập mật khẩu'}</button>
          : <p className={`m-0 text-sm ${muted}`}>Tài khoản chưa có email xác minh để nhận liên kết.</p>}
      </div>}
      <form className="grid gap-3" onSubmit={submit}>
        <fieldset disabled={!!busy} className="m-0 p-0 border-0 grid gap-2 min-w-0 justify-items-start">
          <label className="grid gap-1 w-full text-sm">Mật khẩu hiện tại
            <input name="currentPassword" type="password" autoComplete="current-password" maxLength={128} required className={input} />
          </label>
          <label className="grid gap-1 w-full text-sm">Mật khẩu mới
            <input name="newPassword" type="password" autoComplete="new-password" minLength={8} maxLength={128} required className={input} />
          </label>
          <label className="grid gap-1 w-full text-sm">Nhập lại mật khẩu mới
            <input name="confirmation" type="password" autoComplete="new-password" maxLength={128} required className={input} />
          </label>
          {options?.authenticator && <label className="grid gap-1 w-full text-sm">Mã Google Authenticator
            <input name="authenticatorCode" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}"
              maxLength={6} required className={input} />
          </label>}
          <button type="submit" className={action}>{busy === 'change' ? 'Đang cập nhật…' : 'Lưu mật khẩu mới'}</button>
        </fieldset>
      </form>
      <Status value={feedback} />
    </div>}
  </div>;
}
