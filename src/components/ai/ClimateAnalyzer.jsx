import {
  MapPin,
  RefreshCw,
  Search,
} from "lucide-react";

import {
  useEffect,
  useState,
} from "react";

import {
  searchInsightCities,
} from "../../services/climateIntelligence";

export default function ClimateAnalyzer({
  city,
  onSelect,
  onRefresh,
  refreshing,
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searchError, setSearchError] = useState("");

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      setSearchError("");
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        const cities = await searchInsightCities(
          query,
          controller.signal
        );

        setResults(cities);
        setSearchError("");
      } catch (error) {
        if (error.name !== "AbortError") {
          setSearchError("City search unavailable.");
        }
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function chooseCity(item) {
    onSelect({
      name: item.name,
      country: item.country,
      latitude: item.latitude,
      longitude: item.longitude,
    });

    setQuery("");
    setResults([]);
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <MapPin size={19} className="text-[#A3FF12]" />
            Analyze a location
          </h2>

          <p className="mt-1 text-sm text-zinc-400">
            Currently exploring {city.name}, {city.country}
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm hover:bg-white/10 disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={refreshing ? "animate-spin" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <div className="relative mt-5 max-w-lg">
        <Search
          size={18}
          className="absolute left-3 top-3.5 text-zinc-500"
        />

        <input
          value={query}
          onChange={(event) =>
            setQuery(event.target.value)
          }
          placeholder="Search city..."
          className="w-full rounded-xl border border-white/10 bg-black/20 py-3 pl-10 pr-4 text-sm outline-none focus:border-[#A3FF12]"
        />

        {results.length > 0 && (
          <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-white/10 bg-[#151A17] shadow-xl">
            {results.map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => chooseCity(item)}
                className="block w-full px-4 py-3 text-left text-sm hover:bg-white/10"
              >
                {item.name}, {item.country}
              </button>
            ))}
          </div>
        )}

        {searchError && (
          <p className="mt-2 text-xs text-red-400">
            {searchError}
          </p>
        )}
      </div>
    </section>
  );
}