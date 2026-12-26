import {
  memo,
  useEffect,
  useState,
} from "react";

import {
  AlertCircle,
  Loader2,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
} from "lucide-react";

import {
  getClimateIntelligence,
  searchInsightCities,
} from "../../services/climateIntelligence";

const DEFAULT_CITY = {
  name: "Birgunj",
  country: "Nepal",
  latitude: 27.0104,
  longitude: 84.8775,
};

function CityRecommendations() {
  const [city, setCity] = useState(DEFAULT_CITY);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchError, setSearchError] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const text = query.trim();

    if (text.length < 2) {
      setResults([]);
      setSearchError("");
      return;
    }

    let active = true;

    const timer = setTimeout(async () => {
      try {
        const cities = await searchInsightCities(text);

        if (active) {
          setResults(cities || []);
          setSearchError("");
        }
      } catch {
        if (active) {
          setResults([]);
          setSearchError("City search is unavailable.");
        }
      }
    }, 400);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const result = await getClimateIntelligence(
          city,
          { force: refresh > 0 }
        );

        if (active) setData(result);
      } catch {
        if (active) {
          setError("Local climate information is unavailable.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [city, refresh]);

  function selectCity(item) {
    setCity(item);
    setData(null);
    setQuery("");
    setResults([]);
    setRefresh(0);
  }

  const temperature = data?.temperature;
  const aqi = data?.aqi;
  const humidity = data?.humidity;

  const recommendations = [];

  if (Number.isFinite(temperature)) {
    if (temperature >= 30) {
      recommendations.push({
        title: "Hot conditions",
        description:
          "Prefer cooler parts of the day for outdoor activities and stay hydrated.",
      });
    } else {
      recommendations.push({
        title: "Outdoor activity",
        description:
          "Consider suitable walking and green-space activities while checking local conditions.",
      });
    }
  }

  if (Number.isFinite(aqi)) {
    if (aqi > 100) {
      recommendations.push({
        title: "Air pollution awareness",
        description:
          "Check official local air-quality guidance before extended outdoor activity. Never burn household waste.",
      });
    } else {
      recommendations.push({
        title: "Cleaner transport",
        description:
          "Support shared transport and avoid unnecessary vehicle trips.",
      });
    }
  }

  if (Number.isFinite(humidity) && humidity >= 75) {
    recommendations.push({
      title: "Humid conditions",
      description:
        "Keep indoor spaces appropriately ventilated and consider local heat conditions.",
    });
  }

  if (!recommendations.length && !loading) {
    recommendations.push({
      title: "General climate action",
      description:
        "Focus on reducing waste, saving electricity and protecting local green spaces.",
    });
  }

  return (
    <section className="rounded-3xl border border-white/10 bg-[#111311] p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#A3FF12]/10 p-3 text-[#A3FF12]">
            <Navigation size={23} />
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white">
              Local Recommendations
            </h2>

            <p className="mt-1 text-xs text-zinc-500">
              Educational suggestions based on available city data.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setRefresh((value) => value + 1)}
          disabled={loading}
          aria-label="Refresh city recommendations"
          className="rounded-xl border border-white/10 p-3 text-zinc-400 transition hover:text-[#A3FF12] disabled:opacity-40"
        >
          <RefreshCw
            size={18}
            className={loading ? "animate-spin" : ""}
          />
        </button>
      </div>

      <div className="relative mt-6">
        <Search
          size={18}
          className="pointer-events-none absolute left-4 top-3.5 text-zinc-500"
        />

        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search city..."
          aria-label="Search recommendation city"
          className="w-full rounded-xl border border-white/10 bg-black/20 py-3 pl-11 pr-4 text-sm text-white outline-none focus:border-[#A3FF12]/60"
        />

        {results.length > 0 && (
          <div className="absolute z-20 mt-2 max-h-60 w-full overflow-y-auto rounded-xl border border-white/10 bg-[#181b18] p-2 shadow-xl">
            {results.map((item) => (
              <button
                key={`${item.latitude}-${item.longitude}`}
                type="button"
                onClick={() => selectCity(item)}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-left text-sm text-zinc-300 transition hover:bg-white/5 hover:text-[#A3FF12]"
              >
                <MapPin size={16} />
                {item.name}
                {item.country ? `, ${item.country}` : ""}
              </button>
            ))}
          </div>
        )}
      </div>

      {searchError && (
        <p className="mt-2 text-xs text-red-400">
          {searchError}
        </p>
      )}

      <div className="mt-5 flex items-center gap-2 text-sm text-[#A3FF12]">
        <MapPin size={17} />
        {city.name}{city.country ? `, ${city.country}` : ""}
      </div>

      {loading && (
        <div className="flex min-h-40 items-center justify-center gap-3 text-sm text-zinc-500">
          <Loader2 size={20} className="animate-spin" />
          Analyzing local conditions...
        </div>
      )}

      {!loading && error && (
        <div className="mt-5 flex gap-3 rounded-xl bg-red-500/10 p-4 text-sm text-red-400">
          <AlertCircle size={19} className="shrink-0" />
          {error}
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
            {[
              {
                label: "Temperature",
                value: Number.isFinite(temperature)
                  ? `${temperature.toFixed(1)}°C`
                  : "N/A",
              },
              {
                label: "US AQI",
                value: Number.isFinite(aqi)
                  ? Math.round(aqi)
                  : "N/A",
              },
              {
                label: "Humidity",
                value: Number.isFinite(humidity)
                  ? `${Math.round(humidity)}%`
                  : "N/A",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl bg-white/[0.03] p-3"
              >
                <p className="text-xs text-zinc-500">
                  {item.label}
                </p>

                <p className="mt-2 text-lg font-semibold text-white sm:text-2xl">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5 space-y-3">
            {recommendations.map((item) => (
              <article
                key={item.title}
                className="rounded-xl border border-white/5 p-4"
              >
                <h3 className="text-sm font-medium text-[#A3FF12]">
                  {item.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-zinc-400">
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </>
      )}

      <p className="mt-5 text-xs leading-5 text-zinc-600">
        Conditions can change. These are educational
        recommendations, not official health or weather advice.
      </p>
    </section>
  );
}

export default memo(CityRecommendations);