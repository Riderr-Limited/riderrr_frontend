"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { MapPin, Pencil, Phone, Plus, Star, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ListState } from "@/components/app/ListState";
import { PlaceInput } from "@/components/app/PlaceInput";
import { Button, Modal, Notice, StatusBadge } from "@/components/app/ui";
import { ConfirmDialog, CopyText, FormField, PageHeader } from "@/components/portal/kit";
import { MapPicker } from "@/components/portal/MapPicker";
import { usePortalAccount } from "@/lib/portal/account";
import { toPortalError } from "@/lib/portal/api";
import { NG_PHONE, cleanPhone } from "@/lib/portal/format";
import { useLoad } from "@/lib/portal/hooks";
import { addLocation, deleteLocation, listLocations, updateLocation } from "@/lib/portal/services";
import type { LocationInput, PickupLocation } from "@/lib/portal/types";

const MAX_LOCATIONS = 50;

export default function PickupLocationsPage() {
  const { reload: reloadAccount } = usePortalAccount();
  const list = useLoad(() => listLocations(), []);
  const [editing, setEditing] = useState<PickupLocation | "new" | null>(null);
  const [removing, setRemoving] = useState<PickupLocation | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const locations = list.data ?? [];
  const refresh = async () => {
    await Promise.all([list.reload(true), reloadAccount()]);
  };

  const makeDefault = async (loc: PickupLocation) => {
    setBusyId(loc.id);
    try {
      await updateLocation(loc.id, { isDefault: true });
      await refresh();
      toast.success(`${loc.name} is now your default pickup location`);
    } catch (err) {
      toast.error(toPortalError(err).message);
    } finally {
      setBusyId(null);
    }
  };

  const remove = async () => {
    if (!removing) return;
    setBusyId(removing.id);
    try {
      await deleteLocation(removing.id);
      await refresh();
      toast.success(`${removing.name} removed`);
      setRemoving(null);
    } catch (err) {
      toast.error(toPortalError(err).message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Pickup locations"
        description="Where riders collect parcels from. You need at least one before you can get quotes. Quotes without a pickupLocationId use your default."
        action={
          <Button onClick={() => setEditing("new")} disabled={locations.length >= MAX_LOCATIONS || list.loading}>
            <Plus aria-hidden className="size-4" />
            Add location
          </Button>
        }
      />

      {locations.length >= MAX_LOCATIONS && (
        <Notice tone="warning" className="mb-4">
          You&apos;ve reached the limit of {MAX_LOCATIONS} pickup locations. Remove one to add another.
        </Notice>
      )}

      <ListState
        loading={list.loading && !list.data}
        error={list.error}
        onRetry={() => list.reload()}
        empty={!locations.length}
        emptyTitle="No pickup locations yet"
        emptyBody="Add the store or warehouse riders should collect parcels from."
      >
        <ul className="grid gap-4 md:grid-cols-2">
          {locations.map((loc) => (
            <li key={loc.id} className={cn("dash-card flex flex-col p-5", loc.isDefault && "border-brand-primary/40")}>
              <div className="mb-2 flex items-start justify-between gap-3">
                <h2 className="flex min-w-0 items-center gap-2 font-semibold">
                  <MapPin aria-hidden className="size-4 shrink-0 text-brand-ink-muted" />
                  <span className="truncate">{loc.name}</span>
                </h2>
                {loc.isDefault ? (
                  <StatusBadge tone="info" className="before:hidden">
                    <Star aria-hidden className="size-3 fill-current" />
                    Default
                  </StatusBadge>
                ) : (
                  <button
                    type="button"
                    className="dash-btn dash-btn-ghost dash-btn-sm -mt-1 -mr-2"
                    onClick={() => makeDefault(loc)}
                    disabled={busyId === loc.id}
                  >
                    <Star aria-hidden className="size-3.5" />
                    Make default
                  </button>
                )}
              </div>
              <p className="text-sm text-brand-ink-secondary">{loc.address}</p>
              <p className="mt-1 font-mono text-xs text-brand-ink-faint">
                {loc.lat.toFixed(6)}, {loc.lng.toFixed(6)}
              </p>
              <div className="mt-3 space-y-1 text-sm text-brand-ink-muted">
                <p className="flex items-center gap-2">
                  <Phone aria-hidden className="size-3.5" />
                  {loc.contactName ? `${loc.contactName} · ` : ""}
                  {loc.contactPhone}
                </p>
                {loc.instructions && <p className="italic">&ldquo;{loc.instructions}&rdquo;</p>}
              </div>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-brand-hairline pt-3">
                <span className="flex min-w-0 items-center gap-1.5 text-xs text-brand-ink-muted">
                  pickupLocationId
                  <CopyText value={loc.id} />
                </span>
                <span className="flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => setEditing(loc)}>
                    <Pencil aria-hidden className="size-3.5" />
                    Edit
                  </Button>
                  <Button size="sm" variant="ghost" className="text-red-600 hover:text-red-700" onClick={() => setRemoving(loc)}>
                    <Trash2 aria-hidden className="size-3.5" />
                    Remove
                  </Button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      </ListState>

      {editing && (
        <LocationModal
          location={editing === "new" ? null : editing}
          isFirst={!locations.length}
          onClose={() => setEditing(null)}
          onSaved={async (loc, created) => {
            setEditing(null);
            await refresh();
            toast.success(created ? `${loc.name} added` : `${loc.name} saved`);
          }}
        />
      )}

      <ConfirmDialog
        open={!!removing}
        title={`Remove ${removing?.name ?? "location"}?`}
        confirmLabel="Remove"
        danger
        busy={!!removing && busyId === removing.id}
        onClose={() => setRemoving(null)}
        onConfirm={remove}
      >
        <p>New quotes can&apos;t use it any more. Quotes and deliveries already made keep their copy of the address.</p>
        {removing?.isDefault && <p>It&apos;s your default, so another location becomes the default.</p>}
      </ConfirmDialog>
    </>
  );
}

type Draft = {
  name: string;
  address: string;
  lat: string;
  lng: string;
  contactName: string;
  contactPhone: string;
  instructions: string;
  isDefault: boolean;
};

function toDraft(l: PickupLocation | null, isFirst: boolean): Draft {
  return {
    name: l?.name ?? "",
    address: l?.address ?? "",
    lat: l ? String(l.lat) : "",
    lng: l ? String(l.lng) : "",
    contactName: l?.contactName ?? "",
    contactPhone: l?.contactPhone ?? "",
    instructions: l?.instructions ?? "",
    isDefault: l?.isDefault ?? isFirst,
  };
}

function LocationModal({
  location,
  isFirst,
  onClose,
  onSaved,
}: {
  location: PickupLocation | null;
  isFirst: boolean;
  onClose: () => void;
  onSaved: (loc: PickupLocation, created: boolean) => void;
}) {
  const [d, setD] = useState<Draft>(() => toDraft(location, isFirst));
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // The search box keeps its own value, so editing "Address riders see" doesn't rewrite it.
  const [searched, setSearched] = useState<{ address: string; lat: number; lng: number } | null>(
    location ? { address: location.address, lat: location.lat, lng: location.lng } : null,
  );

  const lat = Number(d.lat);
  const lng = Number(d.lng);
  const hasCoords = d.lat !== "" && d.lng !== "" && Number.isFinite(lat) && Number.isFinite(lng);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setD((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const save = async () => {
    const found: Partial<Record<keyof Draft, string>> = {};
    if (!d.name.trim()) found.name = "Give this location a name, e.g. Ikeja store.";
    if (!d.address.trim()) found.address = "Enter the address riders will see.";
    if (!hasCoords || Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) found.lat = "Search the address or drop the pin on the map.";
    if (!NG_PHONE.test(cleanPhone(d.contactPhone))) found.contactPhone = "Enter a Nigerian phone number, e.g. 08012345678.";
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length) return;

    const body: LocationInput = {
      name: d.name.trim(),
      address: d.address.trim(),
      lat,
      lng,
      contactPhone: cleanPhone(d.contactPhone),
      contactName: d.contactName.trim() || null,
      instructions: d.instructions.trim() || null,
      isDefault: d.isDefault,
    };
    setBusy(true);
    try {
      const saved = location ? await updateLocation(location.id, body) : await addLocation(body);
      onSaved(saved, !location);
    } catch (err) {
      const pe = toPortalError(err);
      if (pe.code === "VALIDATION_FAILED" && /contactPhone/.test(pe.message)) setErrors({ contactPhone: pe.message });
      else if (pe.code === "VALIDATION_FAILED" && /lat|lng|coordinates/.test(pe.message)) setErrors({ lat: pe.message });
      else setFormError(pe.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={busy ? () => {} : onClose}
      title={location ? `Edit ${location.name}` : "Add a pickup location"}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={save} loading={busy}>
            {location ? "Save" : "Add location"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <FormField label="Name" htmlFor="loc-name" error={errors.name} hint="Your staff and developers see this.">
          <input id="loc-name" className="dash-input" placeholder="Ikeja store" value={d.name} onChange={(e) => set("name", e.target.value)} maxLength={120} />
        </FormField>

        <PlaceInput
          label="Find the address"
          value={searched}
          onChange={(p) => {
            setSearched(p);
            if (!p) return;
            setD((prev) => ({ ...prev, address: p.address, lat: String(p.lat), lng: String(p.lng) }));
            setErrors((prev) => ({ ...prev, address: undefined, lat: undefined }));
          }}
          placeholder="Search for the store's address"
          allowCurrentLocation
        />

        <MapPicker
          className="h-64"
          value={hasCoords ? { lat, lng } : null}
          onChange={(p) => {
            setD((prev) => ({ ...prev, lat: String(p.lat), lng: String(p.lng) }));
            setErrors((prev) => ({ ...prev, lat: undefined }));
          }}
        />

        <div className="grid grid-cols-2 gap-3">
          <FormField label="Latitude" htmlFor="loc-lat" error={errors.lat}>
            <input id="loc-lat" inputMode="decimal" className="dash-input font-mono text-xs" value={d.lat} onChange={(e) => set("lat", e.target.value.trim())} />
          </FormField>
          <FormField label="Longitude" htmlFor="loc-lng">
            <input id="loc-lng" inputMode="decimal" className="dash-input font-mono text-xs" value={d.lng} onChange={(e) => set("lng", e.target.value.trim())} />
          </FormField>
        </div>

        <FormField label="Address riders see" htmlFor="loc-address" error={errors.address} hint="Edit it to add a shop number or landmark.">
          <input id="loc-address" className="dash-input" value={d.address} onChange={(e) => set("address", e.target.value)} maxLength={300} />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Contact phone" htmlFor="loc-phone" error={errors.contactPhone} hint="Riders call this number at pickup.">
            <input id="loc-phone" type="tel" className="dash-input" placeholder="08031112222" value={d.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} />
          </FormField>
          <FormField label="Contact name" htmlFor="loc-contact" optional>
            <input id="loc-contact" className="dash-input" placeholder="Tunde" value={d.contactName} onChange={(e) => set("contactName", e.target.value)} maxLength={120} />
          </FormField>
        </div>

        <FormField label="Instructions for riders" htmlFor="loc-instructions" optional>
          <textarea
            id="loc-instructions"
            className="dash-input min-h-20 resize-y"
            placeholder="Ask at the counter"
            value={d.instructions}
            onChange={(e) => set("instructions", e.target.value)}
            maxLength={500}
          />
        </FormField>

        <label className="flex cursor-pointer items-center gap-2.5 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-[var(--brand-primary)]"
            checked={d.isDefault}
            disabled={isFirst || location?.isDefault}
            onChange={(e) => set("isDefault", e.target.checked)}
          />
          Make this my default pickup location
        </label>

        {formError && <Notice tone="danger">{formError}</Notice>}
      </div>
    </Modal>
  );
}
