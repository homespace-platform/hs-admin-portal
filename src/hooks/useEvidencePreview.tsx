import { useState } from "react";
import EvidencePreview, { type LoadFile } from "@/components/common/EvidencePreview";
import storage from "@/services/storage.service";

export function useEvidencePreview() {
  const [load, setLoad] = useState<LoadFile | null>(null);
  return {
    open: (id: string, verifiedPdf?: LoadFile) =>
      setLoad(() => verifiedPdf ?? ((signal: AbortSignal) => storage.previewEvidence(id, signal))),
    preview: load && <EvidencePreview load={load} close={() => setLoad(null)} />,
  };
}
