"use client";

import Link from "next/link";
import React, { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, RefreshCw, RotateCcw, Send, Webhook, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { ListState } from "@/components/app/ListState";
import { Button, Notice, Segmented, StatusBadge } from "@/components/app/ui";
import { Card, ConfirmDialog, CopyText, PageHeader, Pager, SecretDialog, TableWrap, td, th } from "@/components/portal/kit";
import { useQueryParam } from "@/lib/app/hooks";
import { usePortalAccount } from "@/lib/portal/account";
import { toPortalError } from "@/lib/portal/api";
import { EVENT_TYPES, eventStatus, formatDateTime, isHttpsUrl, timeAgo } from "@/lib/portal/format";
import { useLoad } from "@/lib/portal/hooks";
import { listWebhookEvents, resendWebhookEvent, rollWebhookSecret, setWebhook, testWebhook } from "@/lib/portal/services";
import type { Mode, WebhookEvent, WebhookTestResult } from "@/lib/portal/types";

type Secret = { mode: Mode; value: string; message?: string };

export default function WebhooksPage() {
  const [secret, setSecret] = useState<Secret | null>(null);

  return (
    <>
      <PageHeader
        title="Webhooks"
        description={
          <>
            Riderr posts a delivery update to your URL at each step. Check the <code className="font-mono text-xs">Riderr-Signature</code>{" "}
            header with your signing secret, answer 2xx within 10 seconds, and ignore duplicate event ids.{" "}
            <Link href="/developers/docs#6-step-3-follow-the-delivery" target="_blank" className="font-medium text-brand-primary hover:underline">
              How to handle webhooks
            </Link>
          </>
        }
      />

      <div className="mb-10 grid gap-4 lg:grid-cols-2">
        <EndpointCard mode="test" onSecret={setSecret} />
        <EndpointCard mode="live" onSecret={setSecret} />
      </div>

      <EventLog />

      <SecretDialog
        open={!!secret}
        title={`Your ${secret?.mode ?? ""} webhook signing secret`}
        secret={secret?.value ?? ""}
        message={secret?.message || "Copy the signing secret now: it won't be shown again."}
        hint={
          <>
            Store it next to your API key, e.g. <code className="font-mono text-xs">RIDERR_WEBHOOK_SECRET</code>. Use it to check the{" "}
            <code className="font-mono text-xs">Riderr-Signature</code> header of every webhook.
          </>
        }
        onClose={() => setSecret(null)}
      />
    </>
  );
}

function EndpointCard({ mode, onSecret }: { mode: Mode; onSecret: (s: Secret) => void }) {
  const { account, reload, emailVerified, canUseApi } = usePortalAccount();
  const endpoint = account?.webhooks[mode] ?? { url: null, hasSecret: false };
  const [url, setUrl] = useState(endpoint.url ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [confirmRoll, setConfirmRoll] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<WebhookTestResult | null>(null);
  const inFlight = useRef(false);

  // Follow the saved URL when the account reloads.
  useEffect(() => {
    setUrl(endpoint.url ?? "");
  }, [endpoint.url]);

  if (!account) return null;

  const liveBlocked = mode === "live" && !account.liveEnabled;
  const blocked = !canUseApi
    ? "API access is stopped for this account."
    : !emailVerified
      ? "Verify your email to set webhooks."
      : liveBlocked
        ? "The live webhook opens once Riderr approves your business."
        : null;
  const dirty = url.trim() !== (endpoint.url ?? "");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlight.current) return;
    const value = url.trim();
    if (!value) {
      setError("Enter your webhook URL, or use Remove to stop webhooks.");
      return;
    }
    if (!isHttpsUrl(value)) {
      setError("Use a public https:// address. For local development, use a tunnel such as ngrok.");
      return;
    }
    inFlight.current = true;
    setSaving(true);
    setError(null);
    setResult(null);
    try {
      const { data, message } = await setWebhook(mode, value);
      if (data.signingSecret) onSecret({ mode, value: data.signingSecret, message });
      else toast.success(`${mode === "test" ? "Test" : "Live"} webhook URL saved. Your signing secret is unchanged.`);
      await reload();
    } catch (err) {
      setError(toPortalError(err).message);
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  };

  const remove = async () => {
    setRemoving(true);
    try {
      await setWebhook(mode, null);
      setConfirmRemove(false);
      setResult(null);
      toast.success(`${mode === "test" ? "Test" : "Live"} webhook removed`);
      await reload();
    } catch (err) {
      setConfirmRemove(false);
      setError(toPortalError(err).message);
    } finally {
      setRemoving(false);
    }
  };

  const roll = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setRolling(true);
    try {
      const { data, message } = await rollWebhookSecret(mode);
      setConfirmRoll(false);
      onSecret({ mode, value: data.signingSecret, message });
      await reload();
    } catch (err) {
      setConfirmRoll(false);
      setError(toPortalError(err).message);
    } finally {
      inFlight.current = false;
      setRolling(false);
    }
  };

  const sendTest = async () => {
    setTesting(true);
    setResult(null);
    setError(null);
    try {
      setResult(await testWebhook(mode));
    } catch (err) {
      setError(toPortalError(err).message);
    } finally {
      setTesting(false);
    }
  };

  return (
    <Card className="flex flex-col">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Webhook aria-hidden className="size-4 text-brand-ink-muted" />
          {mode === "test" ? "Test webhook" : "Live webhook"}
        </h2>
        {endpoint.url ? <StatusBadge tone="success">Active</StatusBadge> : <StatusBadge>Not set</StatusBadge>}
      </div>

      <form onSubmit={save} noValidate>
        <label htmlFor={`wh-${mode}`} className="dash-label">
          Endpoint URL
        </label>
        <div className="flex gap-2">
          <input
            id={`wh-${mode}`}
            type="url"
            inputMode="url"
            className="dash-input font-mono text-[13px]"
            placeholder="https://yourshop.ng/riderr/webhook"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setError(null);
            }}
            disabled={!!blocked}
          />
          <Button type="submit" loading={saving} disabled={!!blocked || !dirty || !url.trim()}>
            Save
          </Button>
        </div>
      </form>

      <dl className="mt-4 space-y-1.5 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-brand-ink-muted">Signing secret</dt>
          <dd className="flex items-center gap-2">
            {endpoint.hasSecret ? <span className="font-mono text-xs">whsec_••••••••</span> : <span className="text-brand-ink-faint">Created when you first save a URL</span>}
          </dd>
        </div>
      </dl>

      {blocked && <p className="mt-4 text-sm text-brand-ink-muted">{blocked}</p>}
      {error && (
        <Notice tone="danger" className="mt-4">
          {error}
        </Notice>
      )}

      {result && (
        <div
          role="status"
          className={cn(
            "mt-4 flex items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-sm",
            result.delivered ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-700",
          )}
        >
          {result.delivered ? <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0" /> : <XCircle aria-hidden className="mt-0.5 size-4 shrink-0" />}
          <div className="min-w-0">
            <p className="font-medium">
              {result.delivered ? `Delivered: your endpoint answered HTTP ${result.responseStatus}` : "Test webhook failed"}
            </p>
            {!result.delivered && result.error && <p className="mt-0.5 break-words">{result.error}</p>}
            <p className="mt-1 text-xs opacity-80">
              Event <span className="font-mono">{result.eventId}</span>
            </p>
          </div>
        </div>
      )}

      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <Button variant="secondary" size="sm" onClick={sendTest} loading={testing} disabled={!endpoint.url || !canUseApi}>
          <Send aria-hidden className="size-3.5" />
          Send test
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setConfirmRoll(true)}
          disabled={!endpoint.hasSecret || !!blocked}
        >
          <RefreshCw aria-hidden className="size-3.5" />
          Roll secret
        </Button>
        <Button
          variant="danger-outline"
          size="sm"
          className="ml-auto"
          onClick={() => setConfirmRemove(true)}
          disabled={!endpoint.url || !emailVerified}
        >
          Remove
        </Button>
      </div>

      <ConfirmDialog
        open={confirmRoll}
        title={`Roll the ${mode} signing secret?`}
        confirmLabel="Roll secret"
        danger
        busy={rolling}
        onClose={() => setConfirmRoll(false)}
        onConfirm={roll}
      >
        <p>
          <strong>Webhooks will be signed with the new secret straight away.</strong> Update your server with it, or your endpoint will
          reject them.
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={confirmRemove}
        title={`Remove the ${mode} webhook?`}
        confirmLabel="Remove"
        danger
        busy={removing}
        onClose={() => setConfirmRemove(false)}
        onConfirm={remove}
      >
        <p>
          Riderr stops sending {mode} webhooks. Events from then on show as &ldquo;No URL set&rdquo; in the log, and you can resend them
          once you add a URL again. Your signing secret is kept.
        </p>
      </ConfirmDialog>
    </Card>
  );
}

