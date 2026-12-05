"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { RouteStops } from "@/components/dashboard/primitives";
import { errorMessage } from "@/lib/app/api";
import { errandStatus, formatDateTime, humanize, naira } from "@/lib/app/format";
import { errands, type ErrandPayment } from "@/lib/app/services";
import { activeJobFromError, activeJobHref } from "@/lib/app/rider-api";
import type { Errand } from "@/lib/app/types";
import { Button, KeyValue, Modal, Notice, StatusBadge } from "../ui";
import { Detail, DetailGrid, ExpandableRow } from "../Expandable";
import { MoneyField } from "../customer/ErrandFlow";

export function RiderErrandList({ items, onChanged }: { items: Errand[]; onChanged: () => void }) {
  const router = useRouter();
  const [actingId, setActingId] = useState<string | null>(null);
  const [expense, setExpense] = useState<Errand | null>(null);
  const [spent, setSpent] = useState("");
  const [expenseNote, setExpenseNote] = useState("");
  const [expenseBusy, setExpenseBusy] = useState(false);
  const [expenseError, setExpenseError] = useState<string | null>(null);
  const [expenseResult, setExpenseResult] = useState<{ balanceReturned?: number } | null>(null);
  const [completing, setCompleting] = useState<Errand | null>(null);
  const [completeNote, setCompleteNote] = useState("");
  const [completeBusy, setCompleteBusy] = useState(false);
  const [completeError, setCompleteError] = useState<string | null>(null);

  const act = async (id: string, fn: () => Promise<{ success: boolean; message?: string }>, done: string) => {
    setActingId(id);
    try {
      const res = await fn();
      if (!res.success) throw new Error(res.message);
      toast.success(done);
      onChanged();
    } catch (e) {
      const busyWith = activeJobFromError(e);
      toast.error(
        errorMessage(e, "We couldn't update this errand."),
        busyWith ? { action: { label: "Open job", onClick: () => router.push(activeJobHref(busyWith)) } } : undefined,
      );
    } finally {
      setActingId(null);
    }
  };

  /** Starting releases the item money to the rider; tell them what happened. */
  const startErrand = async (e: Errand) => {
    setActingId(e._id);
    try {
      const res = await errands.start(e._id);
      if (!res.success) throw new Error(res.message);
      const im = res.itemMoney;
      if (im?.status === "sent") toast.success("Errand started.", { description: `${naira(im.amount)} item money sent to you.` });
      else if (im?.status === "failed") toast.error("Errand started, but the item money couldn't be sent.", { description: "Retry it from the errand's Money section." });
      else if (im?.status === "processing") toast.success("Errand started.", { description: "Your item money is on its way." });
      else toast.success("Errand started.");
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err, "We couldn't start this errand."));
    } finally {
      setActingId(null);
    }
  };

  const recordExpense = async () => {
    if (!expense) return;
    if (!(Number(spent) >= 0) || spent === "") return setExpenseError("Enter how much you spent.");
    setExpenseBusy(true);
    setExpenseError(null);
    try {
      const res = await errands.recordExpense(expense._id, { actualSpend: Number(spent), note: expenseNote.trim() || undefined });
      if (!res.success) throw new Error(res.message);
      setExpenseResult(res.data ?? {});
      onChanged();
    } catch (e) {
      setExpenseError(errorMessage(e, "We couldn't record the expense."));
    } finally {
      setExpenseBusy(false);
    }
  };

  const complete = async () => {
    if (!completing) return;
    setCompleteBusy(true);
    setCompleteError(null);
    try {
      const res = await errands.complete(completing._id, { note: completeNote.trim() || undefined });
      if (!res.success) throw new Error(res.message);
      setCompleting(null);
      toast.success("Errand marked complete. Waiting for the customer to confirm.");
      onChanged();
    } catch (e) {
      setCompleteError(errorMessage(e, "We couldn't complete this errand."));
    } finally {
      setCompleteBusy(false);
    }
  };

  return (
    <>
      <ul className="divide-y divide-brand-hairline overflow-hidden rounded-lg border border-brand-hairline">
        {items.map((e) => {
          const meta = errandStatus(e.status, true);
          const busy = actingId === e._id;
          const isPurchase = e.errandType === "PURCHASE";
          const working = e.status === "IN_PROGRESS" || e.status === "AT_PICKUP";
          return (
            <ExpandableRow
              key={e._id}
              defaultOpen={["RIDER_ASSIGNED", "ACCEPTED", "IN_PROGRESS", "AT_PICKUP"].includes(e.status)}
              summary={
                <div className="flex items-start gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{e.description}</p>
                    <p className="mt-0.5 truncate text-[13px] text-brand-ink-muted">
                      {humanize(e.errandType)} · {e.pickupLocation?.address}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                    <span className="text-xs text-brand-ink-faint">{formatDateTime(e.createdAt)}</span>
                  </div>
                </div>
              }
            >
              <RouteStops pickup={e.pickupLocation?.address} dropoff={e.destination?.address ?? "No delivery destination"} />
              <div className="mt-4">
                <DetailGrid>
                  <Detail label="Task" wide>
                    {e.description}
                  </Detail>
                  {e.specialInstructions && <Detail label="Notes" wide>{e.specialInstructions}</Detail>}
                  {e.customerId?.name && (
                    <Detail label="Customer">
                      {e.customerId.name}
                      {e.customerId.phone && (
                        <>
                          {" · "}
                          <a href={`tel:${e.customerId.phone}`} className="text-brand-primary hover:underline">
                            {e.customerId.phone}
                          </a>
                        </>
                      )}
                    </Detail>
                  )}
                  {e.companyId?.name && <Detail label="Company">{e.companyId.name}</Detail>}
                  {e.spendingLimit ? <Detail label="Spending limit">{naira(e.spendingLimit)}</Detail> : null}
                  {e.customerAdvance ? <Detail label="Cash advance">{naira(e.customerAdvance)}</Detail> : null}
                  {e.actualSpend ? <Detail label="Actual spend">{naira(e.actualSpend)}</Detail> : null}
                  {e.balanceReturned ? <Detail label="Return to customer">{naira(e.balanceReturned)}</Detail> : null}
                  <Detail label="Reference">{e.referenceId}</Detail>
                </DetailGrid>
              </div>
              {e.paymentStatus === "PAID" && <RiderErrandMoney errandId={e._id} started={working} refreshKey={e.status} />}

              {e.status === "AWAITING_CONFIRMATION" && (
                <Notice tone="info" className="mt-4">
                  Waiting for the customer to confirm.
                  {e.paymentStatus === "PAID"
                    ? " You're paid your fee then. Any item money you didn't spend comes off it and is refunded to the customer."
                    : e.balanceReturned
                      ? ` Return ${naira(e.balanceReturned)} to them.`
                      : ""}
                </Notice>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {e.status === "RIDER_ASSIGNED" && (
                  <Button size="sm" loading={busy} onClick={() => act(e._id, () => errands.accept(e._id), "Errand accepted.")}>
                    Accept errand
                  </Button>
                )}
                {e.status === "ACCEPTED" && (
                  <Button size="sm" loading={busy} onClick={() => startErrand(e)}>
                    Start errand
                  </Button>
                )}
                {e.status === "IN_PROGRESS" && (
                  <Button size="sm" variant="secondary" loading={busy} onClick={() => act(e._id, () => errands.atPickup(e._id), "Marked as at pickup.")}>
                    I&apos;m at the pickup
                  </Button>
                )}
                {working && isPurchase && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setSpent("");
                      setExpenseNote("");
                      setExpenseError(null);
                      setExpenseResult(null);
                      setExpense(e);
                    }}
                  >
                    Record expense
                  </Button>
                )}
                {working && (
                  <Button
                    size="sm"
                    onClick={() => {
                      setCompleteNote("");
                      setCompleteError(null);
                      setCompleting(e);
                    }}
                  >
                    Mark complete
                  </Button>
                )}
              </div>
            </ExpandableRow>
          );
        })}
      </ul>

      <Modal
        open={!!expense}
        onClose={() => !expenseBusy && setExpense(null)}
        title={expenseResult ? "Expense recorded" : "Record expense"}
        size="sm"
        footer={
          expenseResult ? (
            <Button block onClick={() => setExpense(null)}>
              Done
            </Button>
          ) : (
            <>
              <Button variant="secondary" onClick={() => setExpense(null)} disabled={expenseBusy}>
                Cancel
              </Button>
              <Button onClick={recordExpense} loading={expenseBusy}>
                Save
              </Button>
            </>
          )
        }
      >
        {expenseResult ? (
          <div className="rounded-lg border border-brand-hairline px-4 py-1">
            <KeyValue label="You spent">{naira(spent)}</KeyValue>
            <KeyValue label="Return to customer" strong>
              {naira(expenseResult.balanceReturned)}
            </KeyValue>
          </div>
        ) : (
          <div className="space-y-4">
            <MoneyField
              id="actual-spend"
              label="Amount spent"
              value={spent}
              onChange={setSpent}
              hint={expense?.spendingLimit ? `You can spend up to ${naira(expense.spendingLimit)} (the item money).` : undefined}
            />
            <div>
              <label htmlFor="expense-note" className="dash-label">
                Note <span className="font-normal text-brand-ink-faint">(optional)</span>
              </label>
              <input id="expense-note" className="dash-input" placeholder="What did you buy?" value={expenseNote} onChange={(ev) => setExpenseNote(ev.target.value)} />
            </div>
            {expenseError && <Notice tone="danger">{expenseError}</Notice>}
          </div>
        )}
      </Modal>

      <Modal
        open={!!completing}
        onClose={() => !completeBusy && setCompleting(null)}
        title="Mark errand complete"
        description="Confirm you've finished the task and handed everything to the customer."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCompleting(null)} disabled={completeBusy}>
              Not yet
            </Button>
            <Button onClick={complete} loading={completeBusy}>
              Mark complete
            </Button>
          </>
        }
      >
        <label htmlFor="complete-note" className="dash-label">
          Note <span className="font-normal text-brand-ink-faint">(optional)</span>
        </label>
        <textarea id="complete-note" className="dash-input min-h-20 resize-y" value={completeNote} onChange={(ev) => setCompleteNote(ev.target.value)} />
        {completeError && (
          <Notice tone="danger" className="mt-3">
            {completeError}
          </Notice>
        )}
      </Modal>
    </>
  );
}

