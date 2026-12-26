"use client";

import { useEffect, useRef, useState } from "react";

/** Numero que anima de 0 ate `value` na primeira renderizacao. */
export function AnimatedNumber({ value, className = "" }: { value: number; className?: string }) {
  const [display, setDisplay] = useState(0);
  const ref = useRef<number>(0);

  useEffect(() => {
    const from = ref.current;
    const start = performance.now();
    const duration = 600;
    let raf = 0;
    const decimals = value % 1 !== 0 ? 1 : 0;
    const factor = Math.pow(10, decimals);
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 4);
      const current = Math.round((from + (value - from) * eased) * factor) / factor;
      setDisplay(current);
      if (t < 1) raf = requestAnimationFrame(tick);
      else ref.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <span className={className}>{display.toLocaleString("pt-BR")}</span>;
}
