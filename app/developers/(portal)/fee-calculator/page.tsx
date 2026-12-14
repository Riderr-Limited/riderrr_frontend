"use client";

import Link from "next/link";
import React, { useState } from "react";
import { Calculator } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { PlaceInput } from "@/components/app/PlaceInput";
import { RouteMap } from "@/components/app/RouteMap";
import { Button, Notice, StatusBadge } from "@/components/app/ui";
import { Card, FormField, PageHeader } from "@/components/portal/kit";
import { usePortalAccount } from "@/lib/portal/account";
import { toPortalError } from "@/lib/portal/api";
import { ITEM_TYPES, commissionAmount, describeCommission, formatDate, naira } from "@/lib/portal/format";
import { useLoad } from "@/lib/portal/hooks";
import { createQuote, getCommission, getRates, saveCommission } from "@/lib/portal/services";
import type { Commission, CommissionType, ItemType, MerchantRates, Quote } from "@/lib/portal/types";
import type { Place } from "@/lib/app/types";

const COMMISSION_TYPES: { value: CommissionType; label: string }[] = [
  { value: "none", label: "None" },
  { value: "fixed", label: "Fixed amount (₦)" },
  { value: "percent", label: "Percentage (%)" },
];

/** The limits the backend checks: fixed is naira per delivery, percent is % of Riderr's fee. */
function commissionError(type: CommissionType, raw: string): string | null {
  if (type === "none") return null;
  const v = Number(raw);
  if (raw.trim() === "" || !Number.isFinite(v) || v < 0) return type === "percent" ? "Enter a percentage, e.g. 10." : "Enter an amount in naira, e.g. 300.";
  if (type === "percent" && v > 100) return "A percentage can't be more than 100.";
  if (type === "fixed" && v > 1_000_000) return "That's more than ₦1,000,000.";
  return null;
}

export default function FeeCalculatorPage() {
  const rates = useLoad(() => getRates(), []);
  const commission = useLoad(() => getCommission(), []);
  const [quote, setQuote] = useState<Quote | null>(null);

  return (
    <>
      <PageHeader
        title="Fee calculator"
        description="See what your shoppers will pay for delivery: Riderr's fee plus your commission. It's the same calculation as POST /quotes, made as a test quote, so nothing is charged."
      />
      <Calculator_ rates={rates.data} saved={commission.data} quote={quote} onQuote={setQuote} />
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <CommissionCard
          saved={commission.data}
          loading={commission.loading && !commission.data}
          error={commission.data ? null : commission.error}
          onRetry={() => commission.reload()}
          exampleFee={quote?.fee.amount ?? null}
          onSaved={(c) => {
            commission.setData(c);
            setQuote(null);
          }}
        />
        <RatesCard rates={rates.data} error={rates.data ? null : rates.error} onRetry={() => rates.reload()} />
      </div>
    </>
  );
}

/* ------------------------------ Calculator ----------------------------- */

