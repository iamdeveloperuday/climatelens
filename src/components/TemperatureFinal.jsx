import { useEffect, useMemo, useState } from "react";

import {
  Thermometer,
  Flame,
  Snowflake,
  CalendarDays,
  TrendingUp,
  TrendingDown,
  Minus,
  Download,
  FileText,
  Database,
  Loader2,
  AlertCircle,
  RefreshCw,
  GitCompare,
  Info,
} from "lucide-react";

const START_YEAR = 2015;
const END_YEAR = 2025;

const CITIES = [
  {
    name: "Birgunj",
    country: "Nepal",
    lat: 27.01,
    lon: 84.88,
  },
  {
    name: "Kathmandu",
    country: "Nepal",
    lat: 27.72,
    lon: 85.32,
  },
  {
    name: "Delhi",
    country: "India",
    lat: 28.61,
    lon: 77.21,
  },
  {
    name: "London",
    country: "United Kingdom",
    lat: 51.51,
    lon: -0.13,
  },
  {
    name: "New York",
    country: "United States",
    lat: 40.71,
    lon: -74.01,
  },
  {
    name: "Dubai",
    country: "United Arab Emirates",
    lat: 25.2,
    lon: 55.27,
  },
  {
    name: "Tokyo",
    country: "Japan",
    lat: 35.68,
    lon: 139.69,
  },
  {
    name: "Sydney",
    country: "Australia",
    lat: -33.87,
    lon: 151.21,
  },
  {
    name: "Paris",
    country: "France",
    lat: 48.86,
    lon: 2.35,
  },
  {
    name: "Beijing",
    country: "China",
    lat: 39.9,
    lon: 116.4,
  },
  {
    name: "Singapore",
    country: "Singapore",
    lat: 1.35,
    lon: 103.82,
  },
  {
    name: "Toronto",
    country: "Canada",
    lat: 43.65,
    lon: -79.38,
  },
];

const YEARS = Array.from(
  { length: END_YEAR - START_YEAR + 1 },
  (_, index) => START_YEAR + index
);

function formatTemperature(value) {
  if (!Number.isFinite(value)) return "—";

  return `${value.toFixed(2)}°C`;
}

function formatDate(date) {
  if (!date) return "—";

  return new Date(`${date}T00:00:00`).toLocaleDateString(
    "en-GB",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    }
  );
}

function formatRate(value) {
  if (!Number.isFinite(value)) return "—";

  return `${value > 0 ? "+" : ""}${value.toFixed(2)}°C/decade`;
}

function getAverage(values) {
  const valid = values.filter(Number.isFinite);

  if (!valid.length) return null;

  return valid.reduce(
    (sum, value) => sum + value,
    0
  ) / valid.length;
}

function calculateTrend(records) {
  if (records.length < 2) return null;

  const meanYear = getAverage(
    records.map((item) => item.year)
  );

  const meanTemperature = getAverage(
    records.map((item) => item.temperature)
  );

  let numerator = 0;
  let denominator = 0;

  records.forEach((item) => {
    numerator +=
      (item.year - meanYear) *
      (item.temperature - meanTemperature);

    denominator +=
      (item.year - meanYear) ** 2;
  });

  if (!denominator) return null;

  return (numerator / denominator) * 10;
}

function getTrendLabel(rate) {
  if (!Number.isFinite(rate)) {
    return "Insufficient data";
  }

  if (rate > 0.1) return "Warming";

  if (rate < -0.1) return "Cooling";

  return "Relatively stable";
}

function getTrendColor(rate) {
  if (!Number.isFinite(rate)) {
    return "text-zinc-400";
  }

  if (rate > 0.1) return "text-orange-400";

  if (rate < -0.1) return "text-sky-400";

  return "text-[#A3FF12]";
}

