"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Bike, CalendarClock, Clock, CreditCard, HandCoins, Navigation, Plus, Tag, X, Zap, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { RouteStops } from "@/components/dashboard/primitives";
import { cn } from "@/lib/utils";
import { errorMessage } from "@/lib/app/api";
import { PHONE_HINT, isValidNigerianPhone, naira, normalizeNigerianPhone } from "@/lib/app/format";
import { distanceKm, getCurrentPosition, reverseGeocode } from "@/lib/app/maps";
import { deliveries } from "@/lib/app/services";
import { useSession } from "@/lib/app/session";
import { MAX_STOPS, MIN_TRIP_KM, shortAddress } from "@/lib/app/stops";
import type { FareQuote, Place } from "@/lib/app/types";
import { Button, Notice, Spinner, Stepper } from "../ui";
import { PlaceInput } from "../PlaceInput";
import { PriceStepper } from "../PriceStepper";
import { StopList } from "../StopList";
import { RouteMap } from "../RouteMap";
import { apiCode, apiErrorBody } from "@/lib/app/rider-api";
import { startCheckout } from "@/lib/app/checkout";

const STEPS = ["Route", "Details", "Payment"];
const TOO_CLOSE = "Pickup and drop-off are too close together. They need to be at least 100 m apart.";

type Quote = FareQuote & { drivers: number; eta: string };

/** A drop-off being filled in. With only one, the name isn't asked for. */
type Dropoff = { id: number; place: Place | null; name: string; phone: string; item: string };
const newDropoff = (id: number): Dropoff => ({ id, place: null, name: "", phone: "", item: "" });

