import { memo, useState } from "react";
import {
  Bus,
  ChevronDown,
  CloudRain,
  Droplets,
  Footprints,
  Globe2,
  Recycle,
  Sun,
  Trash2,
  Trees,
  Zap,
} from "lucide-react";

const icons = {
  Sun,
  Zap,
  Bus,
  Footprints,
  Droplets,
  CloudRain,
  Recycle,
  Trash2,
  Trees,
  Globe2,
};

function SolutionCard({ solution }) {
  const [expanded, setExpanded] = useState(false);
  const Icon = icons[solution.icon] || Globe2;

  return (
    <article className="flex flex-col rounded-2xl border border-white/10 bg-[#111311] p-5 transition hover:border-[#A3FF12]/30">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="rounded-xl bg-[#A3FF12]/10 p-3 text-[#A3FF12]">
          <Icon size={23} />
        </div>

        <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-400">
          {solution.category}
        </span>
      </div>

      <h3 className="text-lg font-semibold text-white">
        {solution.title}
      </h3>

      <p className="mt-2 flex-1 text-sm leading-6 text-zinc-400">
        {solution.description}
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        <span className="rounded-md bg-white/5 px-2 py-1 text-xs text-zinc-400">
          {solution.difficulty}
        </span>

        <span className="rounded-md bg-[#A3FF12]/10 px-2 py-1 text-xs text-[#A3FF12]">
          {solution.impact} potential
        </span>
      </div>

      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
        className="mt-5 flex w-full items-center justify-between border-t border-white/10 pt-4 text-left text-sm text-zinc-300 transition hover:text-[#A3FF12]"
      >
        {expanded ? "Hide actions" : "View actions"}

        <ChevronDown
          size={18}
          className={`transition-transform ${
            expanded ? "rotate-180" : ""
          }`}
        />
      </button>

      {expanded && (
        <ul className="mt-4 space-y-3">
          {solution.actions.map((action) => (
            <li
              key={action}
              className="flex gap-2 text-sm leading-6 text-zinc-400"
            >
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#A3FF12]" />
              {action}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

export default memo(SolutionCard);