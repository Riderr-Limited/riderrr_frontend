"use client";

import Link from "next/link";
import React, { useId, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Check, Unplug, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ListState } from "@/components/app/ListState";
import { Button, Notice, StatusBadge } from "@/components/app/ui";
import { Card, ConfirmDialog, CopyText, FormField, PageHeader, Pager, TableWrap, td, th } from "@/components/portal/kit";
import { usePortalAccount } from "@/lib/portal/account";
import { toPortalError } from "@/lib/portal/api";
import { GATEWAY_NAME, SETTLEMENT_STATUS, SUBACCOUNT_CODE, formatDate, formatDateTime, gatewayName, naira } from "@/lib/portal/format";
import { useLoad } from "@/lib/portal/hooks";
import { getSettlement, listSettlements, removeSettlement, saveSettlement } from "@/lib/portal/services";
import type { Gateway, RiderrBank, SettlementInfo, SettlementStatus } from "@/lib/portal/types";

const SPLIT_DOCS = "/developers/docs#9-paying-riderr-split-payments";

export default function SettlementPage() {
  const { account, reload: reloadAccount } = usePortalAccount();
  const info = useLoad(() => getSettlement(), []);
  const [editing, setEditing] = useState(false);
  const s = info.data;
  const allowBilled = !!account?.allowBilled;

  const updated = (next: SettlementInfo) => {
    info.setData(next);
    setEditing(false);
    void reloadAccount(); // Home's checklist and the banners
  };

  return (
    <>
      <PageHeader
        title="Settlement"
        description={
          <>
            Riderr&apos;s delivery fee is paid by splitting your shopper&apos;s payment on your own Paystack or Flutterwave account: the
            gateway sends the fee straight to Riderr&apos;s bank and the rest to you. You don&apos;t give Riderr any keys.{" "}
            <Link href={SPLIT_DOCS} target="_blank" className="font-medium text-brand-primary hover:underline">
              How your checkout splits a payment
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
            ? "Riderr bills you for live deliveries, so split payments are optional. Once they're set up, your live orders are paid by split instead."
            : "Live orders are refused until you set up split payments. Test mode works without it."}
        </Notice>
      )}

      {!s ? (
        !info.error && (
          <Card className="mb-8">
            <div className="dash-skeleton h-5 w-40" />
            <div className="dash-skeleton mt-4 h-24 w-full" />
          </Card>
        )
      ) : s.connected && !editing ? (
        <StatusCard info={s} allowBilled={allowBilled} onChange={() => setEditing(true)} onChanged={updated} />
      ) : (
        <SetupCard info={s} onSaved={updated} onCancel={s.connected ? () => setEditing(false) : undefined} />
      )}

      <SettlementsList />
    </>
  );
}

/* ------------------------------ Status ------------------------------- */

