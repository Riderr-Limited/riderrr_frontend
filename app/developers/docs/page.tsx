import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import React from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

export const metadata: Metadata = {
  title: "Merchant API docs",
  description: "Quote delivery fees at checkout, send paid orders to Riderr, and follow each delivery with webhooks.",
  // The rest of /developers is a signed-in portal and stays out of search; the docs are public.
  robots: { index: true, follow: true },
  alternates: { canonical: "/developers/docs" },
};

// Built once at build time from content/developers/merchant-api.md.
export const dynamic = "force-static";

/** GitHub-style heading anchors, so links like #6-step-3-follow-the-delivery keep working. */
function textOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

function slug(children: React.ReactNode): string {
  return textOf(children)
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s/g, "-");
}

function heading(Tag: "h1" | "h2" | "h3" | "h4", className: string) {
  const H = ({ children }: { children?: React.ReactNode }) => {
    const id = slug(children);
    return (
      <Tag id={id} className={`group scroll-mt-20 ${className}`}>
        {children}
        {Tag !== "h1" && (
          <a href={`#${id}`} className="ml-2 text-brand-ink-faint no-underline opacity-0 group-hover:opacity-100" aria-label="Link to this section">
            #
          </a>
        )}
      </Tag>
    );
  };
  H.displayName = Tag;
  return H;
}

const components: Components = {
  h1: heading("h1", "mb-4 text-3xl font-semibold tracking-tight text-brand-ink"),
  h2: heading("h2", "mt-14 mb-4 border-t border-brand-hairline pt-8 text-2xl font-semibold tracking-tight text-brand-ink"),
  h3: heading("h3", "mt-8 mb-3 text-lg font-semibold text-brand-ink"),
  h4: heading("h4", "mt-6 mb-2 font-semibold text-brand-ink"),
  p: ({ children }) => <p className="my-3 leading-7 text-brand-ink-secondary">{children}</p>,
  a: ({ href, children }) => {
    const external = !!href && /^https?:\/\//.test(href);
    return (
      <a
        href={href}
        className="font-medium text-brand-primary underline-offset-4 hover:underline"
        {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      >
        {children}
      </a>
    );
  },
  ul: ({ children }) => <ul className="my-3 list-disc space-y-1.5 pl-6 text-brand-ink-secondary">{children}</ul>,
  ol: ({ children }) => <ol className="my-3 list-decimal space-y-1.5 pl-6 text-brand-ink-secondary">{children}</ol>,
  li: ({ children }) => <li className="leading-7 [&>ul]:my-1">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="my-4 rounded-md border-l-4 border-brand-primary/40 bg-brand-canvas-soft px-4 py-1">{children}</blockquote>
  ),
  hr: () => <hr className="my-8 border-brand-hairline" />,
  table: ({ children }) => (
    <div className="my-4 overflow-x-auto rounded-lg border border-brand-hairline">
      <table className="w-full border-collapse text-sm">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-brand-canvas-soft">{children}</thead>,
  th: ({ children }) => <th className="border-b border-brand-hairline px-3 py-2 text-left font-medium text-brand-ink">{children}</th>,
  td: ({ children }) => <td className="border-t border-brand-hairline px-3 py-2 align-top text-brand-ink-secondary">{children}</td>,
  pre: ({ children }) => (
    <pre className="my-4 overflow-x-auto rounded-lg bg-[#0f172a] p-4 text-[13px] leading-6 text-slate-100 [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-inherit">
      {children}
    </pre>
  ),
  code: ({ children, className }) => (
    <code className={`rounded bg-brand-canvas-soft px-1 py-0.5 font-mono text-[0.875em] text-brand-ink ${className ?? ""}`}>{children}</code>
  ),
};

export default async function MerchantApiDocsPage() {
  const markdown = await readFile(path.join(process.cwd(), "content", "developers", "merchant-api.md"), "utf8");

  return (
    <div className="min-h-dvh bg-white text-brand-ink">
      <header className="sticky top-0 z-20 border-b border-brand-hairline bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-5">
          <Link href="/developers" className="flex items-center gap-2.5">
            <Image src="/icons/icon-96.png" alt="" width={26} height={26} className="rounded-md" />
            <span className="text-[15px] font-semibold tracking-tight">Riderr</span>
            <span className="rounded bg-brand-canvas-soft px-1.5 py-0.5 text-[11px] font-medium text-brand-ink-muted">Developers</span>
          </Link>
          <Link href="/developers" className="dash-btn dash-btn-primary dash-btn-sm">
            Open the portal
          </Link>
        </div>
      </header>
      <article className="mx-auto max-w-4xl px-5 py-10 text-[15px]">
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
          {markdown}
        </ReactMarkdown>
      </article>
    </div>
  );
}
