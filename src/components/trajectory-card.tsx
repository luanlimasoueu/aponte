import Link from "next/link";
import { ColorBlock } from "@/components/color-block";

type Milestone = {
  label: string;
  detail: string;
  done: boolean;
};

export function TrajectoryCard({
  milestones,
  nextStep,
  nextAction,
  nextHref,
}: {
  milestones: Milestone[];
  nextStep?: string;
  nextAction?: string;
  nextHref?: string;
}) {
  const done = milestones.filter((m) => m.done);
  return (
    <div className="rounded-xl border border-line bg-surface p-5">
      <h2 className="font-semibold">Sua trajetória</h2>
      {nextStep && nextAction && nextHref && (
        <div className="mt-4 rounded-xl border border-accent/30 bg-accent/5 p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-muted">Próximo passo</p>
          <p className="mt-1 font-medium">{nextStep}</p>
          <Link href={nextHref} className="btn-primary mt-3 w-full">
            {nextAction}
          </Link>
        </div>
      )}
      {done.length > 0 && (
        <ul className="mt-4 space-y-3">
          {done.map((m, i) => (
            <li key={i} className="flex items-center gap-3">
              <ColorBlock id={i + 1} className="h-8 w-8 shrink-0" />
              <div>
                <p className="text-sm font-medium">{m.label}</p>
                <p className="text-xs text-muted">{m.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
