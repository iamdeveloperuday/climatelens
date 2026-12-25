import { useEffect, useId, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowLeftRight,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Globe2,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Thermometer,
  TrendingDown,
  TrendingUp,
  Minus,
} from "lucide-react";

/* =========================================
   CONFIGURATION
========================================= */

const START_YEAR = 2015;
const END_YEAR = 2025;

const CITIES = [
  { name: "Birgunj", country: "Nepal", lat: 27.01, lon: 84.88 },
  { name: "Kathmandu", country: "Nepal", lat: 27.72, lon: 85.32 },
  { name: "Delhi", country: "India", lat: 28.61, lon: 77.21 },
  { name: "Mumbai", country: "India", lat: 19.08, lon: 72.88 },
  { name: "Dhaka", country: "Bangladesh", lat: 23.81, lon: 90.41 },
  { name: "London", country: "United Kingdom", lat: 51.51, lon: -0.13 },
  { name: "New York", country: "USA", lat: 40.71, lon: -74.01 },
  { name: "Dubai", country: "UAE", lat: 25.2, lon: 55.27 },
  { name: "Tokyo", country: "Japan", lat: 35.68, lon: 139.69 },
  { name: "Sydney", country: "Australia", lat: -33.87, lon: 151.21 },
  { name: "Berlin", country: "Germany", lat: 52.52, lon: 13.41 },
  { name: "Singapore", country: "Singapore", lat: 1.35, lon: 103.82 },
];

const COLORS = ["#A3FF12", "#60A5FA"];

const RISK_LEVELS = {
  low: {
    label: "Low",
    color: "#A3FF12",
    background: "rgba(163,255,18,0.08)",
    border: "rgba(163,255,18,0.22)",
  },
  moderate: {
    label: "Moderate",
    color: "#FACC15",
    background: "rgba(250,204,21,0.08)",
    border: "rgba(250,204,21,0.22)",
  },
  high: {
    label: "High",
    color: "#FB923C",
    background: "rgba(251,146,60,0.08)",
    border: "rgba(251,146,60,0.22)",
  },
  veryHigh: {
    label: "Very high",
    color: "#F87171",
    background: "rgba(248,113,113,0.08)",
    border: "rgba(248,113,113,0.22)",
  },
};

/* =========================================
   HELPERS
========================================= */

function average(values) {
  const valid = values.filter(Number.isFinite);

  if (!valid.length) return null;

  return valid.reduce((sum, value) => sum + value, 0) / valid.length;
}

function formatTemperature(value) {
  return Number.isFinite(value)
    ? `${value.toFixed(1)}°C`
    : "N/A";
}

function formatSigned(value, digits = 1) {
  if (!Number.isFinite(value)) return "N/A";

  return `${value > 0 ? "+" : ""}${value.toFixed(digits)}°C`;
}

function formatRate(value) {
  if (!Number.isFinite(value)) return "N/A";

  return `${value > 0 ? "+" : ""}${value.toFixed(2)}°C/decade`;
}

function cityLabel(city) {
  return `${city.name}, ${city.country}`;
}

function calculateTrend(records) {
  if (records.length < 2) return null;

  const xMean = average(records.map((record) => record.year));
  const yMean = average(
    records.map((record) => record.temperature)
  );

  let numerator = 0;
  let denominator = 0;

  records.forEach((record) => {
    const x = record.year - xMean;
    const y = record.temperature - yMean;

    numerator += x * y;
    denominator += x * x;
  });

  if (!denominator) return null;

  return (numerator / denominator) * 10;
}

function getTrendLabel(trend) {
  if (!Number.isFinite(trend)) return "Insufficient data";
  if (trend > 0.1) return "Warming";
  if (trend < -0.1) return "Cooling";

  return "Stable";
}

function getTrendColor(trend) {
  if (!Number.isFinite(trend)) return "#A1A1AA";
  if (trend > 0.1) return "#FB923C";
  if (trend < -0.1) return "#60A5FA";

  return "#A3FF12";
}

/* =========================================
   HISTORICAL CLIMATE API
========================================= */

async function fetchClimateHistory(city, signal) {
  const params = new URLSearchParams({
    latitude: String(city.lat),
    longitude: String(city.lon),
    start_date: `${START_YEAR}-01-01`,
    end_date: `${END_YEAR}-12-31`,
    daily: "temperature_2m_mean",
    timezone: "auto",
  });

  const response = await fetch(
    `https://archive-api.open-meteo.com/v1/archive?${params}`,
    { signal }
  );

  if (!response.ok) {
    throw new Error(`Unable to load data for ${city.name}.`);
  }

  const data = await response.json();

  if (!data.daily?.time || !data.daily?.temperature_2m_mean) {
    throw new Error(`No historical data available for ${city.name}.`);
  }

  const grouped = {};

  data.daily.time.forEach((date, index) => {
    const temperature = data.daily.temperature_2m_mean[index];

    if (!Number.isFinite(temperature)) return;

    const year = Number(date.slice(0, 4));

    if (!grouped[year]) {
      grouped[year] = [];
    }

    grouped[year].push(temperature);
  });

  return Object.entries(grouped)
    .map(([year, temperatures]) => ({
      year: Number(year),
      temperature: average(temperatures),
    }))
    .filter((record) => Number.isFinite(record.temperature))
    .sort((a, b) => a.year - b.year);
}

/* =========================================
   STATISTICS
========================================= */

