import {
  memo,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Activity,
  AlertCircle,
  ArrowLeftRight,
  BarChart3,
  CheckCircle2,
  Download,
  Globe2,
  Info,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Sparkles,
  Wind,
  X,
} from "lucide-react";

import AirQualityCard from "./AirQualityCard";
import { searchCities } from "../services/climateApi";

/* =========================
   CONSTANTS
========================= */

const GREEN = "#A3FF12";

const CARD =
  "rounded-2xl border border-white/[0.08] bg-[#101714] p-5 md:p-6";

const EMPTY_HISTORY = [];

const POLLUTANTS = [
  {
    key: "pm2_5",
    name: "PM2.5",
    title: "Fine particles",
    unit: "µg/m³",
    color: "#A3FF12",
    description: "Fine airborne particles",
  },
  {
    key: "pm10",
    name: "PM10",
    title: "Coarse particles",
    unit: "µg/m³",
    color: "#60A5FA",
    description: "Larger airborne particles",
  },
  {
    key: "ozone",
    name: "O₃",
    title: "Ozone",
    unit: "µg/m³",
    color: "#C084FC",
    description: "Ground-level ozone",
  },
  {
    key: "nitrogen_dioxide",
    name: "NO₂",
    title: "Nitrogen dioxide",
    unit: "µg/m³",
    color: "#FB923C",
    description: "A gaseous air pollutant",
  },
  {
    key: "sulphur_dioxide",
    name: "SO₂",
    title: "Sulphur dioxide",
    unit: "µg/m³",
    color: "#FACC15",
    description: "A gaseous air pollutant",
  },
  {
    key: "carbon_monoxide",
    name: "CO",
    title: "Carbon monoxide",
    unit: "µg/m³",
    color: "#F87171",
    description: "A gaseous air pollutant",
  },
];

const LEVELS = [
  { label: "Good", min: 0, max: 50, color: "#A3FF12" },
  { label: "Moderate", min: 51, max: 100, color: "#FACC15" },
  {
    label: "Sensitive groups",
    min: 101,
    max: 150,
    color: "#FB923C",
  },
  {
    label: "Unhealthy",
    min: 151,
    max: 200,
    color: "#F87171",
  },
  {
    label: "Very unhealthy",
    min: 201,
    max: 300,
    color: "#C084FC",
  },
  {
    label: "Hazardous",
    min: 301,
    max: Infinity,
    color: "#FB7185",
  },
];

const QUICK_CITIES = [
  {
    name: "Birgunj",
    country: "Nepal",
    latitude: 27.01,
    longitude: 84.88,
  },
  {
    name: "Kathmandu",
    country: "Nepal",
    latitude: 27.7172,
    longitude: 85.324,
  },
  {
    name: "Delhi",
    country: "India",
    latitude: 28.6139,
    longitude: 77.209,
  },
  {
    name: "London",
    country: "United Kingdom",
    latitude: 51.5072,
    longitude: -0.1276,
  },
  {
    name: "Beijing",
    country: "China",
    latitude: 39.9042,
    longitude: 116.4074,
  },
];

const FIELDS = [
  "us_aqi",
  ...POLLUTANTS.map((item) => item.key),
].join(",");

const CACHE_TIME = 10 * 60 * 1000;
const SEARCH_CACHE_TIME = 5 * 60 * 1000;

const airCache = new Map();
const pendingRequests = new Map();
const locationCache = new Map();
const searchCache = new Map();

/* =========================
   HELPERS
========================= */

function formatNumber(value, decimals = 1) {
  return Number.isFinite(value)
    ? value.toFixed(decimals)
    : "--";
}

function formatAQI(value) {
  return Number.isFinite(value) && value >= 0
    ? Math.round(value)
    : "--";
}

function formatTime(value) {
  return value?.split("T")[1]?.slice(0, 5) ?? "--";
}

function formatDateTime(value) {
  return value?.replace("T", " ") ?? "--";
}

function getAQILevel(value) {
  if (!Number.isFinite(value) || value < 0) {
    return {
      label: "Unavailable",
      color: "#71717A",
    };
  }

  const rounded = Math.round(value);

  return (
    LEVELS.find(
      (level) =>
        rounded >= level.min &&
        rounded <= level.max
    ) ?? {
      label: "Unavailable",
      color: "#71717A",
    }
  );
}

function average(values) {
  const valid = values.filter(Number.isFinite);

  if (!valid.length) return null;

  return (
    valid.reduce((sum, value) => sum + value, 0) /
    valid.length
  );
}

function validCoordinate(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : null;
}

function getCoordinates(location) {
  if (!location || typeof location !== "object") {
    return null;
  }

  const latitude = validCoordinate(
    location.latitude ?? location.lat
  );

  const longitude = validCoordinate(
    location.longitude ??
      location.lon ??
      location.lng
  );

  if (
    latitude === null ||
    longitude === null ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    return null;
  }

  return { latitude, longitude };
}

function getLocationKey(location) {
  const coordinates = getCoordinates(location);

  if (coordinates) {
    return `${coordinates.latitude.toFixed(4)},${coordinates.longitude.toFixed(4)}`;
  }

  if (typeof location === "string") {
    return location.toLowerCase().trim();
  }

  return `${location?.name ?? ""}|${
    location?.country ?? ""
  }`.toLowerCase();
}

function createAbortError() {
  return new DOMException(
    "Request cancelled",
    "AbortError"
  );
}

function waitForRequest(promise, signal) {
  if (!signal) return promise;

  if (signal.aborted) {
    return Promise.reject(createAbortError());
  }

  return new Promise((resolve, reject) => {
    const handleAbort = () => {
      reject(createAbortError());
    };

    signal.addEventListener(
      "abort",
      handleAbort,
      { once: true }
    );

    promise.then(
      (result) => {
        signal.removeEventListener(
          "abort",
          handleAbort
        );

        if (signal.aborted) {
          reject(createAbortError());
          return;
        }

        resolve(result);
      },
      (error) => {
        signal.removeEventListener(
          "abort",
          handleAbort
        );

        reject(error);
      }
    );
  });
}

function isFresh(cached) {
  return Boolean(
    cached &&
      Date.now() - cached.timestamp < CACHE_TIME
  );
}

/* =========================
   LOCATION RESOLUTION
========================= */

