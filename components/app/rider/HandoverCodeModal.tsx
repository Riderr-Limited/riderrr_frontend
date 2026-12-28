"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Camera, KeyRound, Lock } from "lucide-react";
import { errorMessage } from "@/lib/app/api";
import { naira } from "@/lib/app/format";
import { apiCode, apiErrorBody, normaliseHandoverCode } from "@/lib/app/rider-api";
import { Button, Modal, Notice } from "../ui";

type Stage = "pickup" | "dropoff";

/**
 * Pickup / delivery confirmation with the customer's handover code.
 * The rider types the 6 digits or scans the QR (RIDERR|<deliveryId>|P|123456).
 * `submit` calls the start/complete endpoint and throws the API error on failure.
 */
export function HandoverCodeModal({
  open,
  stage,
  deliveryId,
  recipient,
  cashToCollect,
  onClose,
  submit,
}: {
  open: boolean;
  stage: Stage;
  deliveryId: string;
  /** Several drop-offs: whose code to ask for. */
  recipient?: string;
  cashToCollect?: number;
  onClose: () => void;
  submit: (code: string) => Promise<void>;
}) {
  return open ? <Body stage={stage} deliveryId={deliveryId} recipient={recipient} cashToCollect={cashToCollect} onClose={onClose} submit={submit} /> : null;
}

function Body({ stage, deliveryId, recipient, cashToCollect, onClose, submit }: { stage: Stage; deliveryId: string; recipient?: string; cashToCollect?: number; onClose: () => void; submit: (code: string) => Promise<void> }) {
  const [code, setCode] = useState("");
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const inputId = useId();
  const pickup = stage === "pickup";
  const who = pickup ? "the sender" : recipient || "the recipient";

  const send = async (raw: string) => {
    const value = normaliseHandoverCode(raw);
    if (!value.startsWith("RIDERR|") && value.length !== 6) return setError("Enter the 6-digit code.");
    setBusy(true);
    setError(null);
    try {
      await submit(value);
    } catch (e) {
      const c = apiCode(e);
      if (c === "CODE_LOCKED") {
        setLocked(true);
        setError(errorMessage(e, "Too many wrong codes. This step is locked."));
      } else if (c === "CODE_INVALID") {
        const left = apiErrorBody<{ attemptsLeft?: number }>(e)?.attemptsLeft;
        setError(`That code is wrong.${typeof left === "number" ? ` ${left} ${left === 1 ? "try" : "tries"} left.` : ""} Check it with ${who}.`);
        setCode("");
      } else if (c === "CODE_REQUIRED") {
        setError("Enter the code to continue.");
      } else {
        setError(errorMessage(e, "We couldn't confirm this step."));
      }
    } finally {
      setBusy(false);
    }
  };

  const onScan = (text: string) => {
    setScanning(false);
    const parts = text.trim().split("|");
    // RIDERR|<deliveryId>|P|123456 — make sure it's this delivery and this step before sending.
    if (parts[0]?.toUpperCase() === "RIDERR" && parts.length === 4) {
      if (parts[1] !== deliveryId) return setError("That QR code is for a different delivery.");
      if (parts[2] !== (pickup ? "P" : "D")) return setError(pickup ? "That's the delivery code. Scan the pickup code." : "That's the pickup code. Scan the delivery code.");
      setCode(parts[3]);
      send(text);
      return;
    }
    const digits = text.replace(/\D/g, "");
    if (digits.length === 6) {
      setCode(digits);
      send(digits);
    } else {
      setError("That isn't a Riderr code. Try again or type the 6 digits.");
    }
  };

  return (
    <Modal
      open
      onClose={() => !busy && onClose()}
      title={pickup ? "Confirm pickup" : "Confirm delivery"}
      description={pickup ? "Ask the sender for the pickup code, or scan their QR code." : `Ask ${who} for the delivery code, or scan their QR code.`}
      size="sm"
      footer={
        locked ? (
          <Button block variant="secondary" onClick={onClose}>
            Close
          </Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose} disabled={busy}>
              Not yet
            </Button>
            <Button onClick={() => send(code)} loading={busy} disabled={code.length !== 6}>
              {pickup ? "Picked up" : "Delivered"}
            </Button>
          </>
        )
      }
    >
      {locked ? (
        <Notice tone="danger">
          <p className="flex items-center gap-1.5 font-medium">
            <Lock aria-hidden className="size-4" /> This step is locked
          </p>
          <p className="mt-1">{error}</p>
          <Link href="/app/support/chat" className="mt-2 inline-block font-medium underline">
            Contact support
          </Link>
        </Notice>
      ) : (
        <>
          {scanning ? (
            <QrScanner onResult={onScan} onCancel={() => setScanning(false)} />
          ) : (
            <>
              <label htmlFor={inputId} className="dash-label flex items-center gap-1.5">
                <KeyRound aria-hidden className="size-3.5" /> {pickup ? "Pickup code" : "Delivery code"}
              </label>
              <input
                id={inputId}
                data-autofocus
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                className="dash-input h-14 text-center font-mono text-2xl tracking-[0.5em] tabular-nums"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && code.length === 6) send(code);
                }}
              />
              <Button variant="secondary" block className="mt-3" onClick={() => { setError(null); setScanning(true); }}>
                <Camera aria-hidden className="size-4" /> Scan QR code
              </Button>
            </>
          )}
          {!pickup && cashToCollect ? (
            <Notice tone="warning" className="mt-3">
              Collect {naira(cashToCollect)} in cash before confirming.
            </Notice>
          ) : null}
          {error && (
            <Notice tone="danger" className="mt-3">
              {error}
            </Notice>
          )}
        </>
      )}
    </Modal>
  );
}

/** Camera QR scanner (html5-qrcode), loaded only when opened. */
function QrScanner({ onResult, onCancel }: { onResult: (text: string) => void; onCancel: () => void }) {
  const id = useId().replace(/:/g, "");
  const [problem, setProblem] = useState<string | null>(null);
  const done = useRef(false);
  const resultRef = useRef(onResult);
  useEffect(() => {
    resultRef.current = onResult;
  }, [onResult]);

  useEffect(() => {
    let scanner: { stop: () => Promise<void>; clear: () => void; isScanning?: boolean } | null = null;
    let cancelled = false;
    (async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;
        const s = new Html5Qrcode(`qr-${id}`, { verbose: false });
        scanner = s;
        await s.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (text) => {
            if (done.current) return;
            done.current = true;
            resultRef.current(text);
          },
          () => {},
        );
      } catch (e) {
        if (!cancelled) {
          const msg = e instanceof Error ? e.message : String(e);
          setProblem(/permission|notallowed/i.test(msg) ? "Camera access is blocked. Allow it in your browser settings, or type the code." : "The camera couldn't start. Type the 6-digit code instead.");
        }
      }
    })();
    return () => {
      cancelled = true;
      if (scanner?.isScanning !== false) {
        scanner
          ?.stop()
          .then(() => scanner?.clear())
          .catch(() => {});
      }
    };
  }, [id]);

  return (
    <div>
      <div id={`qr-${id}`} className="mx-auto aspect-square w-full max-w-[18rem] overflow-hidden rounded-lg bg-black/90" />
      {problem && (
        <Notice tone="warning" className="mt-3">
          {problem}
        </Notice>
      )}
      <Button variant="secondary" block className="mt-3" onClick={onCancel}>
        Type the code instead
      </Button>
    </div>
  );
}
