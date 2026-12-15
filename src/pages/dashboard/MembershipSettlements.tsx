import { useState } from "react";
import { toast } from "sonner";
import { QueryFeedback, Section } from "@/components/dashboard/DashboardParts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDashboardData } from "@/hooks/useDashboardData";
import axiosClient from "@/lib/axios-client";
import { getApiErrorMessage } from "@/utils/userUtils";
import type { ApiResponse } from "@/types/api.type";

const states = {
  REFUND_PENDING: "Chờ hoàn tiền",
  VERIFIED: "Đã xác minh, chờ cấp quyền",
  ACTIVATED: "Đã cấp quyền, chờ đồng bộ",
  COMPENSATING: "Đang ghi nhận khoản cần hoàn",
  REFUND_RECORDED: "Đã hoàn, chờ đồng bộ",
  COMPENSATED: "Đã hoàn và đồng bộ",
  COMPLETED: "Đã hoàn tất",
};
type State = keyof typeof states;
type Saga = {
  id: string;
  orderId: string;
  provider: string;
  transactionNo: string;
  amountVnd: number;
  state: State;
  updatedAt: string;
  attempts: number;
  nextAttemptAt?: string;
  refundReference?: string;
  notificationEventId?: string;
  notificationStoredAt?: string;
};
const base = "/api/v1/admin/membership-sagas";

export default function MembershipSettlements({ onChange }: { onChange: () => void }) {
  const [state, setState] = useState<State>("REFUND_PENDING");
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const query = useDashboardData<Saga[]>(base + "?state=" + state + "&page=" + page);

  async function submit(row: Saga, reference?: string) {
    if (busy) return;
    setBusy(true);
    try {
      const action = reference ? "confirm-refund" : "retry";
      const { data } = await axiosClient.post<ApiResponse<Saga>>(
        base + "/" + row.id + "/" + action,
        reference ? { reference } : undefined,
      );
      if (data.result.state === row.state) toast.warning("Chưa đồng bộ được. Kiểm tra lại sau.");
      else toast.success(states[data.result.state]);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Hãy tải lại trạng thái giao dịch trước khi thử lại."));
    } finally {
      query.refresh();
      onChange();
      setBusy(false);
    }
  }

  return (
    <Section title="Giao dịch hội viên" action={
      <Button variant="outline" disabled={busy || query.loading} onClick={query.refresh}>Làm mới</Button>
    }>
      <select aria-label="Trạng thái giao dịch hội viên" value={state} disabled={busy}
        className="max-w-full rounded-lg border bg-background px-3 py-2 text-sm"
        onChange={(event) => { setState(event.target.value as State); setPage(0); }}>
        {Object.entries(states).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
      <QueryFeedback loading={query.loading} error={query.error} />
      {query.data?.length === 0 && <p className="mt-4 text-sm text-muted-foreground">Không có giao dịch ở trạng thái này.</p>}
      <div className="divide-y">
        {query.data?.map(row => (
          <article key={row.id} className="space-y-2 py-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong>{row.amountVnd.toLocaleString("vi-VN")} đ · {row.provider}</strong>
              <span className="text-xs text-muted-foreground">{new Date(row.updatedAt).toLocaleString("vi-VN")}</span>
            </div>
            <p className="break-all">Đơn {row.orderId}</p>
            <p className="break-all">Giao dịch {row.provider === "ETH" ? "0x" : ""}{row.transactionNo}</p>
            {row.notificationEventId && (
              <p className="text-xs text-muted-foreground">
                {row.state === "ACTIVATED" || row.state === "COMPLETED"
                  ? "Thông báo kích hoạt" : "Thông báo khoản cần hoàn"}
                {" · "}{row.notificationStoredAt
                  ? "Đã lưu trong ứng dụng lúc " + new Date(row.notificationStoredAt).toLocaleString("vi-VN")
                  : "Chờ xác nhận lưu trong ứng dụng"}
              </p>
            )}
            {row.refundReference && <p className="break-all">Mã hoàn tiền {row.refundReference}</p>}
            {row.state === "REFUND_PENDING" ? (
              <details>
                <summary className="cursor-pointer font-medium text-primary">Ghi nhận khoản đã hoàn</summary>
                <form className="mt-3 max-w-lg space-y-3 rounded-lg bg-muted/50 p-4" onSubmit={event => {
                  event.preventDefault();
                  const ref = String(new FormData(event.currentTarget).get("reference") ?? "").trim();
                  if (ref) void submit(row, ref);
                }}>
                  <p>Kiểm tra giao dịch gốc trước khi xác nhận. Thao tác này chỉ lưu kết quả hoàn tiền bên ngoài HomeSpace.</p>
                  <Input name="reference" required maxLength={100} pattern=".*\S.*" aria-label="Mã giao dịch hoàn tiền" placeholder="Mã giao dịch hoàn tiền" />
                  <label className="flex items-center gap-2"><input type="checkbox" required /> Tôi đã kiểm tra và hoàn đủ tiền.</label>
                  <Button type="submit" disabled={busy}>Xác nhận đã hoàn</Button>
                </form>
              </details>
            ) : row.state !== "COMPLETED" && row.state !== "COMPENSATED" && (
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="outline" disabled={busy} onClick={() => void submit(row)}>Thử lại bước đang chờ</Button>
                <span className="text-muted-foreground">{row.nextAttemptAt
                  ? "Tự thử lại lúc " + new Date(row.nextAttemptAt).toLocaleString("vi-VN")
                  : "Đã tạm dừng sau " + row.attempts + " lần lỗi"}</span>
              </div>
            )}
          </article>
        ))}
      </div>
      {(page > 0 || query.data?.length === 50) && (
        <div className="mt-3 flex items-center gap-3 text-sm">
          <Button variant="outline" disabled={!page || busy} onClick={() => setPage(page - 1)}>Trước</Button>
          Trang {page + 1}
          <Button variant="outline" disabled={query.data?.length !== 50 || busy} onClick={() => setPage(page + 1)}>Tiếp</Button>
        </div>
      )}
    </Section>
  );
}
