import { Info } from "lucide-react";

export default function DataTransparency({ updatedAt }) {
  return (
    <footer className="rounded-2xl border border-white/10 bg-zinc-900/40 p-5">
      <div className="flex items-center gap-2">
        <Info size={19} className="text-[#A3FF12]" />

        <h2 className="font-semibold">
          Data transparency
        </h2>
      </div>

      <div className="mt-4 space-y-2 text-sm leading-6 text-zinc-400">
        <p>
          Temperature and air quality: Open-Meteo.
        </p>

        <p>
          Population: World Bank country-level data.
        </p>

        <p>
          Insights use predefined JavaScript rules, not a
          generative AI model.
        </p>

        <p>
          Current readings are not evidence of long-term
          climate trends. Population estimates are national,
          not city-level.
        </p>

        <p>
          Loaded:{" "}
          {updatedAt
            ? new Date(updatedAt).toLocaleString()
            : "Unavailable"}
        </p>
      </div>
    </footer>
  );
}