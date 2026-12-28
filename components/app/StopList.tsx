import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DeliveryStop } from "@/lib/app/types";

type ListedStop = Partial<DeliveryStop> & { order: number; address: string };

/** Pickup, then every drop-off in order, for a delivery with several stops. */
export function StopList<T extends ListedStop>({
  pickup,
  stops,
  currentId,
  extra,
  className,
}: {
  pickup?: string;
  stops: T[];
  /** The stop the rider is heading to now. */
  currentId?: string;
  /** Anything to show under a stop, e.g. its phone number. */
  extra?: (stop: T) => React.ReactNode;
  className?: string;
}) {
  return (
    <ol className={cn("space-y-3 text-sm", className)}>
      <li className="flex gap-3">
        <span className="mx-1 mt-[5px] size-3 shrink-0 rounded-full border-[1.5px] border-brand-ink-faint bg-white" />
        <p className="min-w-0 leading-5 text-brand-ink-secondary">
          <span className="sr-only">Pickup: </span>
          {pickup || "—"}
        </p>
      </li>
      {stops.map((s) => {
        const done = s.status === "delivered";
        const now = !!currentId && s._id === currentId;
        return (
          <li key={s._id ?? s.order} className="flex gap-3">
            <span
              className={cn(
                "inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white",
                done ? "bg-emerald-600" : "bg-brand-primary",
              )}
            >
              {done ? <Check aria-hidden className="size-3" /> : s.order}
            </span>
            <div className="min-w-0 flex-1">
              <p className={cn("leading-5", done ? "text-brand-ink-muted" : "text-brand-ink")}>{s.address}</p>
              {(done || now) && <p className={cn("text-xs font-medium", done ? "text-emerald-700" : "text-brand-primary")}>{done ? "Delivered" : "Next stop"}</p>}
              {(s.name || s.itemDescription) && <p className="text-[13px] text-brand-ink-muted">{[s.name, s.itemDescription].filter(Boolean).join(" · ")}</p>}
              {s.instructions && <p className="text-[13px] text-brand-ink-muted">{s.instructions}</p>}
              {extra?.(s)}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
