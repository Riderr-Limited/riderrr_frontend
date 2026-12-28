"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { FileText, Pencil } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/dashboard/primitives";
import { BackLink } from "@/components/app/BackLink";
import { Button, KeyValue, Modal, Notice, StatusBadge } from "@/components/app/ui";
import { errorMessage } from "@/lib/app/api";
import { formatDate, humanize } from "@/lib/app/format";
import { riderApi } from "@/lib/app/rider-api";
import { PLATE_HINT, isValidPlate, normalizePlate } from "@/lib/app/plate";
import { useRider } from "@/lib/app/rider-runtime";
import { useSession } from "@/lib/app/session";
import type { DriverProfile } from "@/lib/app/types";

export default function VehiclePage() {
  const { user, refreshUser } = useSession();
  const { isIndividual } = useRider();
  const v = user?.driverProfile;
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const approval = v?.approvalStatus?.toLowerCase();
  const tone = approval === "approved" ? "success" : approval === "rejected" ? "danger" : "warning";

  return (
    <>
      <BackLink href="/app/profile" label="Profile" />
      <PageHeader
        title="Vehicle"
        description={isIndividual ? "Keep these matching your vehicle papers." : "Managed by your company. Contact them to change these details."}
      >
        {isIndividual && v && (
          <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
            <Pencil aria-hidden className="size-3.5" /> Edit
          </Button>
        )}
        <Link href="/app/rider/documents" className="dash-btn dash-btn-secondary dash-btn-sm">
          <FileText aria-hidden className="size-3.5" /> Documents
        </Link>
      </PageHeader>
      {!v ? (
        <div className="rounded-lg border border-brand-hairline">
          <EmptyState title="No vehicle on file" description={isIndividual ? "Add it during verification." : "Your company hasn't added your vehicle details yet."} />
        </div>
      ) : (
        <div className="grid max-w-3xl gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-brand-hairline px-4 pt-3 pb-1">
            <p className="dash-eyebrow">Vehicle</p>
            <div className="divide-y divide-brand-hairline">
              <KeyValue label="Type">{v.vehicleType ? humanize(v.vehicleType) : "—"}</KeyValue>
              <KeyValue label="Make & model">{[v.vehicleMake, v.vehicleModel].filter(Boolean).join(" ") || "—"}</KeyValue>
              <KeyValue label="Year">{v.vehicleYear || "—"}</KeyValue>
              <KeyValue label="Colour">{v.vehicleColor || "—"}</KeyValue>
              <KeyValue label="Plate number">{v.plateNumber || "—"}</KeyValue>
            </div>
          </div>
          <div className="rounded-lg border border-brand-hairline px-4 pt-3 pb-1">
            <p className="dash-eyebrow">Licence & status</p>
            <div className="divide-y divide-brand-hairline">
              <KeyValue label="Licence number">{v.licenseNumber || "—"}</KeyValue>
              <KeyValue label="Licence expiry">{formatDate(v.licenseExpiry) || "—"}</KeyValue>
              <KeyValue label="Approval">{v.approvalStatus ? <StatusBadge tone={tone}>{humanize(v.approvalStatus)}</StatusBadge> : "—"}</KeyValue>
              <KeyValue label="Rating">
                {v.rating?.average ? `${Number(v.rating.average).toFixed(1)} (${v.rating.totalRatings ?? 0} ratings)` : "No ratings yet"}
              </KeyValue>
            </div>
          </div>
        </div>
      )}
      {editing && v && <EditVehicle v={v} onClose={() => setEditing(false)} onSaved={refreshUser} />}
    </>
  );
}

function EditVehicle({ v, onClose, onSaved }: { v: DriverProfile; onClose: () => void; onSaved: () => Promise<void> }) {
  const [form, setForm] = useState({
    vehicleMake: v.vehicleMake ?? "",
    vehicleModel: v.vehicleModel ?? "",
    vehicleYear: v.vehicleYear ? String(v.vehicleYear) : "",
    vehicleColor: v.vehicleColor ?? "",
    plateNumber: v.plateNumber ?? "",
    licenseNumber: v.licenseNumber ?? "",
    licenseExpiry: v.licenseExpiry ? String(v.licenseExpiry).slice(0, 10) : "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async () => {
    setError(null);
    if (form.plateNumber && !isValidPlate(form.plateNumber)) return setError(PLATE_HINT);
    const year = Number(form.vehicleYear);
    if (form.vehicleYear && !(year >= 1980 && year <= new Date().getFullYear() + 1)) return setError("Enter a valid vehicle year.");
    setBusy(true);
    try {
      const body = Object.fromEntries(
        Object.entries({ ...form, plateNumber: normalizePlate(form.plateNumber) })
          .map(([k, val]) => [k, k === "vehicleYear" ? (val ? Number(val) : undefined) : val.trim() || undefined])
          .filter(([, val]) => val !== undefined),
      );
      await riderApi.updateVehicle(body);
      await onSaved();
      toast.success("Vehicle details saved.");
      onClose();
    } catch (e) {
      setError(errorMessage(e, "We couldn't save your vehicle details."));
    } finally {
      setBusy(false);
    }
  };

  const field = (k: keyof typeof form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`veh-${k}`} className="dash-label">
        {label}
      </label>
      <input id={`veh-${k}`} className="dash-input" value={form[k]} onChange={set(k)} {...props} />
    </div>
  );

  return (
    <Modal
      open
      onClose={() => !busy && onClose()}
      title="Edit vehicle"
      description="Changing the plate number may mean your vehicle documents are checked again."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={save} loading={busy}>
            Save
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {field("vehicleMake", "Make")}
        {field("vehicleModel", "Model")}
        {field("vehicleYear", "Year", { inputMode: "numeric" })}
        {field("vehicleColor", "Colour")}
        {field("plateNumber", "Plate number", { className: "dash-input uppercase" })}
        {field("licenseNumber", "Licence number")}
        {field("licenseExpiry", "Licence expiry", { type: "date" })}
      </div>
      {error && (
        <Notice tone="danger" className="mt-4">
          {error}
        </Notice>
      )}
    </Modal>
  );
}
