"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowRight, BadgeCheck, Clock, FileText, Landmark, ShieldCheck, XCircle } from "lucide-react";
import { PageHeader } from "@/components/dashboard/primitives";
import { Button, Notice, PageLoader, StatusBadge, Stepper } from "@/components/app/ui";
import { SelfieCamera } from "@/components/app/rider/SelfieCamera";
import { FilePick, Panel, checkUpload } from "@/components/app/rider/kit";
import { api, errorMessage } from "@/lib/app/api";
import { humanize } from "@/lib/app/format";
import { apiCode, riderApi, type CheckStatus, type KycStatus, type VehicleDetails, type VehicleType } from "@/lib/app/rider-api";
import { PLATE_HINT, isValidPlate, normalizePlate } from "@/lib/app/plate";
import { useRider } from "@/lib/app/rider-runtime";
import { useSession } from "@/lib/app/session";

const STEPS = ["NIN", "Selfie", "Vehicle", "Review", "Bank"];

function stepIndex(k: KycStatus): number {
  switch (k.nextStep) {
    case "submit_nin":
      return 0;
    case "submit_selfie":
      return 1;
    case "submit_vehicle":
      return 2;
    case "add_guarantors":
    case "await_review":
    case "contact_support":
      return 3;
    case "add_bank_account":
      return 4;
    default:
      return 5;
  }
}

/** Provider outages never use up an attempt; say so. */
function kycError(e: unknown, fallback: string) {
  const code = apiCode(e);
  const msg = errorMessage(e, fallback);
  if (code === "KYC_PROVIDER_UNAVAILABLE" || code === "KYC_NOT_CONFIGURED") return `${msg} This didn't use up an attempt.`;
  if (code === "KYC_TRY_LATER") return `${msg} Wait about 10 minutes, then try again. This didn't use up an attempt.`;
  return msg;
}

export default function OnboardingPage() {
  const { kyc, kycLoaded, refreshKyc } = useRider();

  useEffect(() => {
    refreshKyc();
  }, [refreshKyc]);

  if (!kycLoaded && !kyc) return <PageLoader label="Loading your checklist" />;
  if (!kyc) {
    return (
      <Notice tone="danger">
        We couldn&apos;t load your verification status.{" "}
        <button type="button" className="font-medium underline" onClick={() => refreshKyc()}>
          Retry
        </button>
      </Notice>
    );
  }

  if (kyc.onboardingType === "company") {
    return (
      <>
        <PageHeader title="Verification" description="Your company vouches for you, so there are no identity checks to do." />
        <Panel>
          <div className="flex items-start gap-3">
            <BadgeCheck aria-hidden className="mt-0.5 size-5 text-emerald-600" />
            <div className="text-sm">
              <p className="font-medium">{kyc.message ?? "Verified through your company"}</p>
              <p className="mt-0.5 text-brand-ink-muted">If your company asks for documents, upload them and they&apos;ll check them.</p>
              <Link href="/app/rider/documents" className="mt-3 inline-flex items-center gap-1 font-medium text-brand-primary hover:underline">
                Documents <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            </div>
          </div>
        </Panel>
      </>
    );
  }

  const current = stepIndex(kyc);
  const apply = async (next: KycStatus | null) => {
    // Responses return the same shape as GET /kyc/status; refresh the shared copy either way.
    await refreshKyc();
    return next;
  };

  return (
    <>
      {kyc.nextStep ? (
        <PageHeader title="Get verified to ride" description="Three quick checks, then we review your application. Most riders are done in under 10 minutes." />
      ) : (
        <PageHeader title="Verification" description="You're verified and ready to ride." />
      )}
      {/* When everything is done, current = STEPS.length marks every step complete. */}
      <Stepper steps={STEPS} current={current} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">
          {kyc.nextStep === "submit_nin" && <NinStep kyc={kyc} onDone={apply} />}
          {kyc.nextStep === "submit_selfie" && <SelfieStep kyc={kyc} onDone={apply} />}
          {kyc.nextStep === "submit_vehicle" && <VehicleStep kyc={kyc} onDone={apply} />}
          {(kyc.nextStep === "await_review" || kyc.nextStep === "add_guarantors") && <ReviewStep />}
          {kyc.nextStep === "contact_support" && <RejectedStep reason={kyc.rejectionReason} />}
          {kyc.nextStep === "add_bank_account" && <BankStep />}
          {!kyc.nextStep && <DoneStep />}
        </div>
        <Checklist kyc={kyc} />
      </div>
    </>
  );
}