function buildCityStats(records) {
  const mean = average(
    records.map((record) => record.temperature)
  );

  const trend = calculateTrend(records);

  const baseline = average(
    records
      .filter((record) => record.year <= 2020)
      .map((record) => record.temperature)
  );

  const latest = records[records.length - 1];

  const anomaly =
    latest && Number.isFinite(baseline)
      ? latest.temperature - baseline
      : null;

  return {
    mean,
    trend,
    baseline,
    latest,
    anomaly,
    trendLabel: getTrendLabel(trend),
  };
}

/* =========================================
   SMART CLIMATE INSIGHTS
========================================= */

function generateClimateInsights(
  cityA,
  cityB,
  statsA,
  statsB
) {
  const insights = [];

  if (
    !Number.isFinite(statsA.mean) ||
    !Number.isFinite(statsB.mean)
  ) {
    return [
      {
        title: "Insufficient data",
        description:
          "Historical temperature records are required to generate comparison insights.",
        icon: AlertCircle,
        color: "#FACC15",
      },
    ];
  }

  const gap = Math.abs(statsA.mean - statsB.mean);

  const warmer =
    statsA.mean >= statsB.mean ? cityA : cityB;

  insights.push({
    title: `${warmer.name} is warmer`,
    description: `The selected-period average temperature difference is ${gap.toFixed(
      1
    )}°C between the two cities.`,
    icon: Thermometer,
    color: "#FB923C",
  });

  if (
    Number.isFinite(statsA.trend) &&
    Number.isFinite(statsB.trend)
  ) {
    const faster =
      statsA.trend >= statsB.trend ? cityA : cityB;

    const difference = Math.abs(
      statsA.trend - statsB.trend
    );

    insights.push({
      title: `${faster.name} has the higher trend`,
      description: `The estimated trend difference is ${difference.toFixed(
        2
      )}°C per decade during the selected period.`,
      icon: Activity,
      color: "#A3FF12",
    });

    if (statsA.trend > 0.1 && statsB.trend > 0.1) {
      insights.push({
        title: "Both cities show warming",
        description:
          "Both temperature records show an upward linear trend over the selected years.",
        icon: TrendingUp,
        color: "#FB923C",
      });
    } else if (
      statsA.trend < -0.1 &&
      statsB.trend < -0.1
    ) {
      insights.push({
        title: "Both cities show cooling",
        description:
          "Both temperature records show a downward linear trend over the selected years.",
        icon: TrendingDown,
        color: "#60A5FA",
      });
    } else if (
      Math.sign(statsA.trend) !== Math.sign(statsB.trend)
    ) {
      insights.push({
        title: "Different climate directions",
        description:
          "The selected records show different trend directions. Local climate variability can influence short historical periods.",
        icon: Globe2,
        color: "#C084FC",
      });
    }
  }

  insights.push({
    title: gap >= 5 ? "Noticeable temperature gap" : "Similar average temperatures",
    description:
      gap >= 5
        ? "Geography, elevation and regional climate can contribute to the observed temperature difference."
        : "The two cities have relatively close average temperatures in this selected period.",
    icon: Sparkles,
    color: "#60A5FA",
  });

  return insights;
}

/* =========================================
   NEW: CLIMATE RISK ENGINE
========================================= */

function calculateClimateRisk(stats) {
  const {
    mean,
    trend,
    anomaly,
    latest,
  } = stats;

  if (
    !Number.isFinite(mean) ||
    !Number.isFinite(trend) ||
    !Number.isFinite(anomaly) ||
    !latest
  ) {
    return {
      available: false,
      label: "Insufficient data",
      color: "#A1A1AA",
    };
  }

  /*
    Educational score out of 100.

    40 points: selected-period average temperature
    40 points: positive warming trend
    20 points: positive latest-year anomaly

    These are illustrative thresholds, not official
    scientific or public-health risk thresholds.
  */

  let temperatureScore = 0;

  if (mean >= 30) {
    temperatureScore = 40;
  } else if (mean >= 25) {
    temperatureScore = 30;
  } else if (mean >= 20) {
    temperatureScore = 20;
  } else if (mean >= 15) {
    temperatureScore = 10;
  } else {
    temperatureScore = 5;
  }

  let trendScore = 0;

  if (trend >= 0.8) {
    trendScore = 40;
  } else if (trend >= 0.5) {
    trendScore = 30;
  } else if (trend >= 0.2) {
    trendScore = 20;
  } else if (trend > 0.1) {
    trendScore = 10;
  } else {
    trendScore = 0;
  }

  let anomalyScore = 0;

  if (anomaly >= 2) {
    anomalyScore = 20;
  } else if (anomaly >= 1) {
    anomalyScore = 15;
  } else if (anomaly >= 0.5) {
    anomalyScore = 10;
  } else if (anomaly > 0) {
    anomalyScore = 5;
  } else {
    anomalyScore = 0;
  }

  const score =
    temperatureScore + trendScore + anomalyScore;

  let level;

  if (score >= 75) {
    level = RISK_LEVELS.veryHigh;
  } else if (score >= 50) {
    level = RISK_LEVELS.high;
  } else if (score >= 25) {
    level = RISK_LEVELS.moderate;
  } else {
    level = RISK_LEVELS.low;
  }

  const factors = [
    {
      label: "Average temperature",
      value: formatTemperature(mean),
      score: temperatureScore,
      max: 40,
      explanation:
        "Higher average temperatures receive more points.",
    },
    {
      label: "Warming trend",
      value: formatRate(trend),
      score: trendScore,
      max: 40,
      explanation:
        "Faster positive warming trends receive more points.",
    },
    {
      label: "Temperature anomaly",
      value: formatSigned(anomaly),
      score: anomalyScore,
      max: 20,
      explanation:
        `Difference between ${latest.year} and the fixed 2015–2020 baseline.`,
    },
  ];

  const dominantFactor = [...factors].sort(
    (a, b) =>
      b.score / b.max - a.score / a.max
  )[0];

  return {
    available: true,
    score,
    ...level,
    factors,
    dominantFactor,
    explanation:
      `${dominantFactor.label} is the largest proportional contributor to this educational score.`,
  };
}