async function resolveLocation(location, signal) {
  const coordinates = getCoordinates(location);

  if (coordinates) {
    return {
      name:
        location.name ??
        location.city ??
        "Selected location",
      country: location.country ?? "",
      ...coordinates,
    };
  }

  const name =
    typeof location === "string"
      ? location
      : location?.name ?? location?.city;

  if (!name?.trim()) {
    throw new Error("Please select a valid location.");
  }

  const cacheKey = getLocationKey(location);

  if (locationCache.has(cacheKey)) {
    return locationCache.get(cacheKey);
  }

  const results = await searchCities(
    name.trim(),
    signal
  );

  if (signal?.aborted) {
    throw createAbortError();
  }

  if (!results?.length) {
    throw new Error(`Location not found: ${name}`);
  }

  const expectedCountry =
    typeof location === "object"
      ? location.country
      : null;

  const selected =
    results.find(
      (item) =>
        expectedCountry &&
        item.country?.toLowerCase() ===
          expectedCountry.toLowerCase()
    ) ?? results[0];

  const selectedCoordinates =
    getCoordinates(selected);

  if (!selectedCoordinates) {
    throw new Error(
      "Location coordinates unavailable."
    );
  }

  const resolved = {
    name: selected.name,
    country: selected.country ?? "",
    ...selectedCoordinates,
  };

  locationCache.set(cacheKey, resolved);

  return resolved;
}

/* =========================
   AIR QUALITY API
========================= */

async function fetchAirQuality(
  location,
  signal,
  forceRefresh = false
) {
  const resolved = await resolveLocation(
    location,
    signal
  );

  const key = getLocationKey(resolved);
  const cached = airCache.get(key);

  if (!forceRefresh && isFresh(cached)) {
    return {
      ...cached.data,
      name: resolved.name,
      country: resolved.country,
    };
  }

  // Reuse an existing request for the same city.
  if (pendingRequests.has(key)) {
    return waitForRequest(
      pendingRequests.get(key),
      signal
    );
  }

  const request = (async () => {
    const params = new URLSearchParams({
      latitude: String(resolved.latitude),
      longitude: String(resolved.longitude),
      current: FIELDS,
      hourly: "us_aqi,pm2_5,pm10",
      past_hours: "24",
      forecast_hours: "1",
      timezone: "auto",
    });

    const response = await fetch(
      `https://air-quality-api.open-meteo.com/v1/air-quality?${params}`
    );

    if (response.status === 429) {
      throw new Error(
        "API request limit reached. Please wait a few minutes."
      );
    }

    if (!response.ok) {
      throw new Error(
        `Air quality service unavailable (${response.status}).`
      );
    }

    const json = await response.json();

    if (!json.current || !json.hourly) {
      throw new Error(
        "Incomplete air quality response."
      );
    }

    const current = json.current;

    const history = (json.hourly.time ?? [])
      .map((time, index) => ({
        time,
        aqi: json.hourly.us_aqi?.[index],
        pm25: json.hourly.pm2_5?.[index],
        pm10: json.hourly.pm10?.[index],
      }))
      .filter(
        (item) =>
          item.time <= current.time &&
          Number.isFinite(item.aqi) &&
          item.aqi >= 0
      )
      .slice(-24);

    const result = {
      ...resolved,
      current,
      history,
      updatedAt: current.time,
      timezone: json.timezone,
      units: json.current_units ?? {},
    };

    airCache.set(key, {
      timestamp: Date.now(),
      data: result,
    });

    return result;
  })();

  pendingRequests.set(key, request);

  const clearPending = () => {
    if (pendingRequests.get(key) === request) {
      pendingRequests.delete(key);
    }
  };

  request.then(clearPending, clearPending);

  return waitForRequest(request, signal);
}

/* =========================
   OPTIMIZED CITY SEARCH
========================= */