/* ------------------------------- Checklist ------------------------------ */

function checkTone(s?: CheckStatus) {
  if (s === "passed") return { tone: "success" as const, label: "Done" };
  if (s === "pending" || s === "manual_review") return { tone: "info" as const, label: "In review" };
  if (s === "failed") return { tone: "danger" as const, label: "Needs attention" };
  if (s === "not_required") return { tone: "neutral" as const, label: "Not needed" };
  return { tone: "neutral" as const, label: "To do" };
}

function Checklist({ kyc }: { kyc: KycStatus }) {
  const c = kyc.checks;
  const rows: { label: string; status?: CheckStatus; detail?: string }[] = [
    { label: "NIN", status: c?.nin.status, detail: c?.nin.last4 ? `Ending ${c.nin.last4}` : undefined },
    { label: "Live selfie", status: c?.face.status },
    { label: "Vehicle documents", status: c?.vehicle.status },
    {
      label: "Riderr review",
      status: kyc.status === "approved" ? "passed" : kyc.status === "rejected" ? "failed" : kyc.status === "pending_review" ? "pending" : "not_started",
    },
    { label: "Bank account", status: c?.bankAccount.status },
  ];
  return (
    <aside>
      <Panel title="Your checklist" flush>
        <ul className="divide-y divide-brand-hairline border-t border-brand-hairline">
          {rows.map((r) => {
            const t = checkTone(r.status);
            return (
              <li key={r.label} className="flex items-center justify-between gap-3 px-4 py-3 text-sm sm:px-5">
                <span className="min-w-0">
                  <span className="block">{r.label}</span>
                  {r.detail && <span className="block text-xs text-brand-ink-faint">{r.detail}</span>}
                </span>
                <StatusBadge tone={t.tone}>{t.label}</StatusBadge>
              </li>
            );
          })}
        </ul>
      </Panel>
      <p className="mt-3 flex gap-2 text-xs text-brand-ink-faint">
        <ShieldCheck aria-hidden className="size-4 shrink-0" />
        Checks run through Prembly with NIMC. Your documents are stored encrypted and only Riderr staff can open them.
      </p>
    </aside>
  );
}

/* ---------------------------------- NIN --------------------------------- */

