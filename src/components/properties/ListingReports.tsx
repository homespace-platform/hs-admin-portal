import { useEffect, useState } from "react";
import { ChevronDown, Eye, Flag, LockKeyhole, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import adminListingService, { type ListingReport, type ReportDecision } from "@/services/admin-listing.service";
import type { PageResponse } from "@/types/api.type";
import { getApiErrorMessage } from "@/utils/apiError";
import ListingDetailModal from "./ListingDetailModal";
import ListingStatusBadge from "./ListingStatusBadge";

type Props = { reloadKey: number; onDecision: () => void };

export default function ListingReports({ reloadKey, onDecision }: Props) {
  const [expanded, setExpanded] = useState<boolean>();
  const [focusVersion, setFocusVersion] = useState(0);
  const [resolved, setResolved] = useState(false);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PageResponse<ListingReport>>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState<string>();
  const [action, setAction] = useState<{ id: string; decision: ReportDecision }>();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const open = expanded ?? Boolean(data?.totalElements || notice);

  useEffect(() => {
    if (action || preview || resolved) return;
    const refresh = () => setFocusVersion((version) => version + 1);
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [action, preview, resolved]);

  useEffect(() => {
    const controller = new AbortController();
    adminListingService.reports(resolved, page, controller.signal).then((response) => {
      if (controller.signal.aborted) return;
      if (page > 1 && !response.result.length) {
        setPage(page - 1);
        return;
      }
      setData(response);
      setAction((current) => current && response.result.some((item) =>
        item.id === current.id && !item.decision && !item.decisionBlockedReason) ? current : undefined);
      setError("");
    }).catch((err) => {
      if (!controller.signal.aborted) setError(getApiErrorMessage(err, "Không tải được báo cáo. Hãy bấm Làm mới."));
    });
    return () => controller.abort();
  }, [resolved, page, reloadKey, expanded, focusVersion]);

  function select(done: boolean, nextPage = 1, show = true) {
    setExpanded(show);
    setResolved(done);
    setPage(nextPage);
    setData(undefined);
    setAction(undefined);
    setNotice("");
    setError("");
  }

  async function decide() {
    if (!action || !note.trim() || busy) return;
    setBusy(true);
    try {
      await adminListingService.decideReport(action.id, action.decision, note.trim());
      setNotice(action.decision === "VIOLATION" ? "Đã khóa tin vi phạm." : "Đã bác báo cáo và giữ nguyên trạng thái tin.");
      setAction(undefined);
      setData(undefined);
      onDecision();
    } catch (err) {
      setNotice(getApiErrorMessage(err, "Chưa thể xử lý. Vui lòng làm mới danh sách."));
    } finally {
      setBusy(false);
    }
  }

  const locking = action?.decision === "VIOLATION";
  return (
    <section className="rounded-2xl border border-border bg-card text-sm text-foreground shadow-2xs">
      <button type="button" disabled={busy} aria-expanded={open}
        className="flex w-full cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 text-left font-semibold hover:bg-muted/40 focus-visible:outline-primary sm:px-5"
        onClick={() => select(false, 1, !open)}>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-200">
          <Flag aria-hidden="true" className="size-5 fill-current" />
        </span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-base font-bold">
          Báo cáo tin đăng
          {!resolved && data && !error && (
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${data.totalElements
              ? "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200"
              : "bg-muted text-muted-foreground"}`}>
              {data.totalElements} chờ xử lý
            </span>
          )}
        </span>
        <span className="ml-auto flex shrink-0 items-center gap-1 text-primary">
          <span className="hidden sm:inline">{open ? "Thu gọn" : "Xem báo cáo"}</span>
          <ChevronDown aria-hidden="true" className={`size-5 ${open ? "rotate-180" : ""}`} />
        </span>
      </button>
      {error && <p role="alert" className="px-4 pb-3 text-destructive">{error}</p>}
      {open && (
        <div className="space-y-3 px-4 pb-4 sm:px-5">
          <div className="flex gap-2 border-b border-border pb-3">
            {[false, true].map((done) => (
              <Button key={String(done)} className="min-h-11 flex-1 rounded-xl px-4 sm:flex-none" disabled={busy} aria-pressed={resolved === done}
                variant={resolved === done ? "default" : "outline"} onClick={() => { if (resolved !== done) select(done); }}>
                {done ? "Đã xử lý" : "Chờ xử lý"}
              </Button>
            ))}
          </div>
          {notice && <p role="status" className="text-sm font-medium">{notice}</p>}
          {!error && !data && <p>Đang tải báo cáo…</p>}
          {!error && data?.result.length === 0 && <p className="text-muted-foreground">Không có báo cáo trong mục này.</p>}
          {!error && data?.result.map((item) => (
            <article key={item.id} className="grid items-center gap-4 rounded-xl border border-border p-4 xl:grid-cols-[minmax(0,1fr)_auto]">
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button className="cursor-pointer text-left text-base font-semibold wrap-anywhere hover:text-primary hover:underline" onClick={() => setPreview(item.listingId)}>
                    {item.title}
                  </button>
                  <ListingStatusBadge status={item.status} />
                </div>
                <time dateTime={item.reportedAt} className="block text-xs text-muted-foreground">
                  Gửi lúc {new Date(item.reportedAt).toLocaleString("vi-VN")}
                </time>
                <div className="rounded-lg bg-muted/60 px-3 py-2">
                  <p className="text-xs font-semibold text-muted-foreground">Lý do báo cáo</p>
                  <p className="mt-1 whitespace-pre-wrap wrap-anywhere leading-relaxed">{item.reason}</p>
                </div>
              </div>
              {item.decision ? (
                <p className="whitespace-pre-wrap wrap-anywhere xl:max-w-sm">
                  <strong className="block">{item.decision === "VIOLATION" ? "Đã khóa tin" : "Đã bác báo cáo"}</strong>
                  {item.decisionNote}
                </p>
              ) : item.decisionBlockedReason ? (
                <div className="space-y-2 xl:max-w-sm">
                  <p className="rounded-lg bg-amber-50 p-3 text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                    {item.decisionBlockedReason}
                  </p>
                  <Button className="min-h-11 px-4" variant="outline" onClick={() => setPreview(item.listingId)}>
                    <Eye aria-hidden="true" /> Xem tin
                  </Button>
                </div>
              ) : action?.id === item.id ? (
                <div className="col-span-full space-y-3 border-t border-border pt-3">
                  <label className="block font-medium">
                    {locking ? "Lý do khóa tin sẽ hiển thị cho chủ tin. Không ghi thông tin người báo cáo." : "Lý do bác báo cáo (nội bộ)"}
                    <textarea maxLength={1000} rows={2} value={note} disabled={busy}
                      onChange={(event) => setNote(event.target.value)}
                      className="mt-2 block w-full rounded-lg border border-border bg-background p-2 font-normal" />
                  </label>
                  {locking && <p>Khóa tin sẽ gỡ tin khỏi danh sách công khai và hủy lịch xem đang hoạt động.</p>}
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button className="min-h-11 px-4" variant="outline" disabled={busy} onClick={() => setAction(undefined)}>Hủy</Button>
                    <Button className={locking ? "min-h-11 bg-rose-700 px-4 text-white hover:bg-rose-800" : "min-h-11 px-4"} disabled={busy || !note.trim()} onClick={decide}>
                      {busy ? "Đang lưu…" : locking ? "Xác nhận khóa tin" : "Xác nhận bác báo cáo"}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2 xl:max-w-md">
                  <Button className="min-h-11 flex-1 px-4 sm:flex-none" onClick={() => setPreview(item.listingId)}>
                    <Eye aria-hidden="true" /> Xem tin
                  </Button>
                  <Button className="min-h-11 flex-1 px-4 sm:flex-none" variant="outline" disabled={!!action} onClick={() => {
                    setNote(""); setNotice(""); setAction({ id: item.id, decision: "DISMISS" });
                  }}><ShieldCheck aria-hidden="true" /> Bác báo cáo</Button>
                  {item.status === "PUBLISHED" ? (
                    <Button className="min-h-11 w-full border-rose-200 bg-rose-50 px-4 text-rose-800 hover:bg-rose-100 hover:text-rose-900 sm:w-auto dark:border-rose-800 dark:bg-rose-950 dark:text-rose-200 dark:hover:bg-rose-900 dark:hover:text-rose-100" variant="outline" disabled={!!action} onClick={() => {
                      setNote(""); setNotice(""); setAction({ id: item.id, decision: "VIOLATION" });
                    }}><LockKeyhole aria-hidden="true" /> Khóa tin vi phạm</Button>
                  ) : <span className="text-xs text-muted-foreground">Chỉ có thể khóa tin đang đăng công khai tại đây.</span>}
                </div>
              )}
            </article>
          ))}
          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-end gap-3">
              <Button className="min-h-11" variant="outline" disabled={busy || page === 1} onClick={() => select(resolved, page - 1)}>Trước</Button>
              {page} / {data.totalPages}
              <Button className="min-h-11" variant="outline" disabled={busy || !data.hasMore} onClick={() => select(resolved, page + 1)}>Tiếp</Button>
            </div>
          )}
        </div>
      )}
      {preview && <ListingDetailModal key={preview} isOpen listingId={preview} onClose={() => setPreview(undefined)} />}
    </section>
  );
}
