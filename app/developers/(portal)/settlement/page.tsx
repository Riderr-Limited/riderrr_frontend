"use client";

import Link from "next/link";
import React, { useId, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Check, Lock, Search, Unplug, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ListState } from "@/components/app/ListState";
import { Button, Notice, StatusBadge } from "@/components/app/ui";
import { Card, ConfirmDialog, CopyText, FormField, PageHeader, Pager, TableWrap, td, th } from "@/components/portal/kit";
import { usePortalAccount } from "@/lib/portal/account";
import { toPortalError } from "@/lib/portal/api";
import { GATEWAY_NAME, SETTLEMENT_STATUS, formatDate, formatDateTime, gatewayKeyMode, gatewayName, naira } from "@/lib/portal/format";
import { useLoad } from "@/lib/portal/hooks";
import { checkSettlementPayment, connectSettlement, disconnectSettlement, getSettlement, listSettlements } from "@/lib/portal/services";
import type { Gateway, PaymentCheck, SettlementInfo, SettlementStatus } from "@/lib/portal/types";

const SPLIT_DOCS = "/developers/docs#9-paying-riderr-split-payments";

export default function SettlementPage() {
  const { account, reload: reloadAccount } = usePortalAccount();
  const info = useLoad(() => getSettlement(), []);
  const [replacing, setReplacing] = useState(false);
  const s = info.data;
  const allowBilled = !!account?.allowBilled;

  const updated = (next: SettlementInfo) => {
    info.setData(next);
    setReplacing(false);
    void reloadAccount(); // Home's checklist and the banners
  };

  return (
    <>
      <PageHeader
        title="Settlement"
        description={
          <>
            Riderr&apos;s delivery fee is paid by splitting your shopper&apos;s payment on your own Paystack or Flutterwave account: the
            gateway sends the fee straight to Riderr. Before each live delivery is created, Riderr checks the split with your gateway.{" "}
            <Link href={SPLIT_DOCS} target="_blank" className="font-medium text-brand-primary hover:underline">
              How to split at checkout
            </Link>
          </>
        }
      />

      {info.error && !s && (
        <Notice tone="danger" className="mb-6">
          {info.error}{" "}
          <button type="button" className="font-medium underline" onClick={() => info.reload()}>
            Retry
          </button>
        </Notice>
      )}

      {s && !s.connected && (
        <Notice tone={allowBilled ? "info" : "warning"} className="mb-6">
          {allowBilled
            ? "Riderr bills you for live deliveries, so connecting a gateway is optional. Once it's connected, orders that send a payment reference are paid by split instead."
            : "Live orders are refused until you connect your payment gateway. Test mode works without it."}
        </Notice>
      )}

      {!s ? (
        !info.error && (
          <Card className="mb-8">
            <div className="dash-skeleton h-5 w-40" />
            <div className="dash-skeleton mt-4 h-24 w-full" />
          </Card>
        )
      ) : s.connected && !replacing ? (
        <StatusCard info={s} allowBilled={allowBilled} onReplace={() => setReplacing(true)} onChanged={updated} />
      ) : (
        <ConnectForm info={s} onConnected={updated} onCancel={s.connected ? () => setReplacing(false) : undefined} />
      )}

      {s?.connected && <PaymentChecker gateway={s.gateway} />}

      <SettlementsList />
    </>
  );
}

/* ------------------------------ Status ------------------------------- */

