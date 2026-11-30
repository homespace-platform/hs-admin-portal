import { useCallback, useEffect, useState } from "react";
import { getPriceModelInfo, type ModelInfo } from "@/services/price-model.service";

export function usePriceModelInfo() {
  const [version, setVersion] = useState(0);
  const [snapshot, setSnapshot] = useState<{
    version: number;
    data?: ModelInfo;
    failed?: boolean;
  } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    getPriceModelInfo(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted)
          setSnapshot(data ? { version, data } : { version, failed: true });
      })
      .catch(() => {
        if (!controller.signal.aborted) setSnapshot({ version, failed: true });
      });
    return () => controller.abort();
  }, [version]);
  const current = snapshot?.version === version ? snapshot : null;
  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  return {
    data: current?.data,
    failed: Boolean(current?.failed),
    loading: !current,
    refresh,
  };
}
