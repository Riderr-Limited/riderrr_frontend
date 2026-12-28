"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { CheckCircle2, Lock, MessageCircle, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatTime } from "@/lib/app/format";
import { deliveries, type DeliveryCodes, type HandoverCode } from "@/lib/app/services";
import { Spinner } from "../ui";

/**
 * Pickup and drop-off codes for the customer who booked a delivery.
 * The rider must enter or scan the pickup code to collect, and the drop-off code to deliver.
 * `refreshKey` should change with the delivery status so "verified" and "locked" stay current.
 */
export function HandoverCodes({ deliveryId, refreshKey, recipientPhone }: { deliveryId: string; refreshKey: string; recipientPhone?: string }) {
  const [codes, setCodes] = useState<DeliveryCodes | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "none" | "error">("loading");

  useEffect(() => {
    let cancelled = false;
    deliveries
      .codes(deliveryId)
      .then((c) => {
        if (cancelled) return;
        setCodes(c);
        setState("ready");
      })
      .catch((e) => {
        if (cancelled) return;
        // Older deliveries have no codes (404 NO_CODES); just don't show the panel.
        const status = (e as { response?: { status?: number } })?.response?.status;
        setState(status === 404 ? "none" : "error");
      });
    return () => {
      cancelled = true;
    };
  }, [deliveryId, refreshKey]);

  if (state === "none") return null;
  if (state === "loading" && !codes) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-brand-hairline p-4 text-sm text-brand-ink-muted">
        <Spinner /> Loading your handover codes
      </div>
    );
  }
  if (!codes) {
    return <p className="rounded-lg border border-brand-hairline p-4 text-sm text-brand-ink-muted">Your handover codes couldn&apos;t be loaded. Pull to refresh in a moment.</p>;
  }

  const ref = codes.referenceId ? ` (Ref ${codes.referenceId})` : "";
  const shareText = (code: string, name?: string) => `${name ? `Hi ${name}, your` : "Your"} Riderr delivery code is ${code}. Give it to the rider only when your package arrives.${ref}`;

  return (
    <section className="rounded-lg border border-brand-hairline p-4">
      <h2 className="text-sm font-semibold">Handover codes</h2>
      <p className="mt-0.5 text-[13px] text-brand-ink-muted">
        {codes.stops
          ? "Each recipient has their own code. Send it to them, and they show it to the rider when their package arrives."
          : "The rider scans or types these to confirm pickup and delivery. Only share each one at that moment."}
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <CodeCard title="Pickup code" hint={codes.pickup.who ?? "Give this to the rider when they collect the item"} code={codes.pickup} />
        {codes.stops ? (
          codes.stops.map((stop) => (
            <CodeCard
              key={stop.stopId}
              title={`${stop.order}. ${stop.name || "Delivery code"}`}
              hint={[stop.address, stop.itemDescription].filter(Boolean).join(" · ")}
              code={stop}
              actions={<ShareCode code={stop} phone={stop.phone} text={shareText(stop.code, stop.name)} />}
            />
          ))
        ) : (
          <CodeCard
            title="Delivery code"
            hint={codes.dropoff.who ?? "The recipient gives this to the rider when the item arrives"}
            code={codes.dropoff}
            actions={<ShareCode code={codes.dropoff} phone={recipientPhone} text={shareText(codes.dropoff.code)} />}
          />
        )}
      </div>
    </section>
  );
}

/** Send a delivery code to its recipient. Nothing to share once it's used or locked. */
function ShareCode({ code, phone, text }: { code: HandoverCode; phone?: string; text: string }) {
  if (code.verified || code.locked) return null;
  const whatsapp = phone?.replace(/^0/, "234").replace(/\D/g, "") ?? "";
  return (
    <div className="mt-3 flex flex-wrap justify-center gap-2">
      <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className="dash-btn dash-btn-secondary dash-btn-sm">
        <MessageCircle aria-hidden className="size-3.5" /> WhatsApp
      </a>
      <a href={`sms:${phone ?? ""}?body=${encodeURIComponent(text)}`} className="dash-btn dash-btn-secondary dash-btn-sm">
        SMS
      </a>
      {typeof navigator !== "undefined" && "share" in navigator && (
        <button type="button" className="dash-btn dash-btn-secondary dash-btn-sm" onClick={() => navigator.share({ title: "Riderr delivery code", text }).catch(() => {})}>
          <Share2 aria-hidden className="size-3.5" /> Share
        </button>
      )}
    </div>
  );
}

function CodeCard({ title, hint, code, actions }: { title: string; hint: string; code: HandoverCode; actions?: React.ReactNode }) {
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(code.qr, { margin: 1, width: 360, errorCorrectionLevel: "M", color: { dark: "#0f172a", light: "#ffffff" } })
      .then((url) => !cancelled && setQr(url))
      .catch(() => !cancelled && setQr(null));
    return () => {
      cancelled = true;
    };
  }, [code.qr]);

  const done = code.verified;
  return (
    <div className={cn("rounded-lg border p-4 text-center", done ? "border-emerald-200 bg-emerald-50/50" : code.locked ? "border-red-200 bg-red-50/50" : "border-brand-hairline")}>
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-0.5 text-xs text-brand-ink-muted">{hint}</p>
      {done ? (
        <p className="mt-6 mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
          <CheckCircle2 aria-hidden className="size-4" /> Used{code.verifiedAt ? ` at ${formatTime(code.verifiedAt)}` : ""}
        </p>
      ) : code.locked ? (
        <p className="mt-6 mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-red-700">
          <Lock aria-hidden className="size-4" /> Locked after too many wrong tries. Contact support.
        </p>
      ) : (
        <>
          <div className="mx-auto mt-3 size-40 overflow-hidden rounded-md border border-brand-hairline bg-white p-1">
            {qr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt={`${title} QR code`} className="size-full" />
            ) : (
              <div className="dash-skeleton size-full" />
            )}
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold tracking-[0.3em] tabular-nums" aria-label={`${title}: ${code.code.split("").join(" ")}`}>
            {code.code}
          </p>
        </>
      )}
      {actions}
    </div>
  );
}