function NinStep({ kyc, onDone }: { kyc: KycStatus; onDone: (k: KycStatus | null) => Promise<unknown> }) {
  const { user, setUser } = useSession();
  const [nin, setNin] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mismatch, setMismatch] = useState(false);
  const [name, setName] = useState(user?.name ?? "");
  const [savingName, setSavingName] = useState(false);
  const attemptsLeft = kyc.checks?.nin.attemptsLeft;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMismatch(false);
    if (!/^\d{11}$/.test(nin)) return setError("Your NIN is the 11-digit number on your NIN slip or card.");
    if (!consent) return setError("Tick the box to let us check your NIN with NIMC.");
    setBusy(true);
    try {
      const next = await riderApi.submitNin(nin);
      if (next.checks?.nin.status === "manual_review") toast.message("Your name partly matched. A Riderr admin will confirm it — carry on.");
      else toast.success("NIN verified.");
      await onDone(next);
    } catch (err) {
      const code = apiCode(err);
      if (code === "NIN_NAME_MISMATCH") setMismatch(true);
      // Already verified (e.g. in the app): reloading the status moves on to the next step.
      if (code !== "NIN_ALREADY_VERIFIED") setError(kycError(err, "We couldn't check your NIN."));
      // Refresh so the attempts counter is current.
      await onDone(null);
    } finally {
      setBusy(false);
    }
  };

  const saveName = async () => {
    if (name.trim().split(/\s+/).length < 2) return setError("Enter your full name as it appears on your NIN (at least two names).");
    setSavingName(true);
    try {
      await api.put("/auth/profile", { name: name.trim() });
      if (user) setUser({ ...user, name: name.trim() });
      setMismatch(false);
      setError(null);
      toast.success("Name updated. Submit your NIN again.");
    } catch (err) {
      setError(errorMessage(err, "We couldn't update your name."));
    } finally {
      setSavingName(false);
    }
  };

  return (
    <Panel title="Step 1 · National Identification Number">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <p className="text-sm text-brand-ink-muted">
          We match your NIN to the name on your account: <span className="font-medium text-brand-ink">{user?.name}</span>.
        </p>
        <div>
          <label htmlFor="nin" className="dash-label">
            NIN
          </label>
          <input
            id="nin"
            inputMode="numeric"
            autoComplete="off"
            className="dash-input h-11 tracking-[0.2em] tabular-nums"
            placeholder="11 digits"
            value={nin}
            onChange={(e) => setNin(e.target.value.replace(/\D/g, "").slice(0, 11))}
          />
          {typeof attemptsLeft === "number" && <p className="mt-1 text-xs text-brand-ink-faint">{attemptsLeft} attempt{attemptsLeft === 1 ? "" : "s"} left</p>}
        </div>
        <label className="flex items-start gap-2.5 text-sm text-brand-ink-secondary">
          <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-brand-primary" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          I agree to Riderr checking my NIN with NIMC to confirm who I am.
        </label>
        {error && <Notice tone="danger">{error}</Notice>}
        {mismatch && (
          <div className="rounded-md border border-brand-hairline p-3">
            <label htmlFor="nin-name" className="dash-label">
              Your full name exactly as on your NIN
            </label>
            <div className="flex gap-2">
              <input id="nin-name" className="dash-input" value={name} onChange={(e) => setName(e.target.value)} />
              <Button variant="secondary" onClick={saveName} loading={savingName}>
                Save name
              </Button>
            </div>
          </div>
        )}
        <Button type="submit" size="lg" block loading={busy}>
          Verify NIN
        </Button>
      </form>
    </Panel>
  );
}

/* -------------------------------- Selfie -------------------------------- */

