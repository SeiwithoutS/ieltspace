import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  formatNotificationTime, listNotifications, markAllNotificationsRead, markNotificationRead,
  type Notification, type NotificationPage, useNotificationCount,
} from "../../lib/notifications/notifications";
import { getAuthUser, navigate, useAuth } from "../../lib/auth/auth";
import { apiFetch } from "../../lib/shared/api";
import { type Role } from "../../lib/auth/account";
import { styleOf } from "../../lib/shared/styles";
import SegmentedTabs from "../shared/ui/SegmentedTabs";
import NotificationBadge from "./NotificationBadge";

type Filter = "all" | "unread";

// Đích mở khi bấm thông báo: báo cáo hỗ trợ đi thẳng tới hồ sơ; bài chấm hỏi backend; loại khác chỉ đánh dấu đã đọc.
async function resolveDestination(item: Notification, role: Role): Promise<string | undefined> {
  if (item.referenceType === "SUPPORT_REPORT" && item.referenceId && role !== "admin") {
    return `${role === "learner" ? "Profile" : "StaffProfile"}?report=${encodeURIComponent(item.referenceId)}`;
  }
  if (item.referenceType === "SKILL_ATTEMPT" || item.referenceType === "GRADING_REQUEST") {
    const result = await apiFetch<{ destination: string }>(`/notifications/${encodeURIComponent(item.id)}/target`);
    return result.destination;
  }
  return undefined;
}

const linkButton = "border:0;background:transparent;color:#2963CC;cursor:pointer;padding:4px;font:inherit";

