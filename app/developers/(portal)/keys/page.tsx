"use client";

import React, { useRef, useState } from "react";
import { KeyRound, ShieldAlert } from "lucide-react";
import { Button, Notice, StatusBadge } from "@/components/app/ui";
import { Card, ConfirmDialog, PageHeader, SecretDialog } from "@/components/portal/kit";
import { usePortalAccount } from "@/lib/portal/account";
import { toPortalError } from "@/lib/portal/api";
import { formatDateTime, maskedKey, timeAgo } from "@/lib/portal/format";
import { rollKey } from "@/lib/portal/services";
import type { Mode, NewKey } from "@/lib/portal/types";

export default function KeysPage() {
  const { account, reload, emailVerified, canUseApi } = usePortalAccount();
  const [confirm, setConfirm] = useState<Mode | null>(null);
  const [busy, setBusy] = useState<Mode | null>(null);
  const [errors, setErrors] = useState<Partial<Record<Mode, string>>>({});
  const [secret, setSecret] = useState<{ key: NewKey; message?: string } | null>(null);
  // A second request would replace the key the merchant is looking at.
  const inFlight = useRef(false);

  if (!account) return null;

  const create = async (mode: Mode) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(mode);
    setErrors((e) => ({ ...e, [mode]: undefined }));
    try {
      const { data, message } = await rollKey(mode);
      setConfirm(null);
      setSecret({ key: data, message });
      reload();
    } catch (err) {
      setConfirm(null);
      setErrors((e) => ({ ...e, [mode]: toPortalError(err).message }));
      reload();
    } finally {
      inFlight.current = false;
      setBusy(null);
    }
  };

  const blockedReason = (mode: Mode): string | null => {
    if (account.status === "rejected") return "Your application wasn't approved, so keys can't be created.";
    if (account.status === "suspended") return "API access is suspended. Contact Riderr.";
    if (!emailVerified) return "Verify your email to create keys.";
    if (mode === "live" && !account.liveEnabled) return "Live keys open once Riderr approves your business. Build with your test key until then.";
    return null;
  };

  return (
    <>
      <PageHeader
        title="API keys"
        description="Your website uses a secret key to call the Merchant API. The key's prefix picks the mode: sk_test_ for test, sk_live_ for live."
      />

      <Notice tone="info" className="mb-6">
        <span className="flex items-start gap-2">
          <ShieldAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>
            Keep keys on your server only. Never put them in a web page, a mobile app or a public repository. If a key leaks, roll it here:
            the old key stops working immediately.
          </span>
        </span>
      </Notice>

      <div className="grid gap-4 md:grid-cols-2">
        {(["test", "live"] as Mode[]).map((mode) => {
          const key = account.keys[mode];
          const blocked = blockedReason(mode);
          return (
            <Card key={mode} className="flex flex-col">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <KeyRound aria-hidden className="size-4 text-brand-ink-muted" />
                  {mode === "test" ? "Test key" : "Live key"}
                </h2>
                <StatusBadge tone={mode === "live" ? "success" : "warning"}>{mode === "live" ? "Live" : "Test"}</StatusBadge>
              </div>

              {key ? (
                <>
                  <code className="block truncate rounded-md border border-brand-hairline bg-brand-canvas-soft px-3 py-2.5 font-mono text-sm" data-testid={`masked-${mode}`}>
                    {maskedKey(key)}
                  </code>
                  <dl className="mt-3 space-y-1 text-sm">
                    <div className="flex justify-between gap-3">
                      <dt className="text-brand-ink-muted">Created</dt>
                      <dd>{formatDateTime(key.createdAt ?? undefined)}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-brand-ink-muted">Last used</dt>
                      <dd>{key.lastUsedAt ? timeAgo(key.lastUsedAt) : "Never"}</dd>
                    </div>
                  </dl>
                </>
              ) : (
                <p className="rounded-md border border-dashed border-brand-hairline px-3 py-4 text-center text-sm text-brand-ink-muted">
                  No {mode} key yet.
                </p>
              )}

              <div className="mt-auto pt-5">
                {errors[mode] && (
                  <Notice tone="danger" className="mb-3">
                    {errors[mode]}
                  </Notice>
                )}
                {blocked && <p className="mb-3 text-sm text-brand-ink-muted">{blocked}</p>}
                <Button
                  variant={key ? "secondary" : "primary"}
                  disabled={!!blocked || !canUseApi || busy !== null}
                  loading={busy === mode && !confirm}
                  onClick={() => (key ? setConfirm(mode) : create(mode))}
                >
                  {key ? "Roll key" : `Create ${mode} key`}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <ConfirmDialog
        open={!!confirm}
        title={`Replace your ${confirm} key?`}
        confirmLabel="Replace key"
        danger
        busy={busy !== null}
        onClose={() => setConfirm(null)}
        onConfirm={() => confirm && create(confirm)}
      >
        <p>
          <strong>Your current key will stop working immediately.</strong> Your website will fail until you update it with the new key.
        </p>
      </ConfirmDialog>

      <SecretDialog
        open={!!secret}
        title={`Your new ${secret?.key.mode ?? ""} key`}
        secret={secret?.key.secretKey ?? ""}
        message={secret?.message || "Copy this key now: it won't be shown again. Keep it on your server only."}
        hint={
          <>
            Store it as a server secret, e.g. <code className="font-mono text-xs">RIDERR_SECRET_KEY</code>, and send it as{" "}
            <code className="font-mono text-xs">Authorization: Bearer &lt;key&gt;</code>.
          </>
        }
        onClose={() => setSecret(null)}
      />
    </>
  );
}
