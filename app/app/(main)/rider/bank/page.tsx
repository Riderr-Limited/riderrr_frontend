"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Landmark, Pencil } from "lucide-react";
import { PageHeader } from "@/components/dashboard/primitives";
import { BackLink } from "@/components/app/BackLink";
import { Button, KeyValue, Notice, PageLoader, Spinner } from "@/components/app/ui";
import { Panel } from "@/components/app/rider/kit";
import { errorMessage } from "@/lib/app/api";
import { naira } from "@/lib/app/format";
import { useResource } from "@/lib/app/hooks";
import { apiCode, riderApi, type Bank } from "@/lib/app/rider-api";
import { useRider } from "@/lib/app/rider-runtime";

export default function BankAccountPage() {
  const router = useRouter();
  const { refreshKyc, clearBlock, kyc } = useRider();
  const account = useResource(riderApi.bankAccount);
  const [editing, setEditing] = useState(false);

  if (account.loading && !account.data) return <PageLoader label="Loading bank account" />;

  const paidViaCompany = account.data?.paidVia === "company";
  const saved = account.data?.bankAccount ?? null;

  return (
    <>
      <BackLink href="/app/profile" label="Profile" />
      <PageHeader title="Bank account" description="Where your earnings and bonuses are sent." />

      {account.error && !account.data && (
        <Notice tone="danger" className="mb-5">
          {account.error}{" "}
          <button type="button" className="font-medium underline" onClick={() => account.reload()}>
            Retry
          </button>
        </Notice>
      )}

      {paidViaCompany ? (
        <Panel className="max-w-xl">
          <div className="flex items-start gap-3 text-sm">
            <Landmark aria-hidden className="mt-0.5 size-5 text-brand-ink-muted" />
            <div>
              <p className="font-medium">Your company is paid for your jobs</p>
              <p className="mt-1 text-brand-ink-muted">Your earnings go to your company, and they pay you. You don&apos;t need to add a bank account.</p>
            </div>
          </div>
        </Panel>
      ) : saved && !editing ? (
        <Panel className="max-w-xl" title="Saved account" action={
          <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
            <Pencil aria-hidden className="size-3.5" /> Change
          </Button>
        }>
          <div className="divide-y divide-brand-hairline">
            <KeyValue label="Bank">{saved.bankName}</KeyValue>
            <KeyValue label="Account number">{saved.accountNumber}</KeyValue>
            <KeyValue label="Account name">{saved.accountName}</KeyValue>
            <KeyValue label="Status">
              {saved.verified ? (
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <CheckCircle2 aria-hidden className="size-4" /> Verified
                </span>
              ) : (
                "Not verified"
              )}
            </KeyValue>
          </div>
          <p className="mt-3 text-xs text-brand-ink-faint">In-app job earnings are sent here automatically after each job. There&apos;s nothing to withdraw.</p>
        </Panel>
      ) : (
        <BankForm
          onCancel={saved ? () => setEditing(false) : undefined}
          onSaved={async () => {
            setEditing(false);
            await account.reload(true);
            const status = await refreshKyc();
            clearBlock();
            // A rider finishing onboarding goes back home ready to go online.
            if (status?.canWork && kyc?.nextStep === "add_bank_account") router.push("/app/rider");
          }}
        />
      )}
    </>
  );
}