function SelfieStep({ kyc, onDone }: { kyc: KycStatus; onDone: (k: KycStatus | null) => Promise<unknown> }) {
  const [blob, setBlob] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(kyc.checks?.face.failureReason ?? null);
  const attemptsLeft = kyc.checks?.face.attemptsLeft;

  const submit = async () => {
    if (!blob) return;
    setBusy(true);
    setError(null);
    try {
      const next = await riderApi.submitSelfie(blob);
      toast.success("Selfie matched.");
      await onDone(next);
    } catch (err) {
      setError(kycError(err, "We couldn't check your selfie."));
      // Refresh so the attempts counter is current.
      await onDone(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title="Step 2 · Live selfie">
      <ul className="mb-5 space-y-1 text-sm text-brand-ink-muted">
        <li>• Face a light source; avoid bright light behind you.</li>
        <li>• Take off glasses, caps and face coverings.</li>
        <li>• Fit your face inside the oval and look at the camera.</li>
      </ul>
      <SelfieCamera onCapture={setBlob} disabled={busy} />
      {typeof attemptsLeft === "number" && <p className="mt-3 text-center text-xs text-brand-ink-faint">{attemptsLeft} attempt{attemptsLeft === 1 ? "" : "s"} left</p>}
      {error && (
        <Notice tone="danger" className="mt-4">
          {error}
        </Notice>
      )}
      <Button className="mt-5" size="lg" block disabled={!blob} loading={busy} onClick={submit}>
        Submit selfie
      </Button>
    </Panel>
  );
}

/* -------------------------------- Vehicle ------------------------------- */

const VEHICLE_TYPES: VehicleType[] = ["bike", "car", "van", "truck"];

function VehicleStep({ kyc, onDone }: { kyc: KycStatus; onDone: (k: KycStatus | null) => Promise<unknown> }) {
  const v = kyc.checks?.vehicle;
  const missing = v?.missing ?? ["vehicle_photo", "vehicle_registration"];
  const uploaded = new Map((v?.documents ?? []).map((d) => [d.type, d]));
  const [photo, setPhoto] = useState<File | null>(null);
  const [papers, setPapers] = useState<File | null>(null);
  const [details, setDetails] = useState<VehicleDetails>({
    vehicleType: v?.details?.vehicleType,
    plateNumber: v?.details?.plateNumber ?? "",
    vehicleColor: v?.details?.vehicleColor ?? "",
    vehicleMake: v?.details?.vehicleMake ?? "",
    vehicleModel: v?.details?.vehicleModel ?? "",
    vehicleYear: v?.details?.vehicleYear,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = (set: (f: File) => void) => (f: File) => {
    const problem = checkUpload(f);
    if (problem) return setError(problem);
    setError(null);
    set(f);
  };

  const set = (key: keyof VehicleDetails) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setDetails((d) => ({ ...d, [key]: key === "vehicleYear" ? (e.target.value ? Number(e.target.value) : undefined) : e.target.value }));

  const stillMissing = missing.filter((m) => !(m === "vehicle_photo" ? photo : m === "vehicle_registration" ? papers : null));

  const submit = async () => {
    setError(null);
    if (!photo && !papers && missing.length) return setError("Add your vehicle photo and registration papers.");
    if (!isValidPlate(details.plateNumber ?? "")) return setError(PLATE_HINT);
    const year = details.vehicleYear;
    if (year && (year < 1980 || year > new Date().getFullYear() + 1)) return setError("Enter a valid vehicle year.");
    setBusy(true);
    try {
      const next = await riderApi.submitVehicle({ ...(photo ? { vehicle_photo: photo } : {}), ...(papers ? { vehicle_registration: papers } : {}) }, { ...details, plateNumber: normalizePlate(details.plateNumber ?? "") });
      setPhoto(null);
      setPapers(null);
      if (next.checks?.vehicle.missing?.length) toast.success("Saved. Add the remaining document to finish.");
      else toast.success("Vehicle documents sent for review.");
      await onDone(next);
    } catch (err) {
      setError(errorMessage(err, "We couldn't upload your documents."));
    } finally {
      setBusy(false);
    }
  };

  const statusFor = (type: string) => {
    const doc = uploaded.get(type);
    if (!doc) return null;
    if (doc.rejectionReason) return <StatusBadge tone="danger">Rejected</StatusBadge>;
    return <StatusBadge tone={doc.verified ? "success" : "info"}>{doc.verified ? "Verified" : "Uploaded"}</StatusBadge>;
  };

  return (
    <Panel title="Step 3 · Your vehicle">
      {v?.failureReason && (
        <Notice tone="danger" className="mb-4">
          <p className="font-medium">Please fix and upload again</p>
          <p className="mt-0.5">{v.failureReason}</p>
        </Notice>
      )}
      <div className="space-y-3">
        <FilePick
          label="Vehicle photo"
          hint="A clear photo of the whole vehicle with the plate number visible."
          file={photo}
          onPick={pick(setPhoto)}
          status={statusFor("vehicle_photo")}
          disabled={busy}
          capture
        />
        <FilePick
          label="Vehicle registration papers"
          hint="A photo or PDF of the registration document."
          file={papers}
          onPick={pick(setPapers)}
          status={statusFor("vehicle_registration")}
          disabled={busy}
        />
      </div>

      <h3 className="mt-6 mb-1 text-sm font-semibold">Vehicle details</h3>
      <p className="mb-3 text-[13px] text-brand-ink-muted">Check these match your papers. Make, model and year are optional.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="v-type" className="dash-label">
            Type
          </label>
          <select id="v-type" className="dash-input" value={details.vehicleType ?? ""} onChange={set("vehicleType")}>
            {VEHICLE_TYPES.map((t) => (
              <option key={t} value={t}>
                {humanize(t)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="v-plate" className="dash-label">
            Plate number
          </label>
          <input id="v-plate" className="dash-input uppercase" value={details.plateNumber ?? ""} onChange={set("plateNumber")} />
        </div>
        <div>
          <label htmlFor="v-color" className="dash-label">
            Colour
          </label>
          <input id="v-color" className="dash-input" value={details.vehicleColor ?? ""} onChange={set("vehicleColor")} />
        </div>
        <div>
          <label htmlFor="v-make" className="dash-label">
            Make
          </label>
          <input id="v-make" className="dash-input" placeholder="e.g. Bajaj" value={details.vehicleMake ?? ""} onChange={set("vehicleMake")} />
        </div>
        <div>
          <label htmlFor="v-model" className="dash-label">
            Model
          </label>
          <input id="v-model" className="dash-input" placeholder="e.g. Boxer" value={details.vehicleModel ?? ""} onChange={set("vehicleModel")} />
        </div>
        <div>
          <label htmlFor="v-year" className="dash-label">
            Year
          </label>
          <input id="v-year" inputMode="numeric" className="dash-input" value={details.vehicleYear ?? ""} onChange={set("vehicleYear")} />
        </div>
      </div>

      {error && (
        <Notice tone="danger" className="mt-4">
          {error}
        </Notice>
      )}
      <Button className="mt-5" size="lg" block loading={busy} onClick={submit}>
        {stillMissing.length && (photo || papers) ? "Save and continue" : "Submit for review"}
      </Button>
    </Panel>
  );
}

/* ---------------------------- Final states ------------------------------ */

function ReviewStep() {
  return (
    <Panel>
      <div className="flex items-start gap-3">
        <Clock aria-hidden className="mt-0.5 size-5 text-brand-primary" />
        <div className="text-sm">
          <p className="font-medium">We&apos;re reviewing your application</p>
          <p className="mt-1 text-brand-ink-muted">
            A Riderr admin is checking your documents against your vehicle details. You&apos;ll get a notification as soon as you&apos;re approved — usually within one working day.
          </p>
          <p className="mt-3 text-brand-ink-muted">Meanwhile you can add your bank account so you&apos;re ready to ride straight away.</p>
          <Link href="/app/rider/bank" className="mt-3 inline-flex items-center gap-1 font-medium text-brand-primary hover:underline">
            <Landmark aria-hidden className="size-4" /> Add bank account
          </Link>
        </div>
      </div>
    </Panel>
  );
}

function RejectedStep({ reason }: { reason?: string }) {
  return (
    <Panel>
      <div className="flex items-start gap-3">
        <XCircle aria-hidden className="mt-0.5 size-5 text-red-600" />
        <div className="text-sm">
          <p className="font-medium">Your application wasn&apos;t approved</p>
          {reason && <p className="mt-1 text-brand-ink-secondary">{reason}</p>}
          <p className="mt-2 text-brand-ink-muted">Contact support and we&apos;ll help you sort it out.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/app/support/chat" className="dash-btn dash-btn-primary dash-btn-sm">
              Chat with support
            </Link>
            <Link href="/app/support/report" className="dash-btn dash-btn-secondary dash-btn-sm">
              Open a ticket
            </Link>
          </div>
        </div>
      </div>
    </Panel>
  );
}

function BankStep() {
  return (
    <Panel>
      <div className="flex items-start gap-3">
        <BadgeCheck aria-hidden className="mt-0.5 size-5 text-emerald-600" />
        <div className="text-sm">
          <p className="font-medium">You&apos;re approved</p>
          <p className="mt-1 text-brand-ink-muted">One last step: add the bank account your earnings should go to. It must be in your own name.</p>
          <Link href="/app/rider/bank" className="dash-btn dash-btn-primary mt-4">
            <Landmark aria-hidden className="size-4" /> Add bank account
          </Link>
        </div>
      </div>
    </Panel>
  );
}

function DoneStep() {
  return (
    <Panel>
      <div className="flex items-start gap-3">
        <BadgeCheck aria-hidden className="mt-0.5 size-5 text-emerald-600" />
        <div className="text-sm">
          <p className="font-medium">You&apos;re all set</p>
          <p className="mt-1 text-brand-ink-muted">Go online from Home to start getting jobs.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/app/rider" className="dash-btn dash-btn-primary dash-btn-sm">
              Go to Home
            </Link>
            <Link href="/app/rider/documents" className="dash-btn dash-btn-secondary dash-btn-sm">
              <FileText aria-hidden className="size-3.5" /> Documents
            </Link>
          </div>
        </div>
      </div>
    </Panel>
  );
}
