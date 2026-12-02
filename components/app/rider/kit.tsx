"use client";

import Link from "next/link";
import React, { useId, useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowRight, FileText, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { naira } from "@/lib/app/format";
import { blockRoute, useRider, type WorkBlock } from "@/lib/app/rider-runtime";
import { Notice } from "../ui";

/** Bordered panel with a small heading — the building block of rider screens. */
export function Panel({
  title,
  action,
  children,
  className,
  flush = false,
}: {
  title?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  flush?: boolean;
}) {
  return (
    <section className={cn("rounded-lg border border-brand-hairline bg-white", !flush && "p-4 sm:p-5", className)}>
      {(title || action) && (
        <div className={cn("mb-3 flex items-center justify-between gap-3", flush && "px-4 pt-4 sm:px-5")}>
          {title && <h2 className="text-sm font-semibold text-brand-ink">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function ProgressBar({ percent, tone = "primary", label }: { percent: number; tone?: "primary" | "success"; label: string }) {
  const p = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={p} className="h-1.5 w-full overflow-hidden rounded-full bg-brand-canvas-soft">
      <div className={cn("h-full rounded-full transition-[width]", tone === "success" ? "bg-emerald-500" : "bg-brand-primary")} style={{ width: `${p}%` }} />
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-6 w-10 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary disabled:opacity-60",
        checked ? "bg-brand-primary" : "bg-brand-hairline",
      )}
    >
      <span className={cn("absolute top-1 size-4 rounded-full bg-white shadow transition-[left]", checked ? "left-5" : "left-1")} />
    </button>
  );
}

/** A switch with a label and explanation, laid out as a settings row. */
export function SwitchRow({
  title,
  description,
  checked,
  onChange,
  disabled,
}: {
  title: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium">{title}</p>
        {description && <p className="mt-0.5 text-[13px] text-brand-ink-muted">{description}</p>}
      </div>
      <Switch checked={checked} onChange={onChange} label={title} disabled={disabled} />
    </div>
  );
}

/** Explains why the rider can't work and links to the screen that fixes it. */
export function WorkBlockNotice({ block, className }: { block: WorkBlock; className?: string }) {
  const route = blockRoute(block.code);
  return (
    <Notice tone="warning" className={className}>
      <p>{block.message}</p>
      {block.code === "COMMISSION_LIMIT_REACHED" && block.owed ? (
        <p className="mt-0.5 text-xs">
          Owed {naira(block.owed)}
          {block.limit ? ` · limit ${naira(block.limit)}` : ""}
        </p>
      ) : null}
      {block.code === "COMPANY_APPROVAL_REQUIRED" && <p className="mt-0.5 text-xs">Your company has been notified. You&apos;ll get a notification once they approve you.</p>}
      {route && (
        <Link href={route.href} className="mt-2 inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline">
          {route.label}
          <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      )}
    </Notice>
  );
}

export const UPLOAD_ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

/** Returns an error sentence for a file the backend would refuse, or null. */
export function checkUpload(file: File, allowPdf = true): string | null {
  const ok = ["image/jpeg", "image/png", "image/webp", ...(allowPdf ? ["application/pdf"] : [])];
  if (!ok.includes(file.type)) return allowPdf ? "Use a JPEG, PNG, WEBP or PDF file." : "Use a JPEG, PNG or WEBP image.";
  if (file.size > MAX_UPLOAD_BYTES) return "That file is over 8 MB. Use a smaller photo or scan.";
  return null;
}

/** A tappable drop zone for one document. */
export function FilePick({
  label,
  hint,
  file,
  onPick,
  status,
  disabled,
  capture,
}: {
  label: string;
  hint?: string;
  file: File | null;
  onPick: (file: File) => void;
  status?: React.ReactNode;
  disabled?: boolean;
  capture?: boolean;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="rounded-lg border border-dashed border-brand-hairline p-4">
      <div className="flex items-start gap-3">
        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-canvas-soft text-brand-ink-muted">
          {file ? <FileText aria-hidden className="size-4" /> : <Upload aria-hidden className="size-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor={id} className="text-sm font-medium">
              {label}
            </label>
            {status}
          </div>
          {hint && <p className="mt-0.5 text-[13px] text-brand-ink-muted">{hint}</p>}
          {file && <p className="mt-1 truncate text-[13px] text-brand-ink-secondary">{file.name}</p>}
        </div>
        <button type="button" disabled={disabled} onClick={() => input.current?.click()} className="dash-btn dash-btn-secondary dash-btn-sm shrink-0">
          {file ? "Change" : "Choose"}
        </button>
      </div>
      <input
        ref={input}
        id={id}
        type="file"
        accept={UPLOAD_ACCEPT}
        className="sr-only"
        disabled={disabled}
        {...(capture ? { capture: "environment" as const } : {})}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onPick(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}

/**
 * Shown on a job screen when the rider is offline. Location is still shared
 * during a job (the backend accepts it offline), but offers need them online.
 */
export function OfflineDuringJobNotice({ className }: { className?: string }) {
  const { isOnline, setOnline, toggling } = useRider();
  const [error, setError] = useState<string | null>(null);
  if (isOnline) return null;
  return (
    <Notice tone="warning" className={className}>
      <p>You&apos;re offline. Your location is still shared with the customer for this job — go online so you&apos;re ready for offers when it&apos;s done.</p>
      {error && <p className="mt-1 text-xs">{error}</p>}
      <button
        type="button"
        className="mt-1.5 font-medium underline"
        disabled={toggling}
        onClick={async () => {
          setError(null);
          try {
            await setOnline(true);
            toast.success("You're online. New offers resume when this job is done.");
          } catch (e) {
            setError(e instanceof Error ? e.message : "We couldn't put you online.");
          }
        }}
      >
        {toggling ? "Going online…" : "Go online"}
      </button>
    </Notice>
  );
}

/** "-" for missing rates, as DRIVER_API.md asks (null = not enough data). */
export function pct(value: number | null | undefined) {
  return value === null || value === undefined ? "–" : `${Number(value).toFixed(value % 1 === 0 ? 0 : 1)}%`;
}

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const DOCUMENT_LABELS: Record<string, string> = {
  driver_license: "Driver's licence",
  vehicle_photo: "Vehicle photo",
  vehicle_registration: "Vehicle registration",
  insurance: "Insurance certificate",
  road_worthiness: "Road-worthiness certificate",
  id_card: "ID card",
  profile_photo: "Profile photo",
};
