/* Capa decorativa (aria-hidden): quatro tons escuros da propria paleta, escolhidos pelo id.
   Sem gradiente e sem cor sorteada — a capa identifica, nao decora. */
const COVER_COLORS = ["#1b2440", "#1d2b3a", "#241f3d", "#202a33"];

export function ColorBlock({ id, className = "", label }: { id: number; className?: string; label?: string }) {
  const color = COVER_COLORS[Math.abs(Number(id) || 0) % COVER_COLORS.length];
  const initials = label?.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]).join("").toUpperCase();
  return <div aria-hidden="true" className={`relative flex items-center justify-center overflow-hidden rounded-2xl border border-line ${className}`} style={{ background: color }}>
    {initials && <span className="relative text-2xl font-semibold tracking-tight text-muted sm:text-3xl">{initials}</span>}
  </div>;
}
