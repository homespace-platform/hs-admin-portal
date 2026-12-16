import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, ArrowUpRight, Bell, Building2, CalendarClock, CheckCheck, ClipboardList,
  CreditCard, FileSignature, KeyRound, Loader2, MailOpen, MessageCircle, Newspaper,
  RefreshCw, ShieldCheck, Tag, Trash2,
} from "lucide-react";
import { usePersonalNotifications } from "@/features/notifications/personalNotificationContext";
import { personalNotificationPath, personalNotificationService as service, type PersonalNotification } from "@/services/personal-notification.service";

const categories = new Map<string, [typeof Bell, string]>([
  ["SYSTEM", [Bell, "Hệ thống"]], ["ACCOUNT", [ShieldCheck, "Tài khoản"]],
  ["LISTING", [Building2, "Tin đăng"]], ["APPOINTMENT", [CalendarClock, "Lịch xem nhà"]],
  ["RENTAL_REQUEST", [KeyRound, "Yêu cầu thuê"]], ["PRICE_NEGOTIATION", [Tag, "Đề xuất giá"]],
  ["CONTRACT", [FileSignature, "Hợp đồng"]], ["PAYMENT", [CreditCard, "Thanh toán"]],
  ["CHAT", [MessageCircle, "Tin nhắn"]], ["NEWS", [Newspaper, "Tin tức"]],
]);
const toolbarButton = "inline-flex min-h-9 items-center gap-2 rounded-xl border border-border bg-card px-3 text-xs font-semibold shadow-sm hover:bg-muted disabled:opacity-50";
const detailLink = "inline-flex min-h-9 items-center gap-1 text-primary hover:underline";

export default function PersonalNotificationsPage() {
  const { owner, version, refresh, count } = usePersonalNotifications();
  const [snapshot, setSnapshot] = useState<{ owner: string; items: PersonalNotification[]; cursor: string | null } | null>(null);
  const [error, setError] = useState(""), [loading, setLoading] = useState(false), [busy, setBusy] = useState(false);
  const generation = useRef(0), mutex = useRef(false);
  const mine = snapshot?.owner === owner ? snapshot : null;
  useEffect(() => {
    const scope = generation, token = ++scope.current, request = new AbortController();
    if (owner) void service.feed(undefined, request.signal).then(page => {
      if (scope.current === token) { setSnapshot({ owner, items: page.items, cursor: page.hasMore ? page.nextCursor : null }); setError(""); }
    }).catch(() => { if (scope.current === token) setError("Không tải được thông báo. Hãy thử lại."); });
    return () => { scope.current++; request.abort(); };
  }, [owner, version]);
  async function more() {
    if (!owner || !mine?.cursor || mutex.current) return;
    const token = generation.current; mutex.current = true; setLoading(true);
    try {
      const page = await service.feed(mine.cursor);
      if (generation.current === token) setSnapshot(previous => previous?.owner === owner ? { owner, items: [...previous.items, ...page.items.filter(item => !previous.items.some(old => old.id === item.id))], cursor: page.hasMore ? page.nextCursor : null } : previous);
    } catch { if (generation.current === token) setError("Không tải được trang tiếp theo."); }
    finally { mutex.current = false; setLoading(false); }
  }
  async function mutate(action: () => Promise<unknown>) {
    if (!owner || mutex.current) return;
    const token = generation.current; mutex.current = true; setBusy(true);
    try { await action(); if (generation.current === token) { setError(""); refresh(); } }
    catch { if (generation.current === token) setError("Thao tác chưa hoàn tất. Hãy thử lại."); }
    finally { mutex.current = false; setBusy(false); }
  }
  return <section className="w-full max-w-5xl space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight">Thông báo cá nhân</h1>
          {owner && count != null && count > 0 && (
            <span className="rounded-full bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white">{count} chưa đọc</span>
          )}
        </div>
        <Link to="/notifications" className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
          <ClipboardList size={16} aria-hidden /> Hàng chờ duyệt tin đăng <ArrowRight size={14} aria-hidden />
        </Link>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={toolbarButton} onClick={refresh}><RefreshCw size={15} aria-hidden />Tải lại</button>
        <button type="button" className={toolbarButton} disabled={!owner || busy} onClick={() => void mutate(service.readAll)}>
          <CheckCheck size={17} className="text-primary" aria-hidden />Đọc tất cả
        </button>
      </div>
    </header>
    {error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{error}</p>}
    {(!owner || (!mine && !error)) ? (
      <p role="status" className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
        <Loader2 className="size-5 animate-spin text-primary" aria-hidden />
        {owner ? "Đang tải thông báo…" : "Đang xác nhận tài khoản quản trị."}
      </p>
    ) : mine?.items.length === 0 ? (
      <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card py-14 text-sm text-muted-foreground">
        <Bell className="size-10 rounded-xl bg-primary/10 p-2 text-primary" aria-hidden />Chưa có thông báo.
      </div>
    ) : null}
    {!!mine?.items.length && <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {mine.items.map(item => {
        const path = personalNotificationPath(item, !!owner);
        const [Icon, category] = categories.get(item.category) ?? [Bell, "Thông báo"];
        const markRead = () => { if (!item.readAt) void mutate(() => service.read(item.id)); };
        return <li key={item.id} className={`flex gap-3 p-4 transition-colors sm:gap-4 sm:p-5 ${item.readAt ? "hover:bg-muted/40" : "bg-primary/5 hover:bg-primary/10"}`}>
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary sm:size-11">
            <Icon size={20} strokeWidth={1.7} aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
              <span className="inline-flex items-center gap-2 font-semibold text-primary">
                {category}
                {!item.readAt && <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2 py-0.5 text-[11px]">
                  <span className="size-1.5 rounded-full bg-primary" />Chưa đọc
                </span>}
              </span>
              <time className="text-muted-foreground" dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString("vi-VN")}</time>
            </div>
            <h2 className="mt-1.5 text-base font-semibold [overflow-wrap:anywhere]">{item.title}</h2>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">{item.body}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold">
              {path && (path.startsWith("http")
                ? <a href={path} className={detailLink} onClick={markRead}>Xem chi tiết <ArrowUpRight size={15} aria-hidden /></a>
                : <Link to={path} className={detailLink} onClick={markRead}>Xem chi tiết <ArrowRight size={15} aria-hidden /></Link>)}
              {!item.readAt && <button type="button" disabled={busy} onClick={markRead}
                className="inline-flex min-h-9 items-center gap-1.5 text-muted-foreground hover:text-primary disabled:opacity-50">
                <MailOpen size={15} aria-hidden />Đánh dấu đã đọc
              </button>}
              <button type="button" disabled={busy} onClick={() => void mutate(() => service.remove(item.id))}
                className="ml-auto inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-50">
                <Trash2 size={15} aria-hidden />Xóa
              </button>
            </div>
          </div>
        </li>;
      })}
    </ul>}
    {mine?.cursor && <div className="flex justify-center"><button type="button" className={toolbarButton} disabled={loading || busy} onClick={() => void more()}>
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}{loading ? "Đang tải…" : "Xem thêm"}
    </button></div>}
  </section>;
}
