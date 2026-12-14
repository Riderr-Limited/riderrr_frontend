"use client";

import { usePathname } from "next/navigation";
import { useSession } from "@/lib/app/session";
import { ASIDE, AsidePanel, AsideSummary, type AsideContent } from "./AuthAside";

/** Web app (/app): customers and riders see their own panel while signing up and verifying. */
function useAppAside(): { content: AsideContent; current: number; signup: boolean } {
  const path = usePathname() ?? "";
  const role = useSession((s) => s.user?.role);
  if (path.startsWith("/app/signup/rider")) return { content: ASIDE.rider, current: 0, signup: true };
  if (path.startsWith("/app/signup")) return { content: ASIDE.customer, current: 0, signup: true };
  if (path.startsWith("/app/verify")) return { content: role === "driver" ? ASIDE.rider : ASIDE.customer, current: 1, signup: true };
  return { content: ASIDE.app, current: 0, signup: false };
}

export function AppAuthAside() {
  const { content, current } = useAppAside();
  return <AsidePanel content={content} current={current} />;
}

export function AppAuthAsideSummary() {
  const { content, current, signup } = useAppAside();
  return signup ? <AsideSummary content={content} current={current} /> : null;
}

/** Developer portal (/developers): merchants see their steps while signing up and verifying. */
function usePortalAside(): { content: AsideContent; current: number; signup: boolean } {
  const path = usePathname() ?? "";
  if (path.startsWith("/developers/signup")) return { content: ASIDE.developer, current: 0, signup: true };
  if (path.startsWith("/developers/verify")) return { content: ASIDE.developer, current: 1, signup: true };
  return { content: ASIDE.portal, current: 0, signup: false };
}

export function PortalAuthAside() {
  const { content, current } = usePortalAside();
  return <AsidePanel content={content} current={current} />;
}

export function PortalAuthAsideSummary() {
  const { content, current, signup } = usePortalAside();
  return signup ? <AsideSummary content={content} current={current} /> : null;
}
