import { memo, useMemo } from "react";
import {
  Layers3,
  Leaf,
  ListChecks,
  Target,
} from "lucide-react";

function SolutionsStats({ solutions, categories, completed, total }) {
  const stats = useMemo(() => [
    {
      label: "Climate solutions",
      value: solutions.length,
      icon: Leaf,
    },
    {
      label: "Action categories",
      value: categories.length - 1,
      icon: Layers3,
    },
    {
      label: "Available actions",
      value: total,
      icon: ListChecks,
    },
    {
      label: "Actions completed",
      value: completed,
      icon: Target,
    },
  ], [solutions, categories, completed, total]);

  return (
    <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {stats.map(({ label, value, icon: Icon }) => (
        <article
          key={label}
          className="rounded-2xl border border-white/10 bg-[#111311] p-4 sm:p-5"
        >
          <Icon size={21} className="mb-4 text-[#A3FF12]" />

          <p className="text-3xl font-semibold tabular-nums text-white">
            {value}
          </p>

          <p className="mt-2 text-xs text-zinc-500 sm:text-sm">
            {label}
          </p>
        </article>
      ))}
    </section>
  );
}

export default memo(SolutionsStats);