function StatusCard({
  info,
  allowBilled,
  onReplace,
  onChanged,
}: {
  info: SettlementInfo;
  allowBilled: boolean;
  onReplace: () => void;
  onChanged: (next: SettlementInfo) => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const disconnect = async () => {
    setBusy(true);
    try {
      onChanged(await disconnectSettlement());
      setConfirm(false);
      toast.success("Gateway disconnected. Riderr no longer has your key.");
    } catch (e) {
      toast.error(toPortalError(e).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="mb-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-flex size-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <Check aria-hidden className="size-4" strokeWidth={3} />
          </span>
          <div>
            <h2 className="text-sm font-semibold" data-testid="gateway-connected">
              {gatewayName(info.gateway)} connected
            </h2>
            <p className="text-sm text-brand-ink-muted">Riderr checks each live order&apos;s payment with it.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={onReplace}>
            Replace key
          </Button>
          <Button size="sm" variant="danger-outline" onClick={() => setConfirm(true)}>
            <Unplug aria-hidden className="size-3.5" />
            Disconnect
          </Button>
        </div>
      </div>

      {info.lastError && (
        <Notice tone="danger" className="mt-4">
          {info.lastError.replace(/[.\s]+$/, "")}. Connect your key again with <strong>Replace key</strong>.
        </Notice>
      )}

      <dl className="mt-5 grid gap-4 border-t border-brand-hairline pt-4 text-sm sm:grid-cols-3">
        <Field label="Secret key">
          <span className="font-mono text-xs">••••{info.keyLast4}</span>{" "}
          {info.keyMode && (
            <StatusBadge tone={info.keyMode === "live" ? "success" : "warning"} className="ml-1">
              {info.keyMode}
            </StatusBadge>
          )}
        </Field>
        <Field label="Riderr's subaccount">
          {info.subaccountCode ? <CopyText value={info.subaccountCode} /> : "—"}
          <span className="mt-0.5 block text-xs text-brand-ink-muted">
            {info.subaccountCreatedByRiderr ? "Created by Riderr on your account" : "Created by you"}
          </span>
        </Field>
        <Field label="Connected">{info.connectedAt ? formatDateTime(info.connectedAt) : "—"}</Field>
      </dl>

      <ConfirmDialog
        open={confirm}
        title={`Disconnect ${gatewayName(info.gateway)}?`}
        confirmLabel="Disconnect"
        danger
        busy={busy}
        onConfirm={disconnect}
        onClose={() => setConfirm(false)}
      >
        <p>Riderr forgets your secret key.</p>
        <p>
          {allowBilled
            ? "Live orders are then billed to you instead of paid by split."
            : "Live orders are refused until you connect a gateway again."}
        </p>
      </ConfirmDialog>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-brand-ink-muted">{label}</dt>
      <dd className="mt-1 text-brand-ink-secondary">{children}</dd>
    </div>
  );
}

/* ------------------------------ Connect ------------------------------ */

const KEY_FORMAT: Record<Gateway, { placeholder: string; live: string; where: string }> = {
  paystack: {
    placeholder: "sk_live_...",
    live: "sk_live_",
    where: "Paystack dashboard → Settings → API Keys & Webhooks → Secret key",
  },
  flutterwave: {
    placeholder: "FLWSECK-...",
    live: "FLWSECK-",
    where: "Flutterwave dashboard → Settings → API keys → Secret key",
  },
};

function ConnectForm({
  info,
  onConnected,
  onCancel,
}: {
  info: SettlementInfo;
  onConnected: (next: SettlementInfo) => void;
  onCancel?: () => void;
}) {
  const ids = useId();
  const [gateway, setGateway] = useState<Gateway>(info.gateway ?? "paystack");
  // The key lives only in this form's state: it's sent once and cleared.
  const [secretKey, setSecretKey] = useState("");
  const [ownSubaccount, setOwnSubaccount] = useState(!!info.connected && !info.subaccountCreatedByRiderr);
  const [subaccountCode, setSubaccountCode] = useState("");
  const [keyError, setKeyError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const fmt = KEY_FORMAT[gateway];
  const typedMode = secretKey.trim() ? gatewayKeyMode(gateway, secretKey) : null;
  const bank = info.riderrBank;
  const hasBank = !!(bank.accountNumber && bank.bankName);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    const key = secretKey.trim();
    const code = subaccountCode.trim();
    let bad = false;
    if (!key) {
      setKeyError("Paste your secret key.");
      bad = true;
    } else if (!gatewayKeyMode(gateway, key)) {
      setKeyError(`That isn't a ${GATEWAY_NAME[gateway]} secret key. It starts with ${fmt.live}`);
      bad = true;
    } else setKeyError(null);
    if (ownSubaccount && !code) {
      setCodeError("Enter the code of the subaccount you created for Riderr.");
      bad = true;
    } else setCodeError(null);
    if (bad) return;

    setBusy(true);
    try {
      const next = await connectSettlement({ gateway, secretKey: key, ...(ownSubaccount ? { subaccountCode: code } : {}) });
      setSecretKey("");
      toast.success(`${GATEWAY_NAME[gateway]} connected`);
      onConnected(next);
    } catch (err) {
      const pe = toPortalError(err);
      if (pe.code === "GATEWAY_KEY_REJECTED" || pe.code === "LIVE_KEY_REQUIRED" || pe.code === "VALIDATION_FAILED") {
        setSecretKey("");
        setKeyError(pe.message);
      } else if (pe.code === "SUBACCOUNT_FAILED") {
        // Keep the key so the merchant only has to add the subaccount code.
        setOwnSubaccount(true);
        setError(pe.message);
      } else {
        setError(pe.message);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="mb-8">
      <h2 className="text-base font-semibold">{info.connected ? "Replace your gateway key" : "Connect your payment gateway"}</h2>
      <p className="mt-1 flex items-start gap-2 text-sm text-brand-ink-muted">
        <Lock aria-hidden className="mt-0.5 size-3.5 shrink-0" />
        Riderr uses your key only to check payments to Riderr and Riderr&apos;s settlements. It&apos;s stored encrypted and never shown
        again.
      </p>

      {!info.canConnect && (
        <Notice tone="warning" className="mt-4">
          Riderr can&apos;t take gateway keys right now. Contact Riderr to finish setting up settlement.
        </Notice>
      )}

      <form onSubmit={submit} noValidate className="mt-5 max-w-xl space-y-4">
        <fieldset>
          <legend className="dash-label">Gateway</legend>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(GATEWAY_NAME) as Gateway[]).map((g) => (
              <label
                key={g}
                className={cn(
                  "flex h-11 cursor-pointer items-center gap-2.5 rounded-md border px-3 text-sm transition-colors",
                  gateway === g ? "border-brand-primary bg-brand-primary/5 font-medium" : "border-brand-hairline hover:bg-brand-canvas-soft",
                )}
              >
                <input
                  type="radio"
                  name={`${ids}-gateway`}
                  value={g}
                  checked={gateway === g}
                  onChange={() => {
                    setGateway(g);
                    setKeyError(null);
                  }}
                  className="accent-[var(--brand-primary)]"
                />
                {GATEWAY_NAME[g]}
              </label>
            ))}
          </div>
        </fieldset>

        <FormField
          label="Secret key"
          htmlFor={`${ids}-key`}
          error={keyError}
          hint={
            typedMode === "test" ? (
              <span className="text-amber-700">This is a test key. Riderr&apos;s live service only accepts live keys.</span>
            ) : (
              <>From your {fmt.where}.</>
            )
          }
        >
          <input
            id={`${ids}-key`}
            type="password"
            className="dash-input font-mono"
            placeholder={fmt.placeholder}
            value={secretKey}
            onChange={(e) => {
              setSecretKey(e.target.value);
              setKeyError(null);
            }}
            autoComplete="off"
            spellCheck={false}
            autoCapitalize="off"
            data-1p-ignore
            data-lpignore="true"
            aria-invalid={!!keyError}
          />
        </FormField>

        <label className="flex cursor-pointer items-start gap-2.5 text-sm text-brand-ink-secondary">
          <input
            type="checkbox"
            className="mt-0.5 size-4 accent-[var(--brand-primary)]"
            checked={ownSubaccount}
            onChange={(e) => {
              setOwnSubaccount(e.target.checked);
              setCodeError(null);
            }}
          />
          <span>
            I created Riderr&apos;s subaccount myself
            <span className="block text-xs text-brand-ink-muted">Leave this off and Riderr creates it on your account for you.</span>
          </span>
        </label>

        {ownSubaccount && (
          <div className="space-y-4 rounded-md border border-brand-hairline bg-brand-canvas-soft/50 p-4">
            {hasBank ? (
              <div>
                <p className="text-sm text-brand-ink-secondary">
                  Create a subaccount in your {GATEWAY_NAME[gateway]} dashboard that pays into Riderr&apos;s account:
                </p>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <Field label="Bank">
                    {bank.bankName}
                    {bank.bankCode && <span className="text-brand-ink-muted"> ({bank.bankCode})</span>}
                  </Field>
                  <Field label="Account number">
                    <CopyText value={bank.accountNumber ?? ""} />
                  </Field>
                  <Field label="Account name">{bank.accountName ?? "—"}</Field>
                </dl>
              </div>
            ) : (
              <p className="text-sm text-brand-ink-secondary">Ask Riderr for its bank details, then create the subaccount with them.</p>
            )}
            <FormField label="Subaccount code" htmlFor={`${ids}-code`} error={codeError} hint={gateway === "paystack" ? "Starts with ACCT_" : "e.g. RS_..."}>
              <input
                id={`${ids}-code`}
                className="dash-input font-mono"
                value={subaccountCode}
                onChange={(e) => {
                  setSubaccountCode(e.target.value);
                  setCodeError(null);
                }}
                placeholder={gateway === "paystack" ? "ACCT_..." : "RS_..."}
                autoComplete="off"
                spellCheck={false}
                maxLength={60}
              />
            </FormField>
          </div>
        )}

        {error && <Notice tone="danger">{error}</Notice>}

        <div className="flex flex-wrap gap-2">
          <Button type="submit" loading={busy} disabled={!info.canConnect}>
            {info.connected ? "Save new key" : `Connect ${GATEWAY_NAME[gateway]}`}
          </Button>
          {onCancel && (
            <Button variant="secondary" onClick={onCancel} disabled={busy}>
              Cancel
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}

/* --------------------------- Payment checker -------------------------- */

function PaymentChecker({ gateway }: { gateway: Gateway | null }) {
  const ids = useId();
  const [reference, setReference] = useState("");
  const [fee, setFee] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ check: PaymentCheck; fee: number | null } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = reference.trim();
    if (!ref) {
      setResult(null);
      setError("Enter the payment reference from your gateway.");
      return;
    }
    const f = fee.trim() ? Number(fee) : null;
    if (f !== null && (!Number.isFinite(f) || f <= 0)) {
      setResult(null);
      setError("Enter the delivery fee in naira, e.g. 1630, or leave it empty.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      setResult({ check: await checkSettlementPayment(ref, f), fee: f });
    } catch (err) {
      setResult(null);
      setError(toPortalError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="mb-10">
      <h2 className="text-base font-semibold">Payment checker</h2>
      <p className="mt-1 text-sm text-brand-ink-muted">
        Testing your checkout? Enter a payment reference to see what Riderr sees when your server sends the order.
      </p>
      <form onSubmit={submit} noValidate className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] sm:items-end">
        <FormField label={gateway === "flutterwave" ? "Payment reference (tx_ref)" : "Payment reference"} htmlFor={`${ids}-ref`}>
          <input
            id={`${ids}-ref`}
            className="dash-input font-mono"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder={gateway === "flutterwave" ? "ORD-1001-abc" : "T685312322670591"}
            autoComplete="off"
            spellCheck={false}
            maxLength={120}
          />
        </FormField>
        <FormField label="Delivery fee (₦)" htmlFor={`${ids}-fee`} optional>
          <input
            id={`${ids}-fee`}
            inputMode="decimal"
            className="dash-input"
            value={fee}
            onChange={(e) => setFee(e.target.value)}
            placeholder="1630"
          />
        </FormField>
        <Button type="submit" loading={busy}>
          <Search aria-hidden className="size-4" />
          Check
        </Button>
      </form>
      {error && (
        <Notice tone="danger" className="mt-4">
          {error}
        </Notice>
      )}
      {result && <CheckResult check={result.check} fee={result.fee} gateway={gateway} />}
    </Card>
  );
}

/** What a live order with this payment would get, in the order the backend checks it. */
function verdict(c: PaymentCheck, fee: number | null): { ok: boolean; text: string } {
  if (!c.found) return { ok: false, text: "No payment with this reference on your gateway. An order would be refused (PAYMENT_NOT_FOUND)." };
  if (!c.paid) return { ok: false, text: `Not paid (status: ${c.status ?? "unknown"}). An order would be refused (PAYMENT_NOT_SUCCESSFUL).` };
  if (c.currency && c.currency !== "NGN") return { ok: false, text: "Not in naira. An order would be refused (PAYMENT_CURRENCY)." };
  if (c.riderrShare === 0) return { ok: false, text: "Not split to Riderr. An order would be refused (SPLIT_MISSING)." };
  if (c.enoughForFee === false) return { ok: false, text: "Riderr's share is less than the fee. An order would be refused (SPLIT_TOO_SMALL)." };
  if (fee !== null && c.amount !== null && c.amount < fee) return { ok: false, text: "The payment is smaller than the fee. An order would be refused (SPLIT_TOO_SMALL)." };
  if (c.riderrShare === null)
    return { ok: true, text: "Paid. Your gateway doesn't show the split, so Riderr confirms it at settlement." };
  if (fee === null) return { ok: true, text: "Paid and split to Riderr. Add the fee to check the share covers it." };
  return { ok: true, text: "Paid and split to Riderr for at least the fee. An order with this payment would be accepted, unless it already paid for another delivery." };
}

function CheckResult({ check: c, fee, gateway }: { check: PaymentCheck; fee: number | null; gateway: Gateway | null }) {
  const v = verdict(c, fee);
  const money = (n: number | null) => (n === null ? "—" : c.currency && c.currency !== "NGN" ? `${n.toLocaleString()} ${c.currency}` : naira(n));
  return (
    <div className="mt-4 space-y-4" data-testid="check-result">
      <Notice tone={v.ok ? "success" : "danger"}>{v.text}</Notice>
      {c.found && (
        <dl className="grid gap-4 text-sm sm:grid-cols-4">
          <Field label="Status">
            <StatusBadge tone={c.paid ? "success" : "danger"}>{c.status ?? "unknown"}</StatusBadge>
          </Field>
          <Field label="Amount">{money(c.amount)}</Field>
          <Field label="Riderr's share">
            {c.riderrShare === null ? (
              <span className="text-brand-ink-muted">{gateway === "flutterwave" ? "Confirmed at settlement" : "Not shown"}</span>
            ) : (
              money(c.riderrShare)
            )}
          </Field>
          <Field label="Covers the fee">
            {c.enoughForFee === null ? (
              <span className="text-brand-ink-muted">{fee === null ? "No fee entered" : "Can't tell yet"}</span>
            ) : c.enoughForFee ? (
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <Check aria-hidden className="size-3.5" /> Yes
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-red-700">
                <X aria-hidden className="size-3.5" /> No
              </span>
            )}
          </Field>
        </dl>
      )}
    </div>
  );
}

/* ---------------------------- Settlements ---------------------------- */

function SettlementsList() {
  const [statuses, setStatuses] = useState<SettlementStatus[]>([]);
  const [search, setSearch] = useState("");
  const [reference, setReference] = useState("");
  const [page, setPage] = useState(1);
  const list = useLoad(() => listSettlements({ status: statuses, reference, page, limit: 25 }), [statuses.join(","), reference, page]);
  const filtered = statuses.length > 0 || !!reference;
  const overdue = list.data?.items.some((r) => r.overdue);

  return (
    <section aria-labelledby="settlements-heading">
      <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 id="settlements-heading" className="text-base font-semibold">
            Fees paid by split
          </h2>
          <p className="text-sm text-brand-ink-muted">Each live delivery paid by split, newest first: has Riderr&apos;s fee arrived?</p>
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setReference(search.trim());
            setPage(1);
          }}
        >
          <input
            className="dash-input w-56 font-mono"
            placeholder="Payment reference"
            aria-label="Search by payment reference"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by status">
        {(Object.keys(SETTLEMENT_STATUS) as SettlementStatus[]).map((st) => {
          const on = statuses.includes(st);
          return (
            <button
              key={st}
              type="button"
              aria-pressed={on}
              onClick={() => {
                setStatuses((prev) => (prev.includes(st) ? prev.filter((x) => x !== st) : [...prev, st]));
                setPage(1);
              }}
              className={cn(
                "h-8 rounded-full border px-3 text-[13px] transition-colors",
                on
                  ? "border-brand-primary bg-brand-primary/10 font-medium text-brand-primary-active"
                  : "border-brand-hairline text-brand-ink-muted hover:bg-brand-canvas-soft",
              )}
            >
              {SETTLEMENT_STATUS[st].label}
            </button>
          );
        })}
        {filtered && (
          <button
            type="button"
            onClick={() => {
              setStatuses([]);
              setSearch("");
              setReference("");
              setPage(1);
            }}
            className="ml-1 inline-flex h-8 items-center gap-1 px-2 text-[13px] font-medium text-brand-primary hover:underline"
          >
            <X aria-hidden className="size-3.5" />
            Clear filters
          </button>
        )}
      </div>

      {overdue && (
        <Notice tone="warning" className="mb-4">
          Some fees haven&apos;t reached Riderr after a few days. Riderr may contact you about these payments.
        </Notice>
      )}

      <ListState
        loading={list.loading && !list.data}
        error={list.error}
        onRetry={() => list.reload()}
        empty={!list.data?.items.length}
        emptyTitle={filtered ? "Nothing matches these filters" : "No split payments yet"}
        emptyBody={filtered ? undefined : "Live deliveries paid by split show up here, with whether Riderr's fee has arrived."}
      >
        <TableWrap>
          <table className="w-full min-w-[820px] border-collapse">
            <thead className="border-b border-brand-hairline bg-brand-canvas-soft/60">
              <tr>
                <th className={th}>Date</th>
                <th className={th}>Order</th>
                <th className={th}>Payment</th>
                <th className={cn(th, "text-right")}>Order total</th>
                <th className={cn(th, "text-right")}>Riderr&apos;s fee</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-hairline">
              {list.data?.items.map((r) => {
                const st = SETTLEMENT_STATUS[r.status] ?? { label: r.status, tone: "neutral" as const };
                return (
                  <tr key={r.id} className={cn(r.overdue && "bg-amber-50/60")}>
                    <td className={cn(td, "whitespace-nowrap text-brand-ink-muted")}>{formatDate(r.createdAt)}</td>
                    <td className={td}>
                      {r.deliveryId ? (
                        <Link
                          href={`/developers/deliveries/${r.deliveryId}?mode=live`}
                          className="font-medium text-brand-primary hover:underline"
                        >
                          {r.merchantOrderRef || r.referenceId || "View delivery"}
                        </Link>
                      ) : (
                        <span>{r.merchantOrderRef || r.referenceId || "—"}</span>
                      )}
                      {r.merchantOrderRef && r.referenceId && (
                        <span className="mt-0.5 block font-mono text-xs text-brand-ink-muted">{r.referenceId}</span>
                      )}
                    </td>
                    <td className={td}>
                      <span className="block font-mono text-xs">{r.paymentReference}</span>
                      <span className="mt-0.5 block text-xs text-brand-ink-muted">
                        {gatewayName(r.gateway)}
                        {r.paidAt && ` · paid ${formatDate(r.paidAt)}`}
                      </span>
                    </td>
                    <td className={cn(td, "text-right tabular-nums")}>{r.orderAmount === null ? "—" : naira(r.orderAmount)}</td>
                    <td className={cn(td, "text-right tabular-nums")}>
                      {naira(r.expectedFee)}
                      {r.verifiedShare !== null && r.verifiedShare !== r.expectedFee && (
                        <span className="mt-0.5 block text-xs text-brand-ink-muted">split {naira(r.verifiedShare)}</span>
                      )}
                    </td>
                    <td className={td}>
                      <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
                      {r.status === "settled" && r.settledAt && (
                        <span className="mt-1 block text-xs text-brand-ink-muted">{formatDate(r.settledAt)}</span>
                      )}
                      {r.note && <span className="mt-1 block text-xs text-brand-ink-muted">{r.note}</span>}
                      {r.overdue && (
                        <span className="mt-1 flex items-center gap-1 text-xs text-amber-800">
                          <AlertTriangle aria-hidden className="size-3" />
                          Riderr may contact you about this payment
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableWrap>
        <Pager pagination={list.data?.pagination} onPage={setPage} />
      </ListState>
    </section>
  );
}
