"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Banknote, Copy, CreditCard, Lock } from "lucide-react";
import { PageHeader, Stat, StatStrip } from "@/components/dashboard/primitives";
import { BackLink } from "@/components/app/BackLink";
import { Button, KeyValue, Modal, Notice, PageLoader, Segmented, Spinner, StatusBadge } from "@/components/app/ui";
import { Panel, ProgressBar } from "@/components/app/rider/kit";
import { errorMessage } from "@/lib/app/api";
import { humanize, naira, shortRef } from "@/lib/app/format";
import { useCopy, useResource } from "@/lib/app/hooks";
import { riderApi, type CommissionPayment } from "@/lib/app/rider-api";
import { useRider } from "@/lib/app/rider-runtime";

export default function CommissionPage() {
  const { clearBlock } = useRider();
  const res = useResource(riderApi.commission);
  const [payOpen, setPayOpen] = useState(false);

  if (res.loading && !res.data) return <PageLoader label="Loading commission" />;
  const c = res.data;

  return (
    <>
      <BackLink href="/app/rider/earnings" label="Earnings" />
      <PageHeader title="Commission" description="On cash jobs you keep the whole fare, and Riderr's commission is added here.">
        {c && c.owed > 0 && <Button onClick={() => setPayOpen(true)}>Pay now</Button>}
      </PageHeader>

      {res.error && !c && (
        <Notice tone="danger">
          {res.error}{" "}
          <button type="button" className="font-medium underline" onClick={() => res.reload()}>
            Retry
          </button>
        </Notice>
      )}

      {c && (
        <>
          {c.overLimit && (
            <Notice tone="danger" className="mb-5">
              You&apos;re over the {naira(c.limit)} limit, so you can&apos;t go online until you pay some of it.
            </Notice>
          )}

          <Panel className="mb-6">
            <p className="text-[13px] text-brand-ink-muted">You owe</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{naira(c.owed)}</p>
            {c.limit > 0 && (
              <div className="mt-4">
                <ProgressBar percent={(c.owed / c.limit) * 100} label="Commission owed against limit" />
                <p className="mt-1.5 text-xs text-brand-ink-faint">
                  Limit {naira(c.limit)}. Above it you&apos;re taken offline until you pay it down.
                </p>
              </div>
            )}
            <p className="mt-4 text-sm text-brand-ink-secondary">
              {c.message ?? (c.owed > 0 ? "Pay it here, or it's deducted from your next card or transfer job automatically." : "You don't owe anything. Nice.")}
            </p>
          </Panel>

          <StatStrip className="mb-8 grid-cols-2 lg:grid-cols-4">
            <Stat compact label="Charged in total" value={naira(c.totalCharged)} />
            <Stat compact label="Deducted from payouts" value={naira(c.totalDeducted)} />
            <Stat compact label="Paid by you" value={naira(c.totalPaidByRider)} />
            <Stat compact label="Settled by Riderr" value={naira(c.totalSettledManually)} />
          </StatStrip>

          <h2 className="mb-3 text-sm font-semibold">Cash jobs with commission still owed</h2>
          {c.openJobs.length === 0 ? (
            <p className="rounded-lg border border-brand-hairline px-4 py-8 text-center text-sm text-brand-ink-muted">Nothing outstanding.</p>
          ) : (
            <ul className="divide-y divide-brand-hairline overflow-hidden rounded-lg border border-brand-hairline">
              {c.openJobs.map((j) => (
                <li key={j.paymentId} className="flex items-center justify-between gap-4 px-4 py-3.5 text-sm">
                  <span className="min-w-0">
                    <span className="block">
                      {humanize(j.job?.type ?? "job")} #{shortRef(j.job?.id ?? j.paymentId)}
                    </span>
                    <span className="block text-[13px] text-brand-ink-muted">
                      Fare {naira(j.fare)} · commission {naira(j.commission)}
                      {j.recovered ? ` · ${naira(j.recovered)} recovered` : ""}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <span className="font-medium tabular-nums">{naira(j.commission - (j.recovered ?? 0))}</span>
                    <StatusBadge tone="warning">{humanize(j.status)}</StatusBadge>
                  </span>
                </li>
              ))}
            </ul>
          )}

          {payOpen && (
            <PayModal
              owed={c.owed}
              onClose={() => setPayOpen(false)}
              onPaid={async () => {
                setPayOpen(false);
                await res.reload(true);
                clearBlock();
              }}
            />
          )}
        </>
      )}
    </>
  );
}

/* --------------------------------- Paying -------------------------------- */

type Stage = "choose" | "card" | "otp" | "pin" | "transfer" | "confirming" | "done";

