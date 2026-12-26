import { memo } from "react";
import {
  Users,
  Building2,
  Globe2,
  TrendingUp,
} from "lucide-react";

import {
  formatPopulation,
} from "../../services/populationApi";

const card =
  "rounded-2xl border border-white/10 bg-zinc-900/60 p-5";

function PopulationStats({ data }) {
  const stats = [
    {
      title: "Total population",
      value: formatPopulation(data?.population),
      icon: Users,
    },
    {
      title: "Population density",
      value:
        data?.density != null
          ? `${data.density.toFixed(1)} / km²`
          : "N/A",
      icon: Globe2,
    },
    {
      title: "Urban population",
      value:
        data?.urban != null
          ? `${data.urban.toFixed(1)}%`
          : "N/A",
      icon: Building2,
    },
    {
      title: "Annual growth",
      value:
        data?.growth != null
          ? `${data.growth.toFixed(2)}%`
          : "N/A",
      icon: TrendingUp,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map(({ title, value, icon: Icon }) => (
        <article key={title} className={card}>
          <div className="flex items-center justify-between">
            <p className="text-sm text-zinc-400">
              {title}
            </p>

            <Icon size={19} className="text-[#A3FF12]" />
          </div>

          <h3 className="mt-4 text-3xl font-semibold tracking-tight">
            {value}
          </h3>

          <p className="mt-2 text-xs text-zinc-500">
            Latest available indicator
          </p>
        </article>
      ))}
    </div>
  );
}

export default memo(PopulationStats);