/* =========================================
   SHARED UI
========================================= */

function SectionHeader({
  eyebrow,
  title,
  description,
  icon: Icon,
}) {
  return (
    <div className="flex items-start gap-4">
      <div className="rounded-2xl border border-[#A3FF12]/15 bg-[#A3FF12]/10 p-3 text-[#A3FF12]">
        <Icon size={23} />
      </div>

      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#A3FF12]">
          {eyebrow}
        </p>

        <h3 className="mt-1 text-xl font-semibold text-white">
          {title}
        </h3>

        <p className="mt-1 text-sm leading-relaxed text-zinc-400">
          {description}
        </p>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  description,
  color = "#A3FF12",
  icon: Icon,
}) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#0D1411] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-zinc-400">
          {title}
        </p>

        {Icon && (
          <Icon size={17} style={{ color }} />
        )}
      </div>

      <p
        className="mt-3 text-2xl font-semibold tracking-tight"
        style={{ color }}
      >
        {value}
      </p>

      {description && (
        <p className="mt-2 text-xs leading-relaxed text-zinc-500">
          {description}
        </p>
      )}
    </div>
  );
}

/* =========================================
   CITY SELECTOR
========================================= */

function CitySelector({
  label,
  city,
  onChange,
  color,
}) {
  const selectedValue = `${city.lat},${city.lon}`;

  return (
    <div className="min-w-0 space-y-2">
      <label className="flex items-center gap-2 text-xs font-medium text-zinc-400">
        <span
          className="h-2 w-2 rounded-full"
          style={{ background: color }}
        />

        {label}
      </label>

      <select
        value={selectedValue}
        onChange={(event) => {
          const selected = CITIES.find(
            (item) =>
              `${item.lat},${item.lon}` ===
              event.target.value
          );

          if (selected) onChange(selected);
        }}
        className="w-full rounded-xl border border-white/10 bg-[#101914] px-4 py-3 text-sm text-white outline-none transition focus:border-[#A3FF12]/60"
      >
        {CITIES.map((item) => (
          <option
            key={`${item.lat}-${item.lon}`}
            value={`${item.lat},${item.lon}`}
          >
            {cityLabel(item)}
          </option>
        ))}
      </select>
    </div>
  );
}

/* =========================================
   INTERACTIVE COMPARISON CHART
========================================= */

