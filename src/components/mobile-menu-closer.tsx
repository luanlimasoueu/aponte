"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

/** Closes the mobile <details> menu after each navigation, on Escape and on a tap outside it. */
export function MobileMenuCloser({ targetId }: { targetId: string }) {
  const pathname = usePathname();
  const search = useSearchParams();
  useEffect(() => {
    document.getElementById(targetId)?.removeAttribute("open");
  }, [pathname, search, targetId]);
  useEffect(() => {
    const close = (e: Event) => {
      const menu = document.getElementById(targetId);
      if (!menu?.hasAttribute("open")) return;
      if (e instanceof KeyboardEvent) {
        if (e.key !== "Escape") return;
        menu.querySelector("summary")?.focus();
      } else if (menu.contains(e.target as Node)) return;
      menu.removeAttribute("open");
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, [targetId]);
  return null;
}
