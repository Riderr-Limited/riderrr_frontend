"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { naira } from "@/lib/app/format";
import { negotiation as api, offerError, timeLeft } from "@/lib/app/negotiation";
import { apiCode, apiStatus } from "@/lib/app/rider-api";
import { toWorkBlock, useRider } from "@/lib/app/rider-runtime";
import { PriceStepper } from "../PriceStepper";
import { Button } from "../ui";

/** The request won't take this rider's offer any more. */
const CLOSED = ["NEGOTIATION_CLOSED", "ALREADY_DECLINED", "DELIVERY_NOT_FOUND"];
/** Fix the amount and send again. */
const FIXABLE = ["OFFER_TOO_LOW", "OFFER_TOO_HIGH", "VALIDATION_FAILED"];

/**
 * The price part of the request modal for negotiable requests: accept the
 * customer's price, counter, change or withdraw. Every amount is what the rider
 * receives. `negotiation` is null for fixed-price jobs and rides.
 */
export function useRiderOffer({
  refused,
  setError,
  setWaiting,
}: {
  refused: (e: unknown, jobId: string) => boolean;
  setError: (message: string | null) => void;
  setWaiting: (waiting: boolean) => void;
}) {
  const { offer, dismissOffer, updateNegotiation } = useRider();
  const job = offer?.kind === "delivery" ? offer.job : null;
  const neg = (job?.negotiable && job.negotiation) || null;
  const id = job?._id;
  const [countering, setCountering] = useState(false);
  const [amount, setAmount] = useState(0);
  const [sending, setSending] = useState<"accept" | "counter" | "withdraw" | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setCountering(false);
    setSending(null);
    setNow(Date.now());
  }, [id]);

  const negotiable = !!neg;
  useEffect(() => {
    if (!negotiable) return;
    const t = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(t);
  }, [negotiable]);

  if (!neg || !id) return { negotiation: null, body: null, footer: () => null };

  const mine = neg.myOffer ?? null;
  const remaining = mine?.status === "pending" ? timeLeft(mine.expiresAt, now) : null;
  const live = !!mine && !!remaining;
  const lapsed = !!mine && !live && (mine.status === "pending" || mine.status === "expired");

  const send = async (action: "accept" | "counter") => {
    setError(null);
    setWaiting(false);
    setSending(action);
    try {
      const res = await api.send(id, action === "accept" ? { action } : { action, amount });
      updateNegotiation(id, { ...res.negotiation, myOffer: res.negotiation?.myOffer ?? res.offer });
      setNow(Date.now());
      setCountering(false);
    } catch (e) {
      if (refused(e, id)) return;
      const code = apiCode(e) ?? "";
      if (code === "NOT_OFFERED_YET") return setWaiting(true);
      setError(offerError(e, "We couldn't send your offer. Please try again."));
      if (CLOSED.includes(code) || (apiStatus(e) === 409 && !toWorkBlock(e) && !FIXABLE.includes(code) && code !== "NOT_ONLINE")) {
        window.setTimeout(() => dismissOffer(id), 2500);
      }
    } finally {
      setSending(null);
    }
  };

  const withdraw = async () => {
    setError(null);
    setSending("withdraw");
    try {
      await api.withdraw(id);
      updateNegotiation(id, { myOffer: null });
      toast.success("Offer withdrawn.");
    } catch (e) {
      setError(offerError(e, "We couldn't withdraw your offer."));
    } finally {
      setSending(null);
    }
  };

  const startCounter = () => {
    // Start one step above the customer's price: a counter must differ from it.
    const above = Math.min(neg.maxOffer, Math.ceil((neg.customerOffer + 1) / 100) * 100);
    setAmount(live && mine.type === "counter" ? mine.amount : above);
    setError(null);
    setCountering(true);
  };

  const body = countering ? (
    <div className="mt-5">
      <PriceStepper
        label="What do you want to receive?"
        value={amount}
        onChange={setAmount}
        min={neg.minOffer}
        max={neg.maxOffer}
        step={50}
        disabled={!!sending}
        hint={`${naira(neg.minOffer)} – ${naira(neg.maxOffer)} · suggested ${naira(neg.recommendedFare)}`}
      />
    </div>
  ) : live ? (
    <div className="mt-4 rounded-md border border-brand-hairline p-4 text-center" role="status">
      <p className="text-[13px] text-brand-ink-muted">Offer sent</p>
      <p className="mt-0.5 text-lg font-semibold tabular-nums">You receive {naira(mine.amount)}</p>
      <p className="mt-0.5 text-[13px] text-brand-ink-muted">Waiting for the customer to choose · ends in {remaining}</p>
      <button type="button" className="mt-2 text-[13px] font-medium text-red-700 hover:underline disabled:opacity-60" onClick={withdraw} disabled={!!sending}>
        {sending === "withdraw" ? "Withdrawing…" : "Withdraw offer"}
      </button>
    </div>
  ) : (
    <p className="mt-3 text-[13px] text-brand-ink-muted">
      {lapsed ? "Your last offer expired. You can send one again." : "Accept the customer's price or ask for a different amount. They choose a rider, then pay."}
    </p>
  );

  const footer = ({ decline, declining }: { decline: () => void; declining: boolean }) =>
    countering ? (
      <>
        <Button variant="secondary" onClick={() => setCountering(false)} disabled={!!sending}>
          Back
        </Button>
        {/* Sending the customer's own price is "accept", not a counter. */}
        <Button onClick={() => send(amount === neg.customerOffer ? "accept" : "counter")} loading={sending === "counter" || sending === "accept"}>
          Send {naira(amount)}
        </Button>
      </>
    ) : live ? (
      <>
        <Button variant="secondary" onClick={startCounter} disabled={!!sending}>
          Change offer
        </Button>
        <Button onClick={() => dismissOffer(id)} disabled={!!sending}>
          Done
        </Button>
      </>
    ) : (
      <>
        <Button variant="secondary" onClick={decline} loading={declining} disabled={!!sending || declining}>
          Decline
        </Button>
        <Button variant="secondary" onClick={startCounter} disabled={!!sending || declining}>
          Counter
        </Button>
        <Button onClick={() => send("accept")} loading={sending === "accept"} disabled={!!sending || declining}>
          Accept {naira(neg.customerOffer)}
        </Button>
      </>
    );

  return { negotiation: neg, body, footer };
}
