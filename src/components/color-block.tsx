const COVER_COLORS = [
  ["#f5c46d", "#ee987e"], ["#a6b6ff", "#c0a4f5"],
  ["#93ddbd", "#8ec9e9"], ["#e8b8d3", "#b2b5f7"],
  ["#b9d996", "#9bd5dc"], ["#f0cdac", "#c3b4f2"],
];

export function ColorBlock({ id, className = "", label }: { id: number; className?: string; label?: string }) {
  const [a, b] = COVER_COLORS[Math.abs(Number(id) || 0) % COVER_COLORS.length];
  const initials = label?.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]).join("").toUpperCase();
  return <div aria-hidden="true" className={`relative flex items-center justify-center overflow-hidden rounded-2xl ${className}`} style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}>
    {initials && <span className="relative text-2xl font-black tracking-tighter text-ink sm:text-3xl">{initials}</span>}
  </div>;
}
