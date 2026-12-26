"use client";

import { useCallback, useRef, type ReactNode } from "react";
import { Card } from "@/components/ui";

/** Card com brilho radial que segue o cursor (so com mouse — touch ignora). */
export function GlowCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = useCallback((e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--gx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--gy", `${e.clientY - rect.top}px`);
  }, []);

  return (
    <div ref={ref} onMouseMove={onMove} className="ponte-glow relative">
      <Card className={className}>{children}</Card>
    </div>
  );
}
