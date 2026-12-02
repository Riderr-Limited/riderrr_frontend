"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Coffee } from "lucide-react";
import { cn } from "@/lib/utils";
import { errorMessage } from "@/lib/app/api";
import { formatTime } from "@/lib/app/format";
import { apiCode, riderApi, type WorkStatus } from "@/lib/app/rider-api";
import { Button, Notice } from "../ui";

const PRESETS = [15, 30, 60, 120];

/** Start or end a timed break (POST /driver/pause, /driver/resume). */
export function BreakControl({ status, onChange, compact = false }: { status: Pick<WorkStatus, "isOnline" | "paused" | "pausedUntil" | "pauseReason">; onChange: () => void; compact?: boolean }) {
  const [minutes, setMinutes] = useState(30);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status.paused) {
    return (
      <div className={cn("flex flex-wrap items-center justify-between gap-3", !compact && "rounded-md bg-amber-50 px-3 py-2.5")}>
        <span className="inline-flex items-center gap-2 text-sm text-amber-900">
          <Coffee aria-hidden className="size-4" />
          On a break{status.pausedUntil ? ` until ${formatTime(status.pausedUntil)}` : ""}
          {status.pauseReason ? ` · ${status.pauseReason}` : ""}
        </span>
        <Button
          size="sm"
          loading={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await riderApi.resume();
              toast.success("Welcome back. New offers will reach you again.");
              onChange();
            } catch (e) {
              toast.error(errorMessage(e, "We couldn't end your break."));
            } finally {
              setBusy(false);
            }
          }}
        >
          End break
        </Button>
      </div>
    );
  }

  if (!status.isOnline) {
    return <p className="text-[13px] text-brand-ink-muted">Go online first. A break keeps you online but stops new offers until it ends.</p>;
  }

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      await riderApi.pause(minutes, reason.trim() || undefined);
      toast.success(`Break started for ${minutes} minutes. We'll tell you when it ends.`);
      setReason("");
      onChange();
    } catch (e) {
      setError(apiCode(e) === "NOT_ONLINE" ? "Go online first, then start a break." : errorMessage(e, "We couldn't start your break."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      {!compact && <p className="mb-3 text-[13px] text-brand-ink-muted">You stay online but get no new offers. A job in progress isn&apos;t affected.</p>}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Break length">
        {PRESETS.map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={minutes === m}
            onClick={() => setMinutes(m)}
            className={cn(
              "h-8 rounded-md border px-3 text-[13px] tabular-nums transition-colors",
              minutes === m ? "border-brand-primary bg-brand-primary/5 font-medium text-brand-primary" : "border-brand-hairline text-brand-ink-secondary hover:bg-brand-canvas-soft",
            )}
          >
            {m < 60 ? `${m} min` : `${m / 60} h`}
          </button>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <input aria-label="Reason (optional)" className="dash-input min-w-0 flex-1" placeholder="Reason (optional)" maxLength={60} value={reason} onChange={(e) => setReason(e.target.value)} />
        <Button variant="secondary" onClick={start} loading={busy}>
          <Coffee aria-hidden className="size-4" /> Start break
        </Button>
      </div>
      {error && (
        <Notice tone="danger" className="mt-3">
          {error}
        </Notice>
      )}
    </div>
  );
}