async function fetchTemperatureData(
  city,
  signal
) {
  const url = new URL(
    "https://archive-api.open-meteo.com/v1/archive"
  );

  url.search = new URLSearchParams({
    latitude: String(city.lat),
    longitude: String(city.lon),
    start_date: `${START_YEAR}-01-01`,
    end_date: `${END_YEAR}-12-31`,
    daily:
      "temperature_2m_mean,temperature_2m_max,temperature_2m_min",
    timezone: "auto",
  });

  const response = await fetch(url, {
    signal,
  });

  if (!response.ok) {
    throw new Error(
      `Unable to load ${city.name} temperature data.`
    );
  }

  const data = await response.json();

  const dates = data.daily?.time ?? [];
  const means =
    data.daily?.temperature_2m_mean ?? [];
  const maximums =
    data.daily?.temperature_2m_max ?? [];
  const minimums =
    data.daily?.temperature_2m_min ?? [];

  if (!dates.length) {
    throw new Error("No historical data available.");
  }

  const annualMap = new Map();
  const daily = [];

  dates.forEach((date, index) => {
    const year = Number(date.slice(0, 4));

    const mean = means[index];
    const maximum = maximums[index];
    const minimum = minimums[index];

    daily.push({
      date,
      year,
      mean,
      maximum,
      minimum,
    });

    if (!annualMap.has(year)) {
      annualMap.set(year, {
        year,
        temperatures: [],
      });
    }

    if (Number.isFinite(mean)) {
      annualMap
        .get(year)
        .temperatures.push(mean);
    }
  });

  const annual = Array.from(
    annualMap.values()
  )
    .map((item) => ({
      year: item.year,
      temperature: getAverage(
        item.temperatures
      ),
    }))
    .filter((item) =>
      Number.isFinite(item.temperature)
    )
    .sort((a, b) => a.year - b.year);

  if (!annual.length) {
    throw new Error(
      "Temperature records are incomplete."
    );
  }

  return {
    city,
    daily,
    annual,
  };
}

function getExtremes(
  daily,
  startYear,
  endYear
) {
  const selected = daily.filter(
    (item) =>
      item.year >= startYear &&
      item.year <= endYear
  );

  const hotDays = selected.filter((item) =>
    Number.isFinite(item.maximum)
  );

  const coldDays = selected.filter((item) =>
    Number.isFinite(item.minimum)
  );

  const hottest = hotDays.reduce(
    (best, item) =>
      !best || item.maximum > best.maximum
        ? item
        : best,
    null
  );

  const coldest = coldDays.reduce(
    (best, item) =>
      !best || item.minimum < best.minimum
        ? item
        : best,
    null
  );

  return {
    hottest,
    coldest,

    range:
      hottest && coldest
        ? hottest.maximum - coldest.minimum
        : null,
  };
}

function getClimateSummary(
  city,
  annual,
  extremes
) {
  if (!annual.length) {
    return {
      title: "No climate summary available",
      description:
        "Select a period with valid historical temperature records.",
    };
  }

  const average = getAverage(
    annual.map((item) => item.temperature)
  );

  const trend = calculateTrend(annual);
  const label = getTrendLabel(trend);

  const warmestYear = annual.reduce(
    (best, item) =>
      item.temperature > best.temperature
        ? item
        : best
  );

  const coolestYear = annual.reduce(
    (best, item) =>
      item.temperature < best.temperature
        ? item
        : best
  );

  const trendExplanation =
    !Number.isFinite(trend)
      ? "There are not enough annual records to calculate a trend."
      : trend > 0.1
        ? `The selected records show a warming tendency of ${formatRate(
            trend
          )}.`
        : trend < -0.1
          ? `The selected records show a cooling tendency of ${formatRate(
              trend
            )}.`
          : "The selected records show a relatively stable temperature tendency.";

  return {
    title: `${city.name}: ${label} temperature pattern`,

    description: `${city.name} recorded an estimated average temperature of ${formatTemperature(
      average
    )} during ${annual[0].year}–${
      annual[annual.length - 1].year
    }. ${trendExplanation} The warmest annual average was ${formatTemperature(
      warmestYear.temperature
    )} in ${
      warmestYear.year
    }, while the coolest annual average was ${formatTemperature(
      coolestYear.temperature
    )} in ${
      coolestYear.year
    }. ${
      extremes.hottest && extremes.coldest
        ? `Daily maximum and minimum temperatures ranged from ${formatTemperature(
            extremes.coldest.minimum
          )} to ${formatTemperature(
            extremes.hottest.maximum
          )}.`
        : ""
    }`,

    average,
    trend,
    warmestYear,
    coolestYear,
  };
}