function Calculator_({
  rates,
  saved,
  quote,
  onQuote,
}: {
  rates: MerchantRates | null;
  saved: Commission | null;
  quote: Quote | null;
  onQuote: (q: Quote | null) => void;
}) {
  const { account } = usePortalAccount();
  const locations = account?.pickupLocations ?? [];
  const [chosenPickupId, setPickupId] = useState("");
  const [dropoff, setDropoff] = useState<Place | null>(null);
  const [itemType, setItemType] = useState<ItemType>("parcel");
  const [weight, setWeight] = useState("1");
  const [override, setOverride] = useState<"saved" | CommissionType>("saved");
  const [overrideValue, setOverrideValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<React.ReactNode>(null);

  // The chosen location, else the default (a removed location falls back too).
  const pickup = locations.find((l) => l.id === chosenPickupId) ?? locations.find((l) => l.isDefault) ?? locations[0] ?? null;
  const pickupId = pickup?.id ?? "";

  const calculate = async (e: React.FormEvent) => {
    e.preventDefault();
    const w = Number(weight);
    if (!dropoff) {
      setError("Search for the drop-off address and pick it from the list.");
      return;
    }
    if (!Number.isFinite(w) || w <= 0 || w > 1000) {
      setError("Enter a weight in kg, e.g. 2.");
      return;
    }
    if (override !== "saved") {
      const bad = commissionError(override, overrideValue);
      if (bad) {
        setError(bad);
        return;
      }
    }
    setBusy(true);
    setError(null);
    try {
      onQuote(
        await createQuote({
          pickupLocationId: pickupId || undefined,
          dropoff: { address: dropoff.address, lat: dropoff.lat, lng: dropoff.lng },
          item: { type: itemType, weight: w },
          ...(override === "saved"
            ? {}
            : { commission: override === "none" ? { type: "none", value: 0 } : { type: override, value: Number(overrideValue) } }),
        }),
      );
    } catch (err) {
      const pe = toPortalError(err);
      onQuote(null);
      if (pe.code === "PICKUP_REQUIRED" || pe.code === "PICKUP_LOCATION_NOT_FOUND") {
        setError(
          <>
            {pe.message}{" "}
            <Link href="/developers/pickup-locations" className="font-medium underline">
              Add a pickup location
            </Link>
          </>,
        );
      } else if (pe.code === "LOCATIONS_TOO_CLOSE") {
        setError(`The pickup and drop-off are less than ${rates?.minDistanceMeters ?? 100} m apart. Riderr delivers further than that.`);
      } else if (pe.code === "DISTANCE_TOO_LONG") {
        setError(`The drop-off is more than ${rates?.maxDistanceKm ?? 100} km from the pickup, which is further than Riderr delivers.`);
      } else {
        setError(pe.message);
      }
    } finally {
      setBusy(false);
    }
  };

  if (!locations.length) {
    return (
      <Card className="text-center">
        <p className="text-sm font-medium">Add a pickup location first</p>
        <p className="mt-1 text-sm text-brand-ink-muted">Fees are measured from where riders collect the parcel.</p>
        <Link href="/developers/pickup-locations" className="dash-btn dash-btn-primary mt-4">
          Add pickup location
        </Link>
      </Card>
    );
  }

  const commissionAmt = quote?.merchantCommission?.amount ?? 0;
  const shopperTotal = quote ? (quote.shopperTotal ?? quote.fee.amount + commissionAmt) : 0;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card>
        <form onSubmit={calculate} noValidate className="space-y-4">
          <FormField label="Pickup location" htmlFor="pickup">
            <select id="pickup" className="dash-input" value={pickupId} onChange={(e) => setPickupId(e.target.value)}>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                  {l.isDefault ? " (default)" : ""}
                </option>
              ))}
            </select>
          </FormField>
          <PlaceInput
            label="Drop-off address"
            value={dropoff}
            onChange={(p) => {
              setDropoff(p);
              onQuote(null);
            }}
            marker="dropoff"
            placeholder="Where is the shopper?"
            bias={pickup ? { lat: pickup.lat, lng: pickup.lng } : null}
            allowCurrentLocation={false}
          />
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Item type" htmlFor="item-type">
              <select id="item-type" className="dash-input" value={itemType} onChange={(e) => setItemType(e.target.value as ItemType)}>
                {ITEM_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Weight (kg)" htmlFor="weight">
              <input id="weight" inputMode="decimal" className="dash-input" value={weight} onChange={(e) => setWeight(e.target.value)} />
            </FormField>
          </div>
          <div className={cn("grid gap-3", (override === "fixed" || override === "percent") && "sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]")}>
            <FormField label="Your commission" htmlFor="commission-override">
              <select
                id="commission-override"
                className="dash-input"
                value={override}
                onChange={(e) => setOverride(e.target.value as "saved" | CommissionType)}
              >
                <option value="saved">Saved setting ({describeCommission(saved)})</option>
                <option value="none">None, this quote only</option>
                <option value="fixed">Fixed amount, this quote only</option>
                <option value="percent">Percentage, this quote only</option>
              </select>
            </FormField>
            {(override === "fixed" || override === "percent") && (
              <FormField label={override === "fixed" ? "Amount (₦)" : "Percentage (%)"} htmlFor="commission-override-value">
                <input
                  id="commission-override-value"
                  inputMode="decimal"
                  className="dash-input"
                  value={overrideValue}
                  onChange={(e) => setOverrideValue(e.target.value)}
                  placeholder={override === "fixed" ? "300" : "10"}
                />
              </FormField>
            )}
          </div>
          {error && <Notice tone="danger">{error}</Notice>}
          <Button type="submit" block loading={busy}>
            <Calculator aria-hidden className="size-4" />
            Calculate fee
          </Button>
        </form>
      </Card>

      <div className="space-y-4">
        <RouteMap
          pickup={pickup ? { lat: pickup.lat, lng: pickup.lng } : null}
          dropoff={quote ? { lat: quote.dropoff.lat, lng: quote.dropoff.lng } : dropoff}
          className="h-64 rounded-lg border border-brand-hairline"
        />
        {quote ? (
          <Card>
            <p className="text-xs text-brand-ink-muted">Your shopper pays</p>
            <p className="text-3xl font-semibold tabular-nums" data-testid="shopper-total">
              {naira(shopperTotal)}
            </p>
            <p className="mt-1 text-sm text-brand-ink-muted">
              {quote.distanceKm} km in a straight line · about {quote.estimatedDurationMin} min
            </p>
            <dl className="mt-4 space-y-1.5 border-t border-brand-hairline pt-4 text-sm">
              <div className="flex justify-between gap-3 font-medium">
                <dt className="flex items-center gap-2">
                  Riderr fee
                  {quote.fee.breakdown.minimumApplied && (
                    <StatusBadge tone="info" className="text-[11px]">
                      Minimum fare
                    </StatusBadge>
                  )}
                </dt>
                <dd className="tabular-nums" data-testid="quote-fee">
                  {naira(quote.fee.amount)}
                </dd>
              </div>
              <div className="space-y-1 border-l-2 border-brand-hairline pl-3 text-[13px]">
                <Line label="Base fare" value={quote.fee.breakdown.baseFare} />
                <Line label="Distance" value={quote.fee.breakdown.distanceFare} />
                <Line label="Weight" value={quote.fee.breakdown.weightFare} />
                <Line label="Item surcharge" value={quote.fee.breakdown.itemSurcharge} />
              </div>
              <div className="flex justify-between gap-3 pt-1 font-medium">
                <dt>
                  Your commission
                  {quote.merchantCommission && quote.merchantCommission.type === "percent" && (
                    <span className="font-normal text-brand-ink-muted"> ({quote.merchantCommission.value}%)</span>
                  )}
                </dt>
                <dd className="tabular-nums" data-testid="quote-commission">
                  {naira(commissionAmt)}
                </dd>
              </div>
            </dl>
            {quote.dropoffGeocoded && <p className="mt-3 text-xs text-brand-ink-muted">Drop-off found as: {quote.dropoffGeocoded.formattedAddress}</p>}
            <p className="mt-4 text-xs text-brand-ink-muted">
              At checkout, your server gets this from <code className="font-mono">POST /quotes</code>: show{" "}
              <code className="font-mono">shopperTotal</code> as the delivery line. The fee is locked for 24 hours. Riderr charges you only its
              fee; you keep the commission.
            </p>
          </Card>
        ) : (
          <Card className="text-sm text-brand-ink-muted">Choose a drop-off address and press Calculate fee.</Card>
        )}
      </div>
    </div>
  );
}