function StatusCard({
  info,
  allowBilled,
  onChange,
  onChanged,
}: {
  info: SettlementInfo;
  allowBilled: boolean;
  onChange: () => void;
  onChanged: (next: SettlementInfo) => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try {
      onChanged(await removeSettlement());
      setConfirm(false);
      toast.success("Split payments removed");
    } catch (e) {
      toast.error(toPortalError(e).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="mb-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-flex size-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <Check aria-hidden className="size-4" strokeWidth={3} />
          </span>
          <div>
            <h2 className="text-sm font-semibold" data-testid="split-set-up">
              Split payments set up on {gatewayName(info.gateway)}
            </h2>
            <p className="text-sm text-brand-ink-muted">Each live quote tells your checkout how to split the payment.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={onChange}>
            Change
          </Button>
          <Button size="sm" variant="danger-outline" onClick={() => setConfirm(true)}>
            <Unplug aria-hidden className="size-3.5" />
            Remove
          </Button>
        </div>
      </div>

      <dl className="mt-5 grid gap-4 border-t border-brand-hairline pt-4 text-sm sm:grid-cols-3">
        <Field label="Gateway">{gatewayName(info.gateway)}</Field>
        <Field label="Riderr's subaccount">{info.subaccountCode ? <CopyText value={info.subaccountCode} /> : "—"}</Field>
        <Field label="Set up">{info.connectedAt ? formatDateTime(info.connectedAt) : "—"}</Field>
      </dl>

      <p className="mt-4 border-t border-brand-hairline pt-4 text-sm text-brand-ink-muted">
        Send each order with <code className="font-mono text-xs">payment.reference</code> (your {gatewayName(info.gateway)}{" "}
        {info.gateway === "flutterwave" ? "tx_ref" : "reference"}), so Riderr can match the fee to its bank statement.
      </p>

      <ConfirmDialog
        open={confirm}
        title="Remove split payments?"
        confirmLabel="Remove"
        danger
        busy={busy}
        onConfirm={remove}
        onClose={() => setConfirm(false)}
      >
        <p>Riderr forgets your subaccount code. Your checkout should stop splitting payments to it.</p>
        <p>
          {allowBilled
            ? "Live orders are then billed to you instead."
            : "Live orders are refused until you set up split payments again."}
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

/* ------------------------------- Setup ------------------------------- */

const WHERE: Record<Gateway, { dashboard: string; code: string; example: string }> = {
  paystack: { dashboard: "Paystack dashboard → Settings → Subaccounts", code: "subaccount code", example: "ACCT_8f4s1eq7ml6rlzj" },
  flutterwave: { dashboard: "Flutterwave dashboard → Subaccounts", code: "subaccount ID", example: "RS_A8EB7D4D9C66C0B1C75BCF" },
};

function SetupCard({
  info,
  onSaved,
  onCancel,
}: {
  info: SettlementInfo;
  onSaved: (next: SettlementInfo) => void;
  onCancel?: () => void;
}) {
  const ids = useId();
  const [gateway, setGateway] = useState<Gateway>(info.gateway ?? "paystack");
  const [code, setCode] = useState(info.subaccountCode ?? "");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const where = WHERE[gateway];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    const c = code.trim();
    if (!SUBACCOUNT_CODE.test(c)) {
      setCodeError(`Paste the ${where.code} from your ${GATEWAY_NAME[gateway]} dashboard, e.g. ${where.example}`);
      return;
    }
    setCodeError(null);
    setBusy(true);
    try {
      const next = await saveSettlement({ gateway, subaccountCode: c });
      toast.success("Split payments set up");
      onSaved(next);
    } catch (err) {
      const pe = toPortalError(err);
      if (pe.code === "VALIDATION_FAILED") setCodeError(pe.message);
      else setError(pe.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="mb-10">
      <h2 className="text-base font-semibold">{info.connected ? "Change your split setup" : "Set up split payments"}</h2>
      <p className="mt-1 text-sm text-brand-ink-muted">You do this once. It takes a few minutes in your gateway&apos;s dashboard.</p>

      <form onSubmit={submit} noValidate className="mt-5 max-w-2xl space-y-6">
        <fieldset>
          <legend className="dash-label">Your payment gateway</legend>
          <div className="grid max-w-md grid-cols-2 gap-2">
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
                    setCodeError(null);
                  }}
                  className="accent-[var(--brand-primary)]"
                />
                {GATEWAY_NAME[g]}
              </label>
            ))}
          </div>
        </fieldset>

        <ol className="space-y-5">
          <Step n={1}>
            <p>
              In your <strong>{where.dashboard}</strong>, add a subaccount with this bank account. Name it{" "}
              <strong>Riderr Deliveries</strong>.
            </p>
            <BankDetails bank={info.riderrBank} />
          </Step>
          <Step n={2}>
            <p>Paste its {where.code} here.</p>
            <div className="mt-3 max-w-md">
              <FormField label={`Riderr's ${where.code}`} htmlFor={`${ids}-code`} error={codeError}>
                <input
                  id={`${ids}-code`}
                  className="dash-input font-mono"
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    setCodeError(null);
                  }}
                  placeholder={where.example}
                  autoComplete="off"
                  spellCheck={false}
                  autoCapitalize="off"
                  maxLength={60}
                  aria-invalid={!!codeError}
                />
              </FormField>
            </div>
          </Step>
        </ol>

        {error && <Notice tone="danger">{error}</Notice>}

        <div className="flex flex-wrap gap-2">
          <Button type="submit" loading={busy}>
            Save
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

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-3 text-sm text-brand-ink-secondary">
      <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-canvas-soft text-xs font-semibold text-brand-ink">
        {n}
      </span>
      <div className="min-w-0 flex-1 pt-0.5">{children}</div>
    </li>
  );
}

