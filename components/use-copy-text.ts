"use client";

import { useEffect, useRef, useState } from "react";

export type CopyStatus = "idle" | "copied" | "error";

/**
 * Clipboard copy with a textarea fallback, shared by the plain-text summary panels.
 * Returns the ref to attach to the textarea that displays the text.
 */
export function useCopyText() {
  const [status, setStatus] = useState<CopyStatus>("idle");
  const ref = useRef<HTMLTextAreaElement>(null);

  // Clears the confirmation on its own; the cleanup also covers unmount and a rapid second click.
  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  const copy = async (text: string) => {
    try {
      // Called straight from the click handler with nothing awaited first, so the transient
      // user activation clipboard writes require is still intact.
      if (!navigator.clipboard) throw new Error("clipboard api unavailable");
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      // No clipboard API means a non-secure context — dev served over a LAN IP, typically.
      // The textarea is already on the page for reading, so the legacy path is nearly free.
      const el = ref.current;
      if (el) {
        el.focus();
        el.select();
        setStatus(document.execCommand("copy") ? "copied" : "error");
        return;
      }
      setStatus("error");
    }
  };

  return { ref, status, copy, reset: () => setStatus("idle") };
}