function BankForm({ onSaved, onCancel }: { onSaved: () => Promise<void>; onCancel?: () => void }) {
  const banks = useResource(riderApi.banks);
  const [query, setQuery] = useState("");
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [lookup, setLookup] = useState<{ state: "idle" | "checking" | "found" | "failed"; name?: string; message?: string }>({ state: "idle" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sorted = useMemo(() => {
    const seen = new Set<string>();
    return (banks.data ?? [])
      .filter((b: Bank) => b.code && !seen.has(b.code) && seen.add(b.code))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [banks.data]);
  const filtered = query.trim() ? sorted.filter((b) => b.name.toLowerCase().includes(query.trim().toLowerCase())) : sorted;
  const bank = sorted.find((b) => b.code === bankCode);

  // Look the account name up as soon as we have a bank and 10 digits, so the rider can confirm it.
  useEffect(() => {
    if (!bankCode || accountNumber.length !== 10) {
      setLookup({ state: "idle" });
      return;
    }
    let cancelled = false;
    setLookup({ state: "checking" });
    riderApi
      .verifyAccount(accountNumber, bankCode)
      .then((r) => !cancelled && setLookup({ state: "found", name: r.accountName }))
      .catch((e) => !cancelled && setLookup({ state: "failed", message: errorMessage(e, "We couldn't find that account. Check the number and bank.") }));
    return () => {
      cancelled = true;
    };
  }, [bankCode, accountNumber]);

  const save = async () => {
    setError(null);
    if (!bank) return setError("Choose your bank.");
    if (!/^\d{10}$/.test(accountNumber)) return setError("Account numbers are 10 digits.");
    setBusy(true);
    try {
      const res = await riderApi.saveBankAccount({ bankCode: bank.code, accountNumber, bankName: bank.name });
      const sent = res.data?.pendingPayoutsSent ?? 0;
      toast.success(sent > 0 ? `Bank account saved. ${naira(res.data?.pendingPayoutsAmount)} in waiting payouts is on its way.` : "Bank account saved.");
      await onSaved();
    } catch (e) {
      const code = apiCode(e);
      setError(
        code === "ACCOUNT_NAME_MISMATCH"
          ? `${errorMessage(e)} Use an account in your own name — the same name as on your NIN.`
          : errorMessage(e, "We couldn't save your bank account."),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel className="max-w-xl" title="Add your bank account">
      <p className="mb-4 text-sm text-brand-ink-muted">The account name must match the name on your NIN.</p>
      {banks.error && !banks.data ? (
        <Notice tone="danger">
          {banks.error}{" "}
          <button type="button" className="font-medium underline" onClick={() => banks.reload()}>
            Retry
          </button>
        </Notice>
      ) : (
        <div className="space-y-4">
          <div>
            <label htmlFor="bank-search" className="dash-label">
              Bank
            </label>
            <input
              id="bank-search"
              className="dash-input mb-2"
              placeholder={banks.loading ? "Loading banks…" : "Search banks"}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={banks.loading}
            />
            <select
              aria-label="Choose bank"
              className="dash-input"
              value={bankCode}
              onChange={(e) => setBankCode(e.target.value)}
              disabled={banks.loading}
              size={query.trim() && filtered.length > 0 ? Math.min(6, filtered.length + 1) : undefined}
            >
              <option value="">{filtered.length ? "Select your bank" : "No banks match your search"}</option>
              {filtered.map((b) => (
                <option key={b.code} value={b.code}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="acct" className="dash-label">
              Account number
            </label>
            <input
              id="acct"
              inputMode="numeric"
              autoComplete="off"
              maxLength={10}
              className="dash-input h-11 tracking-wider tabular-nums"
              placeholder="10 digits"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
            />
            <div className="mt-2 min-h-5 text-[13px]" aria-live="polite">
              {lookup.state === "checking" && (
                <span className="inline-flex items-center gap-1.5 text-brand-ink-muted">
                  <Spinner className="size-3.5" /> Checking account
                </span>
              )}
              {lookup.state === "found" && (
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                  <CheckCircle2 aria-hidden className="size-4" /> {lookup.name}
                </span>
              )}
              {lookup.state === "failed" && <span className="text-red-700">{lookup.message}</span>}
            </div>
          </div>
          {error && <Notice tone="danger">{error}</Notice>}
          <div className="flex gap-2">
            {onCancel && (
              <Button variant="secondary" onClick={onCancel} disabled={busy}>
                Cancel
              </Button>
            )}
            <Button className="flex-1" size="lg" loading={busy} disabled={lookup.state === "checking"} onClick={save}>
              Save bank account
            </Button>
          </div>
        </div>
      )}
    </Panel>
  );
}
