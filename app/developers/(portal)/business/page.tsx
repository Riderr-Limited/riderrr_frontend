"use client";

import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button, Notice } from "@/components/app/ui";
import { Card, FormField, PageHeader } from "@/components/portal/kit";
import { usePortalAccount } from "@/lib/portal/account";
import { toPortalError } from "@/lib/portal/api";
import { NG_PHONE, cleanPhone, formatDate, isFullUrl } from "@/lib/portal/format";
import { updateAccount } from "@/lib/portal/services";
import type { AccountUpdate, MerchantAccount } from "@/lib/portal/types";

type Fields = Required<{ [K in keyof AccountUpdate]: string }>;
const KEYS: (keyof Fields)[] = ["businessName", "contactName", "contactPhone", "website", "businessAddress", "cacNumber"];

function fromAccount(a: MerchantAccount): Fields {
  return {
    businessName: a.businessName ?? "",
    contactName: a.contactName ?? "",
    contactPhone: a.contactPhone ?? "",
    website: a.website ?? "",
    businessAddress: a.businessAddress ?? "",
    cacNumber: a.cacNumber ?? "",
  };
}

const STATUS_LABEL: Record<string, string> = {
  pending_review: "In review",
  active: "Approved",
  rejected: "Not approved",
  suspended: "Suspended",
};

export default function BusinessDetailsPage() {
  const { account, reload } = usePortalAccount();
  const [f, setF] = useState<Fields | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (account && !f) setF(fromAccount(account));
  }, [account, f]);

  const original = useMemo(() => (account ? fromAccount(account) : null), [account]);
  const changed = useMemo(() => {
    if (!f || !original) return {} as AccountUpdate;
    const out: AccountUpdate = {};
    for (const k of KEYS) {
      if (f[k].trim() !== original[k].trim()) {
        const v = f[k].trim();
        (out as Record<string, string | null>)[k] = v === "" && k !== "businessName" && k !== "contactName" && k !== "contactPhone" ? null : v;
      }
    }
    return out;
  }, [f, original]);
  const dirty = Object.keys(changed).length > 0;

  if (!account || !f) return null;

  const set = (key: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setF({ ...f, [key]: e.target.value });
    if (errors[key]) setErrors({ ...errors, [key]: undefined });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const found: Partial<Record<keyof Fields, string>> = {};
    if (!f.businessName.trim()) found.businessName = "Enter your business name.";
    if (f.contactName.trim().length < 2) found.contactName = "Enter the contact person's name.";
    if (!NG_PHONE.test(cleanPhone(f.contactPhone))) found.contactPhone = "Enter a Nigerian phone number, e.g. 08012345678.";
    if (f.website.trim() && !isFullUrl(f.website.trim())) found.website = "Enter a full address starting with https://";
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length || !dirty) return;
    setBusy(true);
    try {
      const body = { ...changed };
      if (body.contactPhone) body.contactPhone = cleanPhone(body.contactPhone);
      const updated = await updateAccount(body);
      setF(fromAccount(updated));
      await reload();
      toast.success("Business details saved");
    } catch (err) {
      const pe = toPortalError(err);
      const field = KEYS.find((k) => pe.message.startsWith(k));
      if (pe.code === "VALIDATION_FAILED" && field) setErrors({ [field]: pe.message });
      else setFormError(pe.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Business details" description="Riderr uses these to review and approve your business, and to contact you." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Card>
          <form onSubmit={save} noValidate className="space-y-4">
            <FormField label="Business name" htmlFor="businessName" error={errors.businessName}>
              <input id="businessName" className="dash-input" value={f.businessName} onChange={set("businessName")} maxLength={120} />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Contact name" htmlFor="contactName" error={errors.contactName}>
                <input id="contactName" className="dash-input" value={f.contactName} onChange={set("contactName")} maxLength={100} />
              </FormField>
              <FormField label="Contact phone" htmlFor="contactPhone" error={errors.contactPhone}>
                <input id="contactPhone" type="tel" className="dash-input" value={f.contactPhone} onChange={set("contactPhone")} />
              </FormField>
            </div>
            <FormField label="Login email" htmlFor="email" hint="This is your login, so it can't be changed here. Contact Riderr to change it.">
              <input id="email" className="dash-input" value={account.contactEmail} disabled readOnly />
            </FormField>
            <FormField label="Website" htmlFor="website" optional error={errors.website}>
              <input id="website" type="url" className="dash-input" placeholder="https://yourshop.ng" value={f.website} onChange={set("website")} maxLength={300} />
            </FormField>
            <FormField label="Business address" htmlFor="businessAddress" optional>
              <input id="businessAddress" className="dash-input" value={f.businessAddress} onChange={set("businessAddress")} maxLength={300} />
            </FormField>
            <FormField label="CAC registration number" htmlFor="cacNumber" optional>
              <input id="cacNumber" className="dash-input" placeholder="RC1234567" value={f.cacNumber} onChange={set("cacNumber")} maxLength={50} />
            </FormField>
            {formError && <Notice tone="danger">{formError}</Notice>}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" disabled={!dirty || busy} onClick={() => setF(fromAccount(account))}>
                Discard changes
              </Button>
              <Button type="submit" loading={busy} disabled={!dirty}>
                Save changes
              </Button>
            </div>
          </form>
        </Card>

        <Card className="h-fit">
          <h2 className="mb-3 text-sm font-semibold">Account</h2>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-brand-ink-muted">Status</dt>
              <dd className="font-medium">{STATUS_LABEL[account.status] ?? account.status}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-brand-ink-muted">Live mode</dt>
              <dd className="font-medium">{account.liveEnabled ? "Enabled" : "Not yet"}</dd>
            </div>
            {account.reviewedAt && (
              <div className="flex justify-between gap-3">
                <dt className="text-brand-ink-muted">Reviewed</dt>
                <dd>{formatDate(account.reviewedAt)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <dt className="text-brand-ink-muted">Member since</dt>
              <dd>{formatDate(account.createdAt)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-brand-ink-muted">Merchant ID</dt>
              <dd className="truncate font-mono text-xs">{account.id}</dd>
            </div>
          </dl>
        </Card>
      </div>
    </>
  );
}
