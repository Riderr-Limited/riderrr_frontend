"use client";

import { useId, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { naira } from "@/lib/app/format";

/**
 * A naira amount with − / + buttons, kept within [min, max]. Typing is allowed;
 * the value is clamped when the field loses focus.
 */
export function PriceStepper({
  label,
  value,
  onChange,
  min,
  max,
  step = 100,
  hint,
  disabled,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min: number;
  max: number;
  step?: number;
  hint?: string;
  disabled?: boolean;
}) {
  const id = useId();
  // What's being typed; null until the first keystroke.
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n)));

  // Snap to the step grid so amounts stay round (₦1,550 → ₦1,600, not ₦1,650).
  const bump = (dir: 1 | -1) => {
    setDraft(null);
    onChange(clamp(dir > 0 ? Math.floor(value / step) * step + step : Math.ceil(value / step) * step - step));
  };
  const commit = () => {
    const n = Number(draft);
    if (draft && n) onChange(clamp(n));
    setDraft(null);
  };

  const round = "inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-brand-hairline bg-white hover:bg-brand-canvas-soft disabled:opacity-40";
  return (
    <div>
      <label htmlFor={id} className="dash-label text-center">
        {label}
      </label>
      <div className="flex items-center justify-center gap-3">
        <button type="button" className={round} onClick={() => bump(-1)} disabled={disabled || value <= min} aria-label={`Lower by ${naira(step)}`}>
          <Minus aria-hidden className="size-4" />
        </button>
        <div className="flex items-center text-2xl font-semibold tabular-nums">
          <span aria-hidden className="text-brand-ink-muted">₦</span>
          <input
            id={id}
            inputMode="numeric"
            maxLength={7}
            className="w-32 rounded-md bg-transparent py-1 text-center outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            value={draft ?? value.toLocaleString("en-NG")}
            disabled={disabled}
            // Typing replaces the price instead of adding digits to it.
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
          />
        </div>
        <button type="button" className={round} onClick={() => bump(1)} disabled={disabled || value >= max} aria-label={`Raise by ${naira(step)}`}>
          <Plus aria-hidden className="size-4" />
        </button>
      </div>
      <p className="mt-2 text-center text-xs text-brand-ink-muted">{hint ?? `${naira(min)} – ${naira(max)}`}</p>
    </div>
  );
}
