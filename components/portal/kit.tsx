"use client";

import React, { useEffect, useId, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Copy, Eye, EyeOff, TriangleAlert } from "lucide-react";
import QRCode from "qrcode";
import { cn } from "@/lib/utils";
import { useCopy } from "@/lib/app/hooks";
import { Button, Modal, Notice } from "@/components/app/ui";
import type { Pagination as PaginationInfo } from "@/lib/portal/types";

/* ---------------------------- Page header --------------------------- */

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-brand-ink">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-brand-ink-muted">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap gap-2">{action}</div>}
    </div>
  );
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("dash-card p-5", className)}>{children}</div>;
}

/* ------------------------------- Copy -------------------------------- */

export function CopyButton({
  value,
  label = "Copy",
  className,
  size = "sm",
  variant = "secondary",
}: {
  value: string;
  label?: string;
  className?: string;
  size?: "sm" | "md";
  variant?: "secondary" | "ghost" | "primary";
}) {
  const { copied, copy } = useCopy();
  return (
    <Button
      size={size}
      variant={variant}
      className={className}
      onClick={() => copy(value, "x")}
      aria-label={copied ? "Copied" : label}
    >
      {copied ? <Check aria-hidden className="size-3.5 text-emerald-600" /> : <Copy aria-hidden className="size-3.5" />}
      {copied ? "Copied" : label}
    </Button>
  );
}

/** A small monospace value with an icon-only copy button, e.g. an ID. */
export function CopyText({ value, className, display }: { value: string; className?: string; display?: string }) {
  const { copied, copy } = useCopy();
  return (
    <span className={cn("inline-flex max-w-full items-center gap-1", className)}>
      <code className="truncate rounded bg-brand-canvas-soft px-1.5 py-0.5 font-mono text-xs text-brand-ink-secondary">
        {display ?? value}
      </code>
      <button
        type="button"
        className="dash-icon-btn size-6"
        onClick={(e) => {
          e.stopPropagation();
          copy(value, "x");
        }}
        aria-label={copied ? "Copied" : `Copy ${display ?? value}`}
        title="Copy"
      >
        {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
      </button>
    </span>
  );
}

/* ----------------------------- Form field ---------------------------- */

export function FormField({
  label,
  hint,
  error,
  optional,
  children,
  htmlFor,
}: {
  label: string;
  hint?: React.ReactNode;
  error?: string | null;
  optional?: boolean;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="dash-label">
        {label}
        {optional && <span className="font-normal text-brand-ink-faint"> (optional)</span>}
      </label>
      {children}
      {error ? (
        <p className="mt-1 text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1 text-xs text-brand-ink-muted">{hint}</p>
      )}
    </div>
  );
}

/* ------------------------- Show-once secret -------------------------- */

/**
 * Shows an API key or webhook signing secret once. The value lives only in the
 * caller's state; the dialog can't be dismissed by accident, and closing it
 * drops the value.
 */
type SecretDialogProps = {
  open: boolean;
  title: string;
  secret: string;
  message?: string;
  hint?: React.ReactNode;
  onClose: () => void;
};

export function SecretDialog(props: SecretDialogProps) {
  // Mounted only while open (and per secret), so it always starts revealed and unacknowledged.
  return props.open ? <SecretDialogBody key={props.secret} {...props} /> : null;
}

function SecretDialogBody({ title, secret, message, onClose, hint }: SecretDialogProps) {
  const [revealed, setRevealed] = useState(true);
  const [acknowledged, setAcknowledged] = useState(false);
  const checkId = useId();

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      size="lg"
      dismissible={false}
      footer={
        <Button onClick={onClose} disabled={!acknowledged}>
          Done
        </Button>
      }
    >
      <Notice tone="warning" className="mb-4">
        <span className="font-medium">{message || "Copy this now: it won't be shown again."}</span>
      </Notice>
      <div className="flex items-stretch gap-2">
        <code
          className="min-w-0 flex-1 rounded-md border border-brand-hairline bg-brand-canvas-soft px-3 py-2.5 font-mono text-[13px] break-all text-brand-ink select-all"
          data-testid="secret-value"
        >
          {revealed ? secret : "•".repeat(Math.min(secret.length, 48))}
        </code>
        <div className="flex flex-col gap-2">
          <CopyButton value={secret} variant="primary" />
          <Button size="sm" variant="ghost" onClick={() => setRevealed((r) => !r)} aria-label={revealed ? "Hide" : "Show"}>
            {revealed ? <EyeOff aria-hidden className="size-3.5" /> : <Eye aria-hidden className="size-3.5" />}
            {revealed ? "Hide" : "Show"}
          </Button>
        </div>
      </div>
      {hint && <div className="mt-3 text-sm text-brand-ink-muted">{hint}</div>}
      <label htmlFor={checkId} className="mt-5 flex cursor-pointer items-start gap-2.5 text-sm text-brand-ink-secondary">
        <input
          id={checkId}
          type="checkbox"
          className="mt-0.5 size-4 accent-[var(--brand-primary)]"
          checked={acknowledged}
          onChange={(e) => setAcknowledged(e.target.checked)}
        />
        I&apos;ve copied it and stored it somewhere safe on my server.
      </label>
    </Modal>
  );
}

/* ------------------------------ Confirm ------------------------------ */

export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  danger = false,
  busy = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  confirmLabel: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} loading={busy}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-3 text-sm text-brand-ink-secondary">
        {danger && <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-600" />}
        <div className="space-y-2">{children}</div>
      </div>
    </Modal>
  );
}

/* ----------------------------- Pagination ---------------------------- */

export function Pager({ pagination, onPage }: { pagination: PaginationInfo | null | undefined; onPage: (page: number) => void }) {
  if (!pagination || pagination.pages <= 1) return null;
  const { page, pages, total, limit } = pagination;
  const first = (page - 1) * limit + 1;
  const last = Math.min(total, page * limit);
  return (
    <div className="mt-4 flex items-center justify-between gap-3 text-sm text-brand-ink-muted">
      <span className="tabular-nums">
        {first}–{last} of {total}
      </span>
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
          <ChevronLeft aria-hidden className="size-4" />
          Previous
        </Button>
        <Button size="sm" variant="secondary" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page">
          Next
          <ChevronRight aria-hidden className="size-4" />
        </Button>
      </div>
    </div>
  );
}

/* ------------------------------ QR code ------------------------------ */

export function QrImage({ value, size = 160, label }: { value: string; size?: number; label: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(value, { width: size * 2, margin: 1, errorCorrectionLevel: "M" })
      .then((url) => !cancelled && setSrc(url))
      .catch(() => !cancelled && setSrc(null));
    return () => {
      cancelled = true;
    };
  }, [value, size]);
  if (!src) return <div className="dash-skeleton rounded-md" style={{ width: size, height: size }} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} width={size} height={size} alt={label} className="rounded-md border border-brand-hairline bg-white" />;
}

/* ------------------------------ Table -------------------------------- */

export function TableWrap({ children }: { children: React.ReactNode }) {
  return <div className="dash-card overflow-x-auto">{children}</div>;
}

export const th = "px-4 py-2.5 text-left text-xs font-medium whitespace-nowrap text-brand-ink-muted";
export const td = "px-4 py-3 align-top text-sm text-brand-ink";