function escapeCSV(value) {
  const text = String(value ?? "");

  if (
    text.includes(",") ||
    text.includes('"') ||
    text.includes("\n")
  ) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

function downloadCSV(filename, rows) {
  const csv = rows
    .map((row) =>
      row.map(escapeCSV).join(",")
    )
    .join("\n");

  const blob = new Blob(
    ["\uFEFF" + csv],
    {
      type: "text/csv;charset=utf-8;",
    }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);

  link.click();
  link.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

function StatCard({
  icon: Icon,
  label,
  value,
  description,
  color = "text-[#A3FF12]",
}) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#101714] p-5 transition-colors hover:border-white/15">
      <div className="flex items-center justify-between">
        <p className="text-xs text-zinc-400">
          {label}
        </p>

        <Icon size={19} className={color} />
      </div>

      <p className={`mt-4 text-2xl font-semibold ${color}`}>
        {value}
      </p>

      <p className="mt-2 text-xs leading-relaxed text-zinc-500">
        {description}
      </p>
    </div>
  );
}

function CitySelect({
  label,
  value,
  onChange,
}) {
  return (
    <label className="space-y-2">
      <span className="text-xs text-zinc-400">
        {label}
      </span>

      <select
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        className="w-full rounded-xl border border-white/10 bg-[#101714] px-4 py-3 text-sm text-white outline-none focus:border-[#A3FF12]/50"
      >
        {CITIES.map((city) => (
          <option
            key={city.name}
            value={city.name}
          >
            {city.name}, {city.country}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function TemperatureFinal() {
  const [cityName, setCityName] =
    useState("Birgunj");

  const [secondCityName, setSecondCityName] =
    useState("Kathmandu");

  const [startYear, setStartYear] =
    useState(START_YEAR);

  const [endYear, setEndYear] =
    useState(END_YEAR);

  const [cache, setCache] = useState({});

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [reloadKey, setReloadKey] =
    useState(0);

  const city = CITIES.find(
    (item) => item.name === cityName
  );

  const secondCity = CITIES.find(
    (item) => item.name === secondCityName
  );

  const primaryData = cache[cityName];

  const secondaryData =
    cache[secondCityName];

  useEffect(() => {
    const controller = new AbortController();

    const missingCities = [
      city,
      secondCity,
    ].filter(
      (item, index, array) =>
        item &&
        !cache[item.name] &&
        array.findIndex(
          (other) => other.name === item.name
        ) === index
    );

    if (!missingCities.length) {
      setLoading(false);
      setError("");
      return () => controller.abort();
    }

    async function loadData() {
      setLoading(true);
      setError("");

      try {
        const results = await Promise.all(
          missingCities.map((item) =>
            fetchTemperatureData(
              item,
              controller.signal
            )
          )
        );

        setCache((previous) => {
          const updated = { ...previous };

          results.forEach((result) => {
            updated[result.city.name] = result;
          });

          return updated;
        });
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(
            err.message ||
              "Unable to load historical temperatures."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => controller.abort();
  }, [
    cityName,
    secondCityName,
    reloadKey,
    cache,
  ]);

  const filteredAnnual = useMemo(
    () =>
      (primaryData?.annual ?? []).filter(
        (item) =>
          item.year >= startYear &&
          item.year <= endYear
      ),
    [primaryData, startYear, endYear]
  );

  const extremes = useMemo(
    () =>
      getExtremes(
        primaryData?.daily ?? [],
        startYear,
        endYear
      ),
    [primaryData, startYear, endYear]
  );

  const summary = useMemo(
    () =>
      getClimateSummary(
        city,
        filteredAnnual,
        extremes
      ),
    [city, filteredAnnual, extremes]
  );

  const comparisonRows = useMemo(() => {
    const first = new Map(
      (primaryData?.annual ?? []).map(
        (item) => [
          item.year,
          item.temperature,
        ]
      )
    );

    const second = new Map(
      (secondaryData?.annual ?? []).map(
        (item) => [
          item.year,
          item.temperature,
        ]
      )
    );

    return YEARS.filter(
      (year) =>
        year >= startYear &&
        year <= endYear
    )
      .map((year) => {
        const a = first.get(year);
        const b = second.get(year);

        return {
          year,
          first: a,
          second: b,

          difference:
            Number.isFinite(a) &&
            Number.isFinite(b)
              ? a - b
              : null,
        };
      })
      .filter(
        (item) =>
          Number.isFinite(item.first) ||
          Number.isFinite(item.second)
      );
  }, [
    primaryData,
    secondaryData,
    startYear,
    endYear,
  ]);

  const firstTrend = calculateTrend(
    comparisonRows
      .filter((item) =>
        Number.isFinite(item.first)
      )
      .map((item) => ({
        year: item.year,
        temperature: item.first,
      }))
  );

  const secondTrend = calculateTrend(
    comparisonRows
      .filter((item) =>
        Number.isFinite(item.second)
      )
      .map((item) => ({
        year: item.year,
        temperature: item.second,
      }))
  );

  const canExport =
    !loading &&
    !error &&
    comparisonRows.length > 0;

  function exportComparison() {
    if (!canExport) return;

    const rows = [
      [
        "Year",
        `${cityName} annual mean (C)`,
        `${secondCityName} annual mean (C)`,
        "Difference first minus second (C)",
      ],

      ...comparisonRows.map((item) => [
        item.year,

        Number.isFinite(item.first)
          ? item.first.toFixed(3)
          : "",

        Number.isFinite(item.second)
          ? item.second.toFixed(3)
          : "",

        Number.isFinite(item.difference)
          ? item.difference.toFixed(3)
          : "",
      ]),

      [],

      [
        "Trend per decade (C)",
        Number.isFinite(firstTrend)
          ? firstTrend.toFixed(3)
          : "",
        Number.isFinite(secondTrend)
          ? secondTrend.toFixed(3)
          : "",
      ],

      [],

      ["Data source", "Open-Meteo Historical Weather API"],
      ["Start year", startYear],
      ["End year", endYear],
      ["Generated", new Date().toISOString()],
      [
        "Note",
        "Historical weather estimates; educational use.",
      ],
    ];

    downloadCSV(
      `ClimateLens-${cityName}-${secondCityName}-${startYear}-${endYear}.csv`,
      rows
    );
  }

  function retryData() {
    setCache((previous) => {
      const updated = { ...previous };

      delete updated[cityName];
      delete updated[secondCityName];

      return updated;
    });

    setError("");
    setReloadKey((previous) => previous + 1);
  }

  function resetPeriod() {
    setStartYear(START_YEAR);
    setEndYear(END_YEAR);
  }

  const TrendIcon =
    !Number.isFinite(summary.trend)
      ? Minus
      : summary.trend > 0.1
        ? TrendingUp
        : summary.trend < -0.1
          ? TrendingDown
          : Minus;

  return (
    <section className="space-y-6">

      {/* Final temperature intelligence header */}

      <div className="rounded-3xl border border-[#A3FF12]/15 bg-[#101714] p-6 md:p-8">

        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">

          <div>
            <p className="text-xs font-medium tracking-[0.2em] text-[#A3FF12]">
              EXTENDED CLIMATE INTELLIGENCE
            </p>

            <h2 className="mt-3 text-2xl font-semibold text-white md:text-3xl">
              Temperature Extremes & Reports
            </h2>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-400">
              Explore historical daily temperature extremes,
              automatically generated climate summaries,
              scientific methodology and downloadable
              city comparison reports.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-[#A3FF12]/15 bg-[#A3FF12]/5 px-4 py-3">

            <Database
              size={20}
              className="text-[#A3FF12]"
            />

            <div>
              <p className="text-sm font-medium text-white">
                Open-Meteo
              </p>

              <p className="text-xs text-zinc-500">
                Historical weather data
              </p>
            </div>

          </div>
        </div>

        {/* Controls */}

        <div className="mt-7 grid gap-4 md:grid-cols-4">

          <CitySelect
            label="Primary city"
            value={cityName}
            onChange={setCityName}
          />

          <CitySelect
            label="Comparison city"
            value={secondCityName}
            onChange={setSecondCityName}
          />

          <label className="space-y-2">

            <span className="text-xs text-zinc-400">
              Start year
            </span>

            <select
              value={startYear}
              onChange={(event) => {
                const value = Number(
                  event.target.value
                );

                setStartYear(value);

                if (value > endYear) {
                  setEndYear(value);
                }
              }}
              className="w-full rounded-xl border border-white/10 bg-[#101714] px-4 py-3 text-sm text-white outline-none focus:border-[#A3FF12]/50"
            >
              {YEARS.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>

          </label>

          <label className="space-y-2">

            <span className="text-xs text-zinc-400">
              End year
            </span>

            <select
              value={endYear}
              onChange={(event) => {
                const value = Number(
                  event.target.value
                );

                setEndYear(value);

                if (value < startYear) {
                  setStartYear(value);
                }
              }}
              className="w-full rounded-xl border border-white/10 bg-[#101714] px-4 py-3 text-sm text-white outline-none focus:border-[#A3FF12]/50"
            >
              {YEARS.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>

          </label>

        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">

          <button
            type="button"
            onClick={resetPeriod}
            className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-xs text-zinc-400 transition hover:border-[#A3FF12]/30 hover:text-[#A3FF12]"
          >
            <RefreshCw size={14} />

            Reset period
          </button>

          <span className="text-xs text-zinc-500">
            {startYear} — {endYear}
          </span>

        </div>
      </div>

      {/* Loading */}

      {loading && (
        <div className="flex min-h-48 flex-col items-center justify-center gap-4 rounded-2xl border border-white/[0.08] bg-[#101714]">

          <Loader2
            size={32}
            className="animate-spin text-[#A3FF12]"
          />

          <p className="text-sm text-zinc-400">
            Analysing historical daily temperatures...
          </p>

        </div>
      )}

      {/* Error */}

      {error && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6">

          <div className="flex items-start gap-3">

            <AlertCircle
              size={22}
              className="shrink-0 text-red-400"
            />

            <div>

              <h3 className="font-medium text-red-400">
                Unable to load climate records
              </h3>

              <p className="mt-2 text-sm text-zinc-400">
                {error}
              </p>

              <button
                type="button"
                onClick={retryData}
                className="mt-4 flex items-center gap-2 rounded-xl border border-red-500/20 px-4 py-2 text-xs text-red-400 transition hover:bg-red-500/10"
              >
                <RefreshCw size={14} />

                Try again
              </button>

            </div>
          </div>
        </div>
      )}

      {/* Results */}

      {!loading && !error && primaryData && (

        <>

          {/* Temperature extremes */}

          <div className="space-y-4">

            <div className="flex items-center gap-3">

              <div className="rounded-xl bg-orange-500/10 p-3">

                <Thermometer
                  size={22}
                  className="text-orange-400"
                />

              </div>

              <div>

                <h3 className="text-lg font-semibold text-white">
                  Historical Temperature Extremes
                </h3>

                <p className="text-xs text-zinc-500">
                  {cityName} · {startYear}–{endYear}
                </p>

              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">

              <StatCard
                icon={Flame}
                label="Highest daily maximum"
                value={formatTemperature(
                  extremes.hottest?.maximum
                )}
                description={formatDate(
                  extremes.hottest?.date
                )}
                color="text-orange-400"
              />

              <StatCard
                icon={Snowflake}
                label="Lowest daily minimum"
                value={formatTemperature(
                  extremes.coldest?.minimum
                )}
                description={formatDate(
                  extremes.coldest?.date
                )}
                color="text-sky-400"
              />

              <StatCard
                icon={Thermometer}
                label="Recorded temperature range"
                value={formatTemperature(
                  extremes.range
                )}
                description="Difference between highest and lowest daily extremes"
              />

            </div>

          </div>

          {/* Automated climate summary */}

          <div className="rounded-2xl border border-[#A3FF12]/15 bg-[#A3FF12]/[0.035] p-6">

            <div className="flex items-start gap-4">

              <div className="rounded-xl bg-[#A3FF12]/10 p-3">

                <FileText
                  size={24}
                  className="text-[#A3FF12]"
                />

              </div>

              <div className="flex-1">

                <p className="text-xs tracking-[0.15em] text-[#A3FF12]">
                  AUTOMATED CLIMATE SUMMARY
                </p>

                <h3 className="mt-3 text-xl font-semibold text-white">
                  {summary.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-zinc-300">
                  {summary.description}
                </p>

              </div>
            </div>

            <div className="mt-6 grid gap-3 border-t border-white/[0.08] pt-5 md:grid-cols-3">

              <div>

                <p className="text-xs text-zinc-500">
                  Period average
                </p>

                <p className="mt-2 text-lg font-semibold text-white">
                  {formatTemperature(
                    summary.average
                  )}
                </p>

              </div>

              <div>

                <p className="text-xs text-zinc-500">
                  Temperature trend
                </p>

                <div className="mt-2 flex items-center gap-2">

                  <TrendIcon
                    size={18}
                    className={getTrendColor(
                      summary.trend
                    )}
                  />

                  <span
                    className={`text-lg font-semibold ${getTrendColor(
                      summary.trend
                    )}`}
                  >
                    {getTrendLabel(summary.trend)}
                  </span>

                </div>

              </div>

              <div>

                <p className="text-xs text-zinc-500">
                  Estimated change per decade
                </p>

                <p
                  className={`mt-2 text-lg font-semibold ${getTrendColor(
                    summary.trend
                  )}`}
                >
                  {formatRate(summary.trend)}
                </p>

              </div>

            </div>

            <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-zinc-500">

              <Info size={14} className="mt-0.5 shrink-0" />

              Generated using transparent JavaScript rules
              and historical records, not a generative AI
              model or a future climate prediction.

            </p>

          </div>

          {/* Comparison report */}

          <div className="rounded-2xl border border-white/[0.08] bg-[#101714] p-6">

            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

              <div className="flex items-center gap-4">

                <div className="rounded-xl bg-[#A3FF12]/10 p-3">

                  <GitCompare
                    size={23}
                    className="text-[#A3FF12]"
                  />

                </div>

                <div>

                  <h3 className="text-lg font-semibold text-white">
                    Climate Comparison Report
                  </h3>

                  <p className="mt-1 text-xs text-zinc-500">
                    {cityName} vs {secondCityName} ·
                    {startYear}–{endYear}
                  </p>

                </div>
              </div>

              <button
                type="button"
                onClick={exportComparison}
                disabled={!canExport}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#A3FF12] px-5 py-3 text-sm font-semibold text-black transition hover:bg-[#b5ff47] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Download size={18} />

                Download CSV Report
              </button>

            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">

              <div className="rounded-xl border border-white/[0.08] p-4">

                <p className="text-xs text-zinc-500">
                  {cityName} trend
                </p>

                <p
                  className={`mt-2 text-xl font-semibold ${getTrendColor(
                    firstTrend
                  )}`}
                >
                  {formatRate(firstTrend)}
                </p>

              </div>

              <div className="rounded-xl border border-white/[0.08] p-4">

                <p className="text-xs text-zinc-500">
                  {secondCityName} trend
                </p>

                <p
                  className={`mt-2 text-xl font-semibold ${getTrendColor(
                    secondTrend
                  )}`}
                >
                  {formatRate(secondTrend)}
                </p>

              </div>

            </div>

            <div className="mt-6 overflow-x-auto">

              <table className="w-full min-w-[550px] text-left text-sm">

                <thead>

                  <tr className="border-b border-white/10 text-xs text-zinc-500">

                    <th className="pb-3 font-medium">
                      Year
                    </th>

                    <th className="pb-3 font-medium">
                      {cityName}
                    </th>

                    <th className="pb-3 font-medium">
                      {secondCityName}
                    </th>

                    <th className="pb-3 text-right font-medium">
                      Difference
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {comparisonRows.map((item) => (

                    <tr
                      key={item.year}
                      className="border-b border-white/[0.05] text-zinc-300"
                    >

                      <td className="py-3">
                        {item.year}
                      </td>

                      <td className="py-3 text-[#A3FF12]">
                        {formatTemperature(item.first)}
                      </td>

                      <td className="py-3 text-sky-400">
                        {formatTemperature(item.second)}
                      </td>

                      <td className="py-3 text-right text-zinc-400">
                        {formatTemperature(
                          item.difference
                        )}
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

            <p className="mt-4 text-xs text-zinc-500">
              Difference = {cityName} minus {secondCityName}.
              Negative values indicate the first city
              was cooler for that year.
            </p>

          </div>

        </>

      )}

      {/* Data methodology */}

      <div className="rounded-2xl border border-white/[0.08] bg-[#101714] p-6">

        <div className="flex items-center gap-4">

          <div className="rounded-xl bg-[#A3FF12]/10 p-3">

            <Database
              size={24}
              className="text-[#A3FF12]"
            />

          </div>

          <div>

            <h3 className="text-lg font-semibold text-white">
              Data & Scientific Methodology
            </h3>

            <p className="text-xs text-zinc-500">
              Understanding how ClimateLens calculates its results
            </p>

          </div>

        </div>

        <div className="mt-6 grid gap-3 md:grid-cols-2">

          <div className="rounded-xl border border-white/[0.06] p-4">

            <h4 className="text-sm font-medium text-white">
              01 — Data source
            </h4>

            <p className="mt-2 text-xs leading-6 text-zinc-400">
              Historical daily 2-metre air temperature
              data is retrieved from Open-Meteo using
              each city's latitude and longitude.
            </p>

          </div>

          <div className="rounded-xl border border-white/[0.06] p-4">

            <h4 className="text-sm font-medium text-white">
              02 — Annual average
            </h4>

            <p className="mt-2 text-xs leading-6 text-zinc-400">
              Daily mean temperatures are averaged
              within each calendar year. The summary
              then averages the available annual means.
            </p>

          </div>

          <div className="rounded-xl border border-white/[0.06] p-4">

            <h4 className="text-sm font-medium text-white">
              03 — Temperature trend
            </h4>

            <p className="mt-2 text-xs leading-6 text-zinc-400">
              Ordinary linear regression estimates
              the annual temperature change.
              The slope is multiplied by 10 to express
              the estimated change per decade.
            </p>

          </div>

          <div className="rounded-xl border border-white/[0.06] p-4">

            <h4 className="text-sm font-medium text-white">
              04 — Daily extremes
            </h4>

            <p className="mt-2 text-xs leading-6 text-zinc-400">
              The hottest and coldest records use
              the highest daily maximum and lowest
              daily minimum within the selected period.
            </p>

          </div>

          <div className="rounded-xl border border-white/[0.06] p-4">

            <h4 className="text-sm font-medium text-white">
              05 — Trend classification
            </h4>

            <p className="mt-2 text-xs leading-6 text-zinc-400">
              Warming: above +0.1°C per decade.
              Cooling: below −0.1°C per decade.
              Between these thresholds: relatively
              stable. These are project-defined
              interpretation thresholds.
            </p>

          </div>

          <div className="rounded-xl border border-white/[0.06] p-4">

            <h4 className="text-sm font-medium text-white">
              06 — Limitations
            </h4>

            <p className="mt-2 text-xs leading-6 text-zinc-400">
              Results represent historical estimates
              for geographic coordinates, not necessarily
              official station records. Short-term trends
              do not establish long-term climate change
              or predict future temperatures.
            </p>

          </div>

        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-5">

          <p className="flex items-center gap-2 text-xs text-zinc-500">

            <CalendarDays size={15} />

            Historical analysis: {START_YEAR}–{END_YEAR}

          </p>

          <a
            href="https://open-meteo.com/en/docs/historical-weather-api"
            target="_blank"
            rel="noreferrer"
            className="text-xs text-[#A3FF12] transition hover:underline"
          >
            View official data documentation ↗
          </a>

        </div>

      </div>

    </section>
  );
}