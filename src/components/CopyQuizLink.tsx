"use client";

import { useEffect, useState } from "react";

interface CopyQuizLinkProps {
  slug: string;
}

export function CopyQuizLink({ slug }: CopyQuizLinkProps) {
  const relativePath = `/quiz/${slug}?mode=guest`;
  const [fullUrl, setFullUrl] = useState(relativePath);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;

    Promise.resolve().then(() => {
      if (!active || typeof window === "undefined") return;
      setFullUrl(`${window.location.origin}${relativePath}`);
    });

    return () => {
      active = false;
    };
  }, [relativePath]);

  async function handleCopy() {
    const targetUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${relativePath}`
        : fullUrl;

    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback jika clipboard API diblokir
      const input = document.createElement("input");
      input.value = targetUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
      <span className="min-w-0 flex-1 truncate font-mono text-slate-600">
        {fullUrl}
      </span>
      <button
        type="button"
        onClick={handleCopy}
        className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1 font-semibold text-white transition-colors hover:bg-indigo-700"
      >
        {copied ? "Tersalin!" : "Salin Link"}
      </button>
    </div>
  );
}