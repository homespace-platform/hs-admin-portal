export const SMALL_SAMPLE_ROWS = 30;

export const CATEGORY_LABELS: Record<string, string> = {
  ROOM: "Phòng trọ",
  APARTMENT: "Căn hộ",
  HOUSE: "Nhà",
};
export const ZONE_LABELS: Record<string, string> = {
  central: "Trung tâm",
  ring: "Vành đai",
  outer: "Ngoại thành",
};

// Buckets of "how many listings the ward had when the system learned"; the older Vietnamese keys are kept for models trained before the rename.
export const WARD_SIZE_LABELS: Record<string, string> = {
  "<=10 listings": "Phường có 10 tin trở xuống",
  "11-60 listings": "Phường có từ 11 đến 60 tin",
  ">60 listings": "Phường có trên 60 tin",
  "<=10 tin": "Phường có 10 tin trở xuống",
  "11-60 tin": "Phường có từ 11 đến 60 tin",
  ">60 tin": "Phường có trên 60 tin",
};

/** Plain-language warning for a row measured on very few test listings. */
export function smallSampleNote(rows: unknown) {
  const n = typeof rows === "number" ? rows : 0;
  return `Chỉ có ${n} tin để kiểm tra nên con số này chưa đáng tin, chỉ nên xem để tham khảo.`;
}

// Unknown names fall back to the raw value so a new backend bucket still renders.
export function labelOf(map: Record<string, string>, name: unknown) {
  const key = String(name ?? "");
  return Object.hasOwn(map, key) ? map[key] : key || "—";
}

// The ai-service already sends MAPE as a percent number (9.7 means 9.7%), so no x100 here.
export function pct(value: unknown) {
  const n = typeof value === "number" ? value : NaN;
  return Number.isFinite(n)
    ? `${n.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`
    : "—";
}

export function score(value: unknown) {
  const n = typeof value === "number" ? value : NaN;
  return Number.isFinite(n)
    ? n.toLocaleString("vi-VN", { maximumFractionDigits: 2 })
    : "—";
}

export function isSmallSample(rows: unknown) {
  return typeof rows !== "number" || rows < SMALL_SAMPLE_ROWS;
}

export function daysText(days: unknown) {
  const n = typeof days === "number" && Number.isFinite(days) ? Math.max(0, Math.floor(days)) : null;
  if (n === null) return "";
  return n === 0 ? "hôm nay" : `${n} ngày trước`;
}

export function trainedDate(iso: unknown) {
  const d = new Date(String(iso ?? ""));
  if (Number.isNaN(d.getTime())) return "—";
  const p = (x: number) => String(x).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function staleLabel(stale: boolean, staleAfterDays = 30) {
  return stale ? `Đã quá ${staleAfterDays} ngày, nên cập nhật lại` : "Còn mới";
}

export function list<T>(value: T[] | null | undefined): T[] {
  return Array.isArray(value) ? value : [];
}
