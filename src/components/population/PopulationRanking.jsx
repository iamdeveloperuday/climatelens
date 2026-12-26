import { memo } from "react";
import { formatPopulation } from "../../services/populationApi";

function PopulationRanking({ ranking }) {
  const max = ranking[0]?.value || 1;

  return (
    <section className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5">
      <h2 className="text-lg font-semibold">
        Most populated countries
      </h2>

      <p className="mt-1 text-xs text-zinc-400">
        World Bank ranking · {ranking[0]?.year || "N/A"}
      </p>

      <div className="mt-6 space-y-5">
        {ranking.map((country, index) => (
          <div key={country.name}>
            <div className="mb-2 flex items-center justify-between gap-3 text-sm">
              <span>
                <span className="mr-3 text-zinc-500">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {country.name}
              </span>

              <span className="text-[#A3FF12]">
                {formatPopulation(country.value)}
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#A3FF12] transition-[width] duration-500"
                style={{
                  width: `${(country.value / max) * 100}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {!ranking.length && (
        <p className="mt-6 text-sm text-zinc-400">
          Ranking unavailable.
        </p>
      )}
    </section>
  );
}

export default memo(PopulationRanking);