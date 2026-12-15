import { PortalAuthAside, PortalAuthAsideSummary } from "@/components/auth/AreaAsides";
import { SplitAuthLayout } from "@/components/auth/SplitAuthLayout";

export default function PortalAuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <SplitAuthLayout
      aside={<PortalAuthAside />}
      below={<PortalAuthAsideSummary />}
      homeHref="/developers"
      badge="Developers"
      width="md"
    >
      {children}
    </SplitAuthLayout>
  );
}
