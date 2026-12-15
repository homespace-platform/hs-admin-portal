import { useEffect, useState } from "react";
import { ChevronDown, Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import adminListingService, { type ListingReport, type ReportDecision } from "@/services/admin-listing.service";
import type { PageResponse } from "@/types/api.type";
import { getApiErrorMessage } from "@/utils/apiError";
import ListingDetailModal from "./ListingDetailModal";
import ListingStatusBadge from "./ListingStatusBadge";

type Props = { reloadKey: number; onDecision: () => void };

export default function ListingReports({ reloadKey, onDecision }: Props) {
  const [open, setOpen] = useState(false);
  const [resolved, setResolved] = useState(false);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PageResponse<ListingReport>>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState<string>();
  const [action, setAction] = useState<{ id: string; decision: ReportDecision }>();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    adminListingService.reports(resolved, page, controller.signal).then((response) => {
      if (controller.signal.aborted) return;
      if (page > 1 && !response.result.length) {
        setPage(page - 1);
        return;
      }
      setData(response);
      setAction((current) => current && response.result.some((item) => item.id === current.id) ? current : undefined);
      setError("");
    }).catch((err) => {
      if (!controller.signal.aborted) setError(getApiErrorMessage(err, "Không tải được báo cáo. Hãy bấm Làm mới."));
    });
    return () => controller.abort();
  }, [resolved, page, reloadKey, open]);

  function select(done: boolean, nextPage = 1) {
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
    <section className="rounded-2xl border border-border bg-card text-sm text-foreground">
      <button type="button" disabled={busy} aria-expanded={open}
        className="flex w-full items-center gap-2 rounded-2xl px-4 py-3 text-left font-semibold hover:bg-muted/40"
        onClick={() => { if (open) select(false); setOpen(!open); }}>
        <Flag className="size-4 text-primary" /> Báo cáo tin đăng
        {!resolved && data && !error && (
          <span className="rounded-full bg-primary/10 px-2 py-1 text-xs text-primary">{data.totalElements} chờ xử lý</span>
        )}
        <ChevronDown className={`ml-auto size-4 ${open ? "rotate-180" : ""}`} />
      </button>
      {error && <p role="alert" className="px-4 pb-3 text-destructive">{error}</p>}
      {open && (
        <div className="space-y-3 px-4 pb-4">
          <div className="flex gap-2">
            {[false, true].map((done) => (
              <Button key={String(done)} size="sm" disabled={busy} aria-pressed={resolved === done}
                variant={resolved === done ? "default" : "outline"} onClick={() => { if (resolved !== done) select(done); }}>
                {done ? "Đã xử lý" : "Chờ xử lý"}
              </Button>
            ))}
          </div>
          {notice && <p role="status" className="text-sm font-medium">{notice}</p>}
          {!error && !data && <p>Đang tải báo cáo…</p>}
          {!error && data?.result.length === 0 && <p className="text-muted-foreground">Không có báo cáo trong mục này.</p>}
          {!error && data?.result.map((item) => (
            <article key={item.id} className="space-y-2 border-t border-border pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <button className="text-left font-semibold text-primary hover:underline" onClick={() => setPreview(item.listingId)}>
                  {item.title}
                </button>
                <ListingStatusBadge status={item.status} />
                <time className="text-xs text-muted-foreground">{new Date(item.reportedAt).toLocaleString("vi-VN")}</time>
              </div>
              <p className="whitespace-pre-wrap break-words">{item.reason}</p>
              {item.decision ? (
                <p className="break-words text-muted-foreground">
                  {item.decision === "VIOLATION" ? "Đã khóa tin" : "Đã bác báo cáo"} · {item.decisionNote}
                </p>
              ) : action?.id === item.id ? (
                <div className="space-y-2 rounded-xl bg-muted/40 p-3">
                  <label className="block font-medium">
                    {locking ? "Lý do khóa tin sẽ hiển thị cho chủ tin. Không ghi thông tin người báo cáo." : "Lý do bác báo cáo (nội bộ)"}
                    <textarea maxLength={1000} rows={2} value={note} disabled={busy}
                      onChange={(event) => setNote(event.target.value)}
                      className="mt-2 block w-full rounded-lg border border-border bg-background p-2 font-normal" />
                  </label>
                  {locking && <p>Khóa tin sẽ gỡ tin khỏi danh sách công khai và hủy lịch xem đang hoạt động.</p>}
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => setAction(undefined)}>Hủy</Button>
                    <Button size="sm" variant={locking ? "destructive" : "default"} disabled={busy || !note.trim()} onClick={decide}>
                      {busy ? "Đang lưu…" : locking ? "Xác nhận khóa tin" : "Xác nhận bác báo cáo"}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => setPreview(item.listingId)}>Xem tin</Button>
                  <Button size="sm" variant="outline" disabled={!!action} onClick={() => {
                    setNote(""); setNotice(""); setAction({ id: item.id, decision: "DISMISS" });
                  }}>Bác báo cáo</Button>
                  {item.status === "PUBLISHED" ? (
                    <Button size="sm" variant="destructive" disabled={!!action} onClick={() => {
                      setNote(""); setNotice(""); setAction({ id: item.id, decision: "VIOLATION" });
                    }}>Khóa tin vi phạm</Button>
                  ) : <span className="text-xs text-muted-foreground">Chỉ có thể khóa tin đang đăng công khai tại đây.</span>}
                </div>
              )}
            </article>
          ))}
          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-end gap-3">
              <Button size="sm" variant="outline" disabled={busy || page === 1} onClick={() => select(resolved, page - 1)}>Trước</Button>
              {page} / {data.totalPages}
              <Button size="sm" variant="outline" disabled={busy || !data.hasMore} onClick={() => select(resolved, page + 1)}>Tiếp</Button>
            </div>
          )}
        </div>
      )}
      {preview && <ListingDetailModal key={preview} isOpen listingId={preview} onClose={() => setPreview(undefined)} />}
    </section>
  );
}
