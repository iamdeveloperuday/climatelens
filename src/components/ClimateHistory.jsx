import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  TrendingUp,
  TrendingDown,
  Thermometer,
  Loader2,
  AlertCircle,
  MapPin,
  Search,
  X,
  CalendarDays,
  Download,
  Info,
} from "lucide-react";

import {
  getHistoricalClimate,
} from "../services/historicalClimate";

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

const CARD =
  "rounded-xl border border-white/5 bg-white/[0.02] p-4";

function getCityKey(city) {
  const latitude =
    city?.latitude ?? city?.lat;

  const longitude =
    city?.longitude ?? city?.lon;

  return `${latitude}_${longitude}`;
}

function calculateTrend(history) {
  if (history.length < 2) return null;

  const count = history.length;

  const meanYear =
    history.reduce(
      (sum, item) => sum + item.year,
      0
    ) / count;

  const meanTemperature =
    history.reduce(
      (sum, item) =>
        sum + item.temperature,
      0
    ) / count;

  let numerator = 0;
  let denominator = 0;

  history.forEach((item) => {
    const yearDifference =
      item.year - meanYear;

    numerator +=
      yearDifference *
      (item.temperature - meanTemperature);

    denominator += yearDifference ** 2;
  });

  if (!denominator) return null;

  const perDecade =
    (numerator / denominator) * 10;

  return {
    perDecade,

    direction:
      perDecade > 0.1
        ? "Warming"
        : perDecade < -0.1
          ? "Cooling"
          : "Stable",

    color:
      perDecade > 0.1
        ? "text-orange-400"
        : perDecade < -0.1
          ? "text-sky-400"
          : "text-zinc-300",
  };
}

function formatTemperature(value) {
  return Number.isFinite(value)
    ? `${value.toFixed(2)}°C`
    : "—";
}