function EventLog() {
  const { mode } = usePortalAccount();
  const deliveryFilter = useQueryParam("deliveryId");
  const [tab, setTab] = useState<"all" | "problems">("all");
  const [type, setType] = useState("");
  // ?deliveryId= (from a delivery's "Webhooks" button) filters the log until "Show all".
  const [dismissedFilter, setDismissedFilter] = useState<string | null>(null);
  const deliveryId = deliveryFilter && deliveryFilter !== dismissedFilter ? deliveryFilter : null;
  // Each mode has its own data: switching mode starts from page 1.
  const [paging, setPaging] = useState({ mode, page: 1 });
  const page = paging.mode === mode ? paging.page : 1;
  const setPage = (p: number) => setPaging({ mode, page: p });
  const [expanded, setExpanded] = useState<string | null>(null);
  const [resending, setResending] = useState<string | null>(null);

  const events = useLoad(
    () =>
      listWebhookEvents(mode, {
        status: tab === "problems" ? "failed,no_endpoint" : undefined,
        type: type || undefined,
        deliveryId: deliveryId || undefined,
        page,
        limit: 20,
      }),
    [mode, tab, type, deliveryId, page],
    { pollMs: 20000 },
  );

  const resend = async (e: WebhookEvent) => {
    setResending(e.id);
    try {
      const updated = await resendWebhookEvent(e.id);
      events.setData((prev) => (prev ? { ...prev, items: prev.items.map((x) => (x.id === e.id ? updated : x)) } : prev));
      toast.success("Queued to send again, with a fresh 24-hour retry window");
    } catch (err) {
      toast.error(toPortalError(err).message);
    } finally {
      setResending(null);
    }
  };

  const items = events.data?.items ?? [];

  return (
    <section>
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold">Event log</h2>
          <p className="text-sm text-brand-ink-muted">Every {mode} webhook, newest first. Failed events retry for 24 hours.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label="Events"
            value={tab}
            onChange={(v) => {
              setTab(v);
              setPage(1);
            }}
            options={[
              { value: "all", label: "All" },
              { value: "problems", label: "Problems" },
            ]}
          />
          <select className="dash-input h-9 w-auto" value={type}
            onChange={(e) => {
              setType(e.target.value);
              setPage(1);
            }} aria-label="Event type">
            <option value="">All types</option>
            {EVENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <Button variant="ghost" size="sm" onClick={() => events.reload()} aria-label="Refresh events">
            <RefreshCw aria-hidden className="size-3.5" />
          </Button>
        </div>
      </div>

      {deliveryId && (
        <div className="mb-3 flex items-center gap-2 text-sm text-brand-ink-muted">
          Showing events for delivery <CopyText value={deliveryId} />
          <button type="button" className="font-medium text-brand-primary hover:underline" onClick={() => {
              setDismissedFilter(deliveryFilter);
              setPage(1);
            }}>
            Show all
          </button>
        </div>
      )}

      <ListState
        loading={events.loading && !events.data}
        error={events.error}
        onRetry={() => events.reload()}
        empty={!items.length}
        emptyTitle={tab === "problems" ? "No problems" : `No ${mode} events yet`}
        emptyBody={tab === "problems" ? "Every webhook reached your endpoint." : "Events appear here when your deliveries move, or when you send a test."}
      >
        <TableWrap>
          <table className="w-full min-w-[720px] border-collapse">
            <thead className="border-b border-brand-hairline bg-brand-canvas-soft/60">
              <tr>
                <th className={th}>Event</th>
                <th className={th}>Status</th>
                <th className={th}>Attempts</th>
                <th className={th}>Last response</th>
                <th className={th}>Created</th>
                <th className={cn(th, "text-right")}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-hairline">
              {items.map((e) => {
                const s = eventStatus(e);
                const canResend = e.status === "failed" || e.status === "no_endpoint";
                const open = expanded === e.id;
                return (
                  <React.Fragment key={e.id}>
                    <tr className="cursor-pointer hover:bg-brand-canvas-soft/60" onClick={() => setExpanded(open ? null : e.id)} aria-expanded={open}>
                      <td className={td}>
                        <span className="block font-mono text-[13px]">{e.type}</span>
                        <span className="font-mono text-xs text-brand-ink-muted">{e.id}</span>
                      </td>
                      <td className={td}>
                        <StatusBadge tone={s.tone}>{s.label}</StatusBadge>
                        {e.status === "pending" && e.attempts > 0 && e.nextAttemptAt && (
                          <span className="mt-1 block text-xs text-brand-ink-muted">Next try {formatDateTime(e.nextAttemptAt)}</span>
                        )}
                      </td>
                      <td className={cn(td, "tabular-nums")}>{e.attempts}</td>
                      <td className={td}>
                        {e.lastResponseStatus != null ? (
                          <span className={cn("font-mono text-xs", e.lastResponseStatus >= 200 && e.lastResponseStatus < 300 ? "text-emerald-700" : "text-red-600")}>
                            HTTP {e.lastResponseStatus}
                          </span>
                        ) : (
                          <span className="text-brand-ink-faint">—</span>
                        )}
                      </td>
                      <td className={cn(td, "whitespace-nowrap text-brand-ink-muted")} title={formatDateTime(e.createdAt)}>
                        {timeAgo(e.createdAt)}
                      </td>
                      <td className={cn(td, "text-right")}>
                        {canResend && (
                          <Button
                            size="sm"
                            variant="secondary"
                            loading={resending === e.id}
                            onClick={(ev) => {
                              ev.stopPropagation();
                              resend(e);
                            }}
                          >
                            <RotateCcw aria-hidden className="size-3.5" />
                            Resend
                          </Button>
                        )}
                      </td>
                    </tr>
                    {open && (
                      <tr className="bg-brand-canvas-soft/40">
                        <td colSpan={6} className="px-4 py-3 text-sm">
                          <dl className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
                            <Detail label="Delivery">
                              {e.deliveryId ? (
                                <Link href={`/developers/deliveries/${e.deliveryId}?mode=${mode}`} className="font-mono text-xs text-brand-primary hover:underline">
                                  {e.deliveryId}
                                </Link>
                              ) : (
                                "—"
                              )}
                            </Detail>
                            <Detail label="Sequence">{e.sequence ?? "—"}</Detail>
                            <Detail label="Last attempt">{e.lastAttemptAt ? formatDateTime(e.lastAttemptAt) : "—"}</Detail>
                            <Detail label="Delivered">{e.deliveredAt ? formatDateTime(e.deliveredAt) : "—"}</Detail>
                            {e.lastError && (
                              <div className="sm:col-span-2">
                                <dt className="text-brand-ink-muted">Last error</dt>
                                <dd className="mt-0.5 font-mono text-xs break-words text-red-700">{e.lastError}</dd>
                              </div>
                            )}
                          </dl>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </TableWrap>
        <Pager pagination={events.data?.pagination} onPage={setPage} />
      </ListState>
    </section>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 sm:block">
      <dt className="text-brand-ink-muted">{label}</dt>
      <dd className="sm:mt-0.5">{children}</dd>
    </div>
  );
}