function useCitySearch(query) {
  const [suggestions, setSuggestions] =
    useState([]);

  const [searching, setSearching] =
    useState(false);

  useEffect(() => {
    const text = query.trim();

    if (text.length < 2) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    const cacheKey = text.toLowerCase();
    const cached = searchCache.get(cacheKey);

    if (
      cached &&
      Date.now() - cached.timestamp <
        SEARCH_CACHE_TIME
    ) {
      setSuggestions(cached.data);
      setSearching(false);
      return;
    }

    const controller = new AbortController();

    setSearching(true);
    setSuggestions([]);

    const timer = setTimeout(async () => {
      try {
        const results = await searchCities(
          text,
          controller.signal
        );

        if (controller.signal.aborted) return;

        const data = results ?? [];

        searchCache.set(cacheKey, {
          timestamp: Date.now(),
          data,
        });

        setSuggestions(data);
      } catch (error) {
        if (
          !controller.signal.aborted &&
          error.name !== "AbortError"
        ) {
          setSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearching(false);
        }
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return { suggestions, searching };
}

/* =========================
   REUSABLE UI
========================= */

const SectionHeader = memo(
  function SectionHeader({
    icon: Icon,
    eyebrow,
    title,
    description,
  }) {
    return (
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-[#A3FF12]/10 p-3 text-[#A3FF12]">
          <Icon size={21} />
        </div>

        <div>
          <p className="text-[10px] font-medium tracking-[0.18em] text-[#A3FF12]">
            {eyebrow}
          </p>

          <h2 className="mt-1 text-lg font-medium text-white">
            {title}
          </h2>

          {description && (
            <p className="mt-1 text-sm text-zinc-500">
              {description}
            </p>
          )}
        </div>
      </div>
    );
  }
);

const MiniStat = memo(
  function MiniStat({
    title,
    value,
    description,
    color = GREEN,
  }) {
    return (
      <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-4">
        <p className="text-xs text-zinc-500">
          {title}
        </p>

        <p
          className="mt-3 text-2xl font-semibold tracking-tight"
          style={{ color }}
        >
          {value}
        </p>

        <p className="mt-2 text-xs text-zinc-500">
          {description}
        </p>
      </div>
    );
  }
);

/* =========================
   CITY SEARCH COMPONENT
========================= */

function CitySearch({
  selected,
  onSelect,
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const { suggestions, searching } =
    useCitySearch(query);

  const handleSelect = useCallback(
    (city) => {
      setQuery("");
      setOpen(false);
      onSelect(city);
    },
    [onSelect]
  );

  return (
    <section className={CARD}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SectionHeader
          icon={Globe2}
          eyebrow="GLOBAL LOCATION EXPLORER"
          title="Explore any city"
          description="Search worldwide locations for atmospheric analysis."
        />

        <div className="flex items-center gap-2 rounded-full border border-[#A3FF12]/20 bg-[#A3FF12]/5 px-4 py-2">
          <span className="h-2 w-2 rounded-full bg-[#A3FF12]" />

          <span className="text-xs text-[#A3FF12]">
            {selected?.name ?? "Select city"}
            {selected?.country
              ? `, ${selected.country}`
              : ""}
          </span>
        </div>
      </div>

      <div className="relative mt-6">
        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/20 px-4 focus-within:border-[#A3FF12]/40">
          <Search
            size={19}
            className="text-zinc-500"
          />

          <input
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
            }}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                suggestions.length
              ) {
                event.preventDefault();
                handleSelect(suggestions[0]);
              }

              if (event.key === "Escape") {
                setOpen(false);
              }
            }}
            placeholder="Search any city or country..."
            className="w-full bg-transparent py-4 text-sm text-white outline-none placeholder:text-zinc-600"
          />

          {searching && (
            <Loader2
              size={18}
              className="animate-spin text-[#A3FF12]"
            />
          )}

          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQuery("");
                setOpen(false);
              }}
            >
              <X
                size={18}
                className="text-zinc-500"
              />
            </button>
          )}
        </div>

        {open && query.trim().length >= 2 && (
          <div className="absolute z-30 mt-2 max-h-64 w-full overflow-auto rounded-xl border border-white/10 bg-[#17221D] p-1 shadow-xl">
            {suggestions.map((city) => (
              <button
                key={
                  city.id ??
                  `${city.name}-${city.country}-${city.latitude}`
                }
                type="button"
                onClick={() => handleSelect(city)}
                className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-sm text-zinc-300 hover:bg-[#A3FF12]/10"
              >
                <MapPin
                  size={17}
                  className="text-[#A3FF12]"
                />

                <span>
                  {city.name}
                  {city.admin1
                    ? `, ${city.admin1}`
                    : ""}
                  {city.country
                    ? `, ${city.country}`
                    : ""}
                </span>
              </button>
            ))}

            {!searching &&
              !suggestions.length && (
                <p className="px-4 py-3 text-sm text-zinc-500">
                  No matching cities found.
                </p>
              )}
          </div>
        )}
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {QUICK_CITIES.map((city) => {
          const active =
            getLocationKey(city) ===
            getLocationKey(selected);

          return (
            <button
              key={city.name}
              type="button"
              onClick={() => handleSelect(city)}
              className={`rounded-full border px-4 py-2 text-xs transition-colors ${
                active
                  ? "border-[#A3FF12]/40 bg-[#A3FF12]/10 text-[#A3FF12]"
                  : "border-white/10 text-zinc-400 hover:border-white/25 hover:text-white"
              }`}
            >
              {city.name}
            </button>
          );
        })}
      </div>
    </section>
  );
}

// IMPORTANT: memo must be created after CitySearch.
const MemoCitySearch = memo(CitySearch);

/* =========================
   POLLUTANT BREAKDOWN
========================= */

const PollutantBreakdown = memo(
  function PollutantBreakdown({ current }) {
    return (
      <section className={CARD}>
        <SectionHeader
          icon={Activity}
          eyebrow="ATMOSPHERIC COMPOSITION"
          title="Pollutant breakdown"
          description="Explore six estimated pollutant concentrations."
        />

        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {POLLUTANTS.map((pollutant) => (
            <article
              key={pollutant.key}
              className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4"
            >
              <div className="flex items-center justify-between">
                <span
                  className="rounded-lg px-2.5 py-1 text-xs font-semibold"
                  style={{
                    color: pollutant.color,
                    backgroundColor:
                      `${pollutant.color}15`,
                  }}
                >
                  {pollutant.name}
                </span>

                <span className="text-[10px] text-zinc-500">
                  {pollutant.unit}
                </span>
              </div>

              <p className="mt-5 text-xs text-zinc-500">
                {pollutant.title}
              </p>

              <p className="mt-2 text-3xl font-semibold text-white">
                {formatNumber(
                  current[pollutant.key]
                )}
              </p>

              <p className="mt-3 text-xs text-zinc-500">
                {pollutant.description}
              </p>
            </article>
          ))}
        </div>

        <p className="mt-4 text-xs text-zinc-500">
          Concentrations are model estimates and
          cannot be directly compared with AQI values.
        </p>
      </section>
    );
  }
);

/* =========================
   HOURLY TREND
========================= */

