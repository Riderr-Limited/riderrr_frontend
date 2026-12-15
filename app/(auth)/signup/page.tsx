import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Clock, ListChecks } from "lucide-react";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { ACCOUNT_TYPES, accountType } from "@/components/auth/account-types";

export const metadata: Metadata = {
  title: "Create your account · Riderr",
  description: "Sign up to send packages, deliver as a rider, run a logistics company or integrate the Riderr API.",
  alternates: { canonical: "/signup" },
};

export default async function SignupChooserPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string | string[] }>;
}) {
  // /signup?type=rider (and the like) skips the chooser, for links from emails, ads and the homepage.
  const { type } = await searchParams;
  const direct = accountType(Array.isArray(type) ? type[0] : type);
  if (direct) redirect(direct.href);

  return (
    <AuthFrame
      width="lg"
      headerAction={
        <>
          <span className="hidden sm:inline">Already have an account? </span>
          <Link href="/login" className="font-medium text-brand-primary hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <div className="mx-auto mb-8 max-w-xl text-center sm:mb-10">
        <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em] sm:text-4xl">How will you use Riderr?</h1>
        <p className="mt-3 text-[15px] text-brand-ink-muted sm:text-base">
          Choose the account that fits you. Each one is free to create, and we&apos;ll only ask for what that account needs.
        </p>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2">
        {ACCOUNT_TYPES.map((t) => {
          const Icon = t.icon;
          return (
            <li key={t.id}>
              <Link
                href={t.href}
                className="group flex h-full flex-col rounded-xl border border-brand-hairline bg-white p-5 shadow-soft transition-[border-color,box-shadow] hover:border-brand-primary/50 hover:shadow-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary sm:p-6"
              >
                <div className="flex items-start gap-4">
                  <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-brand-primary/10 text-brand-primary">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium tracking-wide text-brand-ink-muted uppercase">{t.label}</p>
                    <h2 className="mt-0.5 text-lg font-semibold tracking-tight text-brand-ink">{t.title}</h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-brand-ink-muted">{t.description}</p>
                  </div>
                </div>

                <dl className="mt-4 space-y-1.5 border-t border-brand-hairline pt-4 text-[13px] text-brand-ink-muted">
                  <div className="flex items-start gap-2">
                    <dt>
                      <ListChecks aria-hidden className="mt-0.5 size-3.5 text-brand-ink-faint" />
                      <span className="sr-only">You&apos;ll need</span>
                    </dt>
                    <dd>{t.needs}</dd>
                  </div>
                  <div className="flex items-start gap-2">
                    <dt>
                      <Clock aria-hidden className="mt-0.5 size-3.5 text-brand-ink-faint" />
                      <span className="sr-only">Time</span>
                    </dt>
                    <dd>{t.time}</dd>
                  </div>
                </dl>

                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-primary">
                  {t.cta}
                  <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mx-auto mt-8 max-w-xl space-y-2 text-center text-sm text-brand-ink-muted">
        <p>
          <span className="font-medium text-brand-ink-secondary">Not sure?</span> If you just want something delivered, choose{" "}
          <Link href="/app/signup" className="font-medium text-brand-primary hover:underline">
            Send packages
          </Link>
          .
        </p>
        <p className="text-[13px] text-brand-ink-faint">
          Riding for a logistics company? You don&apos;t need to sign up: your company adds you and gives you your login.
        </p>
      </div>
    </AuthFrame>
  );
}