function BankDetails({ bank }: { bank: RiderrBank }) {
  if (!bank.accountNumber || !bank.bankName) {
    return (
      <Notice tone="warning" className="mt-3">
        Riderr&apos;s bank details aren&apos;t available yet. Contact Riderr before setting this up.
      </Notice>
    );
  }
  return (
    <dl className="mt-3 grid gap-4 rounded-md border border-brand-hairline bg-brand-canvas-soft/50 p-4 sm:grid-cols-2" data-testid="riderr-bank">
      <Field label="Bank">
        {bank.bankName}
        {bank.bankCode && <span className="text-brand-ink-muted"> (code {bank.bankCode})</span>}
      </Field>
      <Field label="Account number">
        <CopyText value={bank.accountNumber} />
      </Field>
      <Field label="Account name">{bank.accountName ? <CopyText value={bank.accountName} /> : "—"}</Field>
      {bank.bankCode && (
        <Field label="Bank code">
          <CopyText value={bank.bankCode} />
        </Field>
      )}
    </dl>
  );
}

/* ---------------------------- Settlements ---------------------------- */

function SettlementsList() {
  const [statuses, setStatuses] = useState<SettlementStatus[]>([]);
  const [search, setSearch] = useState("");
  const [reference, setReference] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const list = useLoad(
    () => listSettlements({ status: statuses, reference, from, to, page, limit: 25 }),
    [statuses.join(","), reference, from, to, page],
  );
  const filtered = statuses.length > 0 || !!reference || !!from || !!to;
  const overdue = list.data?.items.some((r) => r.overdue);
  const totalFees = list.data?.pagination.totalFees;

  return (
    <section aria-labelledby="settlements-heading">
      <div className="mb-3 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 id="settlements-heading" className="text-base font-semibold">
            Fees paid by split
          </h2>
          <p className="text-sm text-brand-ink-muted">
            Each live delivery paid by split, newest first. Riderr confirms them against its bank statement.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label>
            <span className="dash-label">From</span>
            <input
              type="date"
              className="dash-input"
              value={from}
              max={to || undefined}
              onChange={(e) => {
                setFrom(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <label>
            <span className="dash-label">To</span>
            <input
              type="date"
              className="dash-input"
              value={to}
              min={from || undefined}
              onChange={(e) => {
                setTo(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              setReference(search.trim());
              setPage(1);
            }}
          >
            <input
              className="dash-input w-48 font-mono"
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
              setFrom("");
              setTo("");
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
          Riderr hasn&apos;t confirmed some fees after a few days. Check those payments were split to Riderr.
        </Notice>
      )}

      <ListState
        loading={list.loading && !list.data}
        error={list.error}
        onRetry={() => list.reload()}
        empty={!list.data?.items.length}
        emptyTitle={filtered ? "Nothing matches these filters" : "No split payments yet"}
        emptyBody={filtered ? undefined : "Live deliveries paid by split show up here, with whether Riderr has received the fee."}
      >
        {typeof totalFees === "number" && list.data && (
          <p className="mb-2 text-sm text-brand-ink-muted" data-testid="total-fees">
            {list.data.pagination.total} {list.data.pagination.total === 1 ? "fee" : "fees"}, {naira(totalFees)} in total
          </p>
        )}
        <TableWrap>
          <table className="w-full min-w-[760px] border-collapse">
            <thead className="border-b border-brand-hairline bg-brand-canvas-soft/60">
              <tr>
                <th className={th}>Date</th>
                <th className={th}>Order</th>
                <th className={th}>Payment</th>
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
                      {r.paymentReference ? (
                        <span className="block font-mono text-xs">{r.paymentReference}</span>
                      ) : (
                        <span className="block text-xs text-brand-ink-muted">No reference sent</span>
                      )}
                      <span className="mt-0.5 block text-xs text-brand-ink-muted">{gatewayName(r.gateway)}</span>
                    </td>
                    <td className={cn(td, "text-right tabular-nums")}>{naira(r.expectedFee)}</td>
                    <td className={td}>
                      <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
                      {r.status === "settled" && (r.settledAt || r.bankReference) && (
                        <span className="mt-1 block text-xs text-brand-ink-muted">
                          {r.settledAt && formatDate(r.settledAt)}
                          {r.settledAt && r.bankReference && " · "}
                          {r.bankReference && `Bank ref ${r.bankReference}`}
                        </span>
                      )}
                      {r.note && <span className="mt-1 block text-xs text-brand-ink-muted">{r.note}</span>}
                      {r.overdue && (
                        <span className="mt-1 flex items-center gap-1 text-xs text-amber-800">
                          <AlertTriangle aria-hidden className="size-3" />
                          Check this payment was split to Riderr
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