function escapeCSV(value) {
  let text = String(value ?? "");

  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

export default function ClimateHistory({
  refreshVersion = 0,
}) {
  // ==========================================
  // SHARED CLIMATE DATA
  // ==========================================

  const [allHistory, setAllHistory] =
    useState([]);

  const [dataCityKey, setDataCityKey] =
    useState("");

  const [requestState, setRequestState] =
    useState({
      key: "",
      loading: true,
      error: "",
    });

  const lastRefreshRef =
    useRef(refreshVersion);

  // ==========================================
  // YEAR FILTERS
  // ==========================================

  const [startYear, setStartYear] =
    useState(START_YEAR);

  const [endYear, setEndYear] =
    useState(END_YEAR);

  // ==========================================
  // CITY SEARCH
  // ==========================================

  const [city, setCity] =
    useState(DEFAULT_CITY);

  const [search, setSearch] =
    useState("");

  const [suggestions, setSuggestions] =
    useState([]);

  const [searchLoading, setSearchLoading] =
    useState(false);

  const [searchError, setSearchError] =
    useState("");

  const [showSuggestions, setShowSuggestions] =
    useState(false);

  // ==========================================
  // INTERACTIVE CHART
  // ==========================================

  const [activeYear, setActiveYear] =
    useState(null);

  const searchRef = useRef(null);
  const chartRef = useRef(null);

  const gradientId = useId();

  const cityKey = getCityKey(city);

  const hasCurrentData =
    dataCityKey === cityKey &&
    allHistory.length > 0;

  const loading =
    requestState.key !== cityKey ||
    requestState.loading;

  const error =
    requestState.key === cityKey
      ? requestState.error
      : "";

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
      "pointerdown",
      handleClickOutside
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleClickOutside
      );
    };
  }, []);

  // ==========================================
  // DEBOUNCED CITY SEARCH
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    const query = search.trim();

    if (query.length < 2) {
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
          name: query,
          count: "5",
          language: "en",
          format: "json",
        });

        const response = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?${params}`,
          {
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error(
            "City search is unavailable."
          );
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          setSuggestions(
            data.results ?? []
          );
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
    const nextKey = getCityKey(location);

    setCity(location);

    setSearch("");
    setSuggestions([]);
    setSearchError("");
    setShowSuggestions(false);
    setActiveYear(null);

    if (nextKey !== cityKey) {
      setRequestState({
        key: nextKey,
        loading: true,
        error: "",
      });
    }
  }

  // ==========================================
  // OPTIMIZED HISTORICAL DATA
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    const currentKey = getCityKey(city);

    // Force a network refresh only when
    // the parent refresh button is pressed.
    const forceRefresh =
      lastRefreshRef.current !==
      refreshVersion;

    lastRefreshRef.current =
      refreshVersion;

    async function fetchHistory() {
      try {
        setRequestState({
          key: currentKey,
          loading: true,
          error: "",
        });

        setActiveYear(null);

        // Shared service:
        // - cache
        // - duplicate request protection
        // - rate limit handling
        // - request timeout
        const result =
          await getHistoricalClimate(
            city,
            controller.signal,
            {
              force: forceRefresh,
            }
          );

        if (controller.signal.aborted) {
          return;
        }

        setAllHistory(result.annual);

        setDataCityKey(currentKey);

        setRequestState({
          key: currentKey,
          loading: false,
          error: "",
        });
      } catch (error) {
        if (
          controller.signal.aborted ||
          error.name === "AbortError"
        ) {
          return;
        }

        // Do not erase successfully loaded data.
        setRequestState({
          key: currentKey,
          loading: false,

          error:
            error.message ||
            "Unable to load historical climate data.",
        });
      }
    }

    fetchHistory();

    return () => {
      controller.abort();
    };
  }, [city, refreshVersion]);

  // ==========================================
  // MEMOIZED CLIMATE CALCULATIONS
  // ==========================================

  const history = useMemo(() => {
    if (!hasCurrentData) return [];

    return allHistory.filter(
      (item) =>
        item.year >= startYear &&
        item.year <= endYear
    );
  }, [
    allHistory,
    hasCurrentData,
    startYear,
    endYear,
  ]);

  const statistics = useMemo(() => {
    if (!history.length) {
      return {
        first: null,
        last: null,
        highest: null,
        lowest: null,
        change: 0,
      };
    }

    const first = history[0];

    const last =
      history[history.length - 1];

    let highest = first;
    let lowest = first;

    history.forEach((item) => {
      if (
        item.temperature >
        highest.temperature
      ) {
        highest = item;
      }

      if (
        item.temperature <
        lowest.temperature
      ) {
        lowest = item;
      }
    });

    return {
      first,
      last,
      highest,
      lowest,

      change:
        last.temperature -
        first.temperature,
    };
  }, [history]);

  const {
    first,
    last,
    highest,
    lowest,
    change,
  } = statistics;

  // ==========================================
  // LINEAR REGRESSION
  // ==========================================

  const trend = useMemo(
    () => calculateTrend(history),
    [history]
  );

  // ==========================================
  // TEMPERATURE ANOMALIES
  // Fixed baseline: 2015–2025 available data
  // ==========================================

  const baseline = useMemo(() => {
    if (
      !hasCurrentData ||
      !allHistory.length
    ) {
      return 0;
    }

    return (
      allHistory.reduce(
        (sum, item) =>
          sum + item.temperature,
        0
      ) / allHistory.length
    );
  }, [allHistory, hasCurrentData]);

  const anomalies = useMemo(
    () =>
      history.map((item) => ({
        ...item,

        anomaly:
          item.temperature - baseline,
      })),
    [history, baseline]
  );

  const maxAnomaly = useMemo(
    () =>
      Math.max(
        0.5,
        ...anomalies.map((item) =>
          Math.abs(item.anomaly)
        )
      ),
    [anomalies]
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

  const chart = useMemo(() => {
    const temperatures = history.map(
      (item) => item.temperature
    );

    const minTemp = temperatures.length
      ? Math.min(...temperatures) - 0.5
      : 0;

    const maxTemp = temperatures.length
      ? Math.max(...temperatures) + 0.5
      : 1;

    function getX(index) {
      return (
        CHART_LEFT +
        (index /
          Math.max(history.length - 1, 1)) *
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

    return {
      minTemp,
      maxTemp,
      getX,
      getY,
      points,

      areaPoints:
        `${CHART_LEFT},${CHART_BOTTOM} ` +
        `${points} ` +
        `${CHART_RIGHT},${CHART_BOTTOM}`,
    };
  }, [history]);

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

    if (
      item &&
      item.year !== activeYear
    ) {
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
      setActiveYear(
        history[nextIndex].year
      );
    }
  }

  const tooltipLeft =
    activeIndex >= 0
      ? (
          Math.max(
            85,
            Math.min(
              CHART_WIDTH - 85,
              chart.getX(activeIndex)
            )
          ) / CHART_WIDTH
        ) * 100
      : 50;

  // ==========================================
  // DOWNLOAD CSV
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

        return [
          city.name,
          city.country,
          item.year,
          item.temperature.toFixed(2),

          previous
            ? (
                item.temperature -
                previous.temperature
              ).toFixed(2)
            : "",

          (
            item.temperature - baseline
          ).toFixed(2),
        ];
      }),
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

    const link = document.createElement("a");

    const fileCity = city.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    link.href = url;

    link.download =
      `climatelens-${fileCity}-${startYear}-${endYear}.csv`;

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
    <section className="min-w-0 rounded-2xl border border-white/[0.08] bg-[#101714] p-4 sm:p-5 md:p-6">

      {/* HEADER */}

      <header className="flex flex-wrap items-center justify-between gap-4">

        <div className="min-w-0">

          <p className="text-xs font-medium tracking-[0.2em] text-[#A3FF12]">
            HISTORICAL CLIMATE DATA
          </p>

          <h2 className="mt-2 text-xl font-semibold text-white md:text-2xl">
            Temperature through time
          </h2>

          <p className="mt-1 text-sm text-zinc-400">
            {city.name}, {city.country}
            {" · "}
            {startYear}–{endYear}
          </p>

        </div>

        {/* No individual refresh button.
            Temperature.jsx controls refreshing. */}

      </header>

      {/* ==================================== */}
      {/* CITY SEARCH */}
      {/* ==================================== */}

      <div
        ref={searchRef}
        className="relative mt-6"
      >

        <div className="flex min-h-12 items-center gap-3 rounded-xl border border-white/10 bg-[#0B100E] px-4 py-3 transition-colors focus-within:border-[#A3FF12]/50">

          <Search
            size={20}
            className="shrink-0 text-[#A3FF12]"
          />

          <input
            type="text"
            value={search}
            autoComplete="off"
            aria-label="Search city"
            aria-expanded={showSuggestions}
            onChange={(event) => {
              setSearch(event.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => {
              setShowSuggestions(true);
            }}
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
            className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-zinc-500"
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
              className="rounded-md p-1 text-zinc-500 transition-colors hover:text-white"
            >
              <X size={18} />
            </button>
          )}

        </div>

        <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500">

          <MapPin
            size={13}
            className="shrink-0 text-[#A3FF12]"
          />

          Currently exploring:
          {" "}
          {city.name}, {city.country}

        </p>

        {/* Search suggestions */}

        {showSuggestions &&
          suggestions.length > 0 && (

            <div className="absolute z-20 mt-2 max-h-72 w-full overflow-y-auto rounded-xl border border-white/10 bg-[#151C18] shadow-2xl">

              {suggestions.map((location) => (

                <button
                  key={
                    location.id ??
                    getCityKey(location)
                  }
                  type="button"
                  onClick={() =>
                    selectCity(location)
                  }
                  className="flex w-full items-center gap-3 border-b border-white/5 px-4 py-3 text-left transition-colors last:border-0 hover:bg-[#A3FF12]/10 focus:bg-[#A3FF12]/10"
                >

                  <div className="shrink-0 rounded-lg bg-[#A3FF12]/10 p-2">

                    <MapPin
                      size={18}
                      className="text-[#A3FF12]"
                    />

                  </div>

                  <div className="min-w-0">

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

      {/* ==================================== */}
      {/* YEAR FILTER */}
      {/* ==================================== */}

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
                className={`rounded-lg border px-4 py-2 text-xs font-medium transition-colors ${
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

                <option
                  key={year}
                  value={year}
                >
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

                <option
                  key={year}
                  value={year}
                >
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
            className="rounded-lg px-3 py-2 text-xs text-zinc-500 transition-colors hover:text-[#A3FF12]"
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

      {/* ==================================== */}
      {/* INITIAL LOADING */}
      {/* ==================================== */}

      {loading && !hasCurrentData && (

        <div
          role="status"
          aria-busy="true"
          className="flex min-h-72 flex-col items-center justify-center gap-4"
        >

          <div className="rounded-full bg-[#A3FF12]/10 p-4">

            <Loader2
              size={32}
              className="animate-spin text-[#A3FF12]"
            />

          </div>

          <p className="text-sm text-zinc-400">
            Analyzing historical climate data...
          </p>

          <p className="text-xs text-zinc-500">
            Loading 2015–2025 temperatures for {city.name}
          </p>

        </div>

      )}

      {/* ==================================== */}
      {/* BACKGROUND REFRESH STATUS */}
      {/* Existing data stays visible */}
      {/* ==================================== */}

      {loading && hasCurrentData && (

        <div
          role="status"
          className="mt-6 flex items-center gap-3 rounded-xl border border-[#A3FF12]/20 bg-[#A3FF12]/5 p-4 text-sm text-[#A3FF12]"
        >

          <Loader2
            size={19}
            className="shrink-0 animate-spin"
          />

          Refreshing historical data.
          Current records remain visible.

        </div>

      )}

      {/* ==================================== */}
      {/* FRIENDLY ERROR */}
      {/* ==================================== */}

      {!loading && error && (

        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 p-4"
        >

          <div className="flex items-start gap-3">

            <AlertCircle
              size={21}
              className="mt-0.5 shrink-0 text-red-400"
            />

            <div>

              <p className="text-sm font-medium text-red-400">
                Historical data temporarily unavailable
              </p>

              <p className="mt-1 text-sm leading-relaxed text-zinc-400">
                {error}
              </p>

              <p className="mt-2 text-xs text-zinc-500">
                Please use Refresh data at the top of the
                Temperature page after waiting.
              </p>

            </div>

          </div>

        </div>

      )}

      {/* Insufficient selected period */}

      {!loading &&
        hasCurrentData &&
        history.length < 2 && (

          <div className="mt-6 rounded-xl border border-white/10 p-4 text-sm text-zinc-400">

            Not enough available data for this period.
            Try selecting a wider year range.

          </div>

        )}

      {/* ==================================== */}
      {/* HISTORICAL DATA */}
      {/* ==================================== */}

      {hasCurrentData &&
        history.length > 1 && (

          <div className="mt-6 space-y-6">

            {/* ================================== */}
            {/* STATISTICS */}
            {/* ================================== */}

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">

              {/* Overall change */}

              <div className={CARD}>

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
                  {formatTemperature(change)}

                </p>

                <p className="mt-1 text-xs text-zinc-500">

                  {first.year} vs {last.year}
                  {" "}
                  annual averages

                </p>

              </div>

              {/* Warmest year */}

              <div className={CARD}>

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

                  {formatTemperature(
                    highest.temperature
                  )}
                  {" "}
                  annual average

                </p>

              </div>

              {/* Coolest year */}

              <div className={CARD}>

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

                  {formatTemperature(
                    lowest.temperature
                  )}
                  {" "}
                  annual average

                </p>

              </div>

            </div>

            {/* ================================== */}
            {/* DATA-DRIVEN TREND */}
            {/* ================================== */}

            {trend && (

              <div className="rounded-2xl border border-[#A3FF12]/20 bg-[#A3FF12]/[0.035] p-5 md:p-6">

                <div className="flex flex-wrap items-start justify-between gap-4">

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

                    {trend.perDecade > 0
                      ? "+"
                      : ""}

                    {formatTemperature(
                      trend.perDecade
                    )}

                  </p>

                  <p className="mt-1 text-sm text-zinc-500">
                    Estimated change per decade
                  </p>

                </div>

                <p className="mt-5 text-sm leading-relaxed text-zinc-300">

                  Historical annual averages for
                  {" "}

                  <span className="text-white">
                    {city.name}
                  </span>

                  {" "}

                  {trend.direction === "Warming"
                    ? "show an upward temperature trend"
                    : trend.direction === "Cooling"
                      ? "show a downward temperature trend"
                      : "show relatively little overall change"}

                  {" "}
                  between {first.year} and {last.year}.

                </p>

                <div className="mt-5 rounded-xl border border-white/5 bg-black/20 p-4">

                  <p className="text-xs leading-relaxed text-zinc-500">

                    Calculated using linear regression of
                    annual average temperatures. This
                    describes the selected historical period,
                    not a future prediction or proof of
                    long-term climate change.

                  </p>

                </div>

              </div>

            )}

            {/* ================================== */}
            {/* INTERACTIVE TEMPERATURE CHART */}
            {/* ================================== */}

            <div className="min-w-0 rounded-xl border border-white/5 bg-[#0B100E] p-3 md:p-5">

              <div className="flex flex-wrap items-center justify-between gap-3">

                <div>

                  <h3 className="text-sm font-medium text-white">
                    Annual average temperature
                  </h3>

                  <p className="mt-1 text-xs text-zinc-500">

                    {city.name}, {city.country}
                    {" · "}
                    {startYear}–{endYear}

                  </p>

                </div>

                <span className="rounded-full bg-[#A3FF12]/10 px-3 py-1 text-xs text-[#A3FF12]">

                  {history.length} years

                </span>

              </div>

              <div className="relative mt-4">

                {/* Tooltip area */}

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
                      aria-live="polite"
                      className="pointer-events-none absolute top-0 z-10 w-[170px] -translate-x-1/2 rounded-2xl border border-[#A3FF12]/30 bg-[#151D18] p-4 shadow-[0_12px_35px_rgba(0,0,0,0.5)]"
                      style={{
                        left: `clamp(85px, ${tooltipLeft}%, calc(100% - 85px))`,
                      }}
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

                        {formatTemperature(
                          activeItem.temperature
                        )}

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

                            {formatTemperature(
                              Math.abs(activeDifference)
                            )}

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

                {/* SVG graph */}

                <svg
                  ref={chartRef}
                  viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
                  className="block w-full cursor-crosshair touch-pan-y rounded-lg outline-none focus-visible:ring-1 focus-visible:ring-[#A3FF12]/50"
                  role="group"
                  tabIndex={0}
                  aria-label={`Interactive annual temperature chart for ${city.name}. Use left and right arrow keys to explore years.`}

                  onPointerMove={(event) => {
                    if (
                      event.pointerType !== "touch"
                    ) {
                      handleChartPointer(event);
                    }
                  }}

                  onPointerDown={handleChartPointer}

                  onPointerLeave={(event) => {
                    if (
                      event.pointerType !== "touch"
                    ) {
                      setActiveYear(null);
                    }
                  }}

                  onPointerCancel={() => {
                    setActiveYear(null);
                  }}

                  onKeyDown={handleChartKeyboard}

                  onBlur={() => {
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

                  {/* Horizontal grid */}

                  {Array.from(
                    { length: 5 },
                    (_, index) => {

                      const ratio = index / 4;

                      const y =
                        CHART_TOP +
                        ratio *
                          (CHART_BOTTOM - CHART_TOP);

                      const temperature =
                        chart.maxTemp -
                        ratio *
                          (
                            chart.maxTemp -
                            chart.minTemp
                          );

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

                            {temperature.toFixed(1)}°

                          </text>

                        </g>

                      );
                    }
                  )}

                  {/* Area */}

                  <polygon
                    points={chart.areaPoints}
                    fill={`url(#${gradientId})`}
                  />

                  {/* Temperature line */}

                  <polyline
                    points={chart.points}
                    fill="none"
                    stroke="#A3FF12"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />

                  {/* Active vertical guide */}

                  {activeItem && (

                    <line
                      x1={chart.getX(activeIndex)}
                      x2={chart.getX(activeIndex)}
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
                              cx={chart.getX(index)}
                              cy={chart.getY(
                                item.temperature
                              )}
                              r="22"
                              fill="#A3FF12"
                              opacity="0.06"
                            />

                            <circle
                              cx={chart.getX(index)}
                              cy={chart.getY(
                                item.temperature
                              )}
                              r="15"
                              fill="#A3FF12"
                              opacity="0.10"
                            />

                            <circle
                              cx={chart.getX(index)}
                              cy={chart.getY(
                                item.temperature
                              )}
                              r="10"
                              fill="#A3FF12"
                              opacity="0.22"
                            />

                          </>

                        )}

                        <circle
                          cx={chart.getX(index)}
                          cy={chart.getY(
                            item.temperature
                          )}
                          r={isActive ? 7 : 4.5}
                          fill="#A3FF12"
                          stroke={
                            isActive
                              ? "#FFFFFF"
                              : "#0B100E"
                          }
                          strokeWidth="2"
                        />

                        <text
                          x={chart.getX(index)}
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
                        >

                          {item.year}

                        </text>

                      </g>

                    );
                  })}

                  {/* Interaction layer */}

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

                <span className="h-2 w-2 rounded-full bg-[#A3FF12]" />

                <p className="text-xs text-zinc-500">
                  Hover, tap or use arrow keys to explore.
                </p>

              </div>

              <p className="mt-2 text-xs leading-relaxed text-zinc-600">

                Vertical scale is adjusted to highlight
                year-to-year temperature differences.

              </p>

            </div>

            {/* ================================== */}
            {/* TEMPERATURE ANOMALIES */}
            {/* ================================== */}

            <div className="rounded-2xl border border-white/5 bg-[#0B100E] p-4 sm:p-5 md:p-6">

              <div className="flex flex-wrap items-center justify-between gap-4">

                <div>

                  <p className="text-xs tracking-widest text-[#A3FF12]">
                    CLIMATE DEVIATION
                  </p>

                  <h3 className="mt-2 text-lg font-semibold text-white">
                    Temperature anomalies
                  </h3>

                  <p className="mt-1 text-sm text-zinc-500">

                    Difference from 2015–2025
                    {" "}
                    available-data average

                  </p>

                </div>

                <div className="rounded-xl border border-white/10 px-4 py-2">

                  <p className="text-xs text-zinc-500">
                    Baseline average
                  </p>

                  <p className="mt-1 text-lg font-semibold text-white">

                    {formatTemperature(baseline)}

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
                    (
                      Math.abs(item.anomaly) /
                      maxAnomaly
                    ) * 50;

                  return (

                    <div
                      key={item.year}
                      className="group grid grid-cols-[42px_minmax(0,1fr)_58px] items-center gap-2 sm:grid-cols-[42px_minmax(0,1fr)_65px] sm:gap-3"
                    >

                      <span className="text-xs text-zinc-400">
                        {item.year}
                      </span>

                      <div className="relative h-7 overflow-hidden rounded-md bg-white/[0.03]">

                        <div className="absolute left-1/2 top-0 h-full w-px bg-white/30" />

                        <div
                          title={`${item.year}: ${
                            item.anomaly > 0
                              ? "+"
                              : ""
                          }${formatTemperature(
                            item.anomaly
                          )}`}
                          style={{
                            width: `${percentage}%`,

                            left:
                              item.anomaly >= 0
                                ? "50%"
                                : `${50 - percentage}%`,
                          }}
                          className={`absolute top-1 h-5 rounded-sm ${
                            item.anomaly >= 0
                              ? "bg-orange-400/80 group-hover:bg-orange-400"
                              : "bg-sky-400/80 group-hover:bg-sky-400"
                          }`}
                        />

                      </div>

                      <span
                        className={`text-right text-xs font-medium tabular-nums ${
                          item.anomaly > 0
                            ? "text-orange-400"
                            : item.anomaly < 0
                              ? "text-sky-400"
                              : "text-zinc-400"
                        }`}
                      >

                        {item.anomaly > 0
                          ? "+"
                          : ""}

                        {item.anomaly.toFixed(2)}°

                      </span>

                    </div>

                  );
                })}

              </div>

              <div className="mt-7 rounded-xl border border-[#A3FF12]/10 bg-[#A3FF12]/[0.03] p-4">

                <p className="text-sm font-medium text-[#A3FF12]">
                  Why anomalies matter
                </p>

                <p className="mt-2 text-sm leading-relaxed text-zinc-400">

                  Temperature anomalies show how each
                  year's average differs from the full
                  available historical baseline.
                  Changing the year filter does not
                  change the baseline.

                </p>

              </div>

            </div>

            {/* ================================== */}
            {/* DOWNLOAD CLIMATE REPORT */}
            {/* ================================== */}

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#A3FF12]/20 bg-[#A3FF12]/[0.035] p-5 md:p-6">

              <div>

                <p className="text-xs font-medium tracking-widest text-[#A3FF12]">
                  TAKE YOUR DATA WITH YOU
                </p>

                <h3 className="mt-2 text-lg font-semibold text-white">
                  Download climate report
                </h3>

                <p className="mt-1 text-sm text-zinc-400">

                  Export {history.length} years of
                  historical temperature data for
                  {" "}
                  {city.name}.

                </p>

                <p className="mt-2 text-xs text-zinc-500">

                  CSV format · Excel compatible ·
                  {" "}
                  {startYear}–{endYear}

                </p>

              </div>

              <button
                type="button"
                onClick={downloadClimateReport}
                disabled={!history.length}
                className="flex min-h-11 items-center gap-2 rounded-xl bg-[#A3FF12] px-5 py-3 text-sm font-semibold text-black transition-colors hover:bg-[#B9FF55] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >

                <Download size={18} />

                Download CSV

              </button>

            </div>

            {/* ================================== */}
            {/* YEAR-BY-YEAR RECORDS */}
            {/* ================================== */}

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

                const previous =
                  history[index - 1];

                const difference = previous
                  ? item.temperature -
                    previous.temperature
                  : 0;

                return (

                  <div
                    key={item.year}
                    className="grid grid-cols-2 border-t border-white/5 px-4 py-3 text-sm transition-colors hover:bg-white/[0.02]"
                  >

                    <span className="text-zinc-300">
                      {item.year}
                    </span>

                    <div className="flex items-center justify-end gap-2 sm:gap-3">

                      {previous && (

                        <span
                          className={`text-xs tabular-nums ${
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

                      <span className="font-medium tabular-nums text-white">

                        {formatTemperature(
                          item.temperature
                        )}

                      </span>

                    </div>

                  </div>

                );

              })}

            </div>

            {/* ================================== */}
            {/* SCIENTIFIC NOTE */}
            {/* ================================== */}

            <div className="rounded-xl border border-[#A3FF12]/10 bg-[#A3FF12]/[0.025] p-4">

              <div className="flex items-center gap-2">

                <Info
                  size={17}
                  className="text-[#A3FF12]"
                />

                <p className="text-sm font-medium text-[#A3FF12]">
                  Why this matters
                </p>

              </div>

              <p className="mt-2 text-sm leading-relaxed text-zinc-400">

                Comparing annual temperatures helps us
                understand local climate variability.
                A warmer or cooler individual year does
                not alone establish a long-term climate
                trend. Longer records are needed for
                stronger conclusions.

              </p>

              <div className="mt-4 space-y-1 border-t border-white/5 pt-3">

                <p className="text-xs leading-relaxed text-zinc-500">

                  Source: Open-Meteo Historical Weather API.
                  Daily mean 2m air temperature averaged
                  by year.

                </p>

                <p className="text-xs leading-relaxed text-zinc-500">

                  Available period:
                  {" "}
                  {START_YEAR}–{END_YEAR}.

                  Selected period:
                  {" "}
                  {startYear}–{endYear}.

                </p>

                <p className="flex items-center gap-1.5 text-xs text-zinc-500">

                  <MapPin
                    size={12}
                    className="text-[#A3FF12]"
                  />

                  Location:
                  {" "}
                  {city.name}, {city.country}.

                </p>

              </div>

            </div>

          </div>

        )}

    </section>
  );
}