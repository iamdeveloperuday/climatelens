import {
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from "lucide-react";

function ChangeIndicator({ change, unit }) {
  if (change === null || change === undefined) {
    return (
      <span className="text-zinc-600">
        24h: N/A
      </span>
    );
  }

  if (change === 0) {
    return (
      <span className="flex items-center gap-1 text-zinc-400">
        <Minus size={13} />
        No change
      </span>
    );
  }

  const increased = change > 0;
  const Icon = increased ? ArrowUpRight : ArrowDownRight;

  return (
    <span
      className={`flex items-center gap-1 font-medium ${
        increased ? "text-emerald-400" : "text-red-400"
      }`}
    >
      <Icon size={14} strokeWidth={2.2} />
      {increased ? "+" : "-"}
      {Math.abs(change)}
      {unit}
    </span>
  );
}

export default function StatCard({
  title,
  value,
  unit,
  description,
  icon: Icon,
  color = "#A3FF12",
  change,
  changeUnit,
  loading = false,
}) {
  return (
    <article className="group rounded-2xl border border-white/[0.08] bg-[#101714] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-white/20 hover:bg-[#141D19]">
      <div className="flex items-center justify-between">
        <p className="text-sm text-zinc-400 transition-colors group-hover:text-zinc-300">
          {title}
        </p>

        <div
          className="rounded-xl p-2.5 transition-transform duration-300 group-hover:scale-110"
          style={{
            backgroundColor: `${color}15`,
            color,
          }}
        >
          <Icon size={21} strokeWidth={1.8} />
        </div>
      </div>

      <div className="mt-5 flex min-h-10 items-baseline gap-1.5">
        {loading ? (
          <div className="h-9 w-24 animate-pulse rounded-lg bg-white/10" />
        ) : (
          <>
            <h2 className="text-3xl font-semibold tracking-tight text-white">
              {value ?? "--"}
            </h2>

            <span className="text-sm text-zinc-400">
              {unit}
            </span>
          </>
        )}
      </div>

      <div className="mt-4 flex min-h-5 flex-wrap items-center justify-between gap-2 text-xs">
        {loading ? (
          <div className="h-3 w-28 animate-pulse rounded bg-white/10" />
        ) : (
          <>
            <span className="text-zinc-500">
              {description}
            </span>

            <ChangeIndicator
              change={change}
              unit={changeUnit}
            />
          </>
        )}
      </div>
    </article>
  );
}