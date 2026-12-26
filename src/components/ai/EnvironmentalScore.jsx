import { Gauge } from "lucide-react";

export default function EnvironmentalScore({ data }) {
  const aqi = data.aqi;

  const category =
    !Number.isFinite(aqi)
      ? "Unavailable"
      : aqi <= 50
      ? "Good"
      : aqi <= 100
      ? "Moderate"
      : aqi <= 150
      ? "Sensitive groups"
      : aqi <= 200
      ? "Unhealthy"
      : aqi <= 300
      ? "Very unhealthy"
      : "Hazardous";

  const color =
    !Number.isFinite(aqi)
      ? "#71717A"
      : aqi <= 50
      ? "#A3FF12"
      : aqi <= 100
      ? "#FACC15"
      : aqi <= 150
      ? "#FB923C"
      : "#F87171";

  const progress = Number.isFinite(aqi)
    ? Math.min(Math.max(aqi / 300, 0), 1)
    : 0;

  return (
    <section className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6">
      <div className="flex items-center gap-2">
        <Gauge size={22} className="text-[#A3FF12]" />

        <h2 className="text-lg font-semibold">
          Air quality indicator
        </h2>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-7">
        <div className="relative grid h-36 w-36 place-items-center">
          <svg
            viewBox="0 0 120 120"
            className="absolute inset-0 h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="60"
              cy="60"
              r="50"
              fill="none"
              stroke="#27272A"
              strokeWidth="9"
            />

            <circle
              cx="60"
              cy="60"
              r="50"
              fill="none"
              stroke={color}
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={`${progress * 314.16} 314.16`}
            />
          </svg>

          <div className="text-center">
            <p className="text-3xl font-semibold">
              {Number.isFinite(aqi)
                ? Math.round(aqi)
                : "—"}
            </p>

            <p className="text-xs text-zinc-500">
              US AQI
            </p>
          </div>
        </div>

        <div className="flex-1">
          <p
            className="text-xl font-semibold"
            style={{ color }}
          >
            {category}
          </p>

          <p className="mt-2 text-sm leading-6 text-zinc-400">
            This gauge displays current air quality only.
            It is not a combined environmental score or
            long-term climate risk assessment.
          </p>
        </div>
      </div>
    </section>
  );
}