const ITEM_MONEY_STATUS: Record<string, string> = {
  not_sent: "Sent when you start",
  not_needed: "Not needed",
  processing: "On its way to you",
  sent: "Sent to you",
  failed: "Couldn't be sent",
};

/** Item money and fee for an errand (GET /errands/:id/payment), with a retry if the item money failed. */
function RiderErrandMoney({ errandId, started, refreshKey }: { errandId: string; started: boolean; refreshKey: string }) {
  const [money, setMoney] = useState<ErrandPayment | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    errands
      .payment(errandId)
      .then((m) => !cancelled && setMoney(m))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [errandId, refreshKey, tick]);

  if (!money) return null;

  const retry = async () => {
    setRetrying(true);
    try {
      const res = await errands.retryItemMoney(errandId);
      if (res.data?.status === "sent") toast.success(`${naira(res.data.amount)} item money sent to you.`);
      else if (res.data?.status === "failed") toast.error(res.data.error || "It still couldn't be sent. Try again shortly or contact support.");
      else toast.success("Item money is on its way.");
      setTick((t) => t + 1);
    } catch (e) {
      toast.error(errorMessage(e, "We couldn't send the item money."));
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className="mt-4 rounded-md border border-brand-hairline bg-white px-3 py-2">
      <p className="dash-eyebrow mb-1">Money</p>
      <DetailGrid>
        {money.itemMoney > 0 && (
          <Detail label="Item money">
            {naira(money.itemMoney)} · {ITEM_MONEY_STATUS[money.itemMoneyStatus ?? "not_sent"] ?? humanize(money.itemMoneyStatus)}
          </Detail>
        )}
        <Detail label="Errand fee">{naira(money.deliveryFee)}</Detail>
        {money.payoutStatus && <Detail label="Fee payout">{humanize(money.payoutStatus)}</Detail>}
      </DetailGrid>
      {started && money.itemMoneyStatus === "failed" && (
        <Button size="sm" className="mt-2" onClick={retry} loading={retrying}>
          Retry item money
        </Button>
      )}
    </div>
  );
}
