import { memo } from "react";
import {
  Droplets,
  LayoutGrid,
  Leaf,
  Recycle,
  Search,
  Trees,
  Zap,
} from "lucide-react";

const icons = {
  All: LayoutGrid,
  Energy: Zap,
  Transport: Leaf,
  Water: Droplets,
  Waste: Recycle,
  Nature: Trees,
};

function CategoryFilter({
  categories,
  active,
  onChange,
  search,
  onSearch,
}) {
  return (
    <div className="space-y-4">
      <div className="relative">
        <Search
          size={18}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
        />

        <input
          type="search"
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Search climate solutions..."
          aria-label="Search climate solutions"
          className="w-full rounded-xl border border-white/10 bg-[#111311] py-3 pl-11 pr-4 text-sm text-white outline-none transition focus:border-[#A3FF12]/60"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {categories.map((category) => {
          const Icon = icons[category] || LayoutGrid;
          const selected = active === category;

          return (
            <button
              key={category}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(category)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm transition ${
                selected
                  ? "border-[#A3FF12] bg-[#A3FF12] text-black"
                  : "border-white/10 bg-[#111311] text-zinc-400 hover:border-white/25 hover:text-white"
              }`}
            >
              <Icon size={16} />
              {category}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default memo(CategoryFilter);