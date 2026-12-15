import { AppAuthAside, AppAuthAsideSummary } from "@/components/auth/AreaAsides";
import { SplitAuthLayout } from "@/components/auth/SplitAuthLayout";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <SplitAuthLayout aside={<AppAuthAside />} below={<AppAuthAsideSummary />}>
      {children}
    </SplitAuthLayout>
  );
}
