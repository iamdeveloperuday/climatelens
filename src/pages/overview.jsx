import TemperatureChart from "../components/TemperatureChart";

import ClimateMap from "../components/ClimateMap";
import AirQualityCard from "../components/AirQualityCard";
import ClimateInsights from "../components/ClimateInsights";

import { useEffect, useRef, useState } from "react";

import { getClimateData, searchCities } from "../services/climateApi";

import {
  Thermometer,
  Wind,
  Droplets,
  Navigation,
  ArrowUpRight,
  Sparkles,
  Globe2,
  Search,
  MapPin,
  X,
  Loader2,
  ChevronRight,
} from "lucide-react";

import StatCard from "../components/statcard";

export default function Overview({ setActivePage }) {
  const [city, setCity] = useState("Birgunj");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searching, setSearching] = useState(false);

  const searchRef = useRef(null);
  const suggestionController = useRef(null);
  const climateController = useRef(null);

  // Load climate data
  async function loadClimate(cityOrLocation) {
    climateController.current?.abort();

    const controller = new AbortController();
    climateController.current = controller;

    setLoading(true);
    setError("");
    setShowSuggestions(false);
    setSuggestions([]);

    try {
      const result = await getClimateData(
        cityOrLocation,
        controller.signal
      );

      if (controller.signal.aborted) return;

      setData(result);
      setCity(result.city);
    } catch (err) {
      if (err.name !== "AbortError") {
        setError(err.message);
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }

  // Default city
  useEffect(() => {
    loadClimate("Birgunj");

    return () => {
      climateController.current?.abort();
    };
  }, []);

  // Debounced city suggestions
  useEffect(() => {
    suggestionController.current?.abort();

    const query = city.trim();

    if (query.length < 2 || !showSuggestions) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    suggestionController.current = controller;

    const timer = setTimeout(async () => {
      setSearching(true);

      try {
        const results = await searchCities(
          query,
          controller.signal
        );

        if (!controller.signal.aborted) {
          setSuggestions(results);
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          setSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearching(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [city, showSuggestions]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target)
      ) {
        setShowSuggestions(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setShowSuggestions(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );

      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  function selectCity(location) {
    suggestionController.current?.abort();
    setSearching(false);
    setCity(location.name);
    setShowSuggestions(false);
    loadClimate(location);
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (city.trim()) {
      suggestionController.current?.abort();
      setSearching(false);
      loadClimate(city.trim());
    }
  }

  function clearSearch() {
    suggestionController.current?.abort();
    setCity("");
    setSuggestions([]);
    setSearching(false);
    setShowSuggestions(false);

    searchRef.current
      ?.querySelector("input")
      ?.focus();
  }

  const statistics = [
    {
      title: "Current Temperature",
      value: data?.temperature,
      unit: "°C",
      description: "Model estimate",
      icon: Thermometer,
      color: "#FB923C",
      change: data?.changes?.temperature,
      changeUnit: "°",
    },
    {
      title: "Air Quality Index",
      value: data?.aqi,
      unit: "US AQI",
      description: "Model estimate",
      icon: Wind,
      color: "#A3FF12",
      change: data?.changes?.aqi,
      changeUnit: "",
    },
    {
      title: "Humidity",
      value: data?.humidity,
      unit: "%",
      description: "Relative humidity",
      icon: Droplets,
      color: "#60A5FA",
      change: data?.changes?.humidity,
      changeUnit: "%",
    },
    {
      title: "Wind Speed",
      value: data?.wind,
      unit: "km/h",
      description: "Current wind",
      icon: Navigation,
      color: "#C084FC",
      change: data?.changes?.wind,
      changeUnit: " km/h",
    },
  ];

  return (
    <div className="mx-auto max-w-[1600px] space-y-8">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-medium tracking-[0.2em] text-[#A3FF12]">
            CLIMATE INTELLIGENCE
          </p>

          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
            The Earth is changing.
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-400">
            Explore climate patterns, understand environmental
            changes, and discover how our planet is evolving.
          </p>
        </div>

      </header>

      {/* City search */}
      <form
        onSubmit={handleSubmit}
        className="flex flex-wrap items-start gap-3"
      >
        <div
          ref={searchRef}
          className="relative w-full sm:w-[320px]"
        >
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#101714] px-4 transition-all focus-within:border-[#A3FF12]/60 focus-within:ring-2 focus-within:ring-[#A3FF12]/10">
            <Search
              size={19}
              className="shrink-0 text-zinc-500"
            />

            <input
              type="text"
              value={city}
              autoComplete="off"
              aria-label="Search city"
              aria-expanded={showSuggestions}
              onChange={(event) => {
                setCity(event.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => {
                if (city.trim().length >= 2) {
                  setShowSuggestions(true);
                }
              }}
              placeholder="Search any city..."
              className="w-full bg-transparent py-3 text-sm text-white outline-none placeholder:text-zinc-600"
            />

            {searching && (
              <Loader2
                size={18}
                className="shrink-0 animate-spin text-[#A3FF12]"
              />
            )}

            {city && !searching && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="rounded-md p-1 text-zinc-500 transition hover:bg-white/10 hover:text-white"
              >
                <X size={17} />
              </button>
            )}
          </div>

          {/* Suggestions dropdown */}
          {showSuggestions && city.trim().length >= 2 && (
            <div className="absolute top-full left-0 z-20 mt-2 w-full overflow-hidden rounded-xl border border-white/10 bg-[#151E1A] p-1.5 shadow-2xl">
              {searching && (
                <div className="flex items-center gap-2 px-3 py-3 text-xs text-zinc-400">
                  <Loader2
                    size={15}
                    className="animate-spin text-[#A3FF12]"
                  />
                  Finding locations...
                </div>
              )}

              {!searching && suggestions.length > 0 && (
                <p className="px-3 py-2 text-[10px] font-medium tracking-wider text-zinc-500">
                  MATCHING LOCATIONS
                </p>
              )}

              {!searching &&
                suggestions.map((location) => (
                  <button
                    type="button"
                    key={location.id}
                    onClick={() => selectCity(location)}
                    className="group flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-[#A3FF12]/10"
                  >
                    <div className="rounded-lg bg-white/5 p-2 text-zinc-400 transition-colors group-hover:bg-[#A3FF12]/15 group-hover:text-[#A3FF12]">
                      <MapPin size={17} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-zinc-200 group-hover:text-white">
                        {location.name}
                      </p>

                      <p className="mt-1 truncate text-xs text-zinc-500">
                        {[location.admin1, location.country]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                    </div>

                    <ChevronRight
                      size={16}
                      className="text-zinc-600 transition-colors group-hover:text-[#A3FF12]"
                    />
                  </button>
                ))}

              {!searching &&
                suggestions.length === 0 && (
                  <p className="px-3 py-3 text-xs text-zinc-500">
                    No matching suggestions. Press Enter to search.
                  </p>
                )}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={loading || !city.trim()}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#A3FF12] px-6 py-3 text-sm font-semibold text-black transition-all hover:bg-[#B6FF48] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2
                size={17}
                className="animate-spin"
              />
              Loading...
            </>
          ) : (
            <>
              Check climate
              <ArrowUpRight size={16} />
            </>
          )}
        </button>
      </form>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-400/20 bg-red-400/5 px-4 py-3 text-sm text-red-400"
        >
          {error}
        </div>
      )}

      {/* Current location */}
      {data && !error && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-zinc-400">
          <span className="flex items-center gap-2 text-[#A3FF12]">
            <span className="h-2 w-2 rounded-full bg-[#A3FF12]" />
            Current model data
          </span>

          <span className="flex items-center gap-1.5">
            <MapPin size={15} />
            {data.city}, {data.country}
          </span>

          <span className="text-xs text-zinc-500">
            Updated:{" "}
            {data.updatedAt?.replace("T", " ")}
          </span>

          <span className="text-xs text-zinc-500">
            PM2.5: {data.pm25 ?? "--"} µg/m³
          </span>
        </div>
      )}

      {/* Planetary overview */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="mb-2 flex items-center gap-2 text-[10px] font-medium tracking-[0.2em] text-[#A3FF12]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#A3FF12] shadow-[0_0_8px_#A3FF12]" />
            CLIMATE DATA OVERVIEW
          </p>

          <h2 className="text-lg font-medium">
            Planetary overview
          </h2>
        </div>

        <div className="flex items-center gap-3 text-xs text-zinc-500">
          <span>Change vs 24h ago</span>
          <span className="h-1 w-1 rounded-full bg-zinc-600" />
          <span>Source: Open-Meteo</span>
        </div>
      </div>

      {/* Statistics */}
      <section
        aria-busy={loading}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {statistics.map((stat) => (
          <StatCard
            key={stat.title}
            {...stat}
            loading={loading}
          />
        ))}
      </section>

      {/* Chart and map */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        {/* Temperature chart */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#101714] p-6 transition-colors hover:border-white/15 xl:col-span-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-medium">
                Temperature trends
              </h2>

              <p className="mt-1 text-sm text-zinc-500">
                Last 24 hours
              </p>
            </div>

            <Thermometer
              size={22}
              className="text-orange-400"
            />
          </div>

          <div className="mt-6">
            {loading ? (
              <div className="h-64 w-full animate-pulse rounded-xl bg-zinc-800/40" />
            ) : (
              <TemperatureChart
                history={data?.temperatureHistory}
              />
            )}
          </div>
        </div>

        {/* Global map */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#101714] p-6 transition-colors hover:border-white/15 xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-medium">
                Global climate map
              </h2>

              <p className="mt-1 text-sm text-zinc-500">
                Discover climate patterns
              </p>
            </div>

            <Globe2
              size={22}
              className="text-[#A3FF12]"
            />
          </div>

          <div className="mt-6">
            {loading ? (
              <div className="h-64 w-full animate-pulse rounded-xl bg-zinc-800/40" />
            ) : (
              <ClimateMap data={data} />
            )}
          </div>

          <button
            type="button"
            onClick={() => setActivePage("map")}
            className="mt-5 flex items-center gap-2 text-sm text-[#A3FF12] transition-all hover:gap-3"
          >
            Explore map
            <ArrowUpRight size={16} />
          </button>
        </div>
      </section>

      {/* Historical Temperature — NEW */}
      

      {/* Air Quality Intelligence */}
      <AirQualityCard
        aqi={data?.aqi}
        pm25={data?.pm25}
        city={data?.city}
        loading={loading}
      />

      {/* Climate Intelligence */}
      <ClimateInsights
        data={data}
        loading={loading}
      />
    </div>
  );
}