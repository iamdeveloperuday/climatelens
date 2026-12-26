import { memo, useMemo, useState } from "react";
import { Search } from "lucide-react";

function CountrySearch({
  countries = [],
  value,
  onChange,
}) {
  const [query, setQuery] = useState("");

  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();

    if (!term) return [];

    return countries
      .filter((country) =>
        country.name.toLowerCase().includes(term)
      )
      .slice(0, 8);
  }, [countries, query]);

  return (
    <div className="relative w-full sm:max-w-xs">
      <label className="text-xs text-zinc-400">
        Selected country
      </label>

      <div className="mt-2 flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-900 px-3">
        <Search size={17} className="text-[#A3FF12]" />

        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={value?.name || "Search country"}
          className="w-full bg-transparent py-3 text-sm outline-none"
        />
      </div>

      {matches.length > 0 && (
        <div className="absolute z-30 mt-2 max-h-64 w-full overflow-auto rounded-xl border border-white/10 bg-zinc-900 shadow-xl">
          {matches.map((country) => (
            <button
              key={country.code}
              type="button"
              onClick={() => {
                onChange(country);
                setQuery("");
              }}
              className="block w-full px-4 py-3 text-left text-sm hover:bg-white/10"
            >
              {country.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default memo(CountrySearch);