"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { RouteStops } from "@/components/dashboard/primitives";
import { errorMessage } from "@/lib/app/api";
import { ERRAND_CANCELLABLE, ERRAND_TERMINAL, errandStatus, formatDateTime, humanize, naira } from "@/lib/app/format";
import { errands, type ErrandPayment } from "@/lib/app/services";
import { AlreadyPaidError, startCheckout } from "@/lib/app/checkout";
import type { Errand } from "@/lib/app/types";
import { Button, Modal, Notice, ReasonModal, StatusBadge } from "../ui";
import { Detail, DetailGrid, ExpandableRow } from "../Expandable";

export function ErrandList({ items, onChanged }: { items: Errand[]; onChanged: () => void }) {
  const [confirming, setConfirming] = useState<Errand | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [disputeId, setDisputeId] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);

  const pay = async (e: Errand) => {
    setPayingId(e._id);
    try {
      await startCheckout({ errandId: e._id });
    } catch (err) {
      if (err instanceof AlreadyPaidError) {
        toast.success("This errand is already paid.");
        onChanged();
      } else {
        toast.error(err instanceof Error ? err.message : "We couldn't open the payment page.");
      }
      setPayingId(null);
    }
  };

  const confirm = async () => {
    if (!confirming) return;
    setConfirmBusy(true);
    setConfirmError(null);
    try {
      const res = await errands.confirmCompletion(confirming._id);
      if (!res.success) throw new Error(res.message);
      setConfirming(null);
      const refund = res.settlement?.refundToCustomer ?? 0;
      toast.success("Errand completed.", refund > 0 ? { description: `${naira(refund)} of unused item money will be refunded to you.` } : undefined);
      onChanged();
    } catch (e) {
      setConfirmError(errorMessage(e, "We couldn't confirm this errand."));
    } finally {
      setConfirmBusy(false);
    }
  };

  return (
    <>
      <ul className="divide-y divide-brand-hairline overflow-hidden rounded-lg border border-brand-hairline">
        {items.map((e) => {
          const meta = errandStatus(e.status);
          const canConfirm = e.status === "AWAITING_CONFIRMATION";
          const paidInApp = e.paymentStatus === "PAID";
          const needsPayment = !paidInApp && e.paymentStatus === "UNPAID" && !ERRAND_TERMINAL.includes(e.status);
          const canCancel = ERRAND_CANCELLABLE.includes(e.status);
          const canDispute = !ERRAND_TERMINAL.includes(e.status) && !e.disputeRaised;
          return (
            <ExpandableRow
              key={e._id}
              defaultOpen={canConfirm || needsPayment}
              summary={
                <div className="flex items-start gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{e.description}</p>
                    <p className="mt-0.5 truncate text-[13px] text-brand-ink-muted">
                      {humanize(e.errandType)} · {e.pickupLocation?.address}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <StatusBadge tone={needsPayment ? "warning" : meta.tone}>{needsPayment ? "Awaiting payment" : meta.label}</StatusBadge>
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
                  {e.companyId?.name && <Detail label="Company">{e.companyId.name}</Detail>}
                  <Detail label="Reference">{e.referenceId}</Detail>
                  {e.spendingLimit ? <Detail label="Spending limit">{naira(e.spendingLimit)}</Detail> : null}
                  {e.customerAdvance ? <Detail label="Cash advance">{naira(e.customerAdvance)}</Detail> : null}
                  {e.actualSpend ? <Detail label="Actually spent">{naira(e.actualSpend)}</Detail> : null}
                  {e.balanceReturned ? <Detail label="Change to collect">{naira(e.balanceReturned)}</Detail> : null}
                  {e.serviceFee ? <Detail label="Service fee">{naira(e.serviceFee)}</Detail> : null}
                  {e.paymentMethod && !e.paymentStatus && <Detail label="Payment">{humanize(e.paymentMethod)}</Detail>}
                </DetailGrid>
              </div>
              {e.paymentStatus && <ErrandMoney errandId={e._id} refreshKey={`${e.status}-${e.paymentStatus}`} />}

              {canConfirm && (
                <Notice tone="info" className="mt-4">
                  The rider has finished the task.
                  {!paidInApp && e.balanceReturned
                    ? ` Collect ${naira(e.balanceReturned)} change before confirming.`
                    : " Confirm to close the errand and pay the rider. Unused item money is refunded to you automatically."}
                </Notice>
              )}
              {e.disputeRaised && (
                <Notice tone="danger" className="mt-4">
                  Dispute raised — our support team is reviewing it.
                </Notice>
              )}

              {(canConfirm || canCancel || canDispute || needsPayment) && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {needsPayment && (
                    <Button size="sm" loading={payingId === e._id} onClick={() => pay(e)}>
                      Pay now
                    </Button>
                  )}
                  {canConfirm && (
                    <Button size="sm" onClick={() => { setConfirmError(null); setConfirming(e); }}>
                      Confirm completion
                    </Button>
                  )}
                  {canCancel && (
                    <Button size="sm" variant="secondary" onClick={() => setCancelId(e._id)}>
                      Cancel errand
                    </Button>
                  )}
                  {canDispute && (
                    <Button size="sm" variant="danger-outline" onClick={() => setDisputeId(e._id)}>
                      Report a problem
                    </Button>
                  )}
                </div>
              )}
            </ExpandableRow>
          );
        })}
      </ul>

      <Modal
        open={!!confirming}
        onClose={() => setConfirming(null)}
        title="Confirm completion"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirming(null)} disabled={confirmBusy}>
              Not yet
            </Button>
            <Button onClick={confirm} loading={confirmBusy}>
              Yes, confirm
            </Button>
          </>
        }
      >
        <p className="text-sm text-brand-ink-secondary">Has the rider completed the errand?</p>
        {confirming?.balanceReturned && confirming.paymentStatus !== "PAID" ? (
          <p className="mt-2 text-sm text-brand-ink-secondary">
            Make sure you received <strong className="font-medium text-brand-ink">{naira(confirming.balanceReturned)}</strong> in change.
          </p>
        ) : null}
        {confirmError && (
          <Notice tone="danger" className="mt-3">
            {confirmError}
          </Notice>
        )}
      </Modal>

      <ReasonModal
        open={!!cancelId}
        onClose={() => setCancelId(null)}
        title="Cancel errand?"
        confirmLabel="Cancel errand"
        cancelLabel="Keep errand"
        onConfirm={async (reason) => {
          if (!cancelId) return;
          let refund: { refundPending?: boolean; amount?: number } | undefined;
          try {
            const res = await errands.cancel(cancelId, reason || "Cancelled by customer");
            if (!res.success) throw new Error(res.message);
            refund = res.refund;
          } catch (e) {
            throw new Error(errorMessage(e, "We couldn't cancel this errand."));
          }
          setCancelId(null);
          toast.success("Errand cancelled.", refund?.refundPending ? { description: `A full refund of ${naira(refund.amount)} is on its way.` } : undefined);
          onChanged();
        }}
      />

      <ReasonModal
        open={!!disputeId}
        onClose={() => setDisputeId(null)}
        title="Report a problem"
        description="Tell us what went wrong and our support team will review it."
        placeholder="e.g. The rider didn't return my change"
        required
        maxLength={500}
        confirmLabel="Submit"
        cancelLabel="Cancel"
        onConfirm={async (details) => {
          if (!disputeId) return;
          try {
            const res = await errands.dispute(disputeId, details);
            if (!res.success) throw new Error(res.message);
          } catch (e) {
            throw new Error(errorMessage(e, "We couldn't submit your report."));
          }
          setDisputeId(null);
          toast.success("Thanks — support will review this.");
          onChanged();
        }}
      />
    </>
  );
}

