"use client";

import { useCallback, useEffect, useState } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { initials, naira } from "@/lib/app/format";
import { useInterval } from "@/lib/app/hooks";
import { negotiation as api, offerError, timeLeft, type Negotiation, type RiderOffer } from "@/lib/app/negotiation";
import { apiCode } from "@/lib/app/rider-api";
import { PriceStepper } from "../PriceStepper";
import { Button, Modal, Notice, Spinner } from "../ui";

const POLL_MS = 4000;

/**
 * "Offer your price": the customer's price is with nearby riders, who accept it
 * or counter. The customer can change it, then chooses one offer and pays.
 * `onChosen` opens the payment page for the agreed price; `onChanged` reloads the delivery.
 */
export function OffersPanel({ deliveryId, onChosen, onChanged }: { deliveryId: string; onChosen: () => Promise<void>; onChanged: () => void }) {
  const [neg, setNeg] = useState<Negotiation | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [draft, setDraft] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [priceError, setPriceError] = useState<string | null>(null);
  const [picked, setPicked] = useState<RiderOffer | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [chooseError, setChooseError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const n = await api.offers(deliveryId);
      setNeg(n);
      setLoadError(null);
      setNow(Date.now());
      if (n.status !== "open") onChanged();
    } catch (e) {
      setLoadError(offerError(e, "We couldn't load the offers."));
    }
    // onChanged is recreated each render; loading only depends on the delivery.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deliveryId]);

  useEffect(() => {
    load();
  }, [load]);

  useInterval(() => {
    if (document.visibilityState === "visible" && !choosing && !saving) load();
  }, POLL_MS);

  if (!neg) {
    return (
      <div className="rounded-lg border border-brand-hairline p-5 text-sm">
        {loadError ? (
          <>
            <p className="text-red-700">{loadError}</p>
            <button type="button" className="mt-1 text-brand-primary hover:underline" onClick={load}>
              Try again
            </button>
          </>
        ) : (
          <p className="flex items-center gap-2 text-brand-ink-muted">
            <Spinner /> Loading offers
          </p>
        )}
      </div>
    );
  }

  const windowLeft = timeLeft(neg.expiresAt, now);
  const offers = neg.offers.filter((o) => timeLeft(o.expiresAt, now));

  const savePrice = async () => {
    if (draft === null || draft === neg.customerOffer) return setDraft(null);
    setSaving(true);
    setPriceError(null);
    try {
      setNeg(await api.changePrice(deliveryId, draft));
      setDraft(null);
      toast.success("Price updated. Riders can see it now.");
      onChanged();
    } catch (e) {
      setPriceError(offerError(e, "We couldn't update your price."));
      if (apiCode(e) === "NEGOTIATION_CLOSED") onChanged();
    } finally {
      setSaving(false);
    }
  };

  const choose = async () => {
    if (!picked) return;
    setChoosing(true);
    setChooseError(null);
    try {
      await api.choose(deliveryId, picked.id);
    } catch (e) {
      setChooseError(offerError(e, "We couldn't choose this rider. Please try again."));
      setChoosing(false);
      load();
      return;
    }
    // Chosen: the rider is held while the customer pays.
    await onChosen();
    setChoosing(false);
    setPicked(null);
    onChanged();
  };

  const pickedName = picked?.rider?.name?.split(/\s+/)[0] || "this rider";

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-brand-hairline p-5">
        {draft === null ? (
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[13px] text-brand-ink-muted">Your price</p>
              <p className="mt-0.5 text-2xl font-semibold tabular-nums">{naira(neg.customerOffer)}</p>
              <p className="mt-0.5 text-[13px] text-brand-ink-muted">{windowLeft ? `Open to offers for ${windowLeft}` : "Closing soon"}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => { setPriceError(null); setDraft(neg.customerOffer); }}>
              Change
            </Button>
          </div>
        ) : (
          <>
            <PriceStepper
              label="Your price"
              value={draft}
              onChange={setDraft}
              min={neg.minOffer}
              max={neg.maxOffer}
              disabled={saving}
              hint={`${naira(neg.minOffer)} – ${naira(neg.maxOffer)} · recommended ${naira(neg.recommendedFare)}`}
            />
            {priceError && (
              <Notice tone="danger" className="mt-3">
                {priceError}
              </Notice>
            )}
            <div className="mt-4 flex justify-center gap-2">
              <Button variant="secondary" onClick={() => setDraft(null)} disabled={saving}>
                Cancel
              </Button>
              <Button onClick={savePrice} loading={saving}>
                Update price
              </Button>
            </div>
          </>
        )}
      </div>

      {offers.length === 0 ? (
        <div className="rounded-lg border border-brand-hairline p-5" role="status">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Spinner className="text-brand-primary" /> Waiting for riders
          </p>
          <p className="mt-1 text-[13px] text-brand-ink-muted">Your price has gone to nearby riders. Their offers appear here as they respond.</p>
        </div>
      ) : (
        <section aria-label="Rider offers">
          <h2 className="mb-2 text-sm font-semibold">
            {offers.length} offer{offers.length === 1 ? "" : "s"}
          </h2>
          <ul className="space-y-3">
            {offers.map((o) => (
              <OfferCard key={o.id} offer={o} now={now} onChoose={() => { setChooseError(null); setPicked(o); }} />
            ))}
          </ul>
        </section>
      )}

      {loadError && <p className="text-[13px] text-red-700">{loadError} Trying again.</p>}
      <p className="text-[13px] text-brand-ink-muted">You can leave this page. You&apos;ll get a notification when riders respond, and you pay only after choosing one.</p>

      <Modal
        open={!!picked}
        onClose={() => !choosing && setPicked(null)}
        title={`Choose ${pickedName} for ${naira(picked?.amount)}?`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPicked(null)} disabled={choosing}>
              Not yet
            </Button>
            <Button onClick={choose} loading={choosing}>
              Choose and pay
            </Button>
          </>
        }
      >
        <p className="text-sm text-brand-ink-secondary">
          You pay {naira(picked?.amount)} now. {pickedName === "this rider" ? "The rider" : pickedName} heads to the pickup as soon as your payment is confirmed.
        </p>
        {chooseError && (
          <Notice tone="danger" className="mt-3">
            {chooseError}
          </Notice>
        )}
      </Modal>
    </div>
  );
}

