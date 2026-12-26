import Link from "next/link";

const tabs = [
  { href: "/eventos", key: "descobrir", label: "Descobrir" },
  { href: "/eventos-participantes", key: "inscritos", label: "Inscritos" },
  { href: "/meus-eventos", key: "meus", label: "Meus eventos" },
];

export function EventosTabs({ active }: { active: "descobrir" | "inscritos" | "meus" }) {
  return (
    <nav aria-label="Seções de eventos" className="-mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
      <div className="flex gap-6 border-b border-line">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            aria-current={active === t.key ? "page" : undefined}
            className={`-mb-px shrink-0 border-b-2 pb-2.5 text-sm font-medium transition-colors ${
              active === t.key ? "border-fg text-fg" : "border-transparent text-muted hover:text-fg"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
