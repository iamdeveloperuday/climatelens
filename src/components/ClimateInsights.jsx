import { Sparkles, ArrowUpRight } from "lucide-react";

export default function ClimateInsights({ data, loading }) {
  const temperature = data?.temperature;
  const aqi = data?.aqi;
  const city = data?.city || "this location";

  let temperatureInsight = "Temperature data is unavailable.";

  if (Number.isFinite(temperature)) {
    if (temperature >= 35) {
      temperatureInsight = `${city} is experiencing high temperatures. Staying hydrated and avoiding prolonged exposure to direct sunlight can help reduce heat-related risks.`;
    } else if (temperature >= 25) {
      temperatureInsight = `${city} currently has warm weather. Rising temperatures can increase cooling demand and energy consumption.`;
    } else if (temperature >= 15) {
      temperatureInsight = `${city} currently has relatively mild temperatures.`;
    } else {
      temperatureInsight = `${city} is experiencing relatively cool weather.`;
    }
  }

  let airInsight = "Air quality information is unavailable.";

  if (Number.isFinite(aqi)) {
    if (aqi <= 50) {
      airInsight =
        "The current air quality index falls within the good category.";
    } else if (aqi <= 100) {
      airInsight =
        "Air quality is moderate. Sensitive individuals may want to monitor outdoor conditions.";
    } else {
      airInsight =
        "Air pollution levels may affect health. Sensitive individuals should consider limiting prolonged outdoor exposure.";
    }
  }

  return (
    <section className="rounded-2xl border border-[#A3FF12]/15 bg-[#A3FF12]/[0.035] p-6">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-[#A3FF12]/10 p-3 text-[#A3FF12]">
          <Sparkles size={23} />
        </div>

        <div>
          <h2 className="text-lg font-medium">
            Climate intelligence
          </h2>
          <p className="text-xs text-zinc-500">
            Turning environmental data into simple insights
          </p>
        </div>
      </div>

      {loading ? (
        <div className="mt-5 space-y-3">
          <div className="h-4 animate-pulse rounded bg-white/10" />
          <div className="h-4 w-3/4 animate-pulse rounded bg-white/10" />
        </div>
      ) : (
        <div className="mt-5 space-y-3 text-sm leading-7 text-zinc-400">
          <p>{temperatureInsight}</p>
          <p>{airInsight}</p>
          {Number.isFinite(data?.pm25) && (
            <p>
              Current PM2.5 concentration:{" "}
              <span className="text-[#A3FF12]">
                {data.pm25} µg/m³
              </span>
              . Fine particulate pollution is important to monitor.
            </p>
          )}
        </div>
      )}

      <p className="mt-5 text-xs text-zinc-500">
        Automatically generated insights from current
        environmental data.
      </p>
    </section>
  );
}