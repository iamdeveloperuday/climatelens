import { memo } from "react";

import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

const levelStyles = {
  low: {
    text: "text-emerald-400",
    background: "bg-emerald-400/10",
    border: "border-emerald-400/20",
    label: "Lower signal",
    Icon: CheckCircle2,
  },

  moderate: {
    text: "text-amber-400",
    background: "bg-amber-400/10",
    border: "border-amber-400/20",
    label: "Attention",
    Icon: Activity,
  },

  high: {
    text: "text-red-400",
    background: "bg-red-400/10",
    border: "border-red-400/20",
    label: "Elevated signal",
    Icon: AlertTriangle,
  },

  unknown: {
    text: "text-zinc-400",
    background: "bg-white/5",
    border: "border-white/10",
    label: "Unavailable",
    Icon: Activity,
  },
};

function InsightCard({ insight }) {
  const style =
    levelStyles[insight.level] || levelStyles.unknown;

  const Icon = style.Icon;

  return (
    <article className="group rounded-2xl border border-white/10 bg-zinc-900/60 p-5 transition-colors duration-200 hover:border-white/20">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`rounded-xl border p-2.5 ${style.background} ${style.border}`}
          >
            <Icon size={20} className={style.text} />
          </div>

          <div>
            <p className="text-xs text-zinc-500">
              {insight.label}
            </p>

            <p className="mt-1 text-lg font-semibold text-white">
              {insight.value}
              <span className="ml-1 text-xs font-normal text-zinc-500">
                {insight.unit}
              </span>
            </p>
          </div>
        </div>

        <ArrowUpRight
          size={17}
          className="text-zinc-600 transition-colors group-hover:text-[#A3FF12]"
        />
      </div>

      <span
        className={`mt-5 inline-block rounded-full px-2.5 py-1 text-[11px] font-medium ${style.background} ${style.text}`}
      >
        {style.label}
      </span>

      <h3 className="mt-3 font-semibold text-white">
        {insight.title}
      </h3>

      <p className="mt-2 text-sm leading-6 text-zinc-400">
        {insight.description}
      </p>

      <div className="mt-4 border-t border-white/5 pt-4">
        <p className="text-[10px] uppercase tracking-[0.16em] text-zinc-600">
          Suggested direction
        </p>

        <p className="mt-2 text-xs leading-5 text-zinc-400">
          {insight.action}
        </p>
      </div>
    </article>
  );
}

export { levelStyles };

export default memo(InsightCard);