import {
  Wind,
  Activity,
  Info,
} from "lucide-react";

function getAirQuality(aqi) {
  if (!Number.isFinite(aqi) || aqi < 0) {
    return {
      label: "Unavailable",
      color: "#71717A",
      message:
        "Air quality information is unavailable.",
    };
  }

  const value = Math.round(aqi);

  if (value <= 50) {
    return {
      label: "Good",
      color: "#A3FF12",
      message:
        "Air quality is generally satisfactory.",
    };
  }

  if (value <= 100) {
    return {
      label: "Moderate",
      color: "#FACC15",
      message:
        "Air quality is acceptable, but some sensitive people may experience effects.",
    };
  }

  if (value <= 150) {
    return {
      label: "Unhealthy for sensitive groups",
      color: "#FB923C",
      message:
        "Sensitive groups should consider reducing prolonged outdoor exertion.",
    };
  }

  if (value <= 200) {
    return {
      label: "Unhealthy",
      color: "#F87171",
      message:
        "Consider reducing prolonged outdoor exertion, especially if you are sensitive.",
    };
  }

  if (value <= 300) {
    return {
      label: "Very unhealthy",
      color: "#C084FC",
      message:
        "Consider avoiding prolonged outdoor exertion.",
    };
  }

  return {
    label: "Hazardous",
    color: "#FB7185",
    message:
      "Avoid outdoor exertion and follow local health guidance.",
  };
}

const SCALE = [
  "#A3FF12",
  "#FACC15",
  "#FB923C",
  "#F87171",
  "#C084FC",
  "#FB7185",
];

export default function AirQualityCard({
  aqi,
  pm25,
  city,
  loading,
}) {
  const validAQI =
    Number.isFinite(aqi) && aqi >= 0;

  const quality = getAirQuality(aqi);

  const percentage = validAQI
    ? Math.max(
        0,
        Math.min(aqi / 300, 1)
      )
    : 0;

  const radius = 85;
  const circumference = Math.PI * radius;

  return (
    <section
      aria-busy={loading}
      className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101714] p-6 transition-colors hover:border-white/15"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-medium tracking-[0.2em] text-[#A3FF12]">
            ATMOSPHERIC INTELLIGENCE
          </p>

          <h2 className="mt-2 text-lg font-medium text-white">
            Air quality analysis
          </h2>

          <p className="mt-1 text-sm text-zinc-500">
            Understanding the air around us
          </p>
        </div>

        <div className="rounded-xl bg-[#A3FF12]/10 p-3 text-[#A3FF12]">
          <Wind size={23} />
        </div>
      </div>

      <div className="mt-7 grid items-center gap-8 md:grid-cols-2">
        {/* AQI gauge */}
        <div className="flex flex-col items-center">
          <div className="relative w-full max-w-[260px]">
            <svg
              viewBox="0 0 220 130"
              className="w-full overflow-visible"
              aria-hidden="true"
            >
              <path
                d="M 25 105 A 85 85 0 0 1 195 105"
                fill="none"
                stroke="#ffffff"
                strokeOpacity="0.08"
                strokeWidth="12"
                strokeLinecap="round"
              />

              <path
                d="M 25 105 A 85 85 0 0 1 195 105"
                fill="none"
                stroke={quality.color}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={`${
                  circumference * percentage
                } ${circumference}`}
                className="transition-all duration-1000 ease-out"
                style={{
                  filter: `drop-shadow(0 0 6px ${quality.color}55)`,
                }}
              />
            </svg>

            <div className="absolute inset-x-0 bottom-1 flex flex-col items-center">
              {loading ? (
                <div className="mb-2 h-12 w-20 animate-pulse rounded-lg bg-white/5" />
              ) : (
                <p
                  className="text-5xl font-semibold tracking-tight transition-colors duration-500"
                  style={{
                    color: quality.color,
                  }}
                >
                  {validAQI
                    ? Math.round(aqi)
                    : "--"}
                </p>
              )}

              <p className="mt-2 text-xs tracking-wider text-zinc-500">
                US AQI
              </p>
            </div>
          </div>

          {/* Status */}
          <div
            className="mt-5 rounded-full border px-4 py-1.5 text-center text-xs font-medium"
            style={{
              color: quality.color,
              borderColor: `${quality.color}40`,
              backgroundColor: `${quality.color}12`,
            }}
          >
            {loading
              ? "Analyzing..."
              : quality.label}
          </div>

          <p className="mt-3 text-xs text-zinc-500">
            {city || "Selected location"}
          </p>
        </div>

        {/* Details */}
        <div className="space-y-4">
          {/* PM2.5 */}
          <div className="rounded-xl border border-white/5 bg-white/[0.025] p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-zinc-400">
                <Activity size={17} />

                <span className="text-sm">
                  Fine particulate matter
                </span>
              </div>

              <span className="text-xs text-zinc-500">
                PM2.5
              </span>
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-semibold text-white">
                {!loading &&
                Number.isFinite(pm25) &&
                pm25 >= 0
                  ? pm25
                  : "--"}
              </span>

              <span className="text-xs text-zinc-500">
                µg/m³
              </span>
            </div>

            <p className="mt-2 text-xs leading-5 text-zinc-500">
              Tiny airborne particles that can
              penetrate deep into the lungs.
            </p>
          </div>

          {/* Awareness */}
          <div
            className="rounded-xl border p-4"
            style={{
              borderColor: `${quality.color}30`,
              backgroundColor: `${quality.color}08`,
            }}
          >
            <div className="flex items-center gap-2">
              <Info
                size={17}
                style={{
                  color: quality.color,
                }}
              />

              <p
                className="text-sm font-medium"
                style={{
                  color: quality.color,
                }}
              >
                What this means
              </p>
            </div>

            <p className="mt-3 text-sm leading-6 text-zinc-400">
              {loading
                ? "Analyzing current atmospheric conditions..."
                : quality.message}
            </p>
          </div>
        </div>
      </div>

      {/* AQI scale */}
      <div className="mt-7 border-t border-white/5 pt-5">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-xs font-medium text-zinc-400">
            Air quality scale
          </p>

          <p className="text-[10px] text-zinc-600">
            US AQI · 0–300+
          </p>
        </div>

        <div className="flex gap-1">
          {SCALE.map((color) => (
            <div
              key={color}
              className="h-2 flex-1 rounded-full"
              style={{
                backgroundColor: color,
              }}
            />
          ))}
        </div>

        <div className="mt-2 flex justify-between text-[10px] text-zinc-600">
          <span>0</span>
          <span>50</span>
          <span>100</span>
          <span>150</span>
          <span>200</span>
          <span>300+</span>
        </div>

        <p className="mt-4 text-[10px] leading-5 text-zinc-600">
          Model estimates from Open-Meteo.
          The gauge visually caps at 300; the
          displayed AQI may be higher. This
          information is educational, not medical
          advice.
        </p>
      </div>
    </section>
  );
}