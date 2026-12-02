"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { LocateFixed, MapPin, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/dashboard/primitives";
import { Button, Notice, PageLoader, StatusBadge } from "@/components/app/ui";
import { DAY_NAMES, Panel, SwitchRow } from "@/components/app/rider/kit";
import { BreakControl } from "@/components/app/rider/BreakControl";
import { errorMessage } from "@/lib/app/api";
import { formatDateTime } from "@/lib/app/format";
import { useResource } from "@/lib/app/hooks";
import { getCurrentPosition } from "@/lib/app/maps";
import { riderApi, type PreferredZone, type Schedule } from "@/lib/app/rider-api";
import { useRider } from "@/lib/app/rider-runtime";

type Row = { key: string; day: number; start: string; end: string };
let seq = 0;
const row = (day: number, start = "08:00", end = "17:00"): Row => ({ key: `s${++seq}`, day, start, end });

export default function SchedulePage() {
  const res = useResource(riderApi.schedule);
  const s = res.data;

  if (res.loading && !s) return <PageLoader label="Loading schedule" />;
  if (!s) {
    return (
      <>
        <PageHeader title="Schedule" />
        <Notice tone="danger">
          {res.error ?? "We couldn't load your schedule."}{" "}
          <button type="button" className="font-medium underline" onClick={() => res.reload()}>
            Retry
          </button>
        </Notice>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Schedule and zones" description="Plan your week, get shift reminders and choose where you'd like jobs from. Times are Nigeria time." />
      <StatusStrip s={s} />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <ShiftsPanel s={s} onSaved={res.setData} />
          <Panel title="Take a break">
            <BreakControl status={s.status} onChange={() => res.reload(true)} />
          </Panel>
        </div>
        <ZonesPanel s={s} onSaved={res.setData} />
      </div>
    </>
  );
}

function StatusStrip({ s }: { s: Schedule }) {
  const st = s.status;
  return (
    <div className="mb-6 flex flex-wrap items-center gap-2 text-sm">
      <StatusBadge tone={st.isOnline ? "success" : "neutral"}>{st.isOnline ? "Online" : "Offline"}</StatusBadge>
      {st.paused && <StatusBadge tone="warning">On a break{st.pausedUntil ? ` until ${formatDateTime(st.pausedUntil)}` : ""}</StatusBadge>}
      {st.inShift && st.currentShift ? (
        <span className="text-brand-ink-muted">
          In your {st.currentShift.dayName} shift, {st.currentShift.start}–{st.currentShift.end}
        </span>
      ) : st.nextShift ? (
        <span className="text-brand-ink-muted">
          Next shift: {st.nextShift.dayName} {st.nextShift.start}–{st.nextShift.end}
        </span>
      ) : (
        <span className="text-brand-ink-muted">No shifts planned</span>
      )}
    </div>
  );
}

/* --------------------------------- Shifts -------------------------------- */

function ShiftsPanel({ s, onSaved }: { s: Schedule; onSaved: (s: Schedule) => void }) {
  const [rows, setRows] = useState<Row[]>(() => s.schedule.map((x) => row(x.day, x.start, x.end)));
  const [reminders, setReminders] = useState(s.shiftReminders);
  const [autoOffline, setAutoOffline] = useState(s.autoOfflineAtShiftEnd);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty =
    reminders !== s.shiftReminders ||
    autoOffline !== s.autoOfflineAtShiftEnd ||
    JSON.stringify(rows.map(({ day, start, end }) => ({ day, start, end }))) !== JSON.stringify(s.schedule.map(({ day, start, end }) => ({ day, start, end })));

  const update = (key: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const save = async () => {
    setError(null);
    if (rows.length > 21) return setError("You can plan up to 21 shifts a week.");
    if (rows.some((r) => !r.start || !r.end || r.start === r.end)) return setError("Each shift needs a start and an end time that differ.");
    setBusy(true);
    try {
      const next = await riderApi.saveSchedule({
        schedule: [...rows].sort((a, b) => a.day - b.day || a.start.localeCompare(b.start)).map(({ day, start, end }) => ({ day, start, end })),
        shiftReminders: reminders,
        autoOfflineAtShiftEnd: autoOffline,
      });
      onSaved(next);
      setRows(next.schedule.map((x) => row(x.day, x.start, x.end)));
      toast.success("Schedule saved.");
    } catch (e) {
      setError(errorMessage(e, "We couldn't save your schedule."));
    } finally {
      setBusy(false);
    }
  };

  const sorted = [...rows].sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
  const nextDay = rows.length ? (Math.max(...rows.map((r) => r.day)) + 1) % 7 : 1;

  return (
    <Panel
      title="Weekly shifts"
      action={
        <Button variant="secondary" size="sm" onClick={() => setRows((rs) => [...rs, row(nextDay)])} disabled={rows.length >= 21}>
          <Plus aria-hidden className="size-3.5" /> Add shift
        </Button>
      }
    >
      <p className="mb-3 text-[13px] text-brand-ink-muted">Shifts never stop you going online. An end time before the start runs past midnight.</p>
      {sorted.length === 0 ? (
        <p className="rounded-md bg-brand-canvas-soft px-4 py-6 text-center text-sm text-brand-ink-muted">No shifts yet. Add the times you usually ride.</p>
      ) : (
        <ul className="space-y-2">
          {sorted.map((r) => (
            <li key={r.key} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <select aria-label="Day" className="dash-input min-w-0 flex-1 sm:w-36 sm:flex-none" value={r.day} onChange={(e) => update(r.key, { day: Number(e.target.value) })}>
                {DAY_NAMES.map((d, i) => (
                  <option key={d} value={i}>
                    {d}
                  </option>
                ))}
              </select>
              <input aria-label="Start time" type="time" className="dash-input w-[7.5rem]" value={r.start} onChange={(e) => update(r.key, { start: e.target.value })} />
              <span className="text-brand-ink-faint">–</span>
              <input aria-label="End time" type="time" className="dash-input w-[7.5rem]" value={r.end} onChange={(e) => update(r.key, { end: e.target.value })} />
              {r.end && r.start && r.end < r.start && <span className="text-xs text-brand-ink-faint">+1 day</span>}
              <button type="button" className="dash-icon-btn ml-auto" aria-label="Remove shift" onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}>
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 divide-y divide-brand-hairline border-t border-brand-hairline">
        <SwitchRow title="Shift reminders" description="A notification 15 minutes before each shift if you're offline." checked={reminders} onChange={setReminders} />
        <SwitchRow
          title="Go offline when a shift ends"
          description="Never during a job."
          checked={autoOffline}
          onChange={setAutoOffline}
        />
      </div>

      {error && (
        <Notice tone="danger" className="mt-3">
          {error}
        </Notice>
      )}
      <Button className="mt-4" block onClick={save} loading={busy} disabled={!dirty}>
        Save schedule
      </Button>
    </Panel>
  );
}

/* ---------------------------------- Zones -------------------------------- */

type ZoneRow = PreferredZone & { key: string };

function ZonesPanel({ s, onSaved }: { s: Schedule; onSaved: (s: Schedule) => void }) {
  const { location } = useRider();
  const [zones, setZones] = useState<ZoneRow[]>(() => s.preferredZones.map((z) => ({ ...z, key: `z${++seq}` })));
  const [only, setOnly] = useState(s.onlyPreferredZones);
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setZones(s.preferredZones.map((z) => ({ ...z, key: `z${++seq}` })));
    setOnly(s.onlyPreferredZones);
  }, [s.preferredZones, s.onlyPreferredZones]);

  const dirty =
    only !== s.onlyPreferredZones ||
    JSON.stringify(zones.map(({ name, lat, lng, radiusKm }) => ({ name, lat, lng, radiusKm }))) !==
      JSON.stringify(s.preferredZones.map(({ name, lat, lng, radiusKm }) => ({ name, lat, lng, radiusKm })));

  const addHere = async () => {
    setError(null);
    setLocating(true);
    try {
      const pos = location ?? (await getCurrentPosition());
      setZones((zs) => [...zs, { key: `z${++seq}`, name: `Zone ${zs.length + 1}`, lat: Number(pos.lat.toFixed(5)), lng: Number(pos.lng.toFixed(5)), radiusKm: 3 }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't find your location.");
    } finally {
      setLocating(false);
    }
  };

  const update = (key: string, patch: Partial<ZoneRow>) => setZones((zs) => zs.map((z) => (z.key === key ? { ...z, ...patch } : z)));

  const save = async () => {
    setError(null);
    if (zones.some((z) => !z.name.trim())) return setError("Give each zone a name.");
    if (zones.some((z) => !(z.radiusKm >= 0.5 && z.radiusKm <= 20))) return setError("Zone radius must be between 0.5 and 20 km.");
    if (only && zones.length === 0) return setError("Add at least one zone to only get jobs from your zones.");
    setBusy(true);
    try {
      const next = await riderApi.saveZones({
        preferredZones: zones.map(({ name, lat, lng, radiusKm }) => ({ name: name.trim(), lat, lng, radiusKm })),
        onlyPreferredZones: only,
      });
      onSaved(next);
      toast.success("Zones saved.");
    } catch (e) {
      setError(errorMessage(e, "We couldn't save your zones."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel
      title="Preferred zones"
      action={
        <Button variant="secondary" size="sm" onClick={addHere} loading={locating} disabled={zones.length >= 5}>
          {!locating && <LocateFixed aria-hidden className="size-3.5" />} Add where I am
        </Button>
      }
    >
      <p className="mb-3 text-[13px] text-brand-ink-muted">Up to 5 areas. They&apos;re highlighted on the hotspots map, and you can choose to only get jobs picked up inside them.</p>
      {zones.length === 0 ? (
        <p className="rounded-md bg-brand-canvas-soft px-4 py-6 text-center text-sm text-brand-ink-muted">
          No zones yet. Go to an area you like to work in and tap &ldquo;Add where I am&rdquo;.
        </p>
      ) : (
        <ul className="space-y-3">
          {zones.map((z) => (
            <li key={z.key} className="rounded-md border border-brand-hairline p-3">
              <div className="flex items-center gap-2">
                <MapPin aria-hidden className="size-4 shrink-0 text-brand-primary" />
                <input aria-label="Zone name" className="dash-input h-9 min-w-0 flex-1" value={z.name} maxLength={40} onChange={(e) => update(z.key, { name: e.target.value })} />
                <button type="button" className="dash-icon-btn" aria-label={`Remove ${z.name}`} onClick={() => setZones((zs) => zs.filter((x) => x.key !== z.key))}>
                  <Trash2 className="size-4" />
                </button>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <label htmlFor={`r-${z.key}`} className="shrink-0 text-[13px] text-brand-ink-muted">
                  Radius
                </label>
                <input
                  id={`r-${z.key}`}
                  type="range"
                  min={0.5}
                  max={20}
                  step={0.5}
                  value={z.radiusKm}
                  onChange={(e) => update(z.key, { radiusKm: Number(e.target.value) })}
                  className="flex-1 accent-brand-primary"
                />
                <span className="w-14 text-right text-[13px] tabular-nums">{z.radiusKm} km</span>
              </div>
              <p className="mt-1 text-xs text-brand-ink-faint tabular-nums">
                {z.lat.toFixed(4)}, {z.lng.toFixed(4)}
              </p>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 border-t border-brand-hairline">
        <SwitchRow title="Only offer me jobs from my zones" description="Off: zones only highlight the hotspots map." checked={only} onChange={setOnly} />
      </div>
      {error && (
        <Notice tone="danger" className="mt-3">
          {error}
        </Notice>
      )}
      <Button className="mt-4" block onClick={save} loading={busy} disabled={!dirty}>
        Save zones
      </Button>
    </Panel>
  );
}
