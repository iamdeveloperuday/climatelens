import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import {
  TrendingUp,
  TrendingDown,
  Thermometer,
  Loader2,
  AlertCircle,
  RefreshCw,
  MapPin,
  Search,
  X,
  CalendarDays,
  Download,
} from "lucide-react";

const DEFAULT_CITY = {
  name: "Birgunj",
  country: "Nepal",
  latitude: 27.01,
  longitude: 84.88,
};

const START_YEAR = 2015;
const END_YEAR = 2025;

const YEARS = Array.from(
  { length: END_YEAR - START_YEAR + 1 },
  (_, index) => START_YEAR + index
);

const selectClass =
  "rounded-lg border border-white/10 bg-[#101714] px-3 py-2 text-sm text-white outline-none focus:border-[#A3FF12]/50";

export default function ClimateHistory() {
  const [allHistory, setAllHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  // Year filters
  const [startYear, setStartYear] =
    useState(START_YEAR);

  const [endYear, setEndYear] =
    useState(END_YEAR);

  // City search
  const [city, setCity] =
    useState(DEFAULT_CITY);

  const [search, setSearch] = useState("");
  const [suggestions, setSuggestions] =
    useState([]);

  const [searchLoading, setSearchLoading] =
    useState(false);

  const [searchError, setSearchError] =
    useState("");

  const [showSuggestions, setShowSuggestions] =
    useState(false);

  // Interactive chart
  const [activeYear, setActiveYear] =
    useState(null);

  const searchRef = useRef(null);
  const chartRef = useRef(null);

  const gradientId = useId();

  // ==========================================
  // CLOSE SEARCH WHEN CLICKING OUTSIDE
  // ==========================================

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target)
      ) {
        setShowSuggestions(false);
      }
    }

    document.addEventListener(
      "mousedown",
      handleClickOutside
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );
    };
  }, []);

  // ==========================================
  // CITY SEARCH
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    if (search.trim().length < 2) {
      setSuggestions([]);
      setSearchLoading(false);
      setSearchError("");

      return () => controller.abort();
    }

    setSearchLoading(true);
    setSearchError("");
    setSuggestions([]);

    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          name: search.trim(),
          count: "5",
          language: "en",
          format: "json",
        });

        const response = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?${params}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error(
            "City search is unavailable"
          );
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          setSuggestions(data.results || []);
        }
      } catch {
        if (!controller.signal.aborted) {
          setSuggestions([]);
          setSearchError(
            "Unable to search cities. Please try again."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearchLoading(false);
        }
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search]);

  // ==========================================
  // SELECT CITY
  // ==========================================

  function selectCity(location) {
    setCity(location);
    setSearch("");
    setSuggestions([]);
    setSearchError("");
    setShowSuggestions(false);
    setAllHistory([]);
    setActiveYear(null);
  }

  // ==========================================
  // FETCH HISTORICAL CLIMATE DATA
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    async function fetchHistory() {
      try {
        setLoading(true);
        setError("");
        setAllHistory([]);
        setActiveYear(null);

        const params = new URLSearchParams({
          latitude: String(city.latitude),
          longitude: String(city.longitude),
          start_date: `${START_YEAR}-01-01`,
          end_date: `${END_YEAR}-12-31`,
          daily: "temperature_2m_mean",
          timezone: "auto",
        });

        const response = await fetch(
          `https://archive-api.open-meteo.com/v1/archive?${params}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error(
            "Unable to load historical climate data."
          );
        }

        const data = await response.json();

        if (
          !data.daily ||
          !Array.isArray(data.daily.time) ||
          !Array.isArray(
            data.daily.temperature_2m_mean
          )
        ) {
          throw new Error(
            "Historical data is unavailable."
          );
        }

        const yearlyData = [];

        for (
          let year = START_YEAR;
          year <= END_YEAR;
          year++
        ) {
          const temperatures =
            data.daily.temperature_2m_mean.filter(
              (temperature, index) =>
                data.daily.time[index]?.startsWith(
                  String(year)
                ) &&
                typeof temperature === "number" &&
                Number.isFinite(temperature)
            );

          if (!temperatures.length) continue;

          const average =
            temperatures.reduce(
              (sum, value) => sum + value,
              0
            ) / temperatures.length;

          yearlyData.push({
            year,
            temperature: Number(
              average.toFixed(2)
            ),
          });
        }

        if (yearlyData.length < 2) {
          throw new Error(
            "Not enough historical data."
          );
        }

        if (!controller.signal.aborted) {
          setAllHistory(yearlyData);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchHistory();

    return () => controller.abort();
  }, [city, reload]);

  // ==========================================
  // FILTERED HISTORY
  // ==========================================

  const history = allHistory.filter(
    (item) =>
      item.year >= startYear &&
      item.year <= endYear
  );

  const first = history[0];
  const last = history[history.length - 1];

  const change =
    first && last
      ? last.temperature - first.temperature
      : 0;

  const highest = history.reduce(
    (max, item) =>
      !max || item.temperature > max.temperature
        ? item
        : max,
    null
  );

  const lowest = history.reduce(
    (min, item) =>
      !min || item.temperature < min.temperature
        ? item
        : min,
    null
  );

  // ==========================================
  // LINEAR REGRESSION
  // ==========================================

  const trend = (() => {
    if (history.length < 2) return null;

    const n = history.length;

    const meanYear =
      history.reduce(
        (sum, item) => sum + item.year,
        0
      ) / n;

    const meanTemp =
      history.reduce(
        (sum, item) => sum + item.temperature,
        0
      ) / n;

    const numerator = history.reduce(
      (sum, item) =>
        sum +
        (item.year - meanYear) *
          (item.temperature - meanTemp),
      0
    );

    const denominator = history.reduce(
      (sum, item) =>
        sum + (item.year - meanYear) ** 2,
      0
    );

    if (!denominator) return null;

    const perDecade =
      (numerator / denominator) * 10;

    let direction = "Stable";
    let color = "text-zinc-300";

    if (perDecade > 0.1) {
      direction = "Warming";
      color = "text-orange-400";
    } else if (perDecade < -0.1) {
      direction = "Cooling";
      color = "text-sky-400";
    }

    return {
      direction,
      color,
      perDecade,
    };
  })();

  // ==========================================
  // TEMPERATURE ANOMALIES
  // ==========================================

  const baseline = allHistory.length
    ? allHistory.reduce(
        (sum, item) =>
          sum + item.temperature,
        0
      ) / allHistory.length
    : 0;

  const anomalies = history.map((item) => ({
    ...item,
    anomaly: Number(
      (item.temperature - baseline).toFixed(2)
    ),
  }));

  const maxAnomaly = Math.max(
    0.5,
    ...anomalies.map((item) =>
      Math.abs(item.anomaly)
    )
  );

  // ==========================================
  // CHART CALCULATIONS
  // ==========================================

  const CHART_LEFT = 55;
  const CHART_RIGHT = 755;
  const CHART_TOP = 40;
  const CHART_BOTTOM = 230;
  const CHART_WIDTH = 800;
  const CHART_HEIGHT = 280;

  const minTemp = history.length
    ? Math.min(
        ...history.map(
          (item) => item.temperature
        )
      ) - 0.5
    : 0;

  const maxTemp = history.length
    ? Math.max(
        ...history.map(
          (item) => item.temperature
        )
      ) + 0.5
    : 1;

  function getX(index) {
    return (
      CHART_LEFT +
      (index / Math.max(history.length - 1, 1)) *
        (CHART_RIGHT - CHART_LEFT)
    );
  }

  function getY(temperature) {
    return (
      CHART_BOTTOM -
      ((temperature - minTemp) /
        (maxTemp - minTemp)) *
        (CHART_BOTTOM - CHART_TOP)
    );
  }

  const points = history
    .map(
      (item, index) =>
        `${getX(index)},${getY(item.temperature)}`
    )
    .join(" ");

  const areaPoints =
    `${CHART_LEFT},${CHART_BOTTOM} ` +
    `${points} ` +
    `${CHART_RIGHT},${CHART_BOTTOM}`;

  // ==========================================
  // INTERACTIVE TOOLTIP
  // ==========================================

  const activeIndex = history.findIndex(
    (item) => item.year === activeYear
  );

  const activeItem =
    activeIndex >= 0
      ? history[activeIndex]
      : null;

  const previousItem =
    activeIndex > 0
      ? history[activeIndex - 1]
      : null;

  const activeDifference =
    activeItem && previousItem
      ? activeItem.temperature -
        previousItem.temperature
      : null;

  function handleChartPointer(event) {
    if (
      !chartRef.current ||
      history.length < 2
    ) {
      return;
    }

    const svg = chartRef.current;
    const matrix = svg.getScreenCTM();

    if (!matrix) return;

    const point = svg.createSVGPoint();

    point.x = event.clientX;
    point.y = event.clientY;

    const svgPoint = point.matrixTransform(
      matrix.inverse()
    );

    const ratio = Math.max(
      0,
      Math.min(
        1,
        (svgPoint.x - CHART_LEFT) /
          (CHART_RIGHT - CHART_LEFT)
      )
    );

    const index = Math.round(
      ratio * (history.length - 1)
    );

    const item = history[index];

    if (item && item.year !== activeYear) {
      setActiveYear(item.year);
    }
  }

  function handleChartKeyboard(event) {
    if (event.key === "Escape") {
      setActiveYear(null);
      return;
    }

    if (
      event.key !== "ArrowLeft" &&
      event.key !== "ArrowRight"
    ) {
      return;
    }

    event.preventDefault();

    const nextIndex =
      activeIndex < 0
        ? 0
        : event.key === "ArrowRight"
          ? Math.min(
              activeIndex + 1,
              history.length - 1
            )
          : Math.max(activeIndex - 1, 0);

    if (history[nextIndex]) {
      setActiveYear(history[nextIndex].year);
    }
  }

  const tooltipLeft =
    activeIndex >= 0
      ? (
          Math.max(
            85,
            Math.min(
              CHART_WIDTH - 85,
              getX(activeIndex)
            )
          ) / CHART_WIDTH
        ) * 100
      : 50;

  // ==========================================
  // DOWNLOAD CLIMATE REPORT — FIXED
  // IMPORTANT: Inside component, outside useEffect
  // ==========================================

  function downloadClimateReport() {
    if (!history.length) return;

    const rows = [
      [
        "City",
        "Country",
        "Year",
        "Average Temperature (C)",
        "Previous Year Change (C)",
        "Temperature Anomaly (C)",
      ],

      ...history.map((item, index) => {
        const previous = history[index - 1];

        const difference = previous
          ? (
              item.temperature -
              previous.temperature
            ).toFixed(2)
          : "";

        const anomaly = (
          item.temperature - baseline
        ).toFixed(2);

        return [
          city.name,
          city.country,
          item.year,
          item.temperature.toFixed(2),
          difference,
          anomaly,
        ];
      }),
    ];

    const csv = rows
      .map((row) =>
        row
          .map(
            (value) =>
              `"${String(value).replace(
                /"/g,
                '""'
              )}"`
          )
          .join(",")
      )
      .join("\n");

    const blob = new Blob(
      [csv],
      {
        type: "text/csv;charset=utf-8;",
      }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    const cityName = city.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    link.href = url;

    link.download =
      `climatelens-${cityName}-${startYear}-${endYear}.csv`;

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(
      () => URL.revokeObjectURL(url),
      1000
    );
  }

  // ==========================================
  // UI
  // ==========================================

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#101714] p-5 md:p-6">

      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-[0.2em] text-[#A3FF12]">
            HISTORICAL CLIMATE DATA
          </p>

          <h2 className="mt-2 text-xl font-semibold text-white">
            Temperature through time
          </h2>

          <p className="mt-1 text-sm text-zinc-400">
            {city.name}, {city.country} · {startYear}–{endYear}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setReload((value) => value + 1)
          }
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-sm text-zinc-300 transition hover:border-[#A3FF12]/40 hover:text-[#A3FF12] disabled:opacity-40"
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {/* CITY SEARCH */}
      <div
        ref={searchRef}
        className="relative mt-6"
      >
        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0B100E] px-4 py-3 transition focus-within:border-[#A3FF12]/50">
          <Search
            size={20}
            className="shrink-0 text-[#A3FF12]"
          />

          <input
            type="text"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() =>
              setShowSuggestions(true)
            }
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setShowSuggestions(false);
              }

              if (
                event.key === "Enter" &&
                suggestions.length > 0
              ) {
                event.preventDefault();
                selectCity(suggestions[0]);
              }
            }}
            placeholder="Search any city..."
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-zinc-500"
          />

          {searchLoading && (
            <Loader2
              size={18}
              className="shrink-0 animate-spin text-[#A3FF12]"
            />
          )}

          {search && !searchLoading && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setSearch("");
                setSuggestions([]);
                setSearchError("");
              }}
              className="text-zinc-500 transition hover:text-white"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <p className="mt-2 flex items-center gap-1.5 text-xs text-zinc-500">
          <MapPin
            size={13}
            className="text-[#A3FF12]"
          />
          Currently exploring: {city.name}, {city.country}
        </p>

        {showSuggestions &&
          suggestions.length > 0 && (
            <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-white/10 bg-[#151C18] shadow-2xl">
              {suggestions.map((location) => (
                <button
                  key={location.id}
                  type="button"
                  onClick={() =>
                    selectCity(location)
                  }
                  className="flex w-full items-center gap-3 border-b border-white/5 px-4 py-3 text-left transition last:border-0 hover:bg-[#A3FF12]/10"
                >
                  <div className="rounded-lg bg-[#A3FF12]/10 p-2">
                    <MapPin
                      size={18}
                      className="text-[#A3FF12]"
                    />
                  </div>

                  <div>
                    <p className="text-sm font-medium text-white">
                      {location.name}
                    </p>

                    <p className="mt-0.5 text-xs text-zinc-400">
                      {[
                        location.admin1,
                        location.country,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}

        {showSuggestions && searchError && (
          <p className="mt-2 text-xs text-red-400">
            {searchError}
          </p>
        )}

        {showSuggestions &&
          search.trim().length >= 2 &&
          !searchLoading &&
          !searchError &&
          suggestions.length === 0 && (
            <p className="mt-2 text-xs text-zinc-500">
              No cities found. Try a different spelling.
            </p>
          )}
      </div>

      {/* YEAR FILTER */}
      <div className="mt-6 rounded-xl border border-white/5 bg-[#0B100E] p-4">
        <div className="flex items-center gap-2">
          <CalendarDays
            size={18}
            className="text-[#A3FF12]"
          />

          <h3 className="text-sm font-medium text-white">
            Explore historical periods
          </h3>
        </div>

        {/* Presets */}
        <div className="mt-4 flex flex-wrap gap-2">
          {[
            {
              label: "Full history",
              start: START_YEAR,
              end: END_YEAR,
            },
            {
              label: "Recent climate",
              start: 2020,
              end: END_YEAR,
            },
          ].map((preset) => {
            const active =
              startYear === preset.start &&
              endYear === preset.end;

            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setStartYear(preset.start);
                  setEndYear(preset.end);
                  setActiveYear(null);
                }}
                className={`rounded-lg border px-4 py-2 text-xs font-medium transition ${
                  active
                    ? "border-[#A3FF12]/40 bg-[#A3FF12]/10 text-[#A3FF12]"
                    : "border-white/10 text-zinc-400 hover:border-white/30 hover:text-white"
                }`}
              >
                {preset.label}

                <span className="ml-2 opacity-70">
                  {preset.start}–{preset.end}
                </span>
              </button>
            );
          })}
        </div>

        {/* Custom range */}
        <div className="mt-5 flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="history-start-year"
              className="text-xs text-zinc-500"
            >
              Start year
            </label>

            <select
              id="history-start-year"
              value={startYear}
              onChange={(event) => {
                setStartYear(
                  Number(event.target.value)
                );
                setActiveYear(null);
              }}
              className={selectClass}
            >
              {YEARS.filter(
                (year) => year < endYear
              ).map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>

          <span className="pb-2 text-zinc-500">
            —
          </span>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="history-end-year"
              className="text-xs text-zinc-500"
            >
              End year
            </label>

            <select
              id="history-end-year"
              value={endYear}
              onChange={(event) => {
                setEndYear(
                  Number(event.target.value)
                );
                setActiveYear(null);
              }}
              className={selectClass}
            >
              {YEARS.filter(
                (year) => year > startYear
              ).map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setStartYear(START_YEAR);
              setEndYear(END_YEAR);
              setActiveYear(null);
            }}
            className="rounded-lg px-3 py-2 text-xs text-zinc-500 transition hover:text-[#A3FF12]"
          >
            Reset
          </button>
        </div>

        <p className="mt-4 text-xs text-zinc-500">
          {history.length > 0
            ? `Viewing ${history.length} years · ${startYear}–${endYear}`
            : "Select a period between 2015 and 2025."}
        </p>
      </div>

      {/* LOADING */}
      {loading && (
        <div className="flex min-h-72 flex-col items-center justify-center gap-4">
          <div className="rounded-full bg-[#A3FF12]/10 p-4">
            <Loader2
              size={32}
              className="animate-spin text-[#A3FF12]"
            />
          </div>

          <p className="text-sm text-zinc-400">
            Analyzing 11 years of climate data...
          </p>

          <p className="text-xs text-zinc-500">
            Fetching historical temperatures for {city.name}
          </p>
        </div>
      )}

      {/* ERROR */}
      {!loading && error && (
        <div className="mt-6 flex items-center gap-3 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-400">
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {!loading &&
        !error &&
        allHistory.length > 0 &&
        history.length < 2 && (
          <div className="mt-6 rounded-xl border border-white/10 p-4 text-sm text-zinc-400">
            Not enough available data for this period.
            Try selecting a wider year range.
          </div>
        )}

      {/* HISTORICAL DATA */}
      {!loading &&
        !error &&
        history.length > 1 && (
          <div className="mt-6 space-y-6">

            {/* STATISTICS */}
            <div className="grid gap-3 md:grid-cols-3">

              {/* Overall change */}
              <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                <div className="flex items-center gap-2 text-zinc-400">
                  {change >= 0 ? (
                    <TrendingUp
                      size={18}
                      className="text-orange-400"
                    />
                  ) : (
                    <TrendingDown
                      size={18}
                      className="text-sky-400"
                    />
                  )}

                  <span className="text-sm">
                    Overall change
                  </span>
                </div>

                <p
                  className={`mt-3 text-2xl font-semibold ${
                    change > 0
                      ? "text-orange-400"
                      : change < 0
                        ? "text-sky-400"
                        : "text-zinc-300"
                  }`}
                >
                  {change > 0 ? "+" : ""}
                  {change.toFixed(2)}°C
                </p>

                <p className="mt-1 text-xs text-zinc-500">
                  {first.year} vs {last.year} annual averages
                </p>
              </div>

              {/* Warmest year */}
              <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                <div className="flex items-center gap-2 text-zinc-400">
                  <Thermometer
                    size={18}
                    className="text-orange-400"
                  />

                  <span className="text-sm">
                    Warmest year
                  </span>
                </div>

                <p className="mt-3 text-2xl font-semibold text-white">
                  {highest.year}
                </p>

                <p className="mt-1 text-xs text-zinc-500">
                  {highest.temperature.toFixed(2)}°C annual average
                </p>
              </div>

              {/* Coolest year */}
              <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                <div className="flex items-center gap-2 text-zinc-400">
                  <Thermometer
                    size={18}
                    className="text-sky-400"
                  />

                  <span className="text-sm">
                    Coolest year
                  </span>
                </div>

                <p className="mt-3 text-2xl font-semibold text-white">
                  {lowest.year}
                </p>

                <p className="mt-1 text-xs text-zinc-500">
                  {lowest.temperature.toFixed(2)}°C annual average
                </p>
              </div>
            </div>

            {/* DATA-DRIVEN CLIMATE TREND */}
            {trend && (
              <div className="rounded-2xl border border-[#A3FF12]/20 bg-[#A3FF12]/[0.035] p-5 md:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-[#A3FF12]/10 p-3">
                      {trend.perDecade < 0 ? (
                        <TrendingDown
                          size={22}
                          className="text-[#A3FF12]"
                        />
                      ) : (
                        <TrendingUp
                          size={22}
                          className="text-[#A3FF12]"
                        />
                      )}
                    </div>

                    <div>
                      <p className="text-xs tracking-widest text-[#A3FF12]">
                        DATA-DRIVEN INSIGHT
                      </p>

                      <h3 className="mt-1 text-lg font-semibold text-white">
                        Temperature trend
                      </h3>
                    </div>
                  </div>

                  <span
                    className={`rounded-full bg-white/5 px-3 py-1 text-xs ${trend.color}`}
                  >
                    {trend.direction}
                  </span>
                </div>

                <div className="mt-6">
                  <p
                    className={`text-3xl font-semibold ${trend.color}`}
                  >
                    {trend.perDecade > 0 ? "+" : ""}
                    {trend.perDecade.toFixed(2)}°C
                  </p>

                  <p className="mt-1 text-sm text-zinc-500">
                    Estimated change per decade
                  </p>
                </div>

                <p className="mt-5 text-sm leading-relaxed text-zinc-300">
                  Historical annual averages for{" "}
                  <span className="text-white">
                    {city.name}
                  </span>{" "}
                  {trend.direction === "Warming"
                    ? "show an upward temperature trend"
                    : trend.direction === "Cooling"
                      ? "show a downward temperature trend"
                      : "show relatively little overall change"}{" "}
                  between {first.year} and {last.year}.
                </p>

                <div className="mt-5 rounded-xl border border-white/5 bg-black/20 p-4">
                  <p className="text-xs leading-relaxed text-zinc-500">
                    Calculated using linear regression of
                    annual average temperatures. This
                    describes the selected historical
                    period, not a future prediction or
                    proof of long-term climate change.
                  </p>
                </div>
              </div>
            )}

            {/* INTERACTIVE TEMPERATURE CHART */}
            <div className="rounded-xl border border-white/5 bg-[#0B100E] p-3 md:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-medium text-white">
                    Annual average temperature
                  </h3>

                  <p className="mt-1 text-xs text-zinc-500">
                    {city.name}, {city.country} · {startYear}–{endYear}
                  </p>
                </div>

                <span className="rounded-full bg-[#A3FF12]/10 px-3 py-1 text-xs text-[#A3FF12]">
                  {history.length} years
                </span>
              </div>

              <div className="relative mt-4">

                {/* TOOLTIP AREA */}
                <div className="relative h-[145px] sm:h-[155px]">
                  {!activeItem && (
                    <div className="absolute left-1/2 top-5 flex -translate-x-1/2 flex-col items-center gap-2 text-center">
                      <div className="rounded-full border border-white/10 bg-white/[0.03] p-2">
                        <Search
                          size={17}
                          className="text-[#A3FF12]"
                        />
                      </div>

                      <p className="text-xs text-zinc-500">
                        Explore a year
                      </p>

                      <p className="whitespace-nowrap text-[10px] text-zinc-600">
                        Hover or tap the graph
                      </p>
                    </div>
                  )}

                  {activeItem && (
                    <div
                      className="pointer-events-none absolute top-0 z-10 w-[170px] -translate-x-1/2 rounded-2xl border border-[#A3FF12]/30 bg-[#151D18] p-4 shadow-[0_12px_35px_rgba(0,0,0,0.5)]"
                      style={{
                        left: `clamp(85px, ${tooltipLeft}%, calc(100% - 85px))`,
                      }}
                      aria-live="polite"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-[9px] font-medium tracking-wider text-zinc-400">
                          ANNUAL AVERAGE
                        </p>

                        <span className="h-1.5 w-1.5 rounded-full bg-[#A3FF12]" />
                      </div>

                      <p className="mt-1 text-sm font-medium text-white">
                        {activeItem.year}
                      </p>

                      <p className="mt-2 text-2xl font-semibold tracking-tight text-[#A3FF12]">
                        {activeItem.temperature.toFixed(2)}°C
                      </p>

                      <div className="my-2 h-px bg-white/10" />

                      {activeDifference !== null ? (
                        <div>
                          <p
                            className={`text-sm font-medium ${
                              activeDifference > 0
                                ? "text-orange-400"
                                : activeDifference < 0
                                  ? "text-sky-400"
                                  : "text-zinc-400"
                            }`}
                          >
                            {activeDifference > 0
                              ? "↑ +"
                              : activeDifference < 0
                                ? "↓ "
                                : "— "}

                            {Math.abs(
                              activeDifference
                            ).toFixed(2)}°C
                          </p>

                          <p className="mt-1 text-[10px] text-zinc-500">
                            vs previous selected year
                          </p>
                        </div>
                      ) : (
                        <p className="text-[10px] text-zinc-500">
                          First selected year
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* SVG GRAPH */}
                <svg
                  ref={chartRef}
                  viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
                  className="w-full cursor-crosshair touch-pan-y rounded-lg outline-none focus-visible:ring-1 focus-visible:ring-[#A3FF12]/50"
                  role="group"
                  tabIndex={0}
                  aria-label={`Interactive annual temperature chart for ${city.name}. Use left and right arrow keys to explore years.`}
                  onPointerMove={(event) => {
                    if (event.pointerType !== "touch") {
                      handleChartPointer(event);
                    }
                  }}
                  onPointerDown={handleChartPointer}
                  onPointerLeave={(event) => {
                    if (event.pointerType !== "touch") {
                      setActiveYear(null);
                    }
                  }}
                  onPointerCancel={() =>
                    setActiveYear(null)
                  }
                  onKeyDown={handleChartKeyboard}
                  onBlur={(event) => {
                    if (
                      window.matchMedia(
                        "(hover: hover)"
                      ).matches
                    ) {
                      setActiveYear(null);
                    }
                  }}
                >
                  <defs>
                    <linearGradient
                      id={gradientId}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#A3FF12"
                        stopOpacity="0.25"
                      />

                      <stop
                        offset="100%"
                        stopColor="#A3FF12"
                        stopOpacity="0.01"
                      />
                    </linearGradient>
                  </defs>

                  {/* Grid */}
                  {Array.from(
                    { length: 5 },
                    (_, index) => {
                      const ratio = index / 4;

                      const y =
                        CHART_TOP +
                        ratio *
                          (CHART_BOTTOM - CHART_TOP);

                      const temp =
                        maxTemp -
                        ratio * (maxTemp - minTemp);

                      return (
                        <g key={index}>
                          <line
                            x1={CHART_LEFT}
                            x2={CHART_RIGHT}
                            y1={y}
                            y2={y}
                            stroke="#FFFFFF"
                            strokeOpacity="0.08"
                            strokeDasharray="4 4"
                          />

                          <text
                            x={CHART_LEFT - 10}
                            y={y + 4}
                            textAnchor="end"
                            fill="#71717A"
                            fontSize="11"
                          >
                            {temp.toFixed(1)}°
                          </text>
                        </g>
                      );
                    }
                  )}

                  {/* Gradient area */}
                  <polygon
                    points={areaPoints}
                    fill={`url(#${gradientId})`}
                  />

                  {/* Temperature line */}
                  <polyline
                    points={points}
                    fill="none"
                    stroke="#A3FF12"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />

                  {/* Active guide */}
                  {activeItem && (
                    <line
                      x1={getX(activeIndex)}
                      x2={getX(activeIndex)}
                      y1={CHART_TOP - 5}
                      y2={CHART_BOTTOM}
                      stroke="#A3FF12"
                      strokeOpacity="0.55"
                      strokeWidth="1.5"
                      strokeDasharray="5 5"
                      pointerEvents="none"
                    />
                  )}

                  {/* Data points */}
                  {history.map((item, index) => {
                    const isActive =
                      item.year === activeYear;

                    return (
                      <g key={item.year}>
                        {isActive && (
                          <>
                            <circle
                              cx={getX(index)}
                              cy={getY(item.temperature)}
                              r="22"
                              fill="#A3FF12"
                              opacity="0.06"
                              pointerEvents="none"
                            />

                            <circle
                              cx={getX(index)}
                              cy={getY(item.temperature)}
                              r="15"
                              fill="#A3FF12"
                              opacity="0.10"
                              pointerEvents="none"
                            />

                            <circle
                              cx={getX(index)}
                              cy={getY(item.temperature)}
                              r="10"
                              fill="#A3FF12"
                              opacity="0.22"
                              pointerEvents="none"
                            />
                          </>
                        )}

                        <circle
                          cx={getX(index)}
                          cy={getY(item.temperature)}
                          r={isActive ? 7 : 4.5}
                          fill="#A3FF12"
                          stroke={
                            isActive
                              ? "#FFFFFF"
                              : "#0B100E"
                          }
                          strokeWidth="2"
                          className="transition-[r] duration-150"
                          pointerEvents="none"
                        />

                        <text
                          x={getX(index)}
                          y="255"
                          textAnchor="middle"
                          fill={
                            isActive
                              ? "#A3FF12"
                              : "#A1A1AA"
                          }
                          fontSize={
                            isActive ? "12" : "10"
                          }
                          fontWeight={
                            isActive ? "600" : "400"
                          }
                          pointerEvents="none"
                        >
                          {item.year}
                        </text>
                      </g>
                    );
                  })}

                  {/* Full-width interaction area */}
                  <rect
                    x="0"
                    y="0"
                    width={CHART_WIDTH}
                    height={CHART_HEIGHT}
                    fill="transparent"
                  />
                </svg>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#A3FF12] opacity-40" />

                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#A3FF12]" />
                </span>

                <p className="text-xs text-zinc-500">
                  Hover or tap anywhere on the graph to explore.
                </p>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-zinc-600">
                Vertical scale is adjusted to highlight
                year-to-year temperature differences.
              </p>
            </div>

            {/* TEMPERATURE ANOMALIES */}
            <div className="rounded-2xl border border-white/5 bg-[#0B100E] p-5 md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs tracking-widest text-[#A3FF12]">
                    CLIMATE DEVIATION
                  </p>

                  <h3 className="mt-2 text-lg font-semibold text-white">
                    Temperature anomalies
                  </h3>

                  <p className="mt-1 text-sm text-zinc-500">
                    Difference from {START_YEAR}–{END_YEAR}{" "}
                    available-data average
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 px-4 py-2">
                  <p className="text-xs text-zinc-500">
                    Baseline average
                  </p>

                  <p className="mt-1 text-lg font-semibold text-white">
                    {baseline.toFixed(2)}°C
                  </p>
                </div>
              </div>

              {/* Legend */}
              <div className="mt-6 flex flex-wrap gap-5 text-xs text-zinc-400">
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-orange-400" />
                  Warmer than baseline
                </span>

                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-sky-400" />
                  Cooler than baseline
                </span>
              </div>

              {/* Anomaly bars */}
              <div className="mt-8 space-y-3">
                {anomalies.map((item) => {
                  const percentage =
                    (Math.abs(item.anomaly) /
                      maxAnomaly) *
                    50;

                  return (
                    <div
                      key={item.year}
                      className="group grid grid-cols-[42px_1fr_65px] items-center gap-3"
                    >
                      <span className="text-xs text-zinc-400">
                        {item.year}
                      </span>

                      <div className="relative h-7 rounded-md bg-white/[0.03]">
                        <div className="absolute left-1/2 top-0 h-full w-px bg-white/30" />

                        <div
                          title={`${item.year}: ${
                            item.anomaly > 0 ? "+" : ""
                          }${item.anomaly.toFixed(2)}°C`}
                          style={{
                            width: `${percentage}%`,
                            left:
                              item.anomaly >= 0
                                ? "50%"
                                : `${50 - percentage}%`,
                          }}
                          className={`absolute top-1 h-5 rounded-sm transition-all duration-500 ${
                            item.anomaly >= 0
                              ? "bg-orange-400/80 group-hover:bg-orange-400"
                              : "bg-sky-400/80 group-hover:bg-sky-400"
                          }`}
                        />
                      </div>

                      <span
                        className={`text-right text-xs font-medium ${
                          item.anomaly > 0
                            ? "text-orange-400"
                            : item.anomaly < 0
                              ? "text-sky-400"
                              : "text-zinc-400"
                        }`}
                      >
                        {item.anomaly > 0 ? "+" : ""}
                        {item.anomaly.toFixed(2)}°
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Explanation */}
              <div className="mt-7 rounded-xl border border-[#A3FF12]/10 bg-[#A3FF12]/[0.03] p-4">
                <p className="text-sm font-medium text-[#A3FF12]">
                  Why anomalies matter
                </p>

                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Temperature anomalies show how each year's
                  average differs from the full historical
                  baseline. Changing the year filter does
                  not change the baseline, making
                  comparisons consistent.
                </p>
              </div>
            </div>

            {/* ====================================== */}
            {/* WORKING DOWNLOAD CLIMATE REPORT */}
            {/* ====================================== */}

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#A3FF12]/20 bg-[#A3FF12]/[0.035] p-5 md:p-6">
              <div>
                <p className="text-xs font-medium tracking-widest text-[#A3FF12]">
                  TAKE YOUR DATA WITH YOU
                </p>

                <h3 className="mt-2 text-lg font-semibold text-white">
                  Download climate report
                </h3>

                <p className="mt-1 text-sm text-zinc-400">
                  Export {history.length} years of historical
                  temperature data for {city.name}.
                </p>

                <p className="mt-2 text-xs text-zinc-500">
                  CSV format · Excel compatible · {startYear}–{endYear}
                </p>
              </div>

              <button
                type="button"
                onClick={downloadClimateReport}
                disabled={!history.length}
                className="flex items-center gap-2 rounded-xl bg-[#A3FF12] px-5 py-3 text-sm font-semibold text-black transition hover:bg-[#B9FF55] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download size={18} />
                Download CSV
              </button>
            </div>

            {/* YEAR-BY-YEAR RECORDS */}
            <div className="overflow-hidden rounded-xl border border-white/5">
              <div className="flex items-center justify-between border-b border-white/5 px-4 py-4">
                <h3 className="text-sm font-medium text-white">
                  Historical records
                </h3>

                <span className="text-xs text-zinc-500">
                  {history.length} years
                </span>
              </div>

              <div className="grid grid-cols-2 bg-white/[0.03] px-4 py-3 text-xs font-medium uppercase tracking-wider text-zinc-400">
                <span>Year</span>

                <span className="text-right">
                  Average temperature
                </span>
              </div>

              {history.map((item, index) => {
                const previous = history[index - 1];

                const difference = previous
                  ? item.temperature -
                    previous.temperature
                  : 0;

                return (
                  <div
                    key={item.year}
                    className="grid grid-cols-2 border-t border-white/5 px-4 py-3 text-sm transition hover:bg-white/[0.02]"
                  >
                    <span className="text-zinc-300">
                      {item.year}
                    </span>

                    <div className="flex items-center justify-end gap-3">
                      {previous && (
                        <span
                          className={`text-xs ${
                            difference > 0
                              ? "text-orange-400"
                              : difference < 0
                                ? "text-sky-400"
                                : "text-zinc-500"
                          }`}
                        >
                          {difference > 0
                            ? "↑"
                            : difference < 0
                              ? "↓"
                              : "—"}

                          {Math.abs(
                            difference
                          ).toFixed(2)}°
                        </span>
                      )}

                      <span className="font-medium text-white">
                        {item.temperature.toFixed(2)}°C
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* SCIENTIFIC NOTE */}
            <div className="rounded-xl border border-[#A3FF12]/10 bg-[#A3FF12]/[0.025] p-4">
              <p className="text-sm leading-relaxed text-zinc-400">
                <span className="font-medium text-[#A3FF12]">
                  Why this matters:
                </span>{" "}
                Comparing annual temperatures helps us
                understand local climate variability. A
                warmer or cooler individual year does not
                alone establish a long-term climate trend.
                Longer records are needed for stronger
                conclusions.
              </p>

              <div className="mt-4 border-t border-white/5 pt-3">
                <p className="text-xs leading-relaxed text-zinc-500">
                  Source: Open-Meteo Historical Weather API.
                  Daily mean 2m air temperature averaged
                  by year.
                </p>

                <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                  Available period: {START_YEAR}–{END_YEAR}.
                  Selected period: {startYear}–{endYear}.
                </p>

                <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500">
                  <MapPin
                    size={12}
                    className="text-[#A3FF12]"
                  />
                  Location: {city.name}, {city.country}.
                </p>
              </div>
            </div>
          </div>
        )}
    </section>
  );
}