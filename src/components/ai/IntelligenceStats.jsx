import {
  Thermometer,
  Wind,
  Droplets,
  Users,
} from "lucide-react";

function Stat({ icon: Icon, label, value, detail }) {
  return (
    <article className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5">
      <Icon size={23} className="text-[#A3FF12]" />

      <p className="mt-4 text-sm text-zinc-400">
        {label}
      </p>

      <p className="mt-2 text-2xl font-semibold tracking-tight">
        {value}
      </p>

      <p className="mt-2 text-xs text-zinc-500">
        {detail}
      </p>
    </article>
  );
}

export default function IntelligenceStats({ data }) {
  const {
    temperature,
    aqi,
    humidity,
    population,
  } = data;

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Stat
        icon={Thermometer}
        label="Temperature"
        value={
          Number.isFinite(temperature)
            ? `${temperature.toFixed(1)}°C`
            : "N/A"
        }
        detail="Current local reading"
      />

      <Stat
        icon={Wind}
        label="US Air Quality Index"
        value={
          Number.isFinite(aqi)
            ? Math.round(aqi)
            : "N/A"
        }
        detail="Current modeled AQI"
      />

      <Stat
        icon={Droplets}
        label="Relative humidity"
        value={
          Number.isFinite(humidity)
            ? `${Math.round(humidity)}%`
            : "N/A"
        }
        detail="Current local reading"
      />

      <Stat
        icon={Users}
        label="National population"
        value={
          population
            ? population.population.toLocaleString()
            : "N/A"
        }
        detail={
          population
            ? `${population.year} estimate`
            : "No matching record"
        }
      />
    </div>
  );
}