const ITEM_MONEY_STATUS: Record<string, string> = {
  not_sent: "Not sent yet",
  not_needed: "Not needed",
  processing: "Being sent to the rider",
  sent: "Sent to the rider",
  failed: "Couldn't be sent yet",
};

/** What was paid for an errand and where the money went (GET /errands/:id/payment). Loads when the row opens. */
function ErrandMoney({ errandId, refreshKey }: { errandId: string; refreshKey: string }) {
  const [money, setMoney] = useState<ErrandPayment | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    errands
      .payment(errandId)
      .then((m) => !cancelled && setMoney(m))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [errandId, refreshKey]);

  if (failed || !money) return null;
  return (
    <div className="mt-4 rounded-md border border-brand-hairline bg-white px-3 py-2">
      <p className="dash-eyebrow mb-1">Money</p>
      <DetailGrid>
        <Detail label="Total">
          {naira(money.total)} · {money.status === "successful" ? "Paid" : humanize(money.status)}
        </Detail>
        {money.itemMoney > 0 && <Detail label="Item money">{naira(money.itemMoney)}</Detail>}
        <Detail label="Errand fee">{naira(money.deliveryFee)}</Detail>
        {money.itemMoney > 0 && money.itemMoneyStatus && <Detail label="Item money status">{ITEM_MONEY_STATUS[money.itemMoneyStatus] ?? humanize(money.itemMoneyStatus)}</Detail>}
        {money.refund && (
          <Detail label="Refund">
            {naira(money.refund.amount)} · {humanize(money.refund.status)}
          </Detail>
        )}
      </DetailGrid>
    </div>
  );
}
