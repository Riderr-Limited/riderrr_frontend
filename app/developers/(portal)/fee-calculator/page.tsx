"use client";

import Link from "next/link";
import React, { useState } from "react";
import { Calculator } from "lucide-react";
import { PlaceInput } from "@/components/app/PlaceInput";
import { RouteMap } from "@/components/app/RouteMap";
import { Button, Notice } from "@/components/app/ui";
import { Card, FormField, PageHeader } from "@/components/portal/kit";
import { usePortalAccount } from "@/lib/portal/account";
import { toPortalError } from "@/lib/portal/api";
import { ITEM_TYPES, naira } from "@/lib/portal/format";
import { createQuote } from "@/lib/portal/services";
import type { ItemType, Quote } from "@/lib/portal/types";
import type { Place } from "@/lib/app/types";

export default function FeeCalculatorPage() {
  const { account } = usePortalAccount();
  const locations = account?.pickupLocations ?? [];
  const [chosenPickupId, setPickupId] = useState("");
  const [dropoff, setDropoff] = useState<Place | null>(null);
  const [itemType, setItemType] = useState<ItemType>("parcel");
  const [weight, setWeight] = useState("1");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<React.ReactNode>(null);
  const [quote, setQuote] = useState<Quote | null>(null);

  // The chosen location, else the default (a removed location falls back too).
  const pickup =
    locations.find((l) => l.id === chosenPickupId) ?? locations.find((l) => l.isDefault) ?? locations[0] ?? null;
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
    setBusy(true);
    setError(null);
    try {
      setQuote(
        await createQuote({
          pickupLocationId: pickupId || undefined,
          dropoff: { address: dropoff.address, lat: dropoff.lat, lng: dropoff.lng },
          item: { type: itemType, weight: w },
        }),
      );
    } catch (err) {
      const pe = toPortalError(err);
      setQuote(null);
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
        setError("The pickup and drop-off are less than 100 m apart. Riderr delivers further than that.");
      } else if (pe.code === "DISTANCE_TOO_LONG") {
        setError("That's more than 100 km by road, which is further than Riderr delivers.");
      } else {
        setError(pe.message);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Fee calculator"
        description="See what your shoppers will pay for delivery. Fees use real prices and road distance, just like POST /quotes. It's a test quote, so nothing is charged."
      />

      {!locations.length ? (
        <Card className="text-center">
          <p className="text-sm font-medium">Add a pickup location first</p>
          <p className="mt-1 text-sm text-brand-ink-muted">Fees are measured from where riders collect the parcel.</p>
          <Link href="/developers/pickup-locations" className="dash-btn dash-btn-primary mt-4">
            Add pickup location
          </Link>
        </Card>
      ) : (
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
                  setQuote(null);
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
                <p className="text-3xl font-semibold tabular-nums" data-testid="quote-fee">
                  {naira(quote.fee.amount)}
                </p>
                <p className="mt-1 text-sm text-brand-ink-muted">
                  {quote.distanceKm} km by road · about {quote.estimatedDurationMin} min
                </p>
                <dl className="mt-4 space-y-1.5 border-t border-brand-hairline pt-4 text-sm">
                  <Line label="Base fare" value={quote.fee.breakdown.baseFare} />
                  <Line label="Distance" value={quote.fee.breakdown.distanceFare} />
                  <Line label="Weight" value={quote.fee.breakdown.weightFare} />
                  <Line label="Item surcharge" value={quote.fee.breakdown.itemSurcharge} />
                </dl>
                {quote.dropoffGeocoded && (
                  <p className="mt-3 text-xs text-brand-ink-muted">Drop-off found as: {quote.dropoffGeocoded.formattedAddress}</p>
                )}
                <p className="mt-4 text-xs text-brand-ink-muted">
                  At checkout, your server gets this from <code className="font-mono">POST /quotes</code>, and the fee is locked for 24 hours.
                </p>
                {quote.settlement && (
                  <div className="mt-4 border-t border-brand-hairline pt-4 text-sm" data-testid="quote-split">
                    <p className="font-medium">How your checkout splits the payment</p>
                    <p className="mt-1 text-brand-ink-muted">
                      {quote.settlement.gateway === "paystack" ? (
                        <>
                          Paystack: <code className="font-mono text-xs">subaccount</code> {quote.settlement.subaccount},{" "}
                          <code className="font-mono text-xs">transaction_charge</code> = order total in kobo −{" "}
                          {quote.settlement.riderrAmountKobo.toLocaleString()}, <code className="font-mono text-xs">bearer</code>{" "}
                          {quote.settlement.bearer}.
                        </>
                      ) : (
                        <>Flutterwave: pass the quote&apos;s <code className="font-mono text-xs">subaccounts</code> exactly as given.</>
                      )}{" "}
                      Riderr gets {naira(quote.settlement.riderrAmount)}.
                    </p>
                  </div>
                )}
              </Card>
            ) : (
              <Card className="text-sm text-brand-ink-muted">Choose a drop-off address and press Calculate fee.</Card>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function Line({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-brand-ink-muted">{label}</dt>
      <dd className="tabular-nums">{naira(value)}</dd>
    </div>
  );
}