/* ------------------------------ Commission ----------------------------- */

function CommissionCard({
  saved,
  loading,
  error,
  onRetry,
  exampleFee,
  onSaved,
}: {
  saved: Commission | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  exampleFee: number | null;
  onSaved: (c: Commission) => void;
}) {
  const { reload: reloadAccount } = usePortalAccount();
  // The form starts from the saved setting; `draft` is null until the merchant changes something.
  const [draft, setDraft] = useState<{ type: CommissionType; value: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);

  const type = draft?.type ?? saved?.type ?? "none";
  const value = draft?.value ?? (saved && saved.type !== "none" ? String(saved.value) : "");
  const changed = !!draft && (draft.type !== (saved?.type ?? "none") || (draft.type !== "none" && Number(draft.value) !== saved?.value));

  const fee = exampleFee ?? 1630;
  const preview = commissionError(type, value) ? 0 : commissionAmount({ type, value: Number(value) || 0 }, fee);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const bad = commissionError(type, value);
    if (bad) {
      setFieldError(bad);
      return;
    }
    setBusy(true);
    setFieldError(null);
    try {
      const c = await saveCommission({ type, value: type === "none" ? 0 : Number(value) });
      onSaved(c);
      setDraft(null);
      toast.success(c.type === "none" ? "Commission removed." : `Commission saved: ${describeCommission(c)}.`);
      reloadAccount();
    } catch (err) {
      setFieldError(toPortalError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <h2 className="text-sm font-semibold">Your commission</h2>
      <p className="mt-1 text-sm text-brand-ink-muted">
        Added on top of Riderr&apos;s fee in every quote. Your shopper pays both; you keep the commission and Riderr charges you only its fee.
      </p>

      {loading ? (
        <div className="dash-skeleton mt-4 h-24" />
      ) : error ? (
        <Notice tone="danger" className="mt-4">
          {error}{" "}
          <button type="button" className="font-medium underline" onClick={onRetry}>
            Retry
          </button>
        </Notice>
      ) : (
        <form onSubmit={save} noValidate className="mt-4 space-y-4">
          <div role="radiogroup" aria-label="Commission type" className="grid gap-2 sm:grid-cols-3">
            {COMMISSION_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                role="radio"
                aria-checked={type === t.value}
                onClick={() => {
                  setDraft({ type: t.value, value: t.value === saved?.type ? String(saved.value) : "" });
                  setFieldError(null);
                }}
                className={cn(
                  "rounded-lg border px-3 py-2.5 text-left text-sm transition-colors",
                  type === t.value
                    ? "border-brand-primary bg-brand-primary/5 font-medium text-brand-ink"
                    : "border-brand-hairline text-brand-ink-muted hover:bg-brand-canvas-soft",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          {type !== "none" && (
            <FormField
              label={type === "fixed" ? "Amount per delivery (₦)" : "Percentage of Riderr's fee (%)"}
              htmlFor="commission-value"
              error={fieldError}
              hint={type === "fixed" ? "₦0 to ₦1,000,000." : "0 to 100."}
            >
              <input
                id="commission-value"
                inputMode="decimal"
                className="dash-input"
                value={value}
                onChange={(e) => {
                  setDraft({ type, value: e.target.value });
                  setFieldError(null);
                }}
                placeholder={type === "fixed" ? "300" : "10"}
              />
            </FormField>
          )}
          {type === "none" && fieldError && <Notice tone="danger">{fieldError}</Notice>}
          <p className="rounded-md bg-brand-canvas-soft px-3 py-2 text-sm text-brand-ink-secondary" data-testid="commission-example">
            On a {naira(fee)} delivery your shopper pays <strong>{naira(fee + preview)}</strong> (Riderr {naira(fee)} + you {naira(preview)}).
          </p>
          <div className="flex justify-end gap-2">
            {changed && (
              <Button
                variant="secondary"
                onClick={() => {
                  setDraft(null);
                  setFieldError(null);
                }}
                disabled={busy}
              >
                Cancel
              </Button>
            )}
            <Button type="submit" loading={busy} disabled={!changed}>
              Save commission
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}

/* -------------------------------- Rates -------------------------------- */

function RatesCard({ rates, error, onRetry }: { rates: MerchantRates | null; error: string | null; onRetry: () => void }) {
  return (
    <Card>
      <h2 className="text-sm font-semibold">Delivery rates</h2>
      <p className="mt-1 text-sm text-brand-ink-muted">What Riderr&apos;s fee is made of. Set by Riderr; a quote keeps its fee even if rates change.</p>
      {error ? (
        <Notice tone="danger" className="mt-4">
          {error}{" "}
          <button type="button" className="font-medium underline" onClick={onRetry}>
            Retry
          </button>
        </Notice>
      ) : !rates ? (
        <div className="dash-skeleton mt-4 h-40" />
      ) : (
        <>
          <dl className="mt-4 space-y-1.5 text-sm" data-testid="rates">
            <Line label="Base fare" value={rates.baseFare} />
            <Row label="Per km">{naira(rates.pricePerKm)}</Row>
            <Row label="Per kg">
              {naira(rates.pricePerKg)}
              {rates.freeWeightKg > 0 && <span className="text-brand-ink-muted"> above {rates.freeWeightKg} kg</span>}
            </Row>
            <Line label="Minimum fare" value={rates.minimumFare} />
            {ITEM_TYPES.filter((t) => (rates.itemSurcharges[t.value] ?? 0) > 0).map((t) => (
              <Line key={t.value} label={`${t.label} surcharge`} value={rates.itemSurcharges[t.value] ?? 0} />
            ))}
          </dl>
          <ul className="mt-4 space-y-1 border-t border-brand-hairline pt-4 text-xs text-brand-ink-muted">
            <li>
              Distance is measured in a straight line
              {rates.distanceMultiplier !== 1 ? `, × ${rates.distanceMultiplier} for the roads` : ""}.
            </li>
            <li>
              Pickup and drop-off must be {rates.minDistanceMeters} m to {rates.maxDistanceKm} km apart.
            </li>
            {rates.roundTo > 1 && <li>The fee is rounded up to the nearest {naira(rates.roundTo)}.</li>}
            {rates.updatedAt && <li>Rates last changed {formatDate(rates.updatedAt)}.</li>}
          </ul>
        </>
      )}
    </Card>
  );
}

function Line({ label, value }: { label: string; value: number }) {
  return <Row label={label}>{naira(value)}</Row>;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-brand-ink-muted">{label}</dt>
      <dd className="tabular-nums">{children}</dd>
    </div>
  );
}
