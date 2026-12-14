import Image from "next/image";
import Link from "next/link";

export default function PortalAuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="relative hidden flex-col justify-between bg-brand-secondary p-10 text-white lg:flex">
        <Link href="/developers" className="flex items-center gap-2.5">
          <Image src="/icons/icon-96.png" alt="" width={30} height={30} className="rounded-md" />
          <span className="text-lg font-semibold tracking-tight">Riderr</span>
          <span className="rounded bg-white/10 px-1.5 py-0.5 text-xs font-medium text-white/80">Developers</span>
        </Link>
        <div className="max-w-md">
          <h2 className="text-3xl leading-tight font-semibold tracking-tight">Add Riderr delivery to your online shop.</h2>
          <ul className="mt-8 space-y-4 text-[15px] text-white/75">
            <li className="flex gap-3">
              <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-white/60" />
              Show your shoppers the delivery fee at checkout, locked for 24 hours.
            </li>
            <li className="flex gap-3">
              <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-white/60" />
              Send paid orders with one API call. Nearby riders pick them up from you.
            </li>
            <li className="flex gap-3">
              <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-white/60" />
              Get a webhook at every step, and pay Riderr afterwards.
            </li>
          </ul>
        </div>
        <Link href="/developers/docs" className="text-sm text-white/60 underline-offset-4 hover:text-white hover:underline">
          Read the API docs
        </Link>
      </aside>

      <main className="flex flex-col px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-10 sm:px-10">
        <Link href="/developers" className="flex items-center gap-2 lg:hidden">
          <Image src="/icons/icon-96.png" alt="" width={28} height={28} className="rounded-md" />
          <span className="text-base font-semibold tracking-tight">Riderr Developers</span>
        </Link>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  );
}