function PayModal({ owed, onClose, onPaid }: { owed: number; onClose: () => void; onPaid: () => Promise<void> }) {
  const [method, setMethod] = useState<"card" | "bank_transfer">("card");
  const [amount, setAmount] = useState(String(owed));
  const [stage, setStage] = useState<Stage>("choose");
  const [payment, setPayment] = useState<CommissionPayment | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [card, setCard] = useState({ number: "", expiry: "", cvv: "", pin: "" });
  const [code, setCode] = useState("");
  const [prompt, setPrompt] = useState<string | null>(null);
  const { copied, copy } = useCopy();

  const minimum = Math.min(owed, 100);
  const value = Math.round(Number(amount));

  // Poll the payment until it settles (DRIVER_API.md §15: every 5 s).
  useEffect(() => {
    if (!payment || (stage !== "confirming" && stage !== "transfer")) return;
    let stopped = false;
    const tick = async () => {
      if (stopped) return;
      try {
        const s = await riderApi.paymentStatus(payment.reference);
        if (s.status === "successful" || s.status === "paid") {
          stopped = true;
          setStage("done");
          toast.success(`${naira(s.amount)} commission paid.`);
          return;
        }
        if (s.status === "failed") {
          stopped = true;
          setError(s.failureReason || "The payment failed. Try again or use another method.");
          setStage(method === "card" ? "card" : "choose");
          return;
        }
      } catch {
        // keep polling through blips
      }
      window.setTimeout(tick, 5000);
    };
    const t = window.setTimeout(tick, stage === "confirming" ? 1500 : 5000);
    return () => {
      stopped = true;
      window.clearTimeout(t);
    };
  }, [payment, stage, method]);

  const start = async () => {
    setError(null);
    if (!(value >= minimum) || value > owed) return setError(`Enter an amount between ${naira(minimum)} and ${naira(owed)}.`);
    setBusy(true);
    try {
      const p = await riderApi.payCommission(method, value === owed ? undefined : value);
      setPayment(p);
      setStage(method === "card" ? "card" : "transfer");
    } catch (e) {
      setError(errorMessage(e, method === "bank_transfer" ? "Bank transfer is unavailable right now. Please pay by card." : "We couldn't start the payment."));
    } finally {
      setBusy(false);
    }
  };

  const chargeCard = async () => {
    if (!payment) return;
    setError(null);
    const number = card.number.replace(/\s/g, "");
    const [mm, yy] = card.expiry.split("/").map((p) => p.trim());
    if (!/^\d{12,19}$/.test(number)) return setError("Enter your card number.");
    if (!/^\d{2}$/.test(mm ?? "") || !/^\d{2}$/.test(yy ?? "") || Number(mm) < 1 || Number(mm) > 12) return setError("Enter the expiry as MM/YY.");
    if (!/^\d{3,4}$/.test(card.cvv)) return setError("Enter the 3-digit CVV on the back of your card.");
    setBusy(true);
    try {
      const r = await riderApi.chargeCard(payment.reference, {
        number,
        cvv: card.cvv,
        expiry_month: mm,
        expiry_year: yy,
        ...(card.pin ? { pin: card.pin } : {}),
      });
      afterCharge(r);
    } catch (e) {
      setError(errorMessage(e, "Your card was declined."));
    } finally {
      setBusy(false);
    }
  };

  const afterCharge = (r: { requiresOtp?: boolean; requiresPin?: boolean; message?: string; data?: { displayMessage?: string } }) => {
    setCode("");
    if (r.requiresPin) {
      setPrompt(r.data?.displayMessage ?? "Enter your card PIN.");
      setStage("pin");
    } else if (r.requiresOtp) {
      setPrompt(r.data?.displayMessage ?? r.message ?? "Enter the code sent to your phone.");
      setStage("otp");
    } else {
      setStage("confirming");
    }
  };

  const submitCode = async () => {
    if (!payment || !code) return;
    setBusy(true);
    setError(null);
    try {
      const r = stage === "pin" ? await riderApi.submitPin(payment.reference, code) : await riderApi.submitOtp(payment.reference, code);
      afterCharge(r);
    } catch (e) {
      setError(errorMessage(e, stage === "pin" ? "That PIN didn't work." : "That code didn't work."));
    } finally {
      setBusy(false);
    }
  };

  const locked = busy || stage === "confirming";
  const footer =
    stage === "done" ? (
      <Button block onClick={onPaid}>
        Done
      </Button>
    ) : stage === "choose" ? (
      <>
        <Button variant="secondary" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button onClick={start} loading={busy}>
          Continue
        </Button>
      </>
    ) : stage === "card" ? (
      <Button block onClick={chargeCard} loading={busy}>
        <Lock aria-hidden className="size-4" /> Pay {naira(payment?.amount)}
      </Button>
    ) : stage === "otp" || stage === "pin" ? (
      <Button block onClick={submitCode} loading={busy} disabled={!code}>
        Confirm
      </Button>
    ) : stage === "transfer" ? (
      <Button variant="secondary" block onClick={onClose}>
        I&apos;ll pay later
      </Button>
    ) : null;

  return (
    <Modal open onClose={() => !locked && (stage === "done" ? onPaid() : onClose())} title="Pay commission" size="sm" dismissible={!locked} footer={footer}>
      {stage === "choose" && (
        <div className="space-y-4">
          <div>
            <label htmlFor="pay-amount" className="dash-label">
              Amount
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-brand-ink-muted">₦</span>
              <input
                id="pay-amount"
                inputMode="numeric"
                className="dash-input h-11 pl-7 tabular-nums"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))}
              />
            </div>
            <p className="mt-1 text-xs text-brand-ink-faint">
              Between {naira(minimum)} and {naira(owed)}.
            </p>
          </div>
          <div>
            <p className="dash-label">Pay with</p>
            <Segmented
              label="Payment method"
              value={method}
              onChange={setMethod}
              options={[
                { value: "card", label: "Card" },
                { value: "bank_transfer", label: "Bank transfer" },
              ]}
            />
          </div>
        </div>
      )}

      {stage === "card" && (
        <div className="space-y-4">
          <div>
            <label htmlFor="card-number" className="dash-label">
              Card number
            </label>
            <div className="relative">
              <CreditCard aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-brand-ink-faint" />
              <input
                id="card-number"
                inputMode="numeric"
                autoComplete="cc-number"
                className="dash-input h-11 pl-9 tracking-wider tabular-nums"
                placeholder="0000 0000 0000 0000"
                value={card.number}
                onChange={(e) =>
                  setCard((c) => ({ ...c, number: e.target.value.replace(/\D/g, "").slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ") }))
                }
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="card-exp" className="dash-label">
                Expiry
              </label>
              <input
                id="card-exp"
                inputMode="numeric"
                autoComplete="cc-exp"
                className="dash-input tabular-nums"
                placeholder="MM/YY"
                value={card.expiry}
                onChange={(e) => {
                  const d = e.target.value.replace(/\D/g, "").slice(0, 4);
                  setCard((c) => ({ ...c, expiry: d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d }));
                }}
              />
            </div>
            <div>
              <label htmlFor="card-cvv" className="dash-label">
                CVV
              </label>
              <input
                id="card-cvv"
                inputMode="numeric"
                autoComplete="cc-csc"
                className="dash-input tabular-nums"
                value={card.cvv}
                onChange={(e) => setCard((c) => ({ ...c, cvv: e.target.value.replace(/\D/g, "").slice(0, 4) }))}
              />
            </div>
            <div>
              <label htmlFor="card-pin" className="dash-label">
                PIN <span className="font-normal text-brand-ink-faint">(opt.)</span>
              </label>
              <input
                id="card-pin"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                className="dash-input tabular-nums"
                value={card.pin}
                onChange={(e) => setCard((c) => ({ ...c, pin: e.target.value.replace(/\D/g, "").slice(0, 4) }))}
              />
            </div>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-brand-ink-faint">
            <Lock aria-hidden className="size-3.5" /> Card details go straight to our payment processor and aren&apos;t stored.
          </p>
        </div>
      )}

      {(stage === "otp" || stage === "pin") && (
        <div>
          <p className="mb-3 text-sm text-brand-ink-secondary">{prompt}</p>
          <label htmlFor="pay-code" className="dash-label">
            {stage === "pin" ? "Card PIN" : "One-time code"}
          </label>
          <input
            id="pay-code"
            type={stage === "pin" ? "password" : "text"}
            inputMode="numeric"
            autoComplete={stage === "otp" ? "one-time-code" : "off"}
            className="dash-input h-11 text-center text-lg tracking-[0.4em] tabular-nums"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, stage === "pin" ? 4 : 8))}
          />
        </div>
      )}

      {stage === "transfer" && payment?.bankDetails && (
        <div>
          <p className="mb-3 text-sm text-brand-ink-secondary">
            Transfer exactly <span className="font-semibold text-brand-ink">{naira(payment.bankDetails.amount)}</span> to this account. It&apos;s confirmed automatically.
          </p>
          <div className="divide-y divide-brand-hairline rounded-lg border border-brand-hairline px-4">
            <KeyValue label="Bank">{payment.bankDetails.bankName}</KeyValue>
            <KeyValue label="Account number">
              <button type="button" className="inline-flex items-center gap-1.5 font-medium tabular-nums" onClick={() => copy(payment.bankDetails!.accountNumber, "acct")}>
                {payment.bankDetails.accountNumber}
                <Copy aria-hidden className="size-3.5 text-brand-ink-faint" />
              </button>
            </KeyValue>
            <KeyValue label="Account name">{payment.bankDetails.accountName}</KeyValue>
          </div>
          {copied === "acct" && <p className="mt-1.5 text-xs text-emerald-700">Account number copied.</p>}
          <p className="mt-4 flex items-center gap-2 text-[13px] text-brand-ink-muted">
            <Spinner className="size-3.5" /> Waiting for your transfer…
          </p>
        </div>
      )}

      {stage === "confirming" && (
        <div className="flex flex-col items-center gap-3 py-6 text-sm text-brand-ink-muted" role="status">
          <Spinner className="size-5 text-brand-primary" />
          Confirming your payment…
        </div>
      )}

      {stage === "done" && (
        <div className="flex flex-col items-center gap-2 py-4 text-center text-sm">
          <Banknote aria-hidden className="size-6 text-emerald-600" />
          <p className="font-medium">Payment received</p>
          <p className="text-brand-ink-muted">Your commission balance has been updated.</p>
        </div>
      )}

      {error && (
        <Notice tone="danger" className="mt-4">
          {error}
        </Notice>
      )}
    </Modal>
  );
}
