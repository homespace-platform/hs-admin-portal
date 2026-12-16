import axiosClient from "@/lib/axios-client";
import type { ApiResponse } from "@/types/api.type";

export interface ModelBucket {
  name: string;
  rows: number;
  mape: number;
}
export interface ModelInfo {
  dataNote?: string;
  minSamples?: number;
  supportedWards?: number;
  trainedAt: string;
  daysSinceTrained: number;
  staleAfterDays: number;
  stale: boolean;
  sklearnVersion?: string;
  trainRows: number;
  testRows: number;
  heldOutRows?: number;
  overall: { mape: number; r2: number; baselineMape: number };
  unseenWards?: { mape: number; baselineMape: number } | null;
  byCategory?: ModelBucket[];
  byZone?: ModelBucket[];
  byWardSize?: ModelBucket[];
}

export async function getPriceModelInfo(signal?: AbortSignal) {
  const res = await axiosClient.get<ApiResponse<ModelInfo>>(
    "/api/v1/ai/price/model-info",
    { signal },
  );
  return res.data.result;
}
