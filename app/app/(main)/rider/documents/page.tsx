"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Eye } from "lucide-react";
import { PageHeader } from "@/components/dashboard/primitives";
import { BackLink } from "@/components/app/BackLink";
import { Button, Notice, PageLoader, StatusBadge } from "@/components/app/ui";
import { DOCUMENT_LABELS, FilePick, checkUpload } from "@/components/app/rider/kit";
import { errorMessage } from "@/lib/app/api";
import { formatDate } from "@/lib/app/format";
import { useResource } from "@/lib/app/hooks";
import { riderApi, type RiderDocument } from "@/lib/app/rider-api";

const ORDER = ["driver_license", "vehicle_photo", "vehicle_registration", "insurance", "road_worthiness", "id_card", "profile_photo"];
const WITH_EXPIRY = new Set(["driver_license", "insurance", "road_worthiness", "vehicle_registration"]);

export default function DocumentsPage() {
  const docs = useResource(riderApi.documents);
  const [files, setFiles] = useState<Record<string, File>>({});
  const [expiry, setExpiry] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [opening, setOpening] = useState<string | null>(null);

  if (docs.loading && !docs.data) return <PageLoader label="Loading documents" />;

  const byType = new Map<string, RiderDocument>((docs.data?.documents ?? []).map((d) => [d.type, d]));
  const required = new Set(docs.data?.required ?? []);
  const pending = Object.keys(files);

  const pick = (type: string) => (f: File) => {
    const problem = checkUpload(f);
    if (problem) return setError(`${DOCUMENT_LABELS[type]}: ${problem}`);
    setError(null);
    setFiles((cur) => ({ ...cur, [type]: f }));
  };

  const upload = async () => {
    if (!pending.length) return;
    setBusy(true);
    setError(null);
    try {
      const dates = Object.fromEntries(Object.entries(expiry).filter(([k, v]) => files[k] && v));
      const data = await riderApi.uploadDocuments(files, dates);
      docs.setData(data);
      setFiles({});
      setExpiry({});
      toast.success(pending.length === 1 ? "Document uploaded. It will be checked shortly." : `${pending.length} documents uploaded. They will be checked shortly.`);
    } catch (e) {
      setError(errorMessage(e, "We couldn't upload your documents."));
    } finally {
      setBusy(false);
    }
  };

  const open = async (doc: RiderDocument) => {
    setOpening(doc.type);
    // Open the tab during the click so pop-up blockers allow it, then fill it once the file arrives.
    const tab = window.open("", "_blank");
    try {
      const blob = await riderApi.documentBlob(doc.url);
      const url = URL.createObjectURL(blob);
      if (tab) tab.location.href = url;
      else window.location.assign(url);
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) {
      tab?.close();
      toast.error(errorMessage(e, "We couldn't open that file."));
    } finally {
      setOpening(null);
    }
  };

  const statusBadge = (doc?: RiderDocument) => {
    if (!doc) return null;
    if (doc.rejectionReason) return <StatusBadge tone="danger">Rejected</StatusBadge>;
    if (doc.verified) return <StatusBadge tone="success">Verified</StatusBadge>;
    return <StatusBadge tone="info">Being checked</StatusBadge>;
  };

  return (
    <>
      <BackLink href="/app/profile" label="Profile" />
      <PageHeader title="Documents" description="Stored privately and encrypted. Only you, your company and Riderr staff can open them." />

      {docs.error && !docs.data && (
        <Notice tone="danger" className="mb-5">
          {docs.error}{" "}
          <button type="button" className="font-medium underline" onClick={() => docs.reload()}>
            Retry
          </button>
        </Notice>
      )}

      {docs.data && (
        <Notice tone={docs.data.allRequiredVerified ? "success" : "info"} className="mb-5">
          {docs.data.allRequiredVerified
            ? "All required documents are verified."
            : docs.data.missing.length
              ? `Still needed: ${docs.data.missing.map((m) => DOCUMENT_LABELS[m] ?? m).join(", ")}.`
              : "Your required documents are uploaded and waiting to be checked."}
        </Notice>
      )}

      <div className="grid max-w-3xl gap-3">
        {ORDER.map((type) => {
          const doc = byType.get(type);
          return (
            <div key={type}>
              <FilePick
                label={`${DOCUMENT_LABELS[type]}${required.has(type) ? " *" : ""}`}
                hint={
                  doc?.rejectionReason
                    ? `Rejected: ${doc.rejectionReason}. Upload it again.`
                    : doc
                      ? `Uploaded ${formatDate(doc.uploadedAt)}${doc.expiryDate ? ` · expires ${formatDate(doc.expiryDate)}` : ""}`
                      : "JPEG, PNG, WEBP or PDF, up to 8 MB."
                }
                file={files[type] ?? null}
                onPick={pick(type)}
                status={statusBadge(doc)}
                disabled={busy}
              />
              {(files[type] || doc) && (
                <div className="mt-1.5 flex flex-wrap items-center gap-3 px-1">
                  {files[type] && WITH_EXPIRY.has(type) && (
                    <label className="flex items-center gap-2 text-[13px] text-brand-ink-muted">
                      Expiry date
                      <input
                        type="date"
                        className="dash-input h-8 w-auto py-0 text-[13px]"
                        value={expiry[type] ?? ""}
                        onChange={(e) => setExpiry((cur) => ({ ...cur, [type]: e.target.value }))}
                      />
                    </label>
                  )}
                  {doc && !files[type] && (
                    <button type="button" onClick={() => open(doc)} disabled={opening === type} className="inline-flex items-center gap-1 text-[13px] text-brand-primary hover:underline">
                      <Eye aria-hidden className="size-3.5" />
                      {opening === type ? "Opening…" : "View file"}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="mt-3 text-xs text-brand-ink-faint">* Required for approval. Re-uploading a document replaces it and it is checked again.</p>

      {error && (
        <Notice tone="danger" className="mt-4 max-w-3xl">
          {error}
        </Notice>
      )}

      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] mt-6 max-w-3xl md:bottom-4">
        <Button size="lg" block disabled={!pending.length} loading={busy} onClick={upload} className="shadow-elevated">
          {pending.length ? `Upload ${pending.length} document${pending.length === 1 ? "" : "s"}` : "Choose documents to upload"}
        </Button>
      </div>
    </>
  );
}