function ComparisonChart({
  records,
  cityA,
  cityB,
}) {
  const chartId = useId();
  const [activeIndex, setActiveIndex] = useState(null);

  const width = 800;
  const height = 340;

  const padding = {
    top: 28,
    right: 24,
    bottom: 42,
    left: 62,
  };

  const plotWidth =
    width - padding.left - padding.right;

  const plotHeight =
    height - padding.top - padding.bottom;

  const values = records.flatMap((record) =>
    [record.a, record.b].filter(Number.isFinite)
  );

  if (!values.length) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-white/10 text-sm text-zinc-500">
        No chart data available.
      </div>
    );
  }

  const min = Math.floor(Math.min(...values) - 2);
  const max = Math.ceil(Math.max(...values) + 2);

  const range = Math.max(1, max - min);

  const getX = (index) =>
    padding.left +
    (records.length === 1
      ? plotWidth / 2
      : (index / (records.length - 1)) *
        plotWidth);

  const getY = (value) =>
    padding.top +
    ((max - value) / range) * plotHeight;

  const createSegments = (key) => {
    const segments = [];
    let current = [];

    records.forEach((record, index) => {
      if (Number.isFinite(record[key])) {
        current.push(
          `${getX(index)},${getY(record[key])}`
        );
      } else if (current.length) {
        segments.push(current.join(" "));
        current = [];
      }
    });

    if (current.length) {
      segments.push(current.join(" "));
    }

    return segments;
  };

  const ticks = Array.from(
    { length: 6 },
    (_, index) => min + (range * index) / 5
  );

  const active =
    activeIndex !== null
      ? records[activeIndex]
      : null;

  const activeX =
    activeIndex !== null
      ? getX(activeIndex)
      : null;

  function updatePointer(event) {
    const rect =
      event.currentTarget.getBoundingClientRect();

    const localX =
      ((event.clientX - rect.left) / rect.width) *
      width;

    const ratio = Math.max(
      0,
      Math.min(
        1,
        (localX - padding.left) / plotWidth
      )
    );

    setActiveIndex(
      Math.round(ratio * (records.length - 1))
    );
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowRight") {
      event.preventDefault();

      setActiveIndex((current) =>
        Math.min(
          records.length - 1,
          (current ?? -1) + 1
        )
      );
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();

      setActiveIndex((current) =>
        Math.max(0, (current ?? 1) - 1)
      );
    }

    if (event.key === "Escape") {
      setActiveIndex(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-5 text-xs text-zinc-400">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#A3FF12]" />
          {cityA.name}
        </div>

        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#60A5FA]" />
          {cityB.name}
        </div>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-white/[0.06] bg-[#0A100D] p-2 sm:p-4">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full touch-pan-y"
          role="img"
          aria-label="Annual average temperature comparison chart"
          tabIndex={0}
          onPointerMove={updatePointer}
          onPointerLeave={() => setActiveIndex(null)}
          onKeyDown={handleKeyDown}
        >
          <defs>
            {COLORS.map((color, index) => (
              <filter
                key={color}
                id={`${chartId}-glow-${index}`}
                x="-50%"
                y="-50%"
                width="200%"
                height="200%"
              >
                <feGaussianBlur
                  stdDeviation="4"
                  result="blur"
                />

                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            ))}
          </defs>

          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={padding.left}
                x2={width - padding.right}
                y1={getY(tick)}
                y2={getY(tick)}
                stroke="white"
                strokeOpacity="0.08"
                strokeDasharray="4 5"
              />

              <text
                x={padding.left - 12}
                y={getY(tick) + 4}
                fill="#71717A"
                fontSize="12"
                textAnchor="end"
              >
                {tick.toFixed(1)}°
              </text>
            </g>
          ))}

          {records.map((record, index) => (
            <text
              key={record.year}
              x={getX(index)}
              y={height - 14}
              fill="#71717A"
              fontSize="11"
              textAnchor="middle"
            >
              {record.year}
            </text>
          ))}

          {["a", "b"].map((key, seriesIndex) =>
            createSegments(key).map(
              (points, index) => (
                <polyline
                  key={`${key}-${index}`}
                  points={points}
                  fill="none"
                  stroke={COLORS[seriesIndex]}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              )
            )
          )}

          {records.map((record, index) =>
            ["a", "b"].map((key, seriesIndex) =>
              Number.isFinite(record[key]) ? (
                <circle
                  key={`${record.year}-${key}`}
                  cx={getX(index)}
                  cy={getY(record[key])}
                  r={activeIndex === index ? 6 : 3}
                  fill={COLORS[seriesIndex]}
                  stroke="#0A100D"
                  strokeWidth="1.5"
                  filter={
                    activeIndex === index
                      ? `url(#${chartId}-glow-${seriesIndex})`
                      : undefined
                  }
                />
              ) : null
            )
          )}

          {active && (
            <>
              <line
                x1={activeX}
                x2={activeX}
                y1={padding.top}
                y2={height - padding.bottom}
                stroke="white"
                strokeOpacity="0.4"
                strokeDasharray="5 5"
              />

              <g
                transform={`translate(${Math.min(
                  Math.max(activeX - 90, 8),
                  width - 188
                )},${padding.top})`}
              >
                <rect
                  width="180"
                  height="85"
                  rx="10"
                  fill="#111B16"
                  stroke="#334139"
                />

                <text
                  x="12"
                  y="21"
                  fill="white"
                  fontSize="13"
                  fontWeight="600"
                >
                  {active.year}
                </text>

                <text
                  x="12"
                  y="45"
                  fill={COLORS[0]}
                  fontSize="12"
                >
                  {cityA.name}: {formatTemperature(active.a)}
                </text>

                <text
                  x="12"
                  y="67"
                  fill={COLORS[1]}
                  fontSize="12"
                >
                  {cityB.name}: {formatTemperature(active.b)}
                </text>
              </g>
            </>
          )}
        </svg>
      </div>

      <p className="text-xs text-zinc-500">
        Hover, touch, or focus the chart and use the arrow
        keys to explore individual years.
      </p>
    </div>
  );
}

/* =========================================
   SMART INSIGHT PANEL
========================================= */

function ClimateInsightsPanel({
  cityA,
  cityB,
  statsA,
  statsB,
}) {
  const insights = generateClimateInsights(
    cityA,
    cityB,
    statsA,
    statsB
  );

  return (
    <section className="space-y-5 rounded-3xl border border-[#A3FF12]/15 bg-[#A3FF12]/[0.035] p-5 sm:p-6">
      <SectionHeader
        eyebrow="Climate Intelligence"
        title="Smart Climate Insights"
        description="Automatic observations generated from the selected historical data."
        icon={Sparkles}
      />

      <div className="grid gap-3 md:grid-cols-2">
        {insights.map((insight, index) => {
          const Icon = insight.icon;

          return (
            <div
              key={`${insight.title}-${index}`}
              className="rounded-2xl border border-white/[0.08] bg-[#0D1511] p-4"
            >
              <div className="flex items-center gap-3">
                <Icon
                  size={19}
                  style={{ color: insight.color }}
                />

                <h4 className="text-sm font-semibold text-white">
                  {insight.title}
                </h4>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                {insight.description}
              </p>
            </div>
          );
        })}
      </div>

      <p className="text-xs leading-relaxed text-zinc-500">
        These insights are generated using transparent
        JavaScript rules and historical temperature data,
        not a generative AI model.
      </p>
    </section>
  );
}

/* =========================================
   NEW: RISK GAUGE
========================================= */