function NotificationPanel({ role, onClose }: { role: Role; onClose: () => void }) {
  const userId = useAuth().user?.id;
  const unread = useNotificationCount();
  const panelFocus = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [revision, setRevision] = useState(0);
  const [page, setPage] = useState<NotificationPage>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const request = useRef(0);

  useEffect(() => {
    const current = ++request.current;
    setPage(undefined);
    setError("");
    if (!userId) return;
    listNotifications(filter === "unread").then((result) => {
      if (request.current === current) setPage(result);
    }).catch((failure: Error) => {
      if (request.current === current) setError(failure.message);
    });
    return () => { request.current++; };
  }, [filter, revision, userId]);

  useEffect(() => { panelFocus.current?.focus(); }, []);

  function markReadLocal(id?: string) {
    const readAt = new Date().toISOString();
    setPage((current) => current && {
      ...current,
      items: current.items.map((item) => (!id || item.id === id) && !item.readAt ? { ...item, readAt } : item),
    });
  }

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await action();
      if (getAuthUser()?.id === userId) setError("");
    } catch (failure) {
      if (getAuthUser()?.id === userId) setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function open(item: Notification) {
    void run(async () => {
      if (!item.readAt) {
        await markNotificationRead(item.id);
        if (getAuthUser()?.id === userId) markReadLocal(item.id);
      }
      const destination = await resolveDestination(item, role);
      if (getAuthUser()?.id !== userId) return;
      if (destination) {
        onClose();
        navigate(destination);
      }
    });
  }

  async function loadMore() {
    if (!page?.nextCursor || busy) return;
    const current = request.current;
    setBusy(true);
    try {
      const next = await listNotifications(filter === "unread", page.nextCursor);
      if (request.current === current) setPage({ items: [...page.items, ...next.items], nextCursor: next.nextCursor });
    } catch (failure) {
      if (request.current === current) setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const hasUnread = (unread ?? 0) > 0 || page?.items.some((item) => item.readAt === null);
  return (
    <>
      <div style={styleOf("padding:8px 10px 6px;display:flex;align-items:center;gap:10px")}>
        <div ref={panelFocus} tabIndex={-1} style={styleOf("flex:1;font-size:16px;font-weight:600;outline:none")}>Thông báo</div>
        <button
          type="button"
          disabled={!hasUnread || busy}
          onClick={() => void run(async () => { await markAllNotificationsRead(); markReadLocal(); })}
          style={styleOf(linkButton + ";font-size:13px;font-weight:600;opacity:" + (!hasUnread || busy ? "0.5" : "1"))}
        >
          Đánh dấu tất cả đã đọc
        </button>
      </div>
      <div style={styleOf("padding:0 10px 8px")}>
        <SegmentedTabs<Filter>
          label="Lọc thông báo"
          value={filter}
          onChange={setFilter}
          options={[{ value: "all", label: "Tất cả" }, { value: "unread", label: "Chưa đọc" }]}
        />
      </div>
      <div style={styleOf("max-height:min(420px,60vh);overflow-y:auto;display:flex;flex-direction:column;gap:2px")}>
        {error && (
          <p role="alert" style={styleOf("margin:0;padding:8px 12px;font-size:13px;color:#E5604A")}>
            {error}
            <button type="button" style={styleOf(linkButton)} onClick={() => setRevision((value) => value + 1)}>Thử lại</button>
          </p>
        )}
        {!page && !error && <p role="status" style={styleOf("margin:0;padding:16px 12px;font-size:14px;color:#706473")}>Đang tải thông báo…</p>}
        {page?.items.map((item) => {
          const isUnread = item.readAt === null;
          return (
            <button
              key={item.id}
              type="button"
              disabled={busy}
              onClick={() => open(item)}
              style={styleOf(
                "display:flex;gap:10px;align-items:flex-start;text-align:left;width:100%;padding:10px 12px;border-radius:10px;border:0;font:inherit;color:#352637;cursor:pointer;background:" +
                  (isUnread ? "linear-gradient(135deg, #E3ECFD 0%, #E6F3EC 100%)" : "transparent"),
              )}
            >
              <span
                aria-label={isUnread ? "Chưa đọc" : "Đã đọc"}
                style={styleOf("width:8px;height:8px;flex:0 0 8px;border-radius:50%;margin-top:7px;background:" + (isUnread ? "#E5604A" : "transparent"))}
              />
              <span style={styleOf("flex:1;min-width:0;display:block")}>
                <span style={styleOf("display:block;font-size:14px;line-height:1.4;font-weight:" + (isUnread ? "700" : "500"))}>{item.title}</span>
                {item.content && (
                  <span style={styleOf("display:block;font-size:13px;color:#706473;white-space:pre-wrap;overflow-wrap:anywhere")}>{item.content}</span>
                )}
                <span style={styleOf("display:block;font-size:12px;color:#706473;margin-top:2px")}>{formatNotificationTime(item.createdAt)}</span>
              </span>
            </button>
          );
        })}
        {page?.nextCursor && (
          <div style={styleOf("padding:4px 12px")}>
            <button type="button" disabled={busy} style={styleOf(linkButton)} onClick={() => void loadMore()}>Xem thêm</button>
          </div>
        )}
        {page?.items.length === 0 && (
          <p role="status" style={styleOf("margin:0;padding:20px 12px;text-align:center;font-size:14px;color:#706473")}>
            {filter === "unread" ? "Bạn đã đọc tất cả thông báo." : "Chưa có thông báo."}
          </p>
        )}
      </div>
    </>
  );
}

type NotificationMenuProps = {
  role: Role;
  buttonClassName?: string;
  buttonStyle?: string;
  iconSize?: number;
  badgeClassName?: string;
  badgeStyle?: string;
  label?: string;
};

// Nút chuông + pop-up thông báo neo dưới nút (mẫu menu tài khoản trong canvas), dùng chung cho cả ba vai trò.
export default function NotificationMenu({
  role, buttonClassName, buttonStyle, iconSize = 19, badgeClassName, badgeStyle, label = "Thông báo",
}: NotificationMenuProps) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const [anchor, setAnchor] = useState<{ top: number; right: number }>();

  function close() {
    setOpen(false);
    button.current?.focus();
  }

  useLayoutEffect(() => {
    if (!open) return;
    function place() {
      const rect = button.current?.getBoundingClientRect();
      if (rect) setAnchor({ top: rect.bottom + 10, right: Math.max(12, window.innerWidth - rect.right) });
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      close();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div style={styleOf("position:relative")}>
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={label}
        className={buttonClassName}
        style={buttonStyle ? styleOf(buttonStyle) : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        <NotificationBadge className={badgeClassName} style={badgeStyle ? styleOf(badgeStyle) : undefined} />
      </button>
      {open && anchor && createPortal(
        <>
          <div onClick={close} style={styleOf("position:fixed;inset:0;z-index:1000")} />
          <div
            id={panelId}
            role="dialog"
            aria-label="Thông báo"
            style={{
              ...styleOf(
                "position:fixed;z-index:1001;width:min(380px,calc(100vw - 24px));box-sizing:border-box;background:#FFFFFF;color:#352637;border:1.5px solid #D6D4D0;border-radius:18px;box-shadow:0 1px 2px rgba(53, 38, 55, 0.04), 0 8px 24px rgba(53, 38, 55, 0.07);padding:8px;font-family:'Inter', 'Be Vietnam Pro', 'Segoe UI', system-ui, sans-serif;font-size:15px;line-height:1.6",
              ),
              top: anchor.top,
              right: anchor.right,
            }}
          >
            <NotificationPanel role={role} onClose={() => setOpen(false)} />
          </div>
        </>,
        document.body,
      )}
    </div>
  );
}