const AirQualityTrend = memo(
  function AirQualityTrend({ history }) {
    const [activeIndex, setActiveIndex] =
      useState(null);

    const gradientId = useId();
    const selectId = useId();

    useEffect(() => {
      setActiveIndex(null);
    }, [history]);

    const stats = useMemo(() => {
      if (!history.length) {
        return {
          avg: null,
          highest: null,
          lowest: null,
          change: null,
        };
      }

      let highest = history[0];
      let lowest = history[0];

      for (const item of history) {
        if (item.aqi > highest.aqi) {
          highest = item;
        }

        if (item.aqi < lowest.aqi) {
          lowest = item;
        }
      }

      return {
        avg: average(
          history.map((item) => item.aqi)
        ),
        highest,
        lowest,
        change:
          history[history.length - 1].aqi -
          history[0].aqi,
      };
    }, [history]);

    const chart = useMemo(() => {
      const width = 800;
      const height = 280;

      const left = 50;
      const right = 20;
      const top = 25;
      const bottom = 40;

      const maximum = Math.max(
        50,
        ...history.map((item) => item.aqi)
      );

      const yMax =
        Math.ceil(maximum / 50) * 50;

      const x = (index) =>
        left +
        (index /
          Math.max(history.length - 1, 1)) *
          (width - left - right);

      const y = (value) =>
        top +
        (1 - value / yMax) *
          (height - top - bottom);

      const points = history.map(
        (item, index) => ({
          ...item,
          x: x(index),
          y: y(item.aqi),
        })
      );

      const line = points
        .map(
          (point, index) =>
            `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
        )
        .join(" ");

      const area =
        points.length > 1
          ? `${line} L ${
              points[points.length - 1].x
            } ${height - bottom} L ${
              points[0].x
            } ${height - bottom} Z`
          : "";

      return {
        width,
        height,
        left,
        right,
        top,
        bottom,
        yMax,
        y,
        points,
        line,
        area,
      };
    }, [history]);

    const selected =
      activeIndex !== null
        ? chart.points[activeIndex]
        : null;

    return (
      <section className={CARD}>
        <SectionHeader
          icon={BarChart3}
          eyebrow="HOURLY ATMOSPHERIC DATA"
          title="24-hour AQI trend"
          description="Inspect recent hourly US AQI estimates."
        />

        <div className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
          <MiniStat
            title="Average AQI"
            value={formatAQI(stats.avg)}
            description="Available hourly values"
          />

          <MiniStat
            title="Highest AQI"
            value={formatAQI(stats.highest?.aqi)}
            description={formatTime(stats.highest?.time)}
            color="#FB923C"
          />

          <MiniStat
            title="Lowest AQI"
            value={formatAQI(stats.lowest?.aqi)}
            description={formatTime(stats.lowest?.time)}
            color="#60A5FA"
          />

          <MiniStat
            title="Period change"
            value={
              Number.isFinite(stats.change)
                ? `${stats.change > 0 ? "+" : ""}${Math.round(stats.change)}`
                : "--"
            }
            description="First to last reading"
            color={
              stats.change > 0
                ? "#FB923C"
                : GREEN
            }
          />
        </div>

        {history.length < 2 ? (
          <div className="mt-6 flex h-64 items-center justify-center rounded-xl border border-white/5 text-sm text-zinc-500">
            Not enough hourly data.
          </div>
        ) : (
          <>
            <div className="relative mt-7 rounded-xl border border-white/5 bg-black/10 p-3">
              <svg
                viewBox={`0 0 ${chart.width} ${chart.height}`}
                className="w-full"
                role="img"
                aria-label="Hourly air quality index chart"
                onMouseLeave={() =>
                  setActiveIndex(null)
                }
              >
                <defs>
                  <linearGradient
                    id={gradientId}
                    x1="0"
                    x2="0"
                    y1="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor={GREEN}
                      stopOpacity="0.25"
                    />

                    <stop
                      offset="100%"
                      stopColor={GREEN}
                      stopOpacity="0"
                    />
                  </linearGradient>
                </defs>

                {[0, 0.25, 0.5, 0.75, 1].map(
                  (fraction) => {
                    const value =
                      chart.yMax * fraction;

                    const y = chart.y(value);

                    return (
                      <g key={fraction}>
                        <line
                          x1={chart.left}
                          x2={
                            chart.width - chart.right
                          }
                          y1={y}
                          y2={y}
                          stroke="white"
                          strokeOpacity="0.08"
                          strokeDasharray="4 5"
                        />

                        <text
                          x={chart.left - 10}
                          y={y + 4}
                          fill="#71717A"
                          fontSize="12"
                          textAnchor="end"
                        >
                          {Math.round(value)}
                        </text>
                      </g>
                    );
                  }
                )}

                <path
                  d={chart.area}
                  fill={`url(#${gradientId})`}
                />

                <path
                  d={chart.line}
                  fill="none"
                  stroke={GREEN}
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />

                {chart.points.map((point, index) => (
                  <g key={point.time}>
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={
                        activeIndex === index
                          ? 5
                          : 3
                      }
                      fill={
                        getAQILevel(point.aqi).color
                      }
                    />

                    <rect
                      x={point.x - 12}
                      y={chart.top}
                      width="24"
                      height={
                        chart.height -
                        chart.top -
                        chart.bottom
                      }
                      fill="transparent"
                      onMouseEnter={() =>
                        setActiveIndex(index)
                      }
                      onClick={() =>
                        setActiveIndex(index)
                      }
                    >
                      <title>
                        {formatDateTime(point.time)}
                        {" — AQI "}
                        {formatAQI(point.aqi)}
                      </title>
                    </rect>
                  </g>
                ))}

                {selected && (
                  <>
                    <line
                      x1={selected.x}
                      x2={selected.x}
                      y1={chart.top}
                      y2={
                        chart.height - chart.bottom
                      }
                      stroke={GREEN}
                      strokeOpacity="0.5"
                      strokeDasharray="4 4"
                      pointerEvents="none"
                    />

                    <circle
                      cx={selected.x}
                      cy={selected.y}
                      r="7"
                      fill={
                        getAQILevel(selected.aqi).color
                      }
                      stroke="#101714"
                      strokeWidth="2"
                      pointerEvents="none"
                    />
                  </>
                )}

                {chart.points.map((point, index) => {
                  const last =
                    chart.points.length - 1;

                  if (
                    index !== 0 &&
                    index !== last &&
                    index % 4 !== 0
                  ) {
                    return null;
                  }

                  return (
                    <text
                      key={point.time}
                      x={point.x}
                      y={chart.height - 12}
                      fill="#71717A"
                      fontSize="11"
                      textAnchor={
                        index === 0
                          ? "start"
                          : index === last
                          ? "end"
                          : "middle"
                      }
                    >
                      {formatTime(point.time)}
                    </text>
                  );
                })}
              </svg>

              {selected && (
                <div
                  className="pointer-events-none absolute top-4 rounded-xl border border-white/10 bg-[#17221D] px-4 py-3 shadow-xl"
                  style={{
                    left: `${Math.min(
                      65,
                      Math.max(
                        3,
                        (selected.x / chart.width) *
                          100
                      )
                    )}%`,
                  }}
                >
                  <p className="text-xs text-zinc-400">
                    {formatDateTime(selected.time)}
                  </p>

                  <p
                    className="mt-1 text-xl font-semibold"
                    style={{
                      color:
                        getAQILevel(selected.aqi).color,
                    }}
                  >
                    {formatAQI(selected.aqi)} AQI
                  </p>

                  <p className="mt-1 text-xs text-zinc-400">
                    {getAQILevel(selected.aqi).label}
                  </p>

                  <p className="mt-2 text-xs text-zinc-500">
                    PM2.5:{" "}
                    {formatNumber(selected.pm25)} µg/m³
                  </p>
                </div>
              )}
            </div>

            <div className="mt-4">
              <label
                htmlFor={selectId}
                className="mb-2 block text-xs text-zinc-500"
              >
                Inspect an hourly reading
              </label>

              <select
                id={selectId}
                value={activeIndex ?? ""}
                onChange={(event) =>
                  setActiveIndex(
                    event.target.value === ""
                      ? null
                      : Number(event.target.value)
                  )
                }
                className="w-full rounded-xl border border-white/10 bg-[#151E1A] px-4 py-3 text-sm text-zinc-300 outline-none"
              >
                <option value="">
                  Select an hour
                </option>

                {history.map((item, index) => (
                  <option
                    key={item.time}
                    value={index}
                  >
                    {formatDateTime(item.time)} —{" "}
                    {formatAQI(item.aqi)} AQI
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        <p className="mt-4 text-xs text-zinc-500">
          Higher AQI indicates greater estimated air
          pollution. This is not a long-term climate
          trend.
        </p>
      </section>
    );
  }
);

/* =========================
   AQI DISTRIBUTION
========================= */

const AQIDistribution = memo(
  function AQIDistribution({ history }) {
    const distribution = useMemo(() => {
      const counts = new Map(
        LEVELS.map((level) => [
          level.label,
          0,
        ])
      );

      for (const item of history) {
        const label =
          getAQILevel(item.aqi).label;

        if (counts.has(label)) {
          counts.set(
            label,
            counts.get(label) + 1
          );
        }
      }

      return LEVELS.map((level) => {
        const count = counts.get(level.label);

        return {
          ...level,
          count,
          percentage: history.length
            ? (count / history.length) * 100
            : 0,
        };
      });
    }, [history]);

    return (
      <section className={CARD}>
        <SectionHeader
          icon={Activity}
          eyebrow="POLLUTION EXPOSURE OVERVIEW"
          title="AQI distribution"
          description="Distribution of recent hourly estimates."
        />

        <div className="mt-6 space-y-4">
          {distribution.map((level) => (
            <div key={level.label}>
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{
                      backgroundColor: level.color,
                    }}
                  />

                  <span className="text-xs text-zinc-400">
                    {level.label}
                  </span>
                </div>

                <span className="text-xs text-zinc-500">
                  {level.count}h ·{" "}
                  {level.percentage.toFixed(0)}%
                </span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-white/5">
                <div
                  className="h-full rounded-full transition-[width] duration-500"
                  style={{
                    width: `${level.percentage}%`,
                    backgroundColor: level.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-xl bg-white/[0.025] p-4">
          <p className="text-xs text-zinc-500">
            Available hourly readings
          </p>

          <p className="mt-2 text-2xl font-semibold text-white">
            {history.length} / 24
          </p>
        </div>
      </section>
    );
  }
);

/* =========================
   SMART INSIGHTS
========================= */

function generateInsights(data) {
  if (!data) return [];

  const insights = [];
  const { current, history } = data;

  const aqi = current.us_aqi;
  const pm25 = current.pm2_5;

  if (Number.isFinite(aqi)) {
    const level = getAQILevel(aqi);

    insights.push({
      title: "Current atmospheric condition",
      text: `The latest estimated US AQI is ${formatAQI(aqi)}, classified as ${level.label}.`,
      color: level.color,
    });
  }

  if (history.length >= 2) {
    const difference =
      history[history.length - 1].aqi -
      history[0].aqi;

    insights.push({
      title: "Recent air quality movement",
      text:
        Math.abs(difference) < 5
          ? "AQI has remained relatively stable over the available period."
          : difference > 0
          ? `AQI increased by approximately ${Math.round(difference)} points.`
          : `AQI decreased by approximately ${Math.abs(Math.round(difference))} points.`,
      color:
        difference >= 5
          ? "#FB923C"
          : GREEN,
    });
  }

  if (Number.isFinite(pm25)) {
    insights.push({
      title: "Fine particle awareness",
      text: `PM2.5 is estimated at ${formatNumber(pm25)} µg/m³. Fine particles can penetrate deep into the respiratory system.`,
      color: "#60A5FA",
    });
  }

  if (history.length) {
    const highest = history.reduce(
      (a, b) => (a.aqi >= b.aqi ? a : b)
    );

    insights.push({
      title: "Highest recent reading",
      text: `The highest available hourly AQI was ${formatAQI(highest.aqi)} at ${formatTime(highest.time)} local time.`,
      color: "#C084FC",
    });
  }

  if (Number.isFinite(aqi) && aqi > 100) {
    insights.push({
      title: "Sensitive-group awareness",
      text: "Check official local air-quality guidance before prolonged outdoor activity, especially if you are sensitive to pollution.",
      color: "#FB923C",
    });
  }

  return insights;
}

const SmartInsights = memo(
  function SmartInsights({ data }) {
    const insights = useMemo(
      () => generateInsights(data),
      [data]
    );

    return (
      <section className={CARD}>
        <SectionHeader
          icon={Sparkles}
          eyebrow="AUTOMATED ENVIRONMENTAL INTELLIGENCE"
          title="Smart air quality insights"
          description="Automatically generated from available readings."
        />

        <div className="mt-6 grid gap-3 lg:grid-cols-2">
          {insights.map((insight) => (
            <article
              key={insight.title}
              className="rounded-xl border p-4"
              style={{
                borderColor: `${insight.color}30`,
                backgroundColor: `${insight.color}08`,
              }}
            >
              <div className="flex items-center gap-2">
                <Sparkles
                  size={16}
                  style={{ color: insight.color }}
                />

                <h3
                  className="text-sm font-medium"
                  style={{ color: insight.color }}
                >
                  {insight.title}
                </h3>
              </div>

              <p className="mt-3 text-sm leading-6 text-zinc-400">
                {insight.text}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-5 flex items-start gap-2 rounded-xl border border-white/5 bg-white/[0.025] p-4">
          <Info
            size={16}
            className="mt-0.5 shrink-0 text-zinc-500"
          />

          <p className="text-xs leading-5 text-zinc-500">
            Insights use transparent JavaScript rules.
            They are not AI-generated predictions or
            medical advice.
          </p>
        </div>
      </section>
    );
  }
);

/* =========================
   COMPARISON METRICS
========================= */

const COMPARISON_ROWS = [
  {
    label: "US AQI",
    getValue: (item) =>
      formatAQI(item?.current?.us_aqi),
  },
  {
    label: "AQI category",
    getValue: (item) =>
      getAQILevel(item?.current?.us_aqi).label,
  },
  ...POLLUTANTS.map((pollutant) => ({
    label: `${pollutant.name} (${pollutant.unit})`,
    getValue: (item) =>
      formatNumber(
        item?.current?.[pollutant.key]
      ),
  })),
];

/* =========================
   OPTIMIZED CITY COMPARISON
========================= */

const AirQualityComparison = memo(
  function AirQualityComparison({ primary }) {
    const [target, setTarget] = useState(null);

    const [comparison, setComparison] =
      useState(null);

    const [loading, setLoading] =
      useState(false);

    const [error, setError] = useState("");

    const [swapped, setSwapped] =
      useState(false);

    const [retryKey, setRetryKey] =
      useState(0);

    // Remember which retry was already processed.
    const lastRetryRef = useRef(0);

    const targetKey = target
      ? getLocationKey(target)
      : "";

    useEffect(() => {
      if (!target) return;

      const controller = new AbortController();

      const cached = airCache.get(targetKey);

      // Force refresh only when retry changes.
      const forceRefresh =
        retryKey > 0 &&
        retryKey !== lastRetryRef.current;

      lastRetryRef.current = retryKey;

      setError("");

      if (cached) {
        setComparison(cached.data);
      } else {
        setComparison(null);
      }

      if (isFresh(cached) && !forceRefresh) {
        setLoading(false);

        return () => controller.abort();
      }

      setLoading(!cached);

      fetchAirQuality(
        target,
        controller.signal,
        forceRefresh
      )
        .then((result) => {
          if (controller.signal.aborted) return;

          setComparison(result);
          setError("");
        })
        .catch((err) => {
          if (controller.signal.aborted) return;

          if (err.name !== "AbortError") {
            setError(
              err.message ||
                "Unable to compare air quality."
            );
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setLoading(false);
          }
        });

      return () => controller.abort();
    }, [target, targetKey, retryKey]);

    const compareCity = useCallback(
      (city) => {
        if (!city) return;

        if (
          getLocationKey(city) === targetKey
        ) {
          return;
        }

        setSwapped(false);
        setError("");
        setTarget(city);

        // Do not reset retryKey here.
        // New cities should use the cache normally.
      },
      [targetKey]
    );

    const retryComparison = useCallback(() => {
      setRetryKey((value) => value + 1);
    }, []);

    const first =
      swapped && comparison
        ? comparison
        : primary;

    const second =
      swapped && comparison
        ? primary
        : comparison;

    const difference =
      Number.isFinite(first?.current?.us_aqi) &&
      Number.isFinite(second?.current?.us_aqi)
        ? first.current.us_aqi -
          second.current.us_aqi
        : null;

    const comparisonCities = useMemo(
      () =>
        QUICK_CITIES.filter(
          (city) =>
            getLocationKey(city) !==
            getLocationKey(primary)
        ),
      [primary]
    );

    const searchSelection = useMemo(
      () =>
        target ?? {
          name: "Select comparison city",
        },
      [target]
    );

    return (
      <section className={CARD}>
        <SectionHeader
          icon={ArrowLeftRight}
          eyebrow="GLOBAL ATMOSPHERIC COMPARISON"
          title="Compare air quality"
          description="Compare the selected location with another city."
        />

        <div className="mt-6 flex flex-wrap gap-2">
          {comparisonCities.map((city) => {
            const active =
              targetKey === getLocationKey(city);

            return (
              <button
                key={city.name}
                type="button"
                onClick={() => compareCity(city)}
                className={`rounded-full border px-4 py-2 text-xs transition-colors ${
                  active
                    ? "border-[#A3FF12]/40 bg-[#A3FF12]/10 text-[#A3FF12]"
                    : "border-white/10 text-zinc-400 hover:text-white"
                }`}
              >
                {city.name}
              </button>
            );
          })}
        </div>

        <div className="mt-5">
          <MemoCitySearch
            selected={searchSelection}
            onSelect={compareCity}
          />
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-400"
          >
            {error}

            <button
              type="button"
              onClick={retryComparison}
              className="mt-3 block text-xs underline"
            >
              Try again
            </button>
          </div>
        )}

        {loading && (
          <div className="mt-6 flex h-40 items-center justify-center gap-3 text-sm text-zinc-400">
            <Loader2
              size={22}
              className="animate-spin text-[#A3FF12]"
            />

            Fetching comparison data...
          </div>
        )}

        {!loading && !comparison && !error && (
          <div className="mt-6 rounded-xl border border-dashed border-white/10 p-8 text-center">
            <Globe2
              size={32}
              className="mx-auto text-zinc-500"
            />

            <p className="mt-4 text-sm text-zinc-400">
              Select another city to compare
              atmospheric conditions.
            </p>
          </div>
        )}

        {!loading && comparison && (
          <>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[first, second].map((item, index) => {
                const aqi = item.current.us_aqi;
                const quality = getAQILevel(aqi);

                return (
                  <div
                    key={`${item.name}-${index}`}
                    className="rounded-xl border border-white/10 bg-white/[0.025] p-5"
                  >
                    <p className="text-xs text-zinc-500">
                      CITY {index + 1}
                    </p>

                    <h3 className="mt-2 text-lg font-medium text-white">
                      {item.name}
                    </h3>

                    <p className="mt-1 text-xs text-zinc-500">
                      {item.country}
                    </p>

                    <p
                      className="mt-5 text-4xl font-semibold"
                      style={{ color: quality.color }}
                    >
                      {formatAQI(aqi)}
                    </p>

                    <p
                      className="mt-2 text-xs"
                      style={{ color: quality.color }}
                    >
                      {quality.label}
                    </p>

                    <p className="mt-4 text-xs text-zinc-500">
                      PM2.5:{" "}
                      {formatNumber(
                        item.current.pm2_5
                      )}{" "}
                      µg/m³
                    </p>

                    <p className="mt-2 text-[10px] text-zinc-600">
                      Local update:{" "}
                      {formatDateTime(item.updatedAt)}
                    </p>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() =>
                setSwapped((value) => !value)
              }
              className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-xs text-zinc-400 hover:text-[#A3FF12]"
            >
              <ArrowLeftRight size={15} />
              Swap display order
            </button>

            <div className="mt-5 rounded-xl border border-[#A3FF12]/15 bg-[#A3FF12]/[0.04] p-4">
              <p className="text-xs text-zinc-500">
                CURRENT AQI DIFFERENCE
              </p>

              <p className="mt-2 text-3xl font-semibold text-[#A3FF12]">
                {Number.isFinite(difference)
                  ? `${Math.abs(Math.round(difference))} points`
                  : "--"}
              </p>

              <p className="mt-2 text-sm text-zinc-400">
                {!Number.isFinite(difference)
                  ? "Not enough data to compare."
                  : Math.round(difference) === 0
                  ? "Both locations have the same displayed AQI."
                  : `${
                      difference > 0
                        ? first.name
                        : second.name
                    } currently has the higher estimated AQI.`}
              </p>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-zinc-500">
                    <th className="py-3 pr-4 font-medium">
                      Metric
                    </th>

                    <th className="px-3 py-3 font-medium">
                      {first.name}
                    </th>

                    <th className="px-3 py-3 font-medium">
                      {second.name}
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {COMPARISON_ROWS.map((row) => (
                    <tr
                      key={row.label}
                      className="border-b border-white/5 text-zinc-400"
                    >
                      <td className="py-3 pr-4">
                        {row.label}
                      </td>

                      <td className="px-3 py-3 text-white">
                        {row.getValue(first)}
                      </td>

                      <td className="px-3 py-3 text-white">
                        {row.getValue(second)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="mt-4 text-xs text-zinc-500">
              Each city uses its latest available local
              reading. Update times may differ.
            </p>
          </>
        )}
      </section>
    );
  }
);

/* =========================
   CSV REPORT
========================= */

function downloadAirReport(data) {
  if (!data) return;

  const escapeCSV = (value) =>
    `"${String(value ?? "").replace(/"/g, '""')}"`;

  const rows = [
    ["ClimateLens — Air Quality Report"],
    ["Location", data.name],
    ["Country", data.country],
    ["Latitude", data.latitude],
    ["Longitude", data.longitude],
    ["Timezone", data.timezone],
    ["Updated at", data.updatedAt],
    ["Source", "Open-Meteo Air Quality API"],
    ["Data type", "Model estimates"],
    [],
    ["CURRENT READINGS"],
    ["Metric", "Value", "Unit"],
    ["US AQI", data.current.us_aqi, "US AQI"],
    [
      "AQI category",
      getAQILevel(data.current.us_aqi).label,
      "",
    ],
    ...POLLUTANTS.map((pollutant) => [
      pollutant.name,
      data.current[pollutant.key],
      pollutant.unit,
    ]),
    [],
    ["HOURLY READINGS"],
    [
      "Local time",
      "US AQI",
      "PM2.5 (µg/m³)",
      "PM10 (µg/m³)",
    ],
    ...data.history.map((item) => [
      item.time,
      item.aqi,
      item.pm25,
      item.pm10,
    ]),
    [],
    [
      "Disclaimer",
      "Educational model estimates; not medical advice.",
    ],
  ];

  const csv = rows
    .map((row) =>
      row.map(escapeCSV).join(",")
    )
    .join("\r\n");

  const blob = new Blob(
    ["\uFEFF", csv],
    {
      type: "text/csv;charset=utf-8;",
    }
  );

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  const safeName = data.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");

  anchor.href = url;

  anchor.download =
    `climatelens-air-quality-${safeName}.csv`;

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

/* =========================
   METHODOLOGY
========================= */

const METHODOLOGY = [
  {
    title: "Data provider",
    text: "Open-Meteo Air Quality API provides modeled pollutant concentrations and US AQI estimates.",
  },
  {
    title: "US Air Quality Index",
    text: "US AQI communicates air pollution levels. Higher values generally indicate poorer air quality.",
  },
  {
    title: "Pollutant concentration",
    text: "Six pollutant concentrations are displayed in micrograms per cubic metre.",
  },
  {
    title: "Hourly history",
    text: "The dashboard requests recent hourly readings and excludes future timestamps.",
  },
  {
    title: "Automated insights",
    text: "Insights are generated from current readings and simple comparisons.",
  },
  {
    title: "Limitations",
    text: "Model estimates can differ from ground monitoring stations.",
  },
];

const AirMethodology = memo(
  function AirMethodology({ data }) {
    return (
      <section className={CARD}>
        <SectionHeader
          icon={Info}
          eyebrow="TRANSPARENT CLIMATE DATA"
          title="Data source & methodology"
          description="Understand where the information comes from."
        />

        <div className="mt-6 grid gap-3 md:grid-cols-2">
          {METHODOLOGY.map((item) => (
            <article
              key={item.title}
              className="rounded-xl border border-white/5 bg-white/[0.025] p-4"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2
                  size={16}
                  className="shrink-0 text-[#A3FF12]"
                />

                <h3 className="text-sm font-medium text-white">
                  {item.title}
                </h3>
              </div>

              <p className="mt-3 text-xs leading-6 text-zinc-400">
                {item.text}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-5">
          <div>
            <p className="text-xs text-zinc-500">
              Latest model timestamp
            </p>

            <p className="mt-1 text-sm text-white">
              {formatDateTime(data?.updatedAt)}
            </p>

            <p className="mt-1 text-xs text-zinc-600">
              {data?.timezone ?? "Local timezone"}
            </p>
          </div>

          <a
            href="https://open-meteo.com/en/docs/air-quality-api"
            target="_blank"
            rel="noreferrer"
            className="text-sm text-[#A3FF12] hover:underline"
          >
            View API documentation ↗
          </a>
        </div>

        <p className="mt-4 text-xs text-zinc-500">
          Educational information only. Follow official
          local health guidance for health-related
          decisions.
        </p>
      </section>
    );
  }
);

/* =========================
   MAIN DASHBOARD
========================= */

export default function AirQualityDashboard() {
  const [selectedCity, setSelectedCity] =
    useState(QUICK_CITIES[0]);

  const [data, setData] = useState(null);

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] = useState("");

  const [refreshRequest, setRefreshRequest] =
    useState(null);

  const [lastSuccess, setLastSuccess] =
    useState(null);

  // Stable empty array prevents unnecessary renders.
  const history =
    data?.history ?? EMPTY_HISTORY;

  const requestKey = useMemo(
    () => getLocationKey(selectedCity),
    [selectedCity]
  );

  /* =========================
     OPTIMIZED DATA FETCHING
  ========================= */

  useEffect(() => {
    const controller = new AbortController();

    const cached = airCache.get(requestKey);

    const forceRefresh =
      refreshRequest?.key === requestKey;

    setError("");

    // Instantly show cached data.
    if (cached) {
      setData({
        ...cached.data,
        name: selectedCity.name,
        country: selectedCity.country ?? "",
      });

      setLastSuccess(
        new Date(cached.timestamp)
      );
    } else {
      setData(null);
      setLastSuccess(null);
    }

    // Avoid unnecessary API requests.
    if (isFresh(cached) && !forceRefresh) {
      setLoading(false);
      setRefreshing(false);

      return () => controller.abort();
    }

    // Keep previous cached data during refresh.
    setLoading(!cached && !forceRefresh);

    setRefreshing(
      Boolean(cached || forceRefresh)
    );

    fetchAirQuality(
      selectedCity,
      controller.signal,
      forceRefresh
    )
      .then((result) => {
        if (controller.signal.aborted) return;

        setData(result);
        setError("");
        setLastSuccess(new Date());
      })
      .catch((err) => {
        if (controller.signal.aborted) return;

        if (err?.name === "AbortError") return;

        setError(
          err?.message ||
            "Unable to load air quality data."
        );
      })
      .finally(() => {
        if (controller.signal.aborted) return;

        setLoading(false);
        setRefreshing(false);
      });

    return () => {
      controller.abort();
    };
  }, [
    selectedCity,
    requestKey,
    refreshRequest,
  ]);

  /* =========================
     CITY SELECTION
  ========================= */

  const selectCity = useCallback(
    (city) => {
      if (!city) return;

      if (
        getLocationKey(city) === requestKey
      ) {
        return;
      }

      setError("");
      setRefreshRequest(null);
      setSelectedCity(city);
    },
    [requestKey]
  );

  /* =========================
     MANUAL REFRESH
  ========================= */

  const refreshData = useCallback(() => {
    if (loading || refreshing) return;

    setError("");
    setRefreshing(true);

    setRefreshRequest({
      key: requestKey,
      timestamp: Date.now(),
    });
  }, [
    loading,
    refreshing,
    requestKey,
  ]);

  /* =========================
     DERIVED DATA
  ========================= */

  const currentAQI =
    data?.current?.us_aqi;

  const currentPM25 =
    data?.current?.pm2_5;

  const displayCity = useMemo(() => {
    if (!data) {
      return selectedCity.name;
    }

    return `${data.name}${
      data.country
        ? `, ${data.country}`
        : ""
    }`;
  }, [data, selectedCity.name]);

  const handleDownload = useCallback(() => {
    downloadAirReport(data);
  }, [data]);

  /* =========================
     DASHBOARD UI
  ========================= */

  return (
    <div className="space-y-6">
      {/* Global city selector */}

      <MemoCitySearch
        selected={selectedCity}
        onSelect={selectCity}
      />

      {/* Dashboard controls */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-[0.2em] text-[#A3FF12]">
            AIR QUALITY INTELLIGENCE
          </p>

          <h2 className="mt-2 text-2xl font-semibold text-white">
            Atmospheric conditions
          </h2>

          <p className="mt-2 text-sm text-zinc-500">
            Current model estimates, pollutant
            analysis, trends and comparisons.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {data && (
            <span className="flex items-center gap-2 rounded-full border border-white/10 px-3 py-2 text-xs text-zinc-400">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#A3FF12] opacity-40" />

                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#A3FF12]" />
              </span>

              {displayCity}
            </span>
          )}

          {/* Refresh */}

          <button
            type="button"
            disabled={loading || refreshing}
            onClick={refreshData}
            className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-zinc-300 transition-colors hover:border-[#A3FF12]/40 hover:text-[#A3FF12] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RefreshCw
              size={17}
              className={
                refreshing
                  ? "animate-spin"
                  : ""
              }
            />

            {refreshing
              ? "Updating..."
              : "Refresh"}
          </button>

          {/* Download CSV */}

          <button
            type="button"
            disabled={!data}
            onClick={handleDownload}
            className="flex items-center gap-2 rounded-xl bg-[#A3FF12] px-4 py-2.5 text-sm font-semibold text-black transition-colors hover:bg-[#B6FF48] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download size={17} />

            Download CSV
          </button>
        </div>
      </div>

      {/* Error handling */}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-400/20 bg-red-400/5 p-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              size={21}
              className="shrink-0 text-red-400"
            />

            <div>
              <p className="text-sm font-medium text-red-400">
                Air quality data unavailable
              </p>

              <p className="mt-1 text-xs text-zinc-400">
                {error}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={refreshData}
            disabled={loading || refreshing}
            className="rounded-lg border border-red-400/30 px-4 py-2 text-xs text-red-400 transition-colors hover:bg-red-400/10 disabled:opacity-40"
          >
            Try again
          </button>
        </div>
      )}

      {/* Initial loading */}

      {loading && !data && (
        <div
          aria-busy="true"
          className="rounded-2xl border border-white/10 bg-[#101714] p-10 text-center"
        >
          <Loader2
            size={34}
            className="mx-auto animate-spin text-[#A3FF12]"
          />

          <p className="mt-5 text-sm text-zinc-300">
            Analyzing {selectedCity.name}...
          </p>

          <p className="mt-2 text-xs text-zinc-500">
            Fetching AQI, pollutants and hourly
            estimates.
          </p>
        </div>
      )}

      {/* Dashboard data */}

      {data && (
        <div className="space-y-6">
          {refreshing && (
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <Loader2
                size={13}
                className="animate-spin text-[#A3FF12]"
              />

              Updating atmospheric data...
            </div>
          )}

          {error && lastSuccess && (
            <p className="text-xs text-zinc-500">
              Showing previously loaded data from{" "}
              {lastSuccess.toLocaleTimeString()}.
            </p>
          )}

          {/* Main AQI card */}

          <AirQualityCard
            aqi={currentAQI}
            pm25={currentPM25}
            city={displayCity}
            loading={refreshing}
          />

          {/* Six pollutants */}

          <PollutantBreakdown
            current={data.current}
          />

          {/* Interactive hourly chart */}

          <AirQualityTrend
            history={history}
          />

          {/* AQI distribution */}

          <AQIDistribution
            history={history}
          />

          {/* Automated insights */}

          <SmartInsights data={data} />

          {/* Global comparison */}

          <AirQualityComparison
            key={requestKey}
            primary={data}
          />

          {/* Data methodology */}

          <AirMethodology data={data} />
        </div>
      )}
    </div>
  );
}