function OfferCard({ offer, now, onChoose }: { offer: RiderOffer; now: number; onChoose: () => void }) {
  const r = offer.rider;
  const diff = offer.differenceFromYourOffer ?? 0;
  const vehicle = [[r?.vehicle?.color, r?.vehicle?.type].filter(Boolean).join(" "), r?.vehicle?.plateNumber].filter(Boolean).join(" · ");
  const distance = [r?.etaMinutes != null && `${r.etaMinutes} min away`, r?.distanceToPickupKm != null && `${r.distanceToPickupKm} km`].filter(Boolean).join(" · ");

  return (
    <li className="rounded-lg border border-brand-hairline p-4">
      <div className="flex items-start gap-3">
        {r?.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={r.avatarUrl} alt="" className="size-10 shrink-0 rounded-full object-cover" />
        ) : (
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-canvas-soft text-sm font-medium ring-1 ring-brand-hairline ring-inset">
            {initials(r?.name)}
          </span>
        )}
        <div className="min-w-0 flex-1 text-[13px] text-brand-ink-muted">
          <p className="truncate text-sm font-medium text-brand-ink">{r?.name || "Rider"}</p>
          <p className="flex flex-wrap items-center gap-x-1.5">
            {r?.rating ? (
              <span className="inline-flex items-center gap-0.5">
                <Star aria-hidden className="size-3 fill-amber-400 text-amber-400" />
                {r.rating.toFixed(1)}
                {r.totalRatings ? ` (${r.totalRatings})` : ""} ·
              </span>
            ) : null}
            {r?.completedTrips ? `${r.completedTrips} trips` : "New rider"}
          </p>
          {vehicle && <p className="first-letter:uppercase">{vehicle}</p>}
          {distance && <p>{distance}</p>}
        </div>
        <div className="shrink-0 text-right">
          <p className="text-lg font-semibold tabular-nums">{naira(offer.amount)}</p>
          <p className="text-xs text-brand-ink-muted">{diff === 0 ? "Your price" : `${naira(Math.abs(diff))} ${diff > 0 ? "more" : "less"}`}</p>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="text-xs text-brand-ink-muted">Ends in {timeLeft(offer.expiresAt, now)}</span>
        <Button size="sm" onClick={onChoose}>
          Choose
        </Button>
      </div>
    </li>
  );
}
