export function ColorBlock({ id, className = "" }: { id: number; className?: string }) {
  const h = (id * 137) % 360;
  return (
    <div
      aria-hidden="true"
      className={`rounded-xl ${className}`}
      style={{
        background: `linear-gradient(135deg, hsl(${h},55%,68%), hsl(${(h + 45) % 360},45%,62%))`,
      }}
    />
  );
}
