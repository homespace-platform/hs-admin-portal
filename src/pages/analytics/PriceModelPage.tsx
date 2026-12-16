import { Button } from "@/components/ui/button";
import {
  Empty,
  PageHeading,
  QueryFeedback,
  Section,
} from "@/components/dashboard/DashboardParts";
import { usePriceModelInfo } from "@/hooks/usePriceModelInfo";
import type { ModelBucket, ModelInfo } from "@/services/price-model.service";
import {
  CATEGORY_LABELS,
  WARD_SIZE_LABELS,
  ZONE_LABELS,
  daysText,
  isSmallSample,
  labelOf,
  list,
  pct,
  score,
  smallSampleNote,
  staleLabel,
  trainedDate,
} from "@/lib/price-model-view";

function BucketTable({
  rows,
  labels,
  firstColumn,
}: {
  rows?: ModelBucket[];
  labels?: Record<string, string>;
  firstColumn: string;
}) {
  const items = list(rows);
  if (items.length === 0) return <Empty>Chưa có dữ liệu.</Empty>;
  const max = Math.max(...items.map((r) => (Number.isFinite(r.mape) ? r.mape : 0)), 0.0001);
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-muted-foreground">
          <tr>
            <th className="px-3 pb-3 font-medium">{firstColumn}</th>
            <th className="px-3 pb-3 font-medium">Số tin kiểm tra</th>
            <th className="px-3 pb-3 font-medium">Giá gợi ý lệch trung bình</th>
          </tr>
        </thead>
        <tbody>
          {items.map((r) => (
            <tr key={r.name} className="border-t border-border align-top">
              <td className="p-3">{labels ? labelOf(labels, r.name) : r.name}</td>
              <td className="p-3 tabular-nums">
                {r.rows}
                {isSmallSample(r.rows) && (
                  <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                    {smallSampleNote(r.rows)}
                  </p>
                )}
              </td>
              <td className="p-3">
                <span className="tabular-nums">{pct(r.mape)}</span>
                <div className="mt-1 h-1.5 w-full max-w-40 rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${Math.min(100, ((r.mape || 0) / max) * 100)}%` }}
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Freshness({ data }: { data: ModelInfo }) {
  return (
    <Section title="Mức độ cập nhật">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm">
          Cập nhật lần cuối: {trainedDate(data.trainedAt)}
          {data.daysSinceTrained != null && ` (${daysText(data.daysSinceTrained)})`}
        </p>
        <span
          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${data.stale ? "bg-amber-500/15 text-amber-700 dark:text-amber-400" : "bg-verified/10 text-foreground"}`}
        >
          {staleLabel(data.stale, data.staleAfterDays)}
        </span>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        Hệ thống gợi ý giá cần được cập nhật thủ công khoảng mỗi tháng để theo kịp giá rao mới.
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">Cách cập nhật: </span>
        Cần đánh giá lại mô hình trên dữ liệu mới trước khi triển khai.
      </p>
    </Section>
  );
}

function Accuracy({ data }: { data: ModelInfo }) {
  const o = data.overall;
  const u = data.unseenWards;
  return (
    <Section title="Độ chính xác">
      {o ? (
        <dl className="space-y-3 text-sm">
          <div>
            <dt className="font-medium">
              Giá gợi ý lệch trung bình khoảng {pct(o.mape)} so với giá trong tập kiểm tra
            </dt>
            <dd className="text-muted-foreground">
              Số càng nhỏ càng chính xác. Cách tra bảng đơn giản lệch {pct(o.baselineMape)}.
            </dd>
          </div>
          <div>
            <dt className="font-medium">Độ khớp {score(o.r2)}/1</dt>
            <dd className="text-muted-foreground">Càng gần 1 thì giá gợi ý càng sát giá trong tập kiểm tra.</dd>
          </div>
          {u && (
            <div>
              <dt className="font-medium">
                Với phường chưa từng gặp khi học: lệch khoảng {pct(u.mape)}
              </dt>
              <dd className="text-muted-foreground">
                Cách tra bảng đơn giản lệch {pct(u.baselineMape)}.
              </dd>
            </div>
          )}
          <div className="text-muted-foreground">
            {data.dataNote === "simulated" && <>Dữ liệu mô phỏng.<br /></>}
            Huấn luyện {data.trainRows ?? "—"} tin · Kiểm tra {data.testRows ?? "—"} tin · Phường mới {data.heldOutRows ?? "—"} tin
            {data.minSamples != null && data.supportedWards != null && (
              <><br />Hỗ trợ {data.supportedWards} phường/xã. Mỗi loại nhà cần ít nhất {data.minSamples} mẫu tại phường/xã đó.</>
            )}
          </div>
        </dl>
      ) : (
        <Empty>Chưa có số liệu độ chính xác.</Empty>
      )}
    </Section>
  );
}

export default function PriceModelPage() {
  const request = usePriceModelInfo();
  const data = request.data;
  return (
    <div className="space-y-6 pb-8">
      <PageHeading
        title="Hệ thống gợi ý giá thuê"
        subtitle="Theo dõi độ mới và độ chính xác của giá thuê do hệ thống gợi ý."
        loading={request.loading}
        onRefresh={request.refresh}
      />
      <QueryFeedback loading={request.loading} />
      {request.failed && (
        <div role="status" className="rounded-2xl border border-border bg-muted/40 p-6 text-center">
          <p className="text-sm text-muted-foreground">
            Dịch vụ AI chưa sẵn sàng. Các chức năng khác của hệ thống không bị ảnh hưởng.
          </p>
          <Button variant="outline" onClick={request.refresh} className="mt-4 h-11 rounded-xl px-5">
            Thử lại
          </Button>
        </div>
      )}
      {data && (
        <>
          <div className="grid gap-5 lg:grid-cols-2">
            <Freshness data={data} />
            <Accuracy data={data} />
          </div>
          <Section title="Theo loại nhà" note="Mỗi dòng cho biết giá gợi ý lệch bao nhiêu với từng loại nhà.">
            <BucketTable rows={data.byCategory} labels={CATEGORY_LABELS} firstColumn="Loại nhà" />
          </Section>
          <Section title="Theo khu vực">
            <BucketTable rows={data.byZone} labels={ZONE_LABELS} firstColumn="Khu vực" />
          </Section>
          <Section
            title="Theo số tin của phường khi học"
            note="Phường có ít tin đăng thì hệ thống học được ít về phường đó, nên giá gợi ý ở đó thường kém chắc chắn hơn."
          >
            <BucketTable rows={data.byWardSize} labels={WARD_SIZE_LABELS} firstColumn="Số tin của phường khi học" />
          </Section>
        </>
      )}
    </div>
  );
}