function RiskGauge({ risk }) {
  const radius = 62;
  const circumference = 2 * Math.PI * radius;

  const offset =
    circumference -
    (risk.score / 100) * circumference;

  return (
    <div className="relative h-44 w-44 shrink-0">
      <svg
        viewBox="0 0 160 160"
        className="h-full w-full -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.08"
          strokeWidth="10"
        />

        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke={risk.color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700"
          style={{
            filter: `drop-shadow(0 0 8px ${risk.color}55)`,
          }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className="text-4xl font-semibold tabular-nums"
          style={{ color: risk.color }}
        >
          {risk.score}
        </span>

        <span className="mt-1 text-xs text-zinc-500">
          OUT OF 100
        </span>
      </div>
    </div>
  );
}

/* =========================================
   NEW: RISK FACTOR ROW
========================================= */

function RiskFactor({ factor, color }) {
  const percentage =
    (factor.score / factor.max) * 100;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-zinc-300">
          {factor.label}
        </span>

        <span className="text-sm font-medium text-white">
          {factor.value}
        </span>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${percentage}%`,
            background: color,
          }}
        />
      </div>

      <div className="flex items-start justify-between gap-3">
        <p className="text-xs leading-relaxed text-zinc-500">
          {factor.explanation}
        </p>

        <span className="shrink-0 text-xs text-zinc-400">
          {factor.score}/{factor.max}
        </span>
      </div>
    </div>
  );
}

/* =========================================
   NEW: CITY RISK CARD
========================================= */

function CityRiskCard({ city, risk }) {
  if (!risk.available) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#0D1511] p-5">
        <h4 className="font-semibold text-white">
          {city.name}
        </h4>

        <div className="mt-5 flex items-center gap-2 text-zinc-400">
          <AlertCircle size={18} />
          Insufficient historical data
        </div>

        <p className="mt-3 text-xs text-zinc-500">
          Select at least two years with available
          temperature records.
        </p>
      </div>
    );
  }

  return (
    <div
      className="rounded-2xl border p-5 transition-all duration-500"
      style={{
        background: risk.background,
        borderColor: risk.border,
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="text-lg font-semibold text-white">
            {city.name}
          </h4>

          <p className="mt-1 text-xs text-zinc-400">
            {city.country}
          </p>
        </div>

        <span
          className="rounded-full px-3 py-1 text-xs font-semibold"
          style={{
            color: risk.color,
            background: `${risk.color}18`,
          }}
        >
          {risk.label}
        </span>
      </div>

      <div className="mt-3 flex justify-center">
        <RiskGauge risk={risk} />
      </div>

      <div className="space-y-5">
        {risk.factors.map((factor) => (
          <RiskFactor
            key={factor.label}
            factor={factor}
            color={risk.color}
          />
        ))}
      </div>

      <div className="mt-5 rounded-xl border border-white/[0.07] bg-black/20 p-3">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
          Main score contributor
        </p>

        <p className="mt-2 text-sm leading-relaxed text-zinc-300">
          {risk.explanation}
        </p>
      </div>
    </div>
  );
}

/* =========================================
   NEW: CLIMATE RISK INDICATOR PANEL
========================================= */

function ClimateRiskPanel({
  cityA,
  cityB,
  statsA,
  statsB,
}) {
  const riskA = calculateClimateRisk(statsA);
  const riskB = calculateClimateRisk(statsB);

  let comparison = "Not enough data to compare scores.";
  let ComparisonIcon = Minus;

  if (riskA.available && riskB.available) {
    if (riskA.score === riskB.score) {
      comparison =
        "Both cities have the same educational risk score.";
    } else {
      const higher =
        riskA.score > riskB.score ? cityA : cityB;

      const difference = Math.abs(
        riskA.score - riskB.score
      );

      comparison =
        `${higher.name} scores ${difference} points higher in this temperature-based indicator.`;

      ComparisonIcon = ArrowUpRight;
    }
  }

  return (
    <section className="space-y-6 rounded-3xl border border-white/[0.08] bg-[#0B120E] p-5 sm:p-6">
      <SectionHeader
        eyebrow="Climate Vulnerability Signal"
        title="Climate Risk Indicator"
        description="An educational temperature-based signal comparing historical conditions in both cities."
        icon={ShieldAlert}
      />

      {/* Score legend */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Object.entries(RISK_LEVELS).map(
          ([key, level], index) => {
            const ranges = [
              "0–24",
              "25–49",
              "50–74",
              "75–100",
            ];

            return (
              <div
                key={key}
                className="rounded-xl border px-3 py-3"
                style={{
                  borderColor: level.border,
                  background: level.background,
                }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      background: level.color,
                    }}
                  />

                  <span
                    className="text-xs font-semibold"
                    style={{ color: level.color }}
                  >
                    {level.label}
                  </span>
                </div>

                <p className="mt-2 text-xs text-zinc-500">
                  {ranges[index]} points
                </p>
              </div>
            );
          }
        )}
      </div>

      {/* City risk cards */}
      <div className="grid gap-4 lg:grid-cols-2">
        <CityRiskCard city={cityA} risk={riskA} />
        <CityRiskCard city={cityB} risk={riskB} />
      </div>

      {/* Comparison */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#A3FF12]/15 bg-[#A3FF12]/[0.05] p-4">
        <ComparisonIcon
          size={22}
          className="mt-0.5 shrink-0 text-[#A3FF12]"
        />

        <div>
          <h4 className="text-sm font-semibold text-white">
            Risk score comparison
          </h4>

          <p className="mt-1 text-sm leading-relaxed text-zinc-400">
            {comparison}
          </p>
        </div>
      </div>

      {/* Formula explanation */}
      <div className="space-y-4 rounded-2xl border border-white/[0.07] bg-[#0D1511] p-4">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-white">
          <Activity size={17} className="text-[#A3FF12]" />
          How is this calculated?
        </h4>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-white/[0.03] p-3">
            <p className="text-xs text-zinc-500">
              Average temperature
            </p>

            <p className="mt-2 text-xl font-semibold text-white">
              40%
            </p>
          </div>

          <div className="rounded-xl bg-white/[0.03] p-3">
            <p className="text-xs text-zinc-500">
              Warming trend
            </p>

            <p className="mt-2 text-xl font-semibold text-white">
              40%
            </p>
          </div>

          <div className="rounded-xl bg-white/[0.03] p-3">
            <p className="text-xs text-zinc-500">
              Latest-year anomaly
            </p>

            <p className="mt-2 text-xl font-semibold text-white">
              20%
            </p>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-zinc-500">
          The score uses illustrative thresholds applied to
          the selected-period average and linear warming
          trend, plus the latest selected year's difference
          from the fixed 2015–2020 baseline.
        </p>
      </div>

      {/* Transparency notice */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-400/15 bg-amber-400/[0.05] p-4">
        <AlertCircle
          size={18}
          className="mt-0.5 shrink-0 text-amber-400"
        />

        <p className="text-xs leading-relaxed text-zinc-400">
          <span className="font-semibold text-amber-400">
            Educational indicator only.
          </span>{" "}
          This is not an official climate-risk assessment.
          It does not measure humidity, heatwaves, flooding,
          air pollution, population exposure, or
          socioeconomic vulnerability. It should not be used
          for safety or policy decisions.
        </p>
      </div>
    </section>
  );
}

/* =========================================
   MAIN COMPONENT
========================================= */

export default function ClimateComparison() {
  const [cityA, setCityA] = useState(CITIES[0]);
  const [cityB, setCityB] = useState(CITIES[1]);

  const [startYear, setStartYear] =
    useState(START_YEAR);

  const [endYear, setEndYear] =
    useState(END_YEAR);

  const [history, setHistory] = useState({
    a: [],
    b: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const years = useMemo(
    () =>
      Array.from(
        { length: END_YEAR - START_YEAR + 1 },
        (_, index) => START_YEAR + index
      ),
    []
  );

  /* Fetch only when cities or refresh change.
     Changing year filters does not refetch. */

  useEffect(() => {
    const controller = new AbortController();

    async function loadData() {
      try {
        setLoading(true);
        setError("");

        const [dataA, dataB] = await Promise.all([
          fetchClimateHistory(cityA, controller.signal),
          fetchClimateHistory(cityB, controller.signal),
        ]);

        if (controller.signal.aborted) return;

        setHistory({
          a: dataA,
          b: dataB,
        });
      } catch (err) {
        if (err.name === "AbortError") return;

        setError(
          err.message || "Unable to load climate data."
        );

        setHistory({
          a: [],
          b: [],
        });
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => controller.abort();
  }, [cityA, cityB, refreshKey]);

  /* Selected records */

  const filteredA = useMemo(
    () =>
      history.a.filter(
        (record) =>
          record.year >= startYear &&
          record.year <= endYear
      ),
    [history.a, startYear, endYear]
  );

  const filteredB = useMemo(
    () =>
      history.b.filter(
        (record) =>
          record.year >= startYear &&
          record.year <= endYear
      ),
    [history.b, startYear, endYear]
  );

  /* Shared baseline:
     Always use full fetched 2015–2020 data,
     independent of the selected filter. */

  const statsA = useMemo(() => {
    const selected = buildCityStats(filteredA);

    const baseline = average(
      history.a
        .filter((record) => record.year <= 2020)
        .map((record) => record.temperature)
    );

    return {
      ...selected,
      baseline,
      anomaly:
        selected.latest && Number.isFinite(baseline)
          ? selected.latest.temperature - baseline
          : null,
    };
  }, [filteredA, history.a]);

  const statsB = useMemo(() => {
    const selected = buildCityStats(filteredB);

    const baseline = average(
      history.b
        .filter((record) => record.year <= 2020)
        .map((record) => record.temperature)
    );

    return {
      ...selected,
      baseline,
      anomaly:
        selected.latest && Number.isFinite(baseline)
          ? selected.latest.temperature - baseline
          : null,
    };
  }, [filteredB, history.b]);

  /* Merge city records by year */

  const comparisonRecords = useMemo(() => {
    const map = new Map();

    filteredA.forEach((record) => {
      map.set(record.year, {
        year: record.year,
        a: record.temperature,
        b: null,
      });
    });

    filteredB.forEach((record) => {
      const existing = map.get(record.year) || {
        year: record.year,
        a: null,
        b: null,
      };

      map.set(record.year, {
        ...existing,
        b: record.temperature,
      });
    });

    return [...map.values()]
      .sort((a, b) => a.year - b.year)
      .map((record) => ({
        ...record,
        difference:
          Number.isFinite(record.a) &&
          Number.isFinite(record.b)
            ? record.a - record.b
            : null,
      }));
  }, [filteredA, filteredB]);

  function swapCities() {
    const previousA = cityA;

    setCityA(cityB);
    setCityB(previousA);
  }

  function resetYears() {
    setStartYear(START_YEAR);
    setEndYear(END_YEAR);
  }

  const temperatureGap =
    Number.isFinite(statsA.mean) &&
    Number.isFinite(statsB.mean)
      ? Math.abs(statsA.mean - statsB.mean)
      : null;

  const warmerCity =
    Number.isFinite(statsA.mean) &&
    Number.isFinite(statsB.mean)
      ? statsA.mean >= statsB.mean
        ? cityA.name
        : cityB.name
      : "N/A";

  return (
    <div className="space-y-6">
      {/* ===================================
          HEADER
      =================================== */}

      <section className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <SectionHeader
            eyebrow="Planetary Exploration"
            title="Climate Comparison"
            description="Compare historical temperature patterns, warming trends and climate signals across two cities."
            icon={Globe2}
          />

          <button
            type="button"
            onClick={() =>
              setRefreshKey((current) => current + 1)
            }
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-xs text-zinc-300 transition hover:border-[#A3FF12]/40 hover:text-[#A3FF12] disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={loading ? "animate-spin" : ""}
            />

            Refresh
          </button>
        </div>

        {/* Controls */}

        <div className="space-y-5 rounded-3xl border border-white/[0.08] bg-[#0B120E] p-5 sm:p-6">
          <div className="grid items-end gap-4 md:grid-cols-[1fr_auto_1fr]">
            <CitySelector
              label="CITY A"
              city={cityA}
              onChange={setCityA}
              color={COLORS[0]}
            />

            <button
              type="button"
              onClick={swapCities}
              aria-label="Swap cities"
              className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 text-zinc-400 transition hover:rotate-180 hover:border-[#A3FF12]/40 hover:text-[#A3FF12]"
            >
              <ArrowLeftRight size={19} />
            </button>

            <CitySelector
              label="CITY B"
              city={cityB}
              onChange={setCityB}
              color={COLORS[1]}
            />
          </div>

          <div className="h-px bg-white/[0.07]" />

          {/* Year presets */}

          <div className="flex flex-wrap items-center gap-2">
            <CalendarDays
              size={17}
              className="mr-1 text-zinc-500"
            />

            <button
              type="button"
              onClick={resetYears}
              className={`rounded-lg px-3 py-2 text-xs transition ${
                startYear === START_YEAR &&
                endYear === END_YEAR
                  ? "bg-[#A3FF12] font-semibold text-black"
                  : "bg-white/[0.05] text-zinc-400 hover:text-white"
              }`}
            >
              Full history
            </button>

            <button
              type="button"
              onClick={() => {
                setStartYear(2020);
                setEndYear(END_YEAR);
              }}
              className={`rounded-lg px-3 py-2 text-xs transition ${
                startYear === 2020 &&
                endYear === END_YEAR
                  ? "bg-[#A3FF12] font-semibold text-black"
                  : "bg-white/[0.05] text-zinc-400 hover:text-white"
              }`}
            >
              Recent climate
            </button>

            <button
              type="button"
              onClick={resetYears}
              className="ml-auto flex items-center gap-1.5 text-xs text-zinc-500 transition hover:text-[#A3FF12]"
            >
              <RefreshCw size={13} />
              Reset
            </button>
          </div>

          {/* Custom years */}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-xs text-zinc-500">
                Start year
              </label>

              <select
                value={startYear}
                onChange={(event) => {
                  const year = Number(event.target.value);

                  setStartYear(year);

                  if (year > endYear) {
                    setEndYear(year);
                  }
                }}
                className="w-full rounded-xl border border-white/10 bg-[#101914] px-4 py-3 text-sm text-white outline-none focus:border-[#A3FF12]/50"
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs text-zinc-500">
                End year
              </label>

              <select
                value={endYear}
                onChange={(event) => {
                  const year = Number(event.target.value);

                  setEndYear(year);

                  if (year < startYear) {
                    setStartYear(year);
                  }
                }}
                className="w-full rounded-xl border border-white/10 bg-[#101914] px-4 py-3 text-sm text-white outline-none focus:border-[#A3FF12]/50"
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <p className="text-xs text-zinc-500">
            Analyzing {startYear}–{endYear}
          </p>
        </div>
      </section>

      {/* ===================================
          LOADING
      =================================== */}

      {loading && (
        <div
          role="status"
          className="flex min-h-72 flex-col items-center justify-center gap-4 rounded-3xl border border-white/[0.08] bg-[#0B120E]"
        >
          <Loader2
            size={34}
            className="animate-spin text-[#A3FF12]"
          />

          <div className="text-center">
            <p className="font-medium text-white">
              Analyzing historical climate
            </p>

            <p className="mt-2 text-sm text-zinc-500">
              Fetching temperature records for both cities...
            </p>
          </div>
        </div>
      )}

      {/* ===================================
          ERROR
      =================================== */}

      {!loading && error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-400/20 bg-red-400/[0.05] p-5"
        >
          <div className="flex items-center gap-3 text-red-400">
            <AlertCircle size={21} />

            <h3 className="font-semibold">
              Climate data unavailable
            </h3>
          </div>

          <p className="mt-3 text-sm text-zinc-400">
            {error}
          </p>

          <button
            type="button"
            onClick={() =>
              setRefreshKey((current) => current + 1)
            }
            className="mt-4 rounded-lg border border-red-400/30 px-4 py-2 text-xs text-red-300 transition hover:bg-red-400/10"
          >
            Try again
          </button>
        </div>
      )}

      {/* ===================================
          RESULTS
      =================================== */}

      {!loading && !error && (
        <>
          {/* Overview statistics */}

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title={`${cityA.name} average`}
              value={formatTemperature(statsA.mean)}
              description="Selected-period mean temperature"
              color={COLORS[0]}
              icon={Thermometer}
            />

            <StatCard
              title={`${cityB.name} average`}
              value={formatTemperature(statsB.mean)}
              description="Selected-period mean temperature"
              color={COLORS[1]}
              icon={Thermometer}
            />

            <StatCard
              title="Temperature gap"
              value={formatTemperature(temperatureGap)}
              description="Absolute average temperature difference"
              color="#FACC15"
              icon={Activity}
            />

            <StatCard
              title="Warmer city"
              value={warmerCity}
              description="Based on selected-period averages"
              icon={Globe2}
            />
          </div>

          {/* Comparison chart */}

          <section className="space-y-5 rounded-3xl border border-white/[0.08] bg-[#0B120E] p-5 sm:p-6">
            <SectionHeader
              eyebrow="Historical Analysis"
              title="Temperature Comparison"
              description="Annual average temperatures from the Open-Meteo historical climate archive."
              icon={Activity}
            />

            <ComparisonChart
              records={comparisonRecords}
              cityA={cityA}
              cityB={cityB}
            />
          </section>

          {/* Trend analysis */}

          <section className="space-y-5 rounded-3xl border border-white/[0.08] bg-[#0B120E] p-5 sm:p-6">
            <SectionHeader
              eyebrow="Climate Trend"
              title="Warming & Cooling Analysis"
              description="Estimated linear temperature trends for the selected period."
              icon={TrendingUp}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              {[cityA, cityB].map((city, index) => {
                const stats =
                  index === 0 ? statsA : statsB;

                const color =
                  getTrendColor(stats.trend);

                const Icon =
                  !Number.isFinite(stats.trend)
                    ? Minus
                    : stats.trend > 0.1
                    ? TrendingUp
                    : stats.trend < -0.1
                    ? TrendingDown
                    : Minus;

                return (
                  <div
                    key={`${city.lat}-${city.lon}-${index}`}
                    className="rounded-2xl border border-white/[0.08] bg-[#0D1511] p-5"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-white">
                        {city.name}
                      </h4>

                      <Icon size={22} style={{ color }} />
                    </div>

                    <p
                      className="mt-4 text-3xl font-semibold"
                      style={{ color }}
                    >
                      {formatRate(stats.trend)}
                    </p>

                    <p className="mt-2 text-sm text-zinc-400">
                      {stats.trendLabel}
                    </p>

                    <div className="mt-4 h-px bg-white/[0.07]" />

                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-xs text-zinc-500">
                        Latest-year anomaly
                      </span>

                      <span className="text-sm text-zinc-300">
                        {formatSigned(stats.anomaly)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="text-xs leading-relaxed text-zinc-500">
              Trends use linear regression and are expressed
              in degrees Celsius per decade. Short-period
              trends can be strongly affected by natural
              variability and should not be treated as
              long-term climate projections.
            </p>
          </section>

          {/* Smart insights */}

          <ClimateInsightsPanel
            cityA={cityA}
            cityB={cityB}
            statsA={statsA}
            statsB={statsB}
          />

          {/* NEW RISK INDICATOR */}

          <ClimateRiskPanel
            cityA={cityA}
            cityB={cityB}
            statsA={statsA}
            statsB={statsB}
          />

          {/* Historical records */}

          <section className="space-y-5 rounded-3xl border border-white/[0.08] bg-[#0B120E] p-5 sm:p-6">
            <SectionHeader
              eyebrow="Climate Dataset"
              title="Historical Records"
              description="Year-by-year temperature comparison."
              icon={CalendarDays}
            />

            <div className="overflow-x-auto rounded-xl border border-white/[0.07]">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="bg-white/[0.03] text-xs text-zinc-500">
                  <tr>
                    <th className="px-4 py-4 font-medium">
                      Year
                    </th>

                    <th className="px-4 py-4 font-medium">
                      {cityA.name}
                    </th>

                    <th className="px-4 py-4 font-medium">
                      {cityB.name}
                    </th>

                    <th className="px-4 py-4 font-medium">
                      Difference
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {comparisonRecords.map((record) => (
                    <tr
                      key={record.year}
                      className="border-t border-white/[0.05] transition hover:bg-white/[0.025]"
                    >
                      <td className="px-4 py-4 font-medium text-white">
                        {record.year}
                      </td>

                      <td className="px-4 py-4 text-[#A3FF12]">
                        {formatTemperature(record.a)}
                      </td>

                      <td className="px-4 py-4 text-[#60A5FA]">
                        {formatTemperature(record.b)}
                      </td>

                      <td className="px-4 py-4 text-zinc-400">
                        {formatSigned(record.difference)}
                      </td>
                    </tr>
                  ))}

                  {!comparisonRecords.length && (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-8 text-center text-zinc-500"
                      >
                        No records available for this period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-start gap-2 text-xs leading-relaxed text-zinc-500">
              <ArrowDownRight
                size={15}
                className="mt-0.5 shrink-0"
              />

              Difference = {cityA.name} temperature minus{" "}
              {cityB.name} temperature.
            </div>
          </section>

          {/* Data source */}

          <footer className="rounded-2xl border border-white/[0.06] bg-[#0B120E] p-4 text-xs leading-relaxed text-zinc-500">
            <div className="flex items-center gap-2 text-zinc-300">
              <Globe2 size={16} className="text-[#A3FF12]" />
              Historical climate data source
            </div>

            <p className="mt-2">
              Open-Meteo Historical Weather API. Annual
              averages are calculated from available daily
              mean temperatures. The anomaly baseline is
              fixed at 2015–2020.
            </p>
          </footer>
        </>
      )}
    </div>
  );
}