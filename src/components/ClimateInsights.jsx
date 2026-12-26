import { Sparkles } from "lucide-react";

export default function ClimateInsights({ data, loading }) {
  const temperature = data?.temperature;
  const humidity = data?.humidity;
  const wind = data?.wind;
  const temperatureChange = data?.changes?.temperature;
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

  let humidityInsight = "Humidity data is unavailable.";

  if (Number.isFinite(humidity)) {
    humidityInsight = `${city} has ${Math.round(humidity)}% relative humidity.`;
  }

  let windInsight = "Wind data is unavailable.";

  if (Number.isFinite(wind)) {
    windInsight = `Current wind speed is ${Math.round(wind)} km/h.`;
  }

  let temperatureTrend =
    "A 24-hour temperature trend is unavailable.";

  if (Number.isFinite(temperatureChange)) {
    if (temperatureChange > 0) {
      temperatureTrend =
        `Temperature has risen ${temperatureChange.toFixed(1)}°C over the available 24-hour period.`;
    } else if (temperatureChange < 0) {
      temperatureTrend =
        `Temperature has fallen ${Math.abs(temperatureChange).toFixed(1)}°C over the available 24-hour period.`;
    } else {
      temperatureTrend =
        "Temperature is unchanged from the available 24-hour comparison.";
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
          <p>{humidityInsight}</p>
          <p>{windInsight}</p>
          <p>{temperatureTrend}</p>
        </div>
      )}

      <p className="mt-5 text-xs text-zinc-500">
        Automatically generated insights from current
        environmental data.
      </p>
    </section>
  );
}