export function DeliveryFlow() {
  const router = useRouter();
  const user = useSession((s) => s.user);
  const [step, setStep] = useState(0);
  const [pickup, setPickup] = useState<Place | null>(null);
  const [dropoffs, setDropoffs] = useState<Dropoff[]>(() => [newDropoff(0)]);
  const nextId = useRef(1);
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);
  const [recent, setRecent] = useState<Place[]>([]);
  const [when, setWhen] = useState<"now" | "later">("now");
  const [scheduleAt, setScheduleAt] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteState, setQuoteState] = useState<"idle" | "loading" | "error">("idle");
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const quoteSeq = useRef(0);
  // "Offer your price": riders accept it or counter, and the customer chooses one before paying.
  const [priceMode, setPriceMode] = useState<"standard" | "offer">("standard");
  const [myPrice, setMyPrice] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const multi = dropoffs.length > 1;
  const first = dropoffs[0];
  const update = (id: number, change: Partial<Dropoff>) => setDropoffs((all) => all.map((d) => (d.id === id ? { ...d, ...change } : d)));
  /** What's being sent: one description, or each stop's. */
  const itemType = [...new Set(dropoffs.map((d) => d.item.trim()).filter(Boolean))].join(", ").slice(0, 100);

  // Recent addresses from past deliveries, like the mobile app's "Recent" list.
  useEffect(() => {
    deliveries
      .mine()
      .then((list) => {
        const seen = new Map<string, Place>();
        for (const d of list) {
          for (const s of [...(d.stops ?? [d.dropoff]), d.pickup]) {
            if (s?.address && s.lat && !seen.has(s.address)) seen.set(s.address, { address: s.address, lat: s.lat, lng: s.lng });
          }
        }
        setRecent(Array.from(seen.values()).slice(0, 8));
      })
      .catch(() => {});
  }, []);

  // Pre-fill pickup with the current location when the browser already allows it,
  // unless the customer has started typing a pickup by the time GPS and geocoding answer.
  const pickupTyped = useRef(false);
  useEffect(() => {
    navigator.permissions
      ?.query({ name: "geolocation" as PermissionName })
      .then(async (p) => {
        if (p.state !== "granted") return;
        const pos = await getCurrentPosition();
        setMe({ lat: pos.lat, lng: pos.lng });
        const geo = await reverseGeocode(pos.lat, pos.lng);
        if (pickupTyped.current) return;
        setPickup((current) => current ?? { address: geo?.address ?? "Current location", lat: pos.lat, lng: pos.lng });
      })
      .catch(() => {});
  }, []);

  const loadQuote = async (list = dropoffs) => {
    const places = list.map((d) => d.place).filter((p): p is Place => !!p);
    if (!pickup || places.length !== list.length) return;
    const seq = ++quoteSeq.current;
    setQuoteState("loading");
    setQuoteError(null);
    setQuote(null);
    try {
      const [q, drivers] = await Promise.all([
        deliveries.quote({
          pickupLat: pickup.lat,
          pickupLng: pickup.lng,
          ...(places.length > 1 ? { stops: places.map((p) => ({ lat: p.lat, lng: p.lng })) } : { dropoffLat: places[0].lat, dropoffLng: places[0].lng }),
          itemType,
          itemWeight: 2,
        }),
        deliveries.nearbyDrivers(pickup.lat, pickup.lng).catch(() => null),
      ]);
      if (seq !== quoteSeq.current) return; // a newer quote is on its way
      if (!q.success) throw new Error();
      const limits = q.data.negotiation;
      if (limits) setMyPrice((p) => (p >= limits.minOffer && p <= limits.maxOffer ? p : limits.recommendedFare));
      setQuote({
        ...q.data,
        drivers: drivers?.data?.summary?.total ?? 0,
        eta: drivers?.data?.summary?.closestDriver?.eta?.text ?? "",
      });
      setQuoteState("idle");
    } catch (e) {
      if (seq !== quoteSeq.current) return;
      const code = apiCode(e);
      const body = apiErrorBody<{ message?: string }>(e);
      setQuoteError(
        code === "LOCATIONS_TOO_CLOSE"
          ? TOO_CLOSE
          : code === "INVALID_STOPS" || code === "TOO_MANY_STOPS"
            ? (body?.message ?? null)
            : places.length > 1 && /dropoff coordinates are required/i.test(body?.message ?? "")
              ? "Sending to several places isn't available right now. Please book each one separately." // older backup server
              : null,
      );
      setQuoteState("error");
    }
  };

  const next = () => {
    setError(null);
    if (step === 0) {
      if (!pickup) return setError("Choose a pickup address from the suggestions.");
      const seen = new Set<string>();
      for (const [i, d] of dropoffs.entries()) {
        if (!d.place) return setError(multi ? `Choose an address for stop ${i + 1} from the suggestions, or remove it.` : "Choose a drop-off address from the suggestions.");
        if (distanceKm(pickup, d.place) < MIN_TRIP_KM) return setError(multi ? `Stop ${i + 1} is too close to the pickup. It needs to be at least 100 m away.` : TOO_CLOSE);
        const key = `${d.place.lat},${d.place.lng}`;
        if (seen.has(key)) return setError(`Stop ${i + 1} is already on your list.`);
        seen.add(key);
      }
      setStep(1);
    } else if (step === 1) {
      for (const [i, d] of dropoffs.entries()) {
        const at = multi ? `Stop ${i + 1}: ` : "";
        if (multi && !d.name.trim()) return setError(`${at}enter the recipient's name.`);
        if (!isValidNigerianPhone(d.phone)) return setError(`${at || "Recipient's phone: "}${PHONE_HINT}`);
        if (!d.item.trim()) return setError(multi ? `${at}describe what they're getting.` : "Describe what you're sending.");
      }
      setStep(2);
      loadQuote();
    }
  };

  const total = quote?.fare?.totalFare ?? 0;
  const extraStops = quote?.fareBreakdown?.find((l) => l.label === "Extra Stops")?.amount;
  // Only servers with negotiation send limits; scheduled deliveries can't be negotiated.
  const limits = when === "now" ? (quote?.negotiation ?? null) : null;
  const offering = !!limits && priceMode === "offer";

  const shorter = multi ? quote?.suggestedOrder : null;
  const takeShorterRoute = () => {
    if (!shorter) return;
    const reordered = shorter.order.map((i) => dropoffs[i]);
    setDropoffs(reordered);
    loadQuote(reordered);
  };

  /** Scheduled bookings must be 30 minutes to 7 days ahead (INVALID_SCHEDULE_TIME otherwise). */
  const scheduleProblem = (): string | null => {
    if (when !== "later") return null;
    if (!scheduleAt) return "Choose the date and time for pickup.";
    const at = new Date(scheduleAt).getTime();
    if (!Number.isFinite(at)) return "Choose a valid date and time.";
    if (at < Date.now() + 30 * 60000) return "Schedule pickup at least 30 minutes from now.";
    if (at > Date.now() + 7 * 24 * 3600000) return "You can schedule up to 7 days ahead.";
    return null;
  };

  const submit = async () => {
    const place = first.place;
    if (!pickup || !place || !user) return;
    const problem = scheduleProblem();
    if (problem) return setError(problem);
    setSubmitting(true);
    setError(null);
    try {
      const res = await deliveries.request({
        pickupAddress: pickup.address,
        pickupLat: pickup.lat,
        pickupLng: pickup.lng,
        pickupName: user.name ?? "",
        pickupPhone: user.phone ?? "",
        // With several stops, no dropoff fields on purpose: a server without stops then
        // refuses the booking instead of delivering only the first one.
        ...(multi
          ? {
              stops: dropoffs.map((d) => ({
                address: d.place!.address,
                lat: d.place!.lat,
                lng: d.place!.lng,
                recipientName: d.name.trim(),
                recipientPhone: normalizeNigerianPhone(d.phone),
                itemDescription: d.item.trim(),
              })),
            }
          : {
              dropoffAddress: place.address,
              dropoffLat: place.lat,
              dropoffLng: place.lng,
              recipientName: user.name ?? "",
              recipientPhone: normalizeNigerianPhone(first.phone),
            }),
        companyId: user.companyId ?? undefined,
        itemWeight: 2,
        itemValue: 5000,
        itemType,
        itemDescription: itemType,
        paymentMethod: "checkout",
        ...(when === "later" && scheduleAt ? { scheduledFor: new Date(scheduleAt).toISOString() } : {}),
        quoteId: quote?.quoteId,
        expectedFare: total,
        ...(offering ? { negotiate: true, offerAmount: myPrice } : {}),
      });
      const { delivery, deliveryId, nextAction } = res.data ?? ({} as typeof res.data);
      const id = delivery?._id ?? deliveryId;
      if (!id) throw new Error(res.message || "We couldn't create your delivery.");
      if (offering) {
        // Nothing to pay until the customer chooses a rider: offers show on the delivery's page.
        if (nextAction !== "wait_for_offers") toast.info("Riders can't make offers on this booking. You can still pay the standard fare.");
        router.push(`/app/deliveries/${id}`);
        return;
      }
      // Every delivery is paid on the checkout page before it goes to riders.
      try {
        await startCheckout({ deliveryId: id });
      } catch (payErr) {
        // The booking exists; let the customer pay from its page (unpaid bookings expire after 15 minutes).
        router.push(`/app/deliveries/${id}?pay=1`);
        throw payErr;
      }
      return; // leaving for the checkout page
    } catch (e) {
      const code = apiCode(e);
      // Prices follow road distance and can move between the quote and booking; quote again.
      const changed = apiErrorBody<{ message?: string; data?: { currentFare?: number } }>(e);
      if (code === "FARE_CHANGED" || /fare has changed/i.test(changed?.message ?? "")) {
        const now = changed?.data?.currentFare;
        setError(`The price changed${now ? ` to ${naira(now)}` : ""}. Check the new price and continue again.`);
        setSubmitting(false);
        loadQuote();
        return;
      }
      if (code === "OFFER_TOO_LOW" || code === "OFFER_TOO_HIGH") loadQuote(); // the limits moved
      setError(
        code === "INVALID_SCHEDULE_TIME"
          ? errorMessage(e, "Choose a time 30 minutes to 7 days from now.")
          : code === "CASH_NOT_ACCEPTED"
            ? "Cash isn't accepted. You'll pay by card, transfer, OPay or USSD."
            : errorMessage(e, "We couldn't send your request."),
      );
      setSubmitting(false);
    }
  };

  const summary = useMemo(
    () => (
      <div className="rounded-lg border border-brand-hairline p-4">
        {multi ? (
          <StopList
            pickup={pickup?.address}
            stops={dropoffs.map((d, i) => ({ order: i + 1, address: d.place?.address ?? "—", ...(step >= 2 ? { name: d.name, itemDescription: d.item } : {}) }))}
          />
        ) : (
          <RouteStops pickup={pickup?.address} dropoff={first.place?.address} />
        )}
        {step >= 2 && !multi && (
          <p className="mt-3 border-t border-brand-hairline pt-3 text-sm text-brand-ink-muted">
            {first.item} · to {first.phone}
          </p>
        )}
      </div>
    ),
    [pickup, dropoffs, first, multi, step],
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
      <div>
        <Stepper steps={STEPS} current={step} />

        {step === 0 && (
          <div className="space-y-4">
            <PlaceInput label="Pickup" marker="pickup" value={pickup} onChange={setPickup} onType={() => (pickupTyped.current = true)} placeholder="Where should the rider collect it?" bias={me} recent={recent} />
            {dropoffs.map((d, i) => (
              <div key={d.id} className="relative">
                <PlaceInput
                  label={multi ? `Stop ${i + 1}` : "Drop-off"}
                  marker="dropoff"
                  value={d.place}
                  onChange={(place) => { setError(null); update(d.id, { place }); }}
                  placeholder={i === 0 ? "Where is it going?" : "Where to next?"}
                  bias={me ?? pickup}
                  recent={recent}
                />
                {multi && (
                  <button
                    type="button"
                    className="absolute top-0 right-0 inline-flex items-center gap-1 text-[13px] text-brand-ink-muted hover:text-red-700"
                    onClick={() => { setError(null); setDropoffs((all) => all.filter((x) => x.id !== d.id)); }}
                    aria-label={`Remove stop ${i + 1}`}
                  >
                    <X aria-hidden className="size-3.5" /> Remove
                  </button>
                )}
              </div>
            ))}
            {dropoffs.length < MAX_STOPS ? (
              <button
                type="button"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-primary hover:underline"
                onClick={() => { const id = nextId.current++; setDropoffs((all) => [...all, newDropoff(id)]); }}
              >
                <Plus aria-hidden className="size-4" /> {multi ? "Add another stop" : "Send to more than one place"}
              </button>
            ) : (
              <p className="text-[13px] text-brand-ink-muted">You can add up to {MAX_STOPS} stops to one delivery.</p>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            {!multi && summary}
            {multi &&
              dropoffs.map((d, i) => (
                <fieldset key={d.id} className="rounded-lg border border-brand-hairline p-4">
                  <legend className="px-1 text-sm font-medium">
                    Stop {i + 1} · {shortAddress(d.place?.address)}
                  </legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor={`name-${d.id}`} className="dash-label">
                        Recipient&apos;s name
                      </label>
                      <input id={`name-${d.id}`} className="dash-input h-11" maxLength={100} value={d.name} onChange={(e) => update(d.id, { name: e.target.value })} />
                    </div>
                    <div>
                      <label htmlFor={`phone-${d.id}`} className="dash-label">
                        Recipient&apos;s phone
                      </label>
                      <input
                        id={`phone-${d.id}`}
                        type="tel"
                        className="dash-input h-11"
                        placeholder="08012345678"
                        value={d.phone}
                        onChange={(e) => update(d.id, { phone: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor={`item-${d.id}`} className="dash-label">
                        What are they getting?
                      </label>
                      <input id={`item-${d.id}`} className="dash-input h-11" maxLength={100} value={d.item} onChange={(e) => update(d.id, { item: e.target.value })} />
                    </div>
                  </div>
                </fieldset>
              ))}
            {!multi && (
            <>
            <div>
              <label htmlFor="recipient-phone" className="dash-label">
                Recipient&apos;s phone
              </label>
              <div className="flex gap-2">
                <input
                  id="recipient-phone"
                  type="tel"
                  autoComplete="tel"
                  className="dash-input h-11"
                  placeholder="08012345678"
                  value={first.phone}
                  onChange={(e) => update(first.id, { phone: e.target.value })}
                />
                {user?.phone && (
                  <Button variant="secondary" className="h-11" onClick={() => update(first.id, { phone: user.phone ?? "" })}>
                    Use mine
                  </Button>
                )}
              </div>
            </div>
            <div>
              <label htmlFor="item" className="dash-label">
                What are you sending?
              </label>
              <input
                id="item"
                className="dash-input h-11"
                placeholder="e.g. Documents, a phone, clothes"
                value={first.item}
                maxLength={100}
                onChange={(e) => update(first.id, { item: e.target.value })}
              />
            </div>
            </>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="rounded-lg border border-brand-hairline p-5">
              {quoteState === "loading" ? (
                <div className="flex items-center gap-2 text-sm text-brand-ink-muted">
                  <Spinner /> Calculating your fare
                </div>
              ) : quoteState === "error" ? (
                quoteError ? (
                  <div>
                    <p className="text-sm font-medium text-red-700">{quoteError}</p>
                    <p className="mt-1 text-[13px] text-brand-ink-muted">Go back to change your addresses.</p>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-medium text-red-700">Delivery isn&apos;t available for this route yet.</p>
                    <button type="button" onClick={() => loadQuote()} className="mt-1 text-sm text-brand-primary hover:underline">
                      Try again
                    </button>
                  </div>
                )
              ) : quote ? (
                <>
                  <p className="text-[13px] text-brand-ink-muted">{limits ? "Recommended fare" : "Estimated fare"}</p>
                  <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{quote.fare?.formatted ?? naira(total)}</p>
                  {multi && extraStops ? <p className="mt-1 text-[13px] text-brand-ink-muted">Includes {naira(extraStops)} for extra stops</p> : null}
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-brand-ink-muted">
                    {quote.distance?.formatted && (
                      <span className="inline-flex items-center gap-1.5">
                        <Navigation aria-hidden className="size-3.5" />
                        {quote.distance.formatted}
                      </span>
                    )}
                    {quote.estimatedDuration?.formatted && (
                      <span className="inline-flex items-center gap-1.5">
                        <Clock aria-hidden className="size-3.5" />
                        {quote.estimatedDuration.formatted}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5">
                      <Bike aria-hidden className="size-3.5" />
                      {quote.drivers > 0
                        ? `${quote.drivers} rider${quote.drivers === 1 ? "" : "s"} nearby${quote.eta ? ` · ${quote.eta}` : ""}`
                        : "No riders nearby yet — your request will be queued"}
                    </span>
                  </div>
                </>
              ) : null}
            </div>

            {shorter && (
              <div className="flex items-center justify-between gap-3 rounded-lg bg-brand-primary/[0.06] px-4 py-3 text-sm">
                <span>
                  A different order is {shorter.savesKm} km shorter{shorter.savesFare > 0 ? ` and saves ${naira(shorter.savesFare)}` : ""}.
                </span>
                <Button variant="secondary" size="sm" className="shrink-0" onClick={takeShorterRoute} disabled={submitting}>
                  Use it
                </Button>
              </div>
            )}

            {limits && (
              <fieldset>
                <legend className="dash-label">Price</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(
                    [
                      { id: "standard", label: "Standard fare", hint: "Pay now, and the first rider takes it", icon: Tag },
                      { id: "offer", label: "Offer your price", hint: "Riders respond, you choose, then pay", icon: HandCoins },
                    ] as const
                  ).map((m) => (
                    <OptionCard key={m.id} name="price" option={m} checked={priceMode === m.id} onChange={() => setPriceMode(m.id)} />
                  ))}
                </div>
                {offering && (
                  <div className="mt-3 rounded-lg border border-brand-hairline p-4">
                    <PriceStepper
                      label="Your price"
                      value={myPrice}
                      onChange={setMyPrice}
                      min={limits.minOffer}
                      max={limits.maxOffer}
                      disabled={submitting}
                      hint={`${naira(limits.minOffer)} – ${naira(limits.maxOffer)} · recommended ${naira(limits.recommendedFare)}`}
                    />
                  </div>
                )}
              </fieldset>
            )}

            <fieldset>
              <legend className="dash-label">When</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {(
                  [
                    { id: "now", label: "Now", hint: offering ? "Riders see your price right away" : "A rider is found right after you pay", icon: Zap },
                    { id: "later", label: "Schedule", hint: "30 minutes to 7 days ahead", icon: CalendarClock },
                  ] as const
                ).map((m) => (
                  <OptionCard key={m.id} name="when" option={m} checked={when === m.id} onChange={() => setWhen(m.id)} />
                ))}
              </div>
              {when === "later" && (
                <div className="mt-3">
                  <label htmlFor="schedule-at" className="dash-label">
                    Pickup date and time
                  </label>
                  <input
                    id="schedule-at"
                    type="datetime-local"
                    className="dash-input h-11"
                    value={scheduleAt}
                    min={localInputValue(new Date(Date.now() + 31 * 60000))}
                    max={localInputValue(new Date(Date.now() + 7 * 24 * 3600000))}
                    onChange={(e) => setScheduleAt(e.target.value)}
                  />
                  <p className="mt-1 text-xs text-brand-ink-faint">A rider books it ahead and picks up at this time. You pay now.</p>
                </div>
              )}
            </fieldset>

            <div className="flex items-start gap-3 rounded-lg bg-brand-canvas-soft px-4 py-3 text-[13px] text-brand-ink-secondary">
              <CreditCard aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-ink-muted" />
              <span>
                {offering
                  ? "Nothing to pay yet. Once you choose a rider, you pay the agreed price by card, bank transfer, OPay or USSD."
                  : "You'll pay on a secure checkout page by card, bank transfer, OPay or USSD. Unpaid bookings are cancelled after 15 minutes."}
              </span>
            </div>

            {summary}
          </div>
        )}

        {error && (
          <Notice tone="danger" className="mt-4">
            {error}
          </Notice>
        )}

        <div className="mt-6 flex gap-2">
          {step > 0 && (
            <Button variant="secondary" size="lg" onClick={() => { setError(null); setStep((s) => s - 1); }} disabled={submitting}>
              Back
            </Button>
          )}
          {step < 2 ? (
            <Button size="lg" className="flex-1" onClick={next}>
              Continue
            </Button>
          ) : (
            <Button
              size="lg"
              className="flex-1"
              onClick={submit}
              loading={submitting}
              disabled={quoteState !== "idle" || !quote}
            >
              {quote && offering ? `Send offer · ${naira(myPrice)}` : quote ? `${when === "later" ? "Schedule and pay" : "Continue to payment"} · ${quote.fare?.formatted ?? naira(total)}` : "Continue to payment"}
            </Button>
          )}
        </div>
      </div>

      <RouteMap
        pickup={pickup}
        dropoff={first.place}
        stops={multi ? dropoffs.flatMap((d, i) => (d.place ? [{ ...d.place, order: i + 1 }] : [])) : undefined}
        className="hidden h-[420px] rounded-lg border border-brand-hairline lg:block"
      />
    </div>
  );
}

/** One of two choices, with a short explanation. */
function OptionCard({
  name,
  option,
  checked,
  onChange,
}: {
  name: string;
  option: { id: string; label: string; hint: string; icon: LucideIcon };
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 text-sm transition-colors",
        checked ? "border-brand-primary bg-brand-primary/[0.04]" : "border-brand-hairline hover:bg-brand-canvas-soft/60",
      )}
    >
      <input type="radio" name={name} value={option.id} checked={checked} onChange={onChange} className="mt-0.5 accent-brand-primary" />
      <span>
        <span className="flex items-center gap-1.5 font-medium text-brand-ink">
          <option.icon aria-hidden className="size-4 text-brand-ink-muted" />
          {option.label}
        </span>
        <span className="mt-0.5 block text-[13px] text-brand-ink-muted">{option.hint}</span>
      </span>
    </label>
  );
}

/** A Date as the value a datetime-local input expects (local time, no seconds). */
function localInputValue(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
