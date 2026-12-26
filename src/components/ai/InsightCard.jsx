import {
  Activity,
  AlertTriangle,
} from "lucide-react";

export default function InsightCard({ insight }) {
  const warning = insight.level === "warning";

  const Icon = warning
    ? AlertTriangle
    : Activity;

  return (
    <article className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs uppercase tracking-widest text-zinc-500">
          {insight.category}
        </span>

        <Icon
          size={20}
          className={
            warning
              ? "text-amber-400"
              : "text-[#A3FF12]"
          }
        />
      </div>

      <h3 className="mt-4 font-semibold">
        {insight.title}
      </h3>

      <p className="mt-2 text-xl font-medium">
        {insight.value}
      </p>

      <p className="mt-3 text-sm leading-6 text-zinc-400">
        {insight.description}
      </p>
    </article